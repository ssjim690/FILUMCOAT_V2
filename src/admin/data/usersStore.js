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
  const existentes = obtenerUsuarios();
  const yaInicializado = localStorage.getItem(SEED_FLAG) === "true";

  if (yaInicializado && existentes.length > 0) return;

  const merged = [...existentes];
  for (const seed of USUARIOS_SEED) {
    if (!merged.find((u) => u.id === seed.id)) {
      merged.push(seed);
    }
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  localStorage.setItem(SEED_FLAG, "true");
}

// ─── CRUD de usuarios en localStorage ───────────────────────────────

export function obtenerUsuarios() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function obtenerUsuarioPorId(id) {
  return obtenerUsuarios().find((u) => u.id === id) || null;
}

export function obtenerUsuarioPorCorreo(correo) {
  return (
    obtenerUsuarios().find(
      (u) => u.correo.toLowerCase() === correo.toLowerCase(),
    ) || null
  );
}

export function guardarUsuario(usuario) {
  const usuarios = obtenerUsuarios();
  const index = usuarios.findIndex((u) => u.id === usuario.id);

  if (index >= 0) {
    usuarios[index] = { ...usuarios[index], ...usuario };
  } else {
    usuarios.push(usuario);
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
  return usuario;
}

export function generarIdUsuario() {
  return "usr-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
}

export function eliminarUsuario(id) {
  const usuarios = obtenerUsuarios().filter((u) => u.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
}

export function toggleActivoUsuario(id) {
  const usuarios = obtenerUsuarios();
  const usuario = usuarios.find((u) => u.id === id);
  if (usuario) {
    usuario.activo = !usuario.activo;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(usuarios));
  }
  return usuario;
}
