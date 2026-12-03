const API_URL = "http://localhost:3000/api/variants";

// ==================================================
// OBTENER TODAS LAS VARIANTES
// ==================================================

export async function obtenerVariantes() {
  const respuesta = await fetch(API_URL);
  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al consultar las variantes.");
  }

  return datos;
}

// ==================================================
// OBTENER CATÁLOGOS
// ==================================================

export async function obtenerCatalogosVariantes() {
  const respuesta = await fetch(`${API_URL}/catalogos`);
  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al consultar los catálogos.");
  }

  return datos;
}

// ==================================================
// CONSTRUIR FORM DATA
// ==================================================

function construirFormData(variante) {
  const formData = new FormData();

  formData.append("varp_id_producto", variante.varp_id_producto);
  formData.append("varp_referencia", variante.varp_referencia || "");
  formData.append("varp_modelo", variante.varp_modelo);
  formData.append("varp_detalle", variante.varp_detalle || "");
  formData.append("varp_stock_minimo", variante.varp_stock_minimo);
  formData.append("varp_precio_costo", variante.varp_precio_costo);
  formData.append("varp_precio_venta", variante.varp_precio_venta);

  formData.append("colores", JSON.stringify(variante.colores || []));

  // Imágenes que se deben conservar al editar.
  formData.append("imagenesExistentes", JSON.stringify(variante.imagenesExistentes || []));

  // Archivos nuevos.
  (variante.imagenes || []).forEach((imagen) => {
    formData.append("imagenes", imagen);
  });

  return formData;
}

// ==================================================
// REGISTRAR UNA VARIANTE
// ==================================================

export async function registrarVariante(variante) {
  const respuesta = await fetch(API_URL, {
    method: "POST",
    body: construirFormData(variante),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al registrar la variante.");
  }

  return datos;
}

// ==================================================
// ACTUALIZAR UNA VARIANTE
// ==================================================

export async function actualizarVariante(id, variante) {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    body: construirFormData(variante),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al actualizar la variante.");
  }

  return datos;
}

// ==================================================
// CAMBIAR ESTADO
// ==================================================

export async function cambiarEstadoVariante(id, varp_estado) {
  const respuesta = await fetch(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ varp_estado }),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "Error al cambiar el estado.");
  }

  return datos;
}

// ==================================================
// ELIMINAR UNA VARIANTE
// ==================================================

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
