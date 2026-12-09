import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowClockwise, Inbox, Search, Eye, PencilSquare } from "react-bootstrap-icons";
import { obtenerToken } from "@/admin/auth/session";
import ServiceOrderModal from "./ServiceOrderModal";
import ServiceOrderFormModal from "./ServiceOrderFormModal";

import "./ServiceOrders.css";

const API_URL = "http://localhost:3000/api/ordenes";
const POR_PAGINA = 5;
const POLLING_MS = 30000;

const ESTADO_ORDEN = {
  Pendiente: { label: "Pendiente", clase: "gris" },
  En_proceso: { label: "En proceso", clase: "azul" },
  Listo: { label: "Listo", clase: "verde" },
  Cancelado: { label: "Cancelado", clase: "rojo" },
};

const ESTADO_PAGO = {
  Pendiente: { label: "Pendiente", clase: "gris" },
  Abonado: { label: "Abonado", clase: "ambar" },
  Pagado: { label: "Pagado", clase: "verde" },
};

const ESTADO_ENTREGA = {
  Pendiente: { label: "Pendiente", clase: "gris" },
  Entrega_parcial: { label: "Entrega parcial", clase: "ambar" },
  Entregado: { label: "Entregado", clase: "verde" },
};

const TABS = [
  { valor: "Todos", label: "Todos", coincide: () => true },
  { valor: "Pendiente", label: "Pendientes", coincide: (o) => o.oser_estado === "Pendiente" },
  { valor: "En_proceso", label: "En proceso", coincide: (o) => o.oser_estado === "En_proceso" },
  { valor: "Listo", label: "Listas", coincide: (o) => o.oser_estado === "Listo" },
  { valor: "Cancelado", label: "Canceladas", coincide: (o) => o.oser_estado === "Cancelado" },
];

const formatoMoneda = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const dinero = (valor) => {
  const numero = Number(valor || 0);
  if (!Number.isFinite(numero)) return formatoMoneda.format(0);
  return formatoMoneda.format(numero).replace(/\u00a0/g, "");
};

const fecha = (valor) => (valor ? new Date(valor).toLocaleString("es-CO", { dateStyle: "medium", timeStyle: "short" }) : "—");

async function api(ruta = "", opciones = {}) {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: {
      ...opciones.headers,
      Authorization: `Bearer ${obtenerToken()}`,
      ...(opciones.body ? { "Content-Type": "application/json" } : {}),
    },
  });

  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || datos.error || "No fue posible consultar las órdenes de servicio.");
  }

  return datos;
}

function Badge({ mapa, valor }) {
  const estado = mapa[valor];
  if (!estado) return <span className="sor-badge sor-badge--gris">—</span>;
  return <span className={`sor-badge sor-badge--${estado.clase}`}>{estado.label}</span>;
}

