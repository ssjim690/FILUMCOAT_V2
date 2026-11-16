// Definición de módulos con permisos asignables.
// Los módulos aquí listados pueden aparecer como permisos para Empleados.
// "usuarios" es exclusivo del Administrador y NO aparece aquí.

export const MODULOS = [
  "dashboard",
  "clientes",
  "servicios",
  "pedidos",
  "productos",
  "inventario",
  "configuracion",
  "usuarios",
];

// Acciones posibles por módulo.
// En esta versión solo "ver" tiene efecto funcional.
export const ACCIONES = ["ver", "crear", "editar", "eliminar"];

// Genera un objeto de permisos vacío (todos en false).
export function crearPermisosVacios() {
  const permisos = {};
  for (const modulo of MODULOS) {
    permisos[modulo] = {};
    for (const accion of ACCIONES) {
      permisos[modulo][accion] = false;
    }
  }
  return permisos;
}

// Genera permisos completos (todos en true). Usado para Administradores.
export function crearPermisosCompletos() {
  const permisos = {};
  for (const modulo of MODULOS) {
    permisos[modulo] = {};
    for (const accion of ACCIONES) {
      permisos[modulo][accion] = true;
    }
  }
  return permisos;
}

// Verifica si un usuario tiene permiso de "ver" en un módulo específico.
export function tienePermisoVer(permisos, modulo) {
  if (!permisos || !permisos[modulo]) return false;
  return permisos[modulo].ver === true;
}

// Verifica un permiso específico (módulo + acción).
export function tienePermiso(permisos, modulo, accion) {
  if (!permisos || !permisos[modulo]) return false;
  return permisos[modulo][accion] === true;
}
