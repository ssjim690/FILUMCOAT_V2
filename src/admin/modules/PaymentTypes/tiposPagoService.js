import { obtenerToken } from "../../auth/session";

const API_URL = "http://localhost:3000/api/tipos-pago";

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

// Consultar todos los tipos de pago.
export function obtenerTiposPago() {
  return solicitarAPI(API_URL);
}

// Registrar un tipo de pago.
export function crearTipoPago(tipoPago) {
  return solicitarAPI(API_URL, {
    method: "POST",
    body: JSON.stringify(tipoPago),
  });
}

// Actualizar un tipo de pago.
export function actualizarTipoPago(id, tipoPago) {
  return solicitarAPI(`${API_URL}/${id}`, {
    method: "PUT",
    body: JSON.stringify(tipoPago),
  });
}

// Cambiar estado de un tipo de pago.
export function actualizarEstadoTipoPago(id, estado) {
  return solicitarAPI(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    body: JSON.stringify({ tpag_estado: estado }),
  });
}