export default function ServiceOrders({ modalNuevoAbierto, cerrarModalNuevo }) {
  const [ordenes, setOrdenes] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [ordenSeleccionada, setOrdenSeleccionada] = useState(null);
  const [ordenEditando, setOrdenEditando] = useState(null);
  const cerrarModal = useCallback(() => {
    setOrdenSeleccionada(null);
  }, []);
  const cerrarModalEdicion = useCallback(() => {
    setOrdenEditando(null);
  }, []);

  const [error, setError] = useState("");
  const [tab, setTab] = useState("Todos");
  const [busqueda, setBusqueda] = useState("");
  const [pagina, setPagina] = useState(1);

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true);
    try {
      setOrdenes(await api());
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      if (!silencioso) setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
    const intervalo = setInterval(() => cargar(true), POLLING_MS);
    return () => clearInterval(intervalo);
  }, [cargar]);

  const conteos = useMemo(() => {
    const resultado = {};
    for (const item of TABS) {
      resultado[item.valor] = ordenes.filter(item.coincide).length;
    }
    return resultado;
  }, [ordenes]);

  const filtradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase();
    const coincideTab = TABS.find((item) => item.valor === tab)?.coincide ?? (() => true);

    return ordenes.filter((orden) => {
      if (!coincideTab(orden)) return false;
      if (!texto) return true;

      return (
        String(orden.oser_consecutivo || "")
          .toLowerCase()
          .includes(texto) ||
        String(orden.cli_nombre || "")
          .toLowerCase()
          .includes(texto) ||
        String(orden.cli_correo || "")
          .toLowerCase()
          .includes(texto) ||
        String(orden.serv_nombre || "")
          .toLowerCase()
          .includes(texto) ||
        String(orden.productos || "")
          .toLowerCase()
          .includes(texto)
      );
    });
  }, [ordenes, tab, busqueda]);

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA));
  const paginaActual = Math.min(pagina, totalPaginas);
  const visibles = filtradas.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA);

  return (
    <div className="sol-page sor-page">
      <section className="sor-stats" aria-label="Resumen de órdenes de servicio">
        <article className="sor-stat">
          <p className="sor-stat__label">Total</p>
          <p className="sor-stat__value">{ordenes.length}</p>
          <span className="sol-muted">Órdenes registradas</span>
        </article>
        <article className="sor-stat sor-stat--pending">
          <p className="sor-stat__label">Pendientes</p>
          <p className="sor-stat__value">{conteos.Pendiente || 0}</p>
          <span className="sol-muted">Esperando inicio</span>
        </article>
        <article className="sor-stat sor-stat--process">
          <p className="sor-stat__label">En proceso</p>
          <p className="sor-stat__value">{conteos.En_proceso || 0}</p>
          <span className="sol-muted">Servicio activo</span>
        </article>
        <article className="sor-stat sor-stat--ready">
          <p className="sor-stat__label">Listas</p>
          <p className="sor-stat__value">{conteos.Listo || 0}</p>
          <span className="sol-muted">Disponibles para entrega</span>
        </article>
      </section>

      <div className="sol-card">
        <div className="sol-toolbar">
          <div className="sol-tabs" role="tablist" aria-label="Filtrar órdenes por estado">
            {TABS.map((item) => (
              <button
                key={item.valor}
                type="button"
                role="tab"
                aria-selected={tab === item.valor}
                className={`sol-tab ${tab === item.valor ? "is-active" : ""}`}
                onClick={() => {
                  setTab(item.valor);
                  setPagina(1);
                }}
              >
                {item.label} <span className="sol-tab__count">{conteos[item.valor] || 0}</span>
              </button>
            ))}
          </div>

          <div className="d-flex align-items-center gap-2">
            <label className="sol-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value);
                  setPagina(1);
                }}
                placeholder="Buscar consecutivo, cliente o servicio..."
                aria-label="Buscar órdenes de servicio"
              />
            </label>
            <button type="button" className="sol-btn sol-btn--outline" onClick={() => cargar()} disabled={cargando} title="Actualizar" aria-label="Actualizar órdenes">
              <ArrowClockwise />
            </button>
          </div>
        </div>

        {error && <p className="sol-alert sol-alert--error">{error}</p>}

        <div className="sol-table-wrap">
          <table className="sol-table">
            <thead>
              <tr>
                <th>Consecutivo</th>
                <th>Cliente</th>
                <th>Servicio</th>
                <th>Registro</th>
                <th className="text-end">Total</th>
                <th>Estado</th>
                <th>Pago</th>
                <th>Entrega</th>
                <th className="text-center">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan="9" className="sol-empty">
                    Cargando órdenes de servicio...
                  </td>
                </tr>
              )}

              {!cargando && filtradas.length === 0 && (
                <tr>
                  <td colSpan="9" className="sol-empty">
                    <Inbox size={28} />
                    <p>{ordenes.length === 0 ? "Aún no hay órdenes de servicio registradas." : "Ninguna orden coincide con el filtro."}</p>
                  </td>
                </tr>
              )}

              {!cargando &&
                visibles.map((orden) => (
                  <tr key={orden.oser_id_orden_servicio}>
                    <td>
                      <strong>{orden.oser_consecutivo || `ORD-${orden.oser_id_orden_servicio}`}</strong>
                    </td>
                    <td>
                      <strong>{orden.cli_nombre || "—"}</strong>
                      {orden.cli_tipo && <span className="sol-muted d-block">{orden.cli_tipo}</span>}
                    </td>
                    <td>{orden.serv_nombre || "—"}</td>
                    <td>{fecha(orden.oser_fecha_registro)}</td>
                    <td className="text-end">
                      <strong>{dinero(orden.oser_total)}</strong>
                    </td>
                    <td>
                      <Badge mapa={ESTADO_ORDEN} valor={orden.oser_estado} />
                    </td>
                    <td>
                      {orden.oser_estado === "Cancelado" && orden.oser_estado_pago === "Pendiente" ? (
                        <span className="sor-badge sor-badge--gris">—</span>
                      ) : (
                        <Badge mapa={ESTADO_PAGO} valor={orden.oser_estado_pago} />
                      )}
                    </td>
                    <td>
                      {orden.oser_estado === "Cancelado" && orden.oser_estado_entrega === "Pendiente" ? (
                        <span className="sor-badge sor-badge--gris">—</span>
                      ) : (
                        <Badge mapa={ESTADO_ENTREGA} valor={orden.oser_estado_entrega} />
                      )}
                    </td>
                    <td className="text-center">
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          onClick={() => setOrdenSeleccionada(orden.oser_id_orden_servicio)}
                          title="Ver detalle"
                          aria-label={`Ver detalle de ${orden.oser_consecutivo}`}
                        >
                          <Eye />
                        </button>

                        {(orden.oser_estado === "Pendiente" || orden.oser_estado === "En_proceso") && (
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-secondary"
                            onClick={() => {
                              setOrdenSeleccionada(null);
                              setOrdenEditando(orden.oser_id_orden_servicio);
                            }}
                            title="Editar orden"
                            aria-label={`Editar ${orden.oser_consecutivo}`}
                          >
                            <PencilSquare />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {filtradas.length > POR_PAGINA && (
          <nav className="sol-pager" aria-label="Paginación de órdenes de servicio">
            <span className="sol-muted">
              Página {paginaActual} de {totalPaginas} · {filtradas.length} órdenes
            </span>
            <div>
              <button type="button" className="sol-btn sol-btn--sm sol-btn--outline" onClick={() => setPagina(paginaActual - 1)} disabled={paginaActual === 1}>
                Anterior
              </button>
              <button type="button" className="sol-btn sol-btn--sm sol-btn--outline" onClick={() => setPagina(paginaActual + 1)} disabled={paginaActual === totalPaginas}>
                Siguiente
              </button>
            </div>
          </nav>
        )}
      </div>
      {ordenSeleccionada !== null && <ServiceOrderModal id={ordenSeleccionada} api={api} onClose={cerrarModal} />}
      {modalNuevoAbierto && <ServiceOrderFormModal api={api} onClose={cerrarModalNuevo} onCreated={cargar} />}
      {ordenEditando !== null && <ServiceOrderFormModal api={api} ordenId={ordenEditando} onClose={cerrarModalEdicion} onUpdated={cargar} />}
    </div>
  );
}
