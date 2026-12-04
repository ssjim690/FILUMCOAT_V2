import { obtenerToken } from "../../auth/session";

const API_URL = "http://localhost:3000/api/service-orders";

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

export function obtenerOrdenesServicio() {
    return solicitarAPI(API_URL);
}

export function obtenerOrdenServicio(id) {
    return solicitarAPI(`${API_URL}/${id}`);
}
