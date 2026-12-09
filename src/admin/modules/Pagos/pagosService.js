import { obtenerToken } from "../../auth/session";

const API_URL = "http://localhost:3000/api/pagos";

async function solicitarAPI(url, opciones = {}) {
  const token = obtenerToken();

  const esFormData = opciones.body instanceof FormData;

  const respuesta = await fetch(url, {
    ...opciones,
    headers: {
      ...(esFormData ? {} : { "Content-Type": "application/json" }),

      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...opciones.headers,
    },
  });

  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Ocurrió un error en la solicitud.");
  }

  return datos;
}

// Consultar todos los pagos registrados.
export function obtenerPagos() {
  return solicitarAPI(API_URL);
}

// Consultar el historial de pagos de un pedido.
export function obtenerHistorialPagos(idPedido) {
  return solicitarAPI(`${API_URL}/pedido/${idPedido}`);
}

// Registrar un pago o abono con su comprobante.
export function crearPago(pago) {
  const datos = new FormData();

  datos.append("pag_id_pedido", Number(pago.idPedido));
  datos.append("pag_id_tipo_pago", Number(pago.idTipoPago));
  datos.append("pag_monto", Number(pago.monto));
  datos.append("pag_notas", pago.notas || "");

  if (pago.comprobante) {
    datos.append("pag_comprobante", pago.comprobante);
  }

  return solicitarAPI(API_URL, {
    method: "POST",
    body: datos,
  });
}

// Anular un pago conservando su historial.
export function anularPago(id, motivo) {
  return solicitarAPI(`${API_URL}/${id}/anular`, {
    method: "PATCH",
    body: JSON.stringify({ motivo }),
  });
}
