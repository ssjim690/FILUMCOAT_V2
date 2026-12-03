
import { obtenerToken } from "../../auth/session";

const API_URL = "http://localhost:3000/api/clients";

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

// Consultar clientes.
export function obtenerClientes() {
  return solicitarAPI(API_URL);
}

// Registrar cliente.
export function crearCliente(cliente) {
  return solicitarAPI(API_URL, {
    method: "POST",
    body: JSON.stringify(cliente),
  });
}

// Actualizar cliente.
export function actualizarCliente(id, cliente) {
  return solicitarAPI(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(cliente),
  });
}

// Eliminar cliente.
export function eliminarCliente(id) {
  return solicitarAPI(`${API_URL}/${id}`, {
    method: "DELETE",
  });
}

// Actualizar estado.
export function actualizarEstadoCliente(id, estado) {
  return solicitarAPI(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });
}
