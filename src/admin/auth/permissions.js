// Verifica si un usuario tiene permiso de "ver" en un módulo específico.
export function tienePermisoVer(permisos, modulo) {
  if (!permisos || !permisos[modulo]) return false;
  return permisos[modulo].ver === true;
}
