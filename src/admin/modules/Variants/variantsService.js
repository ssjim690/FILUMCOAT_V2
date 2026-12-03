
const API_URL = "http://localhost:3000/api/variants";

// Obtener todas las variantes.
export async function obtenerVariantes() {
  const respuesta = await fetch(API_URL);

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al consultar las variantes.");
  }

  return datos;
}

// Obtener productos y colores disponibles.
export async function obtenerCatalogosVariantes() {
  const respuesta = await fetch(`${API_URL}/catalogos`);

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al consultar los catálogos.");
  }

  return datos;
}

// Registrar una variante.
export async function registrarVariante(variante) {
  const respuesta = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(variante),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al registrar la variante.");
  }

  return datos;
}

// Actualizar una variante.
export async function actualizarVariante(id, variante) {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(variante),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al actualizar la variante.");
  }

  return datos;
}

// Cambiar el estado de una variante.
export async function cambiarEstadoVariante(id, estado) {
  const respuesta = await fetch(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      varp_estado: estado,
    }),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al cambiar el estado.");
  }

  return datos;
}

// Eliminar una variante.
export async function eliminarVariante(id) {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al eliminar la variante.");
  }

  return datos;
}
