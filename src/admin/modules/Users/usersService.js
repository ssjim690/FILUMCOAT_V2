const API_URL = "http://localhost:3000/api/users";
import { obtenerToken } from "../../auth/session";

// Función general para realizar solicitudes al backend.
async function solicitarAPI(url, opciones = {}) {
  const token = obtenerToken();

  const respuesta = await fetch(url, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opciones.headers,
    },
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Ocurrió un error en la solicitud.");
  }

  return datos;
}

// READ: consultar todos los usuarios.
export function obtenerUsuarios() {
  return solicitarAPI(API_URL);
}

// READ: consultar un usuario por su ID.
export function obtenerUsuario(id) {
  return solicitarAPI(`${API_URL}/${id}`);
}

// READ: consultar roles y permisos disponibles.
export function obtenerCatalogosUsuarios() {
  return solicitarAPI(`${API_URL}/catalogos`);
}

// CREATE: registrar un usuario.
export function crearUsuario(usuario) {
  return solicitarAPI(API_URL, {
    method: "POST",
    body: JSON.stringify(usuario),
  });
}

// UPDATE: actualizar un usuario.
export function actualizarUsuario(id, usuario) {
  return solicitarAPI(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(usuario),
  });
}

// UPDATE: cambiar el estado de un usuario.
export function actualizarEstadoUsuario(id, estado) {
  return solicitarAPI(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });
}
