import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { haySesionActiva, obtenerSesion, validarSesionActual } from "@/admin/auth/session";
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
  const tieneSesionGuardada = haySesionActiva();
  const [estadoValidacion, setEstadoValidacion] = useState(tieneSesionGuardada ? "validando" : "sin-sesion");

  useEffect(() => {
    if (!tieneSesionGuardada) {
      setEstadoValidacion("sin-sesion");
      return;
    }

    let activo = true;

    validarSesionActual().then((resultado) => {
      if (!activo) return;

      if (resultado.estado === "validada") {
        setEstadoValidacion("validada");
      } else if (resultado.estado === "no-autorizada" || resultado.estado === "sin-sesion") {
        setEstadoValidacion("sin-sesion");
      } else {
        setEstadoValidacion("error-validacion");
      }
    });

    return () => {
      activo = false;
    };
  }, [tieneSesionGuardada]);

  if (estadoValidacion === "validando") {
    return null;
  }

  if (estadoValidacion === "sin-sesion") {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  if (estadoValidacion === "error-validacion") {
    return null;
  }

  const sesion = obtenerSesion();

  if (!sesion) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />;
  }

  const { rol, permisos } = sesion;

  if (soloAdmin && !esAdministrador(rol)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  if (modulo && !esAdministrador(rol) && !tienePermisoVer(permisos, modulo)) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return children;
}
