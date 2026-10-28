const ADMIN_SESSION_KEY = "filumcoat_admin_demo_session";

// Solo simula una sesión en este navegador. No sustituye la autenticación del backend.
export function iniciarSesionAdminDemo() {
  sessionStorage.setItem(ADMIN_SESSION_KEY, "active");
}

export function cerrarSesionAdmin() {
  sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

export function haySesionAdminDemo() {
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === "active";
}