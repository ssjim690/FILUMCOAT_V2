
import { useCallback, useEffect, useState } from "react";
import {
  obtenerClientes,
  crearCliente,
} from "./clientsService";
import ClientsTable from "./ClientsTable";
import ClientsForm from "./ClientsForm";
import "./Clients.css";

export default function Clients({ modalNuevoAbierto, cerrarModalNuevo }) {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  

  const cargarClientes = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const datos = await obtenerClientes();
      setClientes(datos);
    } catch (error) {
      setError(error.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarClientes();
  }, [cargarClientes]);

async function guardarCliente(cliente) {
  try {
    setGuardando(true);
    setError("");
    setMensaje("");

    await crearCliente(cliente);
    await cargarClientes();

    cerrarModalNuevo();
    setMensaje("El cliente se registró correctamente.");
  } catch (error) {
    setError(error.message);
  } finally {
    setGuardando(false);
  }
}

return (
  <section className="clients">
    {mensaje && (
      <div className="alert alert-success alert-dismissible" role="status">
        {mensaje}
        <button
          type="button"
          className="btn-close"
          aria-label="Cerrar aviso"
          onClick={() => setMensaje("")}
        />
      </div>
    )}

    {error && (
      <div className="alert alert-danger" role="alert">
        {error}
        <button
          type="button"
          className="btn btn-outline-danger btn-sm ms-3"
          onClick={cargarClientes}
          disabled={cargando}
        >
          Reintentar
        </button>
      </div>
    )}

    {cargando ? (
      <div className="clients__message">
        <div className="spinner-border text-info" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
        <p>Cargando clientes...</p>
      </div>
    ) : !error ? (
      <ClientsTable clientes={clientes} />
    ) : null}

    {modalNuevoAbierto && (
      <ClientsForm
        onGuardar={guardarCliente}
        onCancelar={cerrarModalNuevo}
        guardando={guardando}
      />
    )}
  </section>
);
}
