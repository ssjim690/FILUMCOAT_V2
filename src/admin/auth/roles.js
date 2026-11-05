// Roles fijos del sistema.
export const ROLES = {
  ADMINISTRADOR: "administrador",
  EMPLEADO: "empleado",
};

export const ROLES_LABELS = {
  [ROLES.ADMINISTRADOR]: "Administrador",
  [ROLES.EMPLEADO]: "Empleado",
};

export function esAdministrador(rol) {
  return rol === ROLES.ADMINISTRADOR;
}

export function esEmpleado(rol) {
  return rol === ROLES.EMPLEADO;
}
