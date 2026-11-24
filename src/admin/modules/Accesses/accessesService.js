import { obtenerToken } from "@/admin/auth/session";

const API_URL = "http://localhost:3000/api/accesses";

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

  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Ocurrió un error en la solicitud.");
  }

  return datos;
}

// Read: listar accesos.
export function obtenerAccesos() {
  return solicitarAPI(API_URL);
}

// Clientes para el modal de generación (con marca de los que ya tienen acceso).
export function obtenerClientesParaAcceso() {
  return solicitarAPI(`${API_URL}/clientes`);
}

// Create: generar acceso. Devuelve { mensaje, codigo, acceso } — el código solo viene esta vez.
export function generarAcceso(idCliente) {
  return solicitarAPI(API_URL, {
    method: "POST",
    body: JSON.stringify({ id_cliente: idCliente }),
  });
}

// Regenerar: devuelve { mensaje, codigo, acceso }.
export function regenerarAcceso(idAcceso) {
  return solicitarAPI(`${API_URL}/${idAcceso}/regenerar`, {
    method: "POST",
  });
}

// Historial del acceso (tabla auditoria).
export function obtenerHistorialAcceso(idAcceso) {
  return solicitarAPI(`${API_URL}/${idAcceso}/historial`);
}

// Enviar credenciales por correo.
export function enviarCredencialesAcceso(idAcceso, codigo) {
  return solicitarAPI(`${API_URL}/${idAcceso}/enviar-correo`, {
    method: "POST",
    body: JSON.stringify({ codigo }),
  });
}

// ─── Página pública (sin token) ───────────────────────────────────
// Valida el código contra el backend. Devuelve { mensaje, cliente }.
export async function validarCodigoAcceso(codigo) {
  const respuesta = await fetch(`${API_URL}/validar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ codigo }),
  });

  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Código no válido. Verifica con la empresa tu código de cliente.");
  }

  return datos;
}