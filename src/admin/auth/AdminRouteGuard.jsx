import { Navigate, useLocation } from "react-router-dom";
import { haySesionActiva, obtenerPermisosSesion, obtenerRolSesion } from "@/admin/auth/session";
import { esAdministrador } from "@/admin/auth/roles";
import { tienePermisoVer } from "@/admin/auth/permissions";

// ─── AdminRouteGuard ────────────────────────────────────────────────
// Protege las rutas administrativas. Valida:
// 1. Que exista una sesión activa.
// 2. Opcionalmente, que el usuario tenga permiso de "ver" en un módulo.
//
// Props:
//   modulo (string, opcional): módulo requerido para acceder.
//     Si no se pasa, solo se valida que haya sesión.
//   soloAdmin (boolean, opcional): si true, solo permite Administradores.

export default function AdminRouteGuard({ children, modulo, soloAdmin = false }) {
  const location = useLocation();

  // 1. ¿Hay sesión activa?
  if (!haySesionActiva()) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  const rol = obtenerRolSesion();
  const permisos = obtenerPermisosSesion();

  // 2. ¿Requiere ser Administrador?
  if (soloAdmin && !esAdministrador(rol)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  // 3. ¿Tiene permiso de ver el módulo requerido?
  // Los Administradores siempre tienen acceso total.
  if (modulo && !esAdministrador(rol) && !tienePermisoVer(permisos, modulo)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}
