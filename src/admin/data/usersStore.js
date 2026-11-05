import { ROLES } from "../auth/roles.js";
import { crearPermisosCompletos, crearPermisosVacios } from "../auth/permissions.js";

// ─── Clave de localStorage donde se guardan los usuarios ────────────
const STORAGE_KEY = "filumcoat_usuarios";

// ─── Marca que indica si los usuarios semilla ya fueron inyectados ──
const SEED_FLAG = "filumcoat_usuarios_seed_inicializado";

// ─── Usuarios iniciales de prueba ───────────────────────────────────
// Estos se inyectan una sola vez. Después conviven con los usuarios
// creados desde el CRUD.

function crearPermisosEmpleadoDemo() {
  const permisos = crearPermisosVacios();
  // El empleado de prueba solo ve Dashboard, Clientes y Servicios.
  permisos.dashboard = { ver: true, crear: false, editar: false, eliminar: false };
  permisos.clientes = { ver: true, crear: true, editar: true, eliminar: true };
  permisos.servicios = { ver: true, crear: true, editar: true, eliminar: true };
  return permisos;
}

const USUARIOS_SEED = [
  {
    id: "seed-admin-001",
    nombre: "Administrador General",
    correo: "admin@filumcoat.com",
    password: "Admin123!",
    rol: ROLES.ADMINISTRADOR,
    permisos: crearPermisosCompletos(),
    activo: true,
    esSeed: true,
    creadoEn: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "seed-empleado-001",
    nombre: "Empleado Demo",
    correo: "empleado@filumcoat.com",
    password: "Empleado123!",
    rol: ROLES.EMPLEADO,
    permisos: crearPermisosEmpleadoDemo(),
    activo: true,
    esSeed: true,
    creadoEn: "2026-01-01T00:00:00.000Z",
  },
];

// ─── Inicialización ─────────────────────────────────────────────────
// Se ejecuta una vez al arrancar la app (ver main.jsx) y es idempotente:
// - Primera vez (sin marca): agrega los usuarios semilla que no existan,
//   sin tocar los usuarios ya guardados.
// - Siguientes veces: no modifica nada, de modo que los cambios hechos
//   desde el CRUD (incluida la eliminación de un usuario semilla) se respetan.
// - Recuperación: si la marca existe pero no queda ningún usuario guardado
//   (por ejemplo, se borró solo esa clave), nadie podría iniciar sesión;
//   en ese caso se vuelven a agregar los usuarios semilla.

export function inicializarUsuarios() {
  try {
    const existentes = obtenerUsuarios();
    const yaInicializado = localStorage.getItem(SEED_FLAG) === "true";

    if (yaInicializado && existentes.length > 0) return;

    const merged = [...existentes];

    for (const seed of USUARIOS_SEED) {
      if (!merged.some((usuario) => usuario.id === seed.id)) {
        merged.push(seed);
      }
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
    localStorage.setItem(SEED_FLAG, "true");
  } catch (error) {
    console.error("No fue posible inicializar los usuarios:", error);
  }
}

// ─── CRUD de usuarios en localStorage ───────────────────────────────

export function obtenerUsuarios() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);

    if (!raw) return [];

    const usuarios = JSON.parse(raw);

    if (!Array.isArray(usuarios)) return [];

    return usuarios.filter(
      (usuario) =>
        usuario !== null &&
        typeof usuario === "object" &&
        !Array.isArray(usuario),
    );
  } catch {
    return [];
  }
}

export function obtenerUsuarioPorId(id) {
  return obtenerUsuarios().find((u) => u.id === id) || null;
}

export function obtenerUsuarioPorCorreo(correo) {
  if (typeof correo !== "string") return null;

  const correoNormalizado = correo.trim().toLowerCase();

  if (!correoNormalizado) return null;

  return (
    obtenerUsuarios().find(
      (u) =>
        u &&
        typeof u.correo === "string" &&
        u.correo.trim().toLowerCase() === correoNormalizado,
    ) || null
  );
}

export function guardarUsuario(usuario) {
  if (!usuario || typeof usuario !== "object") {
    throw new Error("Los datos del usuario no son válidos.");
  }

  if (typeof usuario.id !== "string" || !usuario.id.trim()) {
    throw new Error("El usuario debe tener un identificador válido.");
  }

  if (typeof usuario.correo !== "string" || !usuario.correo.trim()) {
    throw new Error("El usuario debe tener un correo válido.");
  }

  const usuarios = obtenerUsuarios();
  const index = usuarios.findIndex((u) => u.id === usuario.id);

  const correoNormalizado = usuario.correo.trim().toLowerCase();

  const correoDuplicado = usuarios.some(
    (u) =>
      u.id !== usuario.id &&
      typeof u.correo === "string" &&
      u.correo.trim().toLowerCase() === correoNormalizado,
  );

  if (correoDuplicado) {
    throw new Error("Ya existe un usuario con ese correo electrónico.");
  }

  const usuarioNormalizado = {
    ...usuario,
    correo: correoNormalizado,
  };

  if (index >= 0) {
    usuarios[index] = { ...usuarios[index], ...usuarioNormalizado };
  } else {
    usuarios.push(usuarioNormalizado);
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
  } catch {
    throw new Error("No fue posible guardar el usuario en el navegador.");
  }

  return usuarioNormalizado;
}

export function generarIdUsuario() {
  return "usr-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
}

export function eliminarUsuario(id) {
  if (typeof id !== "string" || !id.trim()) {
    return false;
  }

  const usuarios = obtenerUsuarios();
  const usuario = usuarios.find((u) => u.id === id);

  if (!usuario) return false;

  if (usuario.esSeed) {
    return false;
  }

  const usuariosActualizados = usuarios.filter((u) => u.id !== id);

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuariosActualizados));
    return true;
  } catch {
    return false;
  }
}

export function toggleActivoUsuario(id) {
  if (typeof id !== "string" || !id.trim()) {
    return null;
  }

  const usuarios = obtenerUsuarios();
  const usuario = usuarios.find((u) => u.id === id);

  if (!usuario) return null;

  usuario.activo = !usuario.activo;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
    return usuario;
  } catch {
    return null;
  }
}