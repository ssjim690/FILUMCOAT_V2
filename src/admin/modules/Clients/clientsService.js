const API_URL = "http://localhost:3000/api/clients";

async function solicitarAPI(url, opciones = {}) {
  const respuesta = await fetch(url, {
    ...opciones,
    headers: {
      "Content-Type": "application/json",
      ...opciones.headers,
    },
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Ocurrió un error en la solicitud.");
  }

  return datos;
}

// Read - consulta todos los clientes

export function obtenerClientes() {
  return solicitarAPI(API_URL);
}

// create - registrar un cliente

export function crearCliente(cliente) {
  return solicitarAPI(API_URL, {
    method: "POST",
    body: JSON.stringify(cliente),
  });
}

// update - actualizar un cliente
export function actualizarCliente(id, cliente) {
  return solicitarAPI(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(cliente),
  });
}

// DELETE: eliminar un cliente.
export function eliminarCliente(id) {
  return solicitarAPI(`${API_URL}/${id}`, {
    method: "DELETE",
  });
}

export function actualizarEstadoCliente(id, estado) {
  return solicitarAPI(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ estado }),
  });
}
