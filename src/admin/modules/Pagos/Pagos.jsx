import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import * as XLSX from "xlsx";

import { obtenerPagos, anularPago, obtenerHistorialPagos } from "./pagosService";

import PagosTable from "./PagosTable";
import PagosForm from "./PagosForm";
import PagosHistorial from "./PagosHistorial";

import { downloadPaymentsPdf } from "@/utils/PagosPdf";
import "./Pagos.css";

export default function Pagos({ modalNuevoAbierto, cerrarModalNuevo, onExportarExcel, onExportarPDF }) {
  const [pagos, setPagos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const [pedidoHistorial, setPedidoHistorial] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [cargandoHistorial, setCargandoHistorial] = useState(false);

  // Filtros y paginación
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [filtroTipo, setFiltroTipo] = useState("Todos");
  const [paginaActual, setPaginaActual] = useState(1);

  const pagosPorPagina = 10;

  // Consultar todos los pagos.
  const cargarPagos = useCallback(async () => {
    try {
      setCargando(true);
      setError("");

      const respuesta = await obtenerPagos();

      setPagos(Array.isArray(respuesta) ? respuesta : respuesta.pagos || []);
    } catch (err) {
      setError(err.message || "No fue posible consultar los pagos.");
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPagos();
  }, [cargarPagos]);

  // Obtener los tipos de pago disponibles para el filtro.
  const tiposPago = useMemo(() => {
    return [...new Set(pagos.map((pago) => pago.tpag_nombre).filter(Boolean))].sort((a, b) => a.localeCompare(b));
  }, [pagos]);

  // Aplicar búsqueda y filtros.
  const pagosFiltrados = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return pagos.filter((pago) => {
      const coincideBusqueda =
        String(pago.pag_id_pago || "").includes(texto) ||
        String(pago.pag_id_pedido || "").includes(texto) ||
        String(pago.cli_nombre || "")
          .toLowerCase()
          .includes(texto) ||
        String(pago.tpag_nombre || "")
          .toLowerCase()
          .includes(texto) ||
        String(pago.usu_nombre || "")
          .toLowerCase()
          .includes(texto);

      const coincideEstado = filtroEstado === "Todos" || (pago.pag_estado || "Vigente") === filtroEstado;

      const coincideTipo = filtroTipo === "Todos" || pago.tpag_nombre === filtroTipo;

      return coincideBusqueda && coincideEstado && coincideTipo;
    });
  }, [pagos, busqueda, filtroEstado, filtroTipo]);

  // Calcular paginación.
  const totalPaginas = Math.ceil(pagosFiltrados.length / pagosPorPagina);

  const indiceInicial = (paginaActual - 1) * pagosPorPagina;

  const pagosPaginados = pagosFiltrados.slice(indiceInicial, indiceInicial + pagosPorPagina);

  // Reiniciar página cuando cambian los filtros.
  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, filtroEstado, filtroTipo]);

  // Consultar historial de pagos de un pedido.
  const verHistorial = async (idPedido) => {
    try {
      setCargandoHistorial(true);
      setPedidoHistorial(idPedido);

      const respuesta = await obtenerHistorialPagos(idPedido);

      setHistorial(respuesta.pagos || []);
    } catch (err) {
      setPedidoHistorial(null);

      Swal.fire({
        icon: "error",
        title: "Error al consultar",
        text: err.message || "No fue posible consultar el historial.",
      });
    } finally {
      setCargandoHistorial(false);
    }
  };

  const cerrarHistorial = () => {
    setPedidoHistorial(null);
    setHistorial([]);
  };

  // Anular un pago conservando su registro.
  const confirmarAnulacion = async (pago) => {
    const resultado = await Swal.fire({
      title: "¿Anular este pago?",
      text: "El pago dejará de contar para el saldo del pedido, pero permanecerá en el historial.",
      input: "textarea",
      inputLabel: "Motivo de anulación",
      inputPlaceholder: "Escribe el motivo...",
      inputAttributes: {
        maxlength: 255,
      },
      showCancelButton: true,
      confirmButtonText: "Anular pago",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#b91c1c",
      inputValidator: (valor) => {
        if (!valor || !valor.trim()) {
          return "Debes indicar el motivo de la anulación.";
        }

        if (valor.trim().length > 255) {
          return "El motivo no puede superar los 255 caracteres.";
        }

        return null;
      },
    });

    if (!resultado.isConfirmed) return;

    try {
      await anularPago(pago.pag_id_pago, resultado.value.trim());

      await Swal.fire({
        icon: "success",
        title: "Pago anulado",
        text: "El pago fue anulado correctamente.",
        confirmButtonColor: "#00364A",
      });

      await cargarPagos();

      if (pedidoHistorial) {
        await verHistorial(pedidoHistorial);
      }
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "No fue posible anular",
        text: err.message || "Ocurrió un error al anular el pago.",
      });
    }
  };

  // Se ejecuta cuando se registra un nuevo pago.
  const manejarPagoCreado = async () => {
    cerrarModalNuevo?.();
    await cargarPagos();
  };

  // Exportar los resultados filtrados a Excel.
  const exportarExcel = () => {
    const datos = pagosFiltrados.map((pago) => ({
      "ID del pago": pago.pag_id_pago,
      "ID del pedido": pago.pag_id_pedido,
      Cliente: pago.cli_nombre,
      "Tipo de pago": pago.tpag_nombre,
      Fecha: pago.pag_fecha_pago,
      "Valor pagado": Number(pago.pag_monto),
      Estado: pago.pag_estado,
      Usuario: pago.usu_nombre,
      Notas: pago.pag_notas || "",
      "Motivo de anulación": pago.pag_motivo_anulacion || "",
      "Fecha de anulación": pago.pag_fecha_anulacion || "",
    }));

    const hoja = XLSX.utils.json_to_sheet(datos);
    const libro = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(libro, hoja, "Pagos");

    XLSX.writeFile(libro, "Pagos_FILUMCOAT.xlsx");
  };

  // Exportar los resultados filtrados a PDF.
  const exportarPDF = async () => {
    try {
      await downloadPaymentsPdf({
        pagos: pagosFiltrados,
      });
    } catch (error) {
      console.error("Error al exportar pagos a PDF:", error);

      Swal.fire({
        icon: "error",
        title: "Error al exportar",
        text: "No fue posible generar el archivo PDF.",
      });
    }
  };

  // Compartir funciones de exportación con AdminDashboard.
  useEffect(() => {
    onExportarExcel?.(() => exportarExcel);
    onExportarPDF?.(() => exportarPDF);
  }, [onExportarExcel, onExportarPDF, pagosFiltrados]);

  const cerrarFormulario = () => {
    cerrarModalNuevo?.();
  };

  return (
    <section className="payments">
      {error && (
        <div className="payments__error" role="alert">
          <span>{error}</span>

          <button type="button" onClick={cargarPagos} disabled={cargando}>
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && (
        <div className="payments__filters">
          <div className="payments__search">
            <i className="bi bi-search"></i>

            <input type="text" className="form-control" placeholder="Buscar pagos..." value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
          </div>

          <div className="payments__filter">
            <select className="form-select" value={filtroEstado} onChange={(e) => setFiltroEstado(e.target.value)}>
              <option value="Todos">Todos los estados</option>
              <option value="Vigente">Vigentes</option>
              <option value="Anulado">Anulados</option>
            </select>
          </div>

          <div className="payments__filter">
            <select className="form-select" value={filtroTipo} onChange={(e) => setFiltroTipo(e.target.value)}>
              <option value="Todos">Todos los tipos de pago</option>

              {tiposPago.map((tipo) => (
                <option key={tipo} value={tipo}>
                  {tipo}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {!cargando && !error && (
        <p className="payments__results">
          Mostrando <strong>{pagosFiltrados.length}</strong> de <strong>{pagos.length}</strong> pagos
        </p>
      )}

      {cargando ? (
        <div className="payments__loading">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p>Cargando pagos...</p>
        </div>
      ) : !error ? (
        <PagosTable pagos={pagosPaginados} hayPagosRegistrados={pagos.length > 0} onVerHistorial={verHistorial} onAnular={confirmarAnulacion} />
      ) : null}

      {totalPaginas > 0 && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mt-4">
          <span className="text-secondary small">
            Mostrando {indiceInicial + 1}–{Math.min(indiceInicial + pagosPaginados.length, pagosFiltrados.length)} de {pagosFiltrados.length} pagos
          </span>

          {totalPaginas > 1 && (
            <nav aria-label="Paginación de pagos">
              <ul className="pagination pagination-sm mb-0 align-items-center gap-1">
                <li className={`page-item ${paginaActual === 1 ? "disabled" : ""}`}>
                  <button
                    type="button"
                    className="page-link rounded-circle border-0"
                    onClick={() => setPaginaActual((actual) => actual - 1)}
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
                    onClick={() => setPaginaActual((actual) => actual + 1)}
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

      {modalNuevoAbierto && <PagosForm onCerrar={cerrarFormulario} onPagoCreado={manejarPagoCreado} />}

      {pedidoHistorial !== null && <PagosHistorial idPedido={pedidoHistorial} pagos={historial} cargando={cargandoHistorial} onCerrar={cerrarHistorial} />}
    </section>
  );
}
