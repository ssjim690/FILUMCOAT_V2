import { useCallback, useEffect, useMemo, useState } from "react";
import { obtenerClientes, crearCliente, actualizarCliente, actualizarEstadoCliente } from "./clientsService";
import ClientsTable from "./ClientsTable";
import ClientsForm from "./ClientsForm";
import "./Clients.css";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import * as XLSX from "xlsx";
import { downloadClientsPdf } from "@/utils/ClientsPdf";

function mostrarToast(mensaje) {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon: "success",
    title: mensaje,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });
}

export default function Clients({ modalNuevoAbierto, cerrarModalNuevo, onExportarExcel, onExportarPDF }) {
  const [clientes, setClientes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const [clienteEditar, setClienteEditar] = useState(null);

  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [filtroTipo, setFiltroTipo] = useState("Todos");

  const [paginaActual, setPaginaActual] = useState(1);

  const clientesPorPagina = 10;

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

      if (clienteEditar) {
        await actualizarCliente(clienteEditar.cli_id_cliente, cliente);
      } else {
        await crearCliente(cliente);
      }

      await cargarClientes();

      if (clienteEditar) {
        setClienteEditar(null);
        mostrarToast("Los datos del cliente se actualizaron correctamente.");
      } else {
        cerrarModalNuevo();
        mostrarToast("El cliente se registró correctamente.");
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setGuardando(false);
    }
  }

  async function cambiarEstadoCliente(cliente) {
    const estaDeshabilitado = cliente.cli_estado === "Deshabilitado";

    const nuevoEstado = estaDeshabilitado ? "Activo" : "Deshabilitado";

    const accion = estaDeshabilitado ? "habilitar" : "deshabilitar";

    const resultado = await Swal.fire({
      title: `¿${estaDeshabilitado ? "Habilitar" : "Deshabilitar"} cliente?`,
      text: `¿Estás segura de que deseas ${accion} a ${cliente.cli_nombre}?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: `Sí, ${accion}`,
      cancelButtonText: "Cancelar",
      reverseButtons: true,
      buttonsStyling: false,
      customClass: {
        confirmButton: `btn ${estaDeshabilitado ? "btn-success" : "btn-danger"} px-3`,
        cancelButton: "btn btn-secondary px-3 me-2",
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      setError("");

      await actualizarEstadoCliente(cliente.cli_id_cliente, nuevoEstado);

      await cargarClientes();

      mostrarToast(estaDeshabilitado ? "El cliente se habilitó correctamente." : "El cliente se deshabilitó correctamente.");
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

  // Esta función revisa cada cliente y comprueba si cumple los tres criterios (estado: activo; tipo: empresa; busqueda: ferreteria)
  const clientesFiltrados = useMemo(() => {
    return clientes.filter((cliente) => {
      const texto = busqueda.toLowerCase();

      const coincideBusqueda =
        cliente.cli_nombre.toLowerCase().includes(texto) ||
        cliente.cli_numero_documento.includes(texto) ||
        cliente.cli_telefono.includes(texto) ||
        cliente.cli_correo.toLowerCase().includes(texto);

      const coincideEstado = filtroEstado === "Todos" || cliente.cli_estado === filtroEstado;

      const coincideTipo = filtroTipo === "Todos" || cliente.cli_tipo === filtroTipo;

      return coincideBusqueda && coincideEstado && coincideTipo;
    });
  }, [clientes, busqueda, filtroEstado, filtroTipo]);

  //   divide los resultados en grupos de 10 - paginancion
  const totalPaginas = Math.ceil(clientesFiltrados.length / clientesPorPagina);

  const indiceInicial = (paginaActual - 1) * clientesPorPagina;

  const clientesPaginados = clientesFiltrados.slice(indiceInicial, indiceInicial + clientesPorPagina);
  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, filtroEstado, filtroTipo]);

  //   Exportacion en pdf y excel
  // Exportación a Excel
  const exportarExcel = () => {
    const datos = clientesFiltrados.map((cliente) => ({
      ID: cliente.cli_id_cliente,
      Nombre: cliente.cli_nombre,
      Tipo: cliente.cli_tipo,
      "Tipo de documento": cliente.cli_tipo_documento,
      Documento: cliente.cli_numero_documento,
      Teléfono: cliente.cli_telefono,
      Correo: cliente.cli_correo,
      Domicilio: cliente.cli_domicilio || "No especificado",
      Ciudad: cliente.cli_ciudad || "No especificada",
      Estado: cliente.cli_estado,
    }));

    const hoja = XLSX.utils.json_to_sheet(datos);
    const libro = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(libro, hoja, "Clientes");

    XLSX.writeFile(libro, "Clientes_FILUMCOAT.xlsx");
  };

  useEffect(() => {
    onExportarExcel?.(() => exportarExcel);
  }, [onExportarExcel, clientesFiltrados]);
  useEffect(() => {
    onExportarPDF?.(() => exportarPDF);
  }, [onExportarPDF, clientesFiltrados]);

  // Exportacion a pdf
  const exportarPDF = async () => {
    try {
      await downloadClientsPdf({
        clientes: clientesFiltrados,
      });
    } catch (error) {
      console.error("Error al exportar clientes a PDF:", error);
      setError("No fue posible generar el archivo PDF.");
    }
  };

  return (
    <section className="clients">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
          <button type="button" className="btn btn-outline-danger btn-sm ms-3" onClick={cargarClientes} disabled={cargando}>
            Reintentar
          </button>
        </div>
      )}

      {/* Esto permite saber cuántos clientes coinciden con la búsqueda y los filtros. */}
      {!cargando && !error && (
        <div className="clients__filters">
          <div className="clients__search">
            <i className="bi bi-search"></i>
            <input type="text" className="form-control" placeholder="Buscar clientes..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>

          <div className="clients__filter">
            <select id="filtroEstado" className="form-select" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
              <option value="Todos">Todos los estados</option>
              <option value="Activo">Activos</option>
              <option value="Inactivo">Inactivos</option>
              <option value="Deshabilitado">Deshabilitados</option>
            </select>
          </div>

          <div className="clients__filter">
            <select id="filtroTipo" className="form-select" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
              <option value="Todos">Todos los tipos</option>
              <option value="Persona">Personas</option>
              <option value="Empresa">Empresas</option>
              <option value="Distribuidora">Distribuidoras</option>
            </select>
          </div>
        </div>
      )}

      {!cargando && !error && (
        <p className="clients__results">
          Mostrando <strong>{clientesFiltrados.length}</strong> de <strong>{clientes.length}</strong> clientes
        </p>
      )}

      {cargando ? (
        <div className="clients__message">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p>Cargando clientes...</p>
        </div>
      ) : !error ? (
        <ClientsTable clientes={clientesPaginados} onEditar={setClienteEditar} onCambiarEstado={cambiarEstadoCliente} />
      ) : null}

      {totalPaginas > 0 && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mt-4">
          <span className="text-secondary small">
            Mostrando {indiceInicial + 1}–{Math.min(indiceInicial + clientesPaginados.length, clientesFiltrados.length)} de {clientesFiltrados.length} clientes
          </span>

          {totalPaginas > 1 && (
            <nav aria-label="Paginación de clientes">
              <ul className="pagination pagination-sm mb-0 align-items-center gap-1">
                <li className={`page-item ${paginaActual === 1 ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link rounded-circle border-0"
                    onClick={() => setPaginaActual(paginaActual - 1)}
                    disabled={paginaActual === 1}
                    aria-label="Página anterior"
                  >
                    <i className="bi bi-chevron-left"></i>
                  </button>
                </li>

                {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((pagina) => (
                  <li key={pagina} className="page-item">
                    <button
                      type="button"
                      className="page-link rounded-circle border-0"
                      onClick={() => setPaginaActual(pagina)}
                      style={{
                        backgroundColor: paginaActual === pagina ? "#0E7490" : "transparent",
                        color: paginaActual === pagina ? "#FFFFFF" : "inherit",
                        width: "32px",
                        height: "32px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      aria-current={paginaActual === pagina ? "page" : undefined}
                    >
                      {pagina}
                    </button>
                  </li>
                ))}

                <li className={`page-item ${paginaActual === totalPaginas ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link rounded-circle border-0"
                    onClick={() => setPaginaActual(paginaActual + 1)}
                    disabled={paginaActual === totalPaginas}
                    aria-label="Página siguiente"
                  >
                    <i className="bi bi-chevron-right"></i>
                  </button>
                </li>
              </ul>
            </nav>
          )}
        </div>
      )}

      {(modalNuevoAbierto || clienteEditar) && (
        <ClientsForm onGuardar={guardarCliente} onCancelar={cerrarFormulario} guardando={guardando} clienteInicial={clienteEditar} modoEdicion={Boolean(clienteEditar)} />
      )}
    </section>
  );
}
