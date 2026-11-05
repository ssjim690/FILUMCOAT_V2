// ─── Gestión de sesión administrativa ────────────────────────────────
// Usa sessionStorage para la sesión activa. La sesión se pierde al
// cerrar la pestaña, como es esperado en un sistema de demo.
//
// IMPORTANTE: Esta autenticación es solo una simulación frontend.
// No reemplaza la autenticación de un backend real.

import { obtenerUsuarioPorCorreo, obtenerUsuarioPorId } from "../data/usersStore.js";
import { esAdministrador } from "./roles.js";
import { crearPermisosCompletos, crearPermisosVacios } from "./permissions.js";

const SESSION_KEY = "filumcoat_admin_session";

// ─── Datos de sesión a partir de un usuario ─────────────────────────
// El Administrador siempre tiene permisos completos, sin importar lo
// almacenado en su registro.
function construirSesion(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    rol: usuario.rol,
    permisos: esAdministrador(usuario.rol)
      ? crearPermisosCompletos()
      : usuario.permisos ?? crearPermisosVacios(),
  };
}

// ─── Iniciar sesión ─────────────────────────────────────────────────
// Recibe correo y password, valida contra localStorage, guarda en
// sessionStorage los datos esenciales de la sesión.
// Retorna { ok, mensaje, usuario? }
// La contraseña se comprueba antes del estado de la cuenta para no revelar
// si una cuenta existe o está desactivada a quien no conoce la contraseña.

export function iniciarSesion(correo, password) {
  const usuario = obtenerUsuarioPorCorreo(correo);

  if (!usuario || usuario.password !== password) {
    return { ok: false, mensaje: "Correo o contraseña incorrectos." };
  }

  if (!usuario.activo) {
    return {
      ok: false,
      mensaje: "Esta cuenta se encuentra desactivada. Contacta al administrador.",
    };
  }

  const sesion = construirSesion(usuario);

  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sesion));
  } catch {
    return {
      ok: false,
      mensaje: "No fue posible iniciar la sesión. Verifica la configuración del navegador.",
    };
  }

  return { ok: true, mensaje: "¡Inicio de sesión correcto!", usuario: sesion };
}

// ─── Cerrar sesión ──────────────────────────────────────────────────
export function cerrarSesion() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    return false;
  }

  return true;
}

// ─── Obtener sesión activa ──────────────────────────────────────────
// Retorna los datos de la sesión o null si no hay sesión.
// En cada lectura se revalida contra el store de usuarios: si la cuenta
// fue desactivada o eliminada, la sesión se cierra; y nombre, rol y
// permisos se refrescan con los valores vigentes (así un cambio de
// permisos hecho por el Administrador se refleja sin volver a ingresar).
export function obtenerSesion() {
  let guardada;

  try {
    const raw = sessionStorage.getItem(SESSION_KEY);

    if (!raw) return null;

    guardada = JSON.parse(raw);
  } catch {
    cerrarSesion();
    return null;
  }

  const idValido =
    guardada &&
    typeof guardada === "object" &&
    !Array.isArray(guardada) &&
    typeof guardada.id === "string" &&
    guardada.id.trim() !== "";

  if (!idValido) {
    cerrarSesion();
    return null;
  }

  const usuario = obtenerUsuarioPorId(guardada.id);

  if (!usuario || usuario.activo !== true) {
    cerrarSesion();
    return null;
  }

  return construirSesion(usuario);
}

// ─── Hay sesión válida ──────────────────────────────────────────────
export function haySesionActiva() {
  return obtenerSesion() !== null;
}

// ─── Helpers de la sesión activa ────────────────────────────────────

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
