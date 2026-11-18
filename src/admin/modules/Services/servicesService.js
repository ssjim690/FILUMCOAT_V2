
const SERVER_URL = "http://localhost:3000";
const API_URL = `${SERVER_URL}/api/services`;

// Convertir los datos de MariaDB al formato que utiliza React.
const adaptarServicio = (servicio) => ({
  id: servicio.serv_id_servicio,
  nombre: servicio.serv_nombre,
  detalle: servicio.serv_detalle || "",
  imagen: servicio.serv_imagen
    ? `${SERVER_URL}${servicio.serv_imagen}`
    : "",
  dirigidoA: servicio.serv_dirigido_a || "Empresas",
  estado: servicio.serv_estado,
  fecha: servicio.serv_fecha_registro,
});

// Preparar los datos para enviarlos al backend.
const prepararDatos = (servicio) => {
  const datos = new FormData();

  datos.append("serv_nombre", servicio.nombre);
  datos.append("serv_detalle", servicio.detalle || "");
  datos.append("serv_dirigido_a", servicio.dirigidoA);
  datos.append("serv_estado", servicio.estado);

  // Solo enviar una imagen si el usuario seleccionó una nueva.
  if (servicio.archivoImagen) {
    datos.append("imagen", servicio.archivoImagen);
  }

  return datos;
};

// GET: obtener todos los servicios.
export const obtenerServicios = async () => {
  const respuesta = await fetch(API_URL);

  if (!respuesta.ok) {
    throw new Error("No se pudieron consultar los servicios.");
  }

  const datos = await respuesta.json();

  return datos.map(adaptarServicio);
};

// POST: registrar un servicio.
export const registrarServicio = async (servicio) => {
  const respuesta = await fetch(API_URL, {
    method: "POST",
    body: prepararDatos(servicio),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "No se pudo registrar el servicio.");
  }

  return datos;
};

// PUT: actualizar un servicio.
export const actualizarServicio = async (id, servicio) => {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "PUT",
    body: prepararDatos(servicio),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "No se pudo actualizar el servicio.");
  }

  return datos;
};

// DELETE: eliminar un servicio.
export const eliminarServicio = async (id) => {
  const respuesta = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "No se pudo eliminar el servicio.");
  }

  return datos;
};

// PATCH: cambiar el estado.
export const cambiarEstadoServicio = async (id, estado) => {
  const respuesta = await fetch(`${API_URL}/${id}/estado`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ estado }),
  });

  const datos = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "No se pudo cambiar el estado.");
  }

  return datos;
};
