const API_URL = "http://localhost:3000/api/recuperacion";

async function enviar(ruta, datos) {
  const respuesta = await fetch(`${API_URL}/${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(datos),
  });

  const resultado = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || "No fue posible completar la solicitud.");
  }

  return resultado;
}

export function solicitarRecuperacion(correo) {
  return enviar("solicitar", { correo });
}

export function restablecerPassword({ correo, codigo, nuevaPassword }) {
  return enviar("restablecer", { correo, codigo, nuevaPassword });
}