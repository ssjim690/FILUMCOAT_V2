// ─── Gestión de sesión administrativa ────────────────────────────────
// La sesión real se guarda en sessionStorage tras una autenticación exitosa
// contra el backend. el backend firma el JWT y el frontend lo envía como
// Authorization: Bearer <token> en cada petición protegida.

const SESSION_KEY = "filumcoat_admin_session";
const TOKEN_KEY = "filumcoat_admin_token";

export function guardarSesion(sesion, token) {
  try {
    if (!sesion || typeof sesion !== "object") {
      return false;
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sesion));
    if (token) {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
    return true;
  } catch {
    return false;
  }
}

export function iniciarSesion(correo, password) {
  return fetch("http://localhost:3000/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ correo, password }),
  })
    .then(async (response) => {
      const data = await response.json().catch(() => ({ ok: false }));

      if (!response.ok) {
        throw new Error(data.mensaje || "Correo o contraseña incorrectos.");
      }

      const sesion = data.usuario;
      const token = data.token;
      const guardada = guardarSesion(sesion, token);

      if (!guardada) {
        throw new Error("No fue posible guardar la sesión del navegador.");
      }

      return {
        ok: true,
        mensaje: data.mensaje || "¡Inicio de sesión correcto!",
        usuario: sesion,
        token,
      };
    })
    .catch((error) => ({
      ok: false,
      mensaje: error?.message || "Correo o contraseña incorrectos.",
    }));
}

export function cerrarSesion() {
  const tokenActual = obtenerToken();

  try {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
  } catch {
    return false;
  }

  try {
    fetch("http://localhost:3000/api/auth/logout", {
      method: "POST",
      headers: {
        ...(tokenActual ? { Authorization: `Bearer ${tokenActual}` } : {}),
      },
    });
  } catch {
    // Ignorar fallo de logout si el backend no está disponible.
  }

  return true;
}

export function obtenerToken() {
  try {
    return sessionStorage.getItem(TOKEN_KEY) || null;
  } catch {
    return null;
  }
}

export function obtenerSesion() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;

    const sesion = JSON.parse(raw);
    if (!sesion || typeof sesion !== "object") {
      cerrarSesion();
      return null;
    }

    return sesion;
  } catch {
    cerrarSesion();
    return null;
  }
}

export function haySesionActiva() {
  return obtenerSesion() !== null;
}

export function obtenerRolSesion() {
  const sesion = obtenerSesion();
  return sesion ? sesion.rol : null;
}

export function obtenerPermisosSesion() {
  const sesion = obtenerSesion();
  return sesion ? sesion.permisos : null;
}

export function obtenerNombreSesion() {
  const sesion = obtenerSesion();
  return sesion ? sesion.nombre : "";
}

export function obtenerIniciales(nombre) {
  if (!nombre) return "??";
  const partes = nombre.trim().split(/\s+/);
  if (partes.length >= 2) {
    return (partes[0][0] + partes[1][0]).toUpperCase();
  }
  return nombre.slice(0, 2).toUpperCase();
}
