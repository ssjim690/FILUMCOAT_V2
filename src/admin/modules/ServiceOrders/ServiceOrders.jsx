import { useCallback, useEffect, useMemo, useState } from "react";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import { obtenerOrdenesServicio, obtenerOrdenServicio } from "./serviceOrdersService";
import ServiceOrdersTable from "./ServiceOrdersTable";
import "./ServiceOrders.css";

function mostrarToast(mensaje, icon = "success") {
  Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title: mensaje,
    showConfirmButton: false,
    timer: 3000,
    timerProgressBar: true,
  });
}

function textoSeguro(valor, defecto = "Sin información") {
  const texto = String(valor ?? "").trim();
  return texto || defecto;
}

export default function ServiceOrders({ modalNuevoAbierto, cerrarModalNuevo }) {
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("Todos");
  const [paginaActual, setPaginaActual] = useState(1);
  const ordenesPorPagina = 10;

  const cargarOrdenes = useCallback(async () => {
    try {
      setCargando(true);
      setError("");
      const datos = await obtenerOrdenesServicio();
      setOrdenes(Array.isArray(datos) ? datos : []);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarOrdenes();
  }, [cargarOrdenes]);

  useEffect(() => {
    if (modalNuevoAbierto) {
      cerrarModalNuevo?.();
      mostrarToast("La creación de órdenes estará disponible en la próxima fase.", "info");
    }
  }, [modalNuevoAbierto, cerrarModalNuevo]);

  const estadosDisponibles = useMemo(() => {
    return ["Pendiente", "En Proceso", "Finalizada", "Cancelada"];
  }, []);

  const ordenesFiltradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();

    return ordenes.filter((orden) => {
      const coincideBusqueda =
        !texto ||
        [orden.oser_consecutivo, orden.cli_nombre, orden.serv_nombre, orden.oser_estado].some((valor) =>
          String(valor ?? "")
            .toLowerCase()
            .includes(texto),
        );

      const coincideEstado = filtroEstado === "Todos" || String(orden.oser_estado ?? "") === filtroEstado;

      return coincideBusqueda && coincideEstado;
    });
  }, [ordenes, busqueda, filtroEstado]);

  const totalPaginas = Math.ceil(ordenesFiltradas.length / ordenesPorPagina);
  const indiceInicial = (paginaActual - 1) * ordenesPorPagina;
  const ordenesPaginadas = ordenesFiltradas.slice(indiceInicial, indiceInicial + ordenesPorPagina);

  useEffect(() => {
    setPaginaActual(1);
  }, [busqueda, filtroEstado]);

  useEffect(() => {
    if (paginaActual > totalPaginas && totalPaginas > 0) {
      setPaginaActual(totalPaginas);
    }
  }, [paginaActual, totalPaginas]);

  async function consultarOrden(orden) {
    try {
      const detalle = await obtenerOrdenServicio(orden.oser_id_orden_servicio);
      const detalles = Array.isArray(detalle.detalles) ? detalle.detalles : [];
      const detallesHtml = detalles.length
        ? detalles
            .map(
              (item, indice) => `
            <tr>
              <td>${indice + 1}</td>
              <td>${textoSeguro(item.deto_nombre_producto).replace(/[<>]/g, "")}</td>
              <td>${item.deto_cantidad ?? "—"}</td>
              <td>${item.deto_valor_unitario ?? "—"}</td>
              <td>${item.deto_subtotal ?? "0.00"}</td>
            </tr>`,
            )
            .join("")
        : '<tr><td colspan="5">Sin detalles registrados</td></tr>';

      const fecha = detalle.oser_fecha_registro ? new Date(detalle.oser_fecha_registro).toLocaleString("es-CO") : "Sin fecha";

      await Swal.fire({
        title: textoSeguro(detalle.oser_consecutivo, `Orden #${detalle.oser_id_orden_servicio}`),
        width: 760,
        html: `
          <div class="text-start">
            <div class="row g-2 mb-3">
              <div class="col-md-6"><strong>Cliente:</strong> ${textoSeguro(detalle.cli_nombre)}</div>
              <div class="col-md-6"><strong>Servicio:</strong> ${textoSeguro(detalle.serv_nombre)}</div>
              <div class="col-md-6"><strong>Fecha:</strong> ${fecha}</div>
              <div class="col-md-6"><strong>Estado:</strong> ${textoSeguro(detalle.oser_estado, "Sin estado")}</div>
              <div class="col-md-6"><strong>Subtotal:</strong> ${detalle.oser_subtotal ?? "0.00"}</div>
              <div class="col-md-6"><strong>IVA:</strong> ${detalle.oser_iva ?? "0.00"}</div>
              <div class="col-md-6"><strong>Descuento:</strong> ${detalle.oser_descuento ?? 0}%</div>
              <div class="col-md-6"><strong>Total:</strong> ${detalle.oser_total ?? "0.00"}</div>
              <div class="col-12"><strong>Notas:</strong> ${textoSeguro(detalle.oser_notas, "Sin notas")}</div>
            </div>
            <div class="table-responsive">
              <table class="table table-sm align-middle">
                <thead><tr><th>#</th><th>Pieza</th><th>Cantidad</th><th>Valor unitario</th><th>Subtotal</th></tr></thead>
                <tbody>${detallesHtml}</tbody>
              </table>
            </div>
          </div>`,
        confirmButtonText: "Cerrar",
        buttonsStyling: false,
        customClass: { confirmButton: "btn btn-primary px-3" },
      });
    } catch (err) {
      mostrarToast(err.message, "error");
    }
  }

  function editarOrden(orden) {
    mostrarToast(`La edición de ${orden.oser_consecutivo || `la orden ${orden.oser_id_orden_servicio}`} estará disponible en la próxima fase.`, "info");
  }

  return (
    <section className="service-orders">
      {error && (
        <div className="alert alert-danger" role="alert">
          {error}
          <button type="button" className="btn btn-outline-danger btn-sm ms-3" onClick={cargarOrdenes} disabled={cargando}>
            Reintentar
          </button>
        </div>
      )}

      {!cargando && !error && (
        <>
          <div className="service-orders__filters">
            <div className="service-orders__search">
              <i className="bi bi-search"></i>
              <input type="text" className="form-control" placeholder="Buscar órdenes..." value={busqueda} onChange={(event) => setBusqueda(event.target.value)} />
            </div>

            <div className="service-orders__filter">
              <select className="form-select" value={filtroEstado} onChange={(event) => setFiltroEstado(event.target.value)} aria-label="Filtrar por estado">
                <option value="Todos">Todos los estados</option>
                {estadosDisponibles.map((estado) => (
                  <option key={estado} value={estado}>
                    {estado}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="service-orders__results">
            Mostrando <strong>{ordenesFiltradas.length}</strong> de <strong>{ordenes.length}</strong> órdenes
          </p>
        </>
      )}

      {cargando ? (
        <div className="service-orders__message">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
          <p>Cargando órdenes de servicio...</p>
        </div>
      ) : !error ? (
        <ServiceOrdersTable ordenes={ordenesPaginadas} onConsultar={consultarOrden} onEditar={editarOrden} />
      ) : null}

      {totalPaginas > 0 && (
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mt-4">
          <span className="text-secondary small">
            Mostrando {indiceInicial + 1}–{Math.min(indiceInicial + ordenesPaginadas.length, ordenesFiltradas.length)} de {ordenesFiltradas.length} órdenes
          </span>

          {totalPaginas > 1 && (
            <nav aria-label="Paginación de órdenes de servicio">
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
                {Array.from({ length: totalPaginas }, (_, indice) => indice + 1).map((pagina) => (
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
    </section>
  );
}
