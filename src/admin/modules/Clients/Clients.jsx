
import { useCallback, useEffect, useState } from "react";
import { obtenerClientes, crearCliente, actualizarCliente, actualizarEstadoCliente } from "./clientsService";
import ClientsTable from "./ClientsTable";
import ClientsForm from "./ClientsForm";
import "./Clients.css";


export default function Clients({ modalNuevoAbierto, cerrarModalNuevo }) {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");
  

  const [clienteEditar, setClienteEditar] = useState(null);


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

    if (clienteEditar) {
      await actualizarCliente(
        clienteEditar.cli_id_cliente,
        cliente
      );
    } else {
      await crearCliente(cliente);
    }

    await cargarClientes();

    if (clienteEditar) {
      setClienteEditar(null);
      setMensaje("Los datos del cliente se actualizaron correctamente.");
    } else {
      cerrarModalNuevo();
      setMensaje("El cliente se registró correctamente.");
    }
  } catch (error) {
    setError(error.message);
  } finally {
    setGuardando(false);
  }
}

async function cambiarEstadoCliente(cliente) {
  const estaDeshabilitado = cliente.cli_estado === "Deshabilitado";

  const nuevoEstado = estaDeshabilitado
    ? "Activo"
    : "Deshabilitado";

  const accion = estaDeshabilitado ? "habilitar" : "deshabilitar";

  const confirmar = window.confirm(
    `¿Estás segura de que deseas ${accion} a ${cliente.cli_nombre}?`
  );

  if (!confirmar) return;

  try {
    setError("");
    setMensaje("");

    await actualizarEstadoCliente(
      cliente.cli_id_cliente,
      nuevoEstado
    );

    await cargarClientes();

    setMensaje(
      estaDeshabilitado
        ? "El cliente se habilitó correctamente."
        : "El cliente se deshabilitó correctamente."
    );
  } catch (error) {
    setError(error.message);
  }
}

function cerrarFormulario() {
  if (clienteEditar) {
    setClienteEditar(null);
  } else {
    cerrarModalNuevo();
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
      <ClientsTable
      clientes={clientes}
      onEditar={setClienteEditar}
      onCambiarEstado={cambiarEstadoCliente} />
    ) : null}

    {(modalNuevoAbierto || clienteEditar) && (
  <ClientsForm
    onGuardar={guardarCliente}
    onCancelar={cerrarFormulario}
    guardando={guardando}
    clienteInicial={clienteEditar}
    modoEdicion={Boolean(clienteEditar)}
  />
)}
  </section>
);
}
