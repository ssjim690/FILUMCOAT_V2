
const API_URL = "http://localhost:3000/api/products";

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
        throw new Error(
            datos.mensaje || "Error al realizar la solicitud."
        );
    }

    return datos;
}


// Obtener categorías y tipos para los selectores.
export async function obtenerCatalogosProductos() {
  return await solicitarAPI(`${API_URL}/catalogos`);
}

// Obtener todos los productos.
export async function obtenerProductos() {
    return await solicitarAPI(API_URL);
}

// Obtener un producto por su ID.
export async function obtenerProductoPorId(id) {
    return await solicitarAPI(`${API_URL}/${id}`);
}

// Registrar un producto.
export async function registrarProducto(producto) {
    return await solicitarAPI(API_URL, {
        method: "POST",
        body: JSON.stringify(producto),
    });
}

// Actualizar un producto.
export async function actualizarProducto(id, producto) {
    return await solicitarAPI(`${API_URL}/${id}`, {
        method: "PUT",
        body: JSON.stringify(producto),
    });
}

// Cambiar el estado de un producto.
export async function cambiarEstadoProducto(id, estado) {
    return await solicitarAPI(`${API_URL}/${id}/estado`, {
        method: "PATCH",
        body: JSON.stringify({ pro_estado: estado }),
    });
}

// Eliminar un producto.
export async function eliminarProducto(id) {
    return await solicitarAPI(`${API_URL}/${id}`, {
        method: "DELETE",
    });
}
