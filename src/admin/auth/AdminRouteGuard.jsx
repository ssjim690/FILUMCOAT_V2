import { Navigate, useLocation } from "react-router-dom";
import { obtenerSesion } from "@/admin/auth/session";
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

  const sesion = obtenerSesion();

  // 1. Verificar que exista una sesión válida.
  if (!sesion) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  const { rol, permisos } = sesion;

  // 2. Verificar si el módulo requiere administrador.
  if (soloAdmin && !esAdministrador(rol)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  // 3. Verificar permiso de visualización.
  if (modulo && !esAdministrador(rol) && !tienePermisoVer(permisos, modulo)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}
