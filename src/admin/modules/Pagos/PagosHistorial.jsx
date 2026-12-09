import { useState } from "react";
import { X, Calendar, Receipt, Eye } from "react-bootstrap-icons";
import "./PagosHistorial.css";

const API_BASE_URL = "http://localhost:3000";

const formatoMoneda = (valor) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

const formatoFecha = (fecha) => {
  if (!fecha) return "—";

  const fechaValida = new Date(fecha);

  if (Number.isNaN(fechaValida.getTime())) return "—";

  return fechaValida.toLocaleString("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// Construir la dirección de la imagen guardada en el servidor
const obtenerUrlComprobante = (ruta) => {
  if (!ruta) return "";

  const rutaLimpia = String(ruta).replace(/\\/g, "/").replace(/^\/+/, "");

  const rutaFinal = rutaLimpia.startsWith("uploads/") ? rutaLimpia.substring("uploads/".length) : rutaLimpia;

  return `${API_BASE_URL}/uploads/${rutaFinal
    .split("/")
    .map((parte) => encodeURIComponent(parte))
    .join("/")}`;
};

export default function PagosHistorial({ idPedido, pagos = [], cargando, onCerrar }) {
  const [comprobanteSeleccionado, setComprobanteSeleccionado] = useState(null);

  const totalVigente = pagos.filter((pago) => pago.pag_estado === "Vigente").reduce((total, pago) => total + Number(pago.pag_monto || 0), 0);

  const totalAnulado = pagos.filter((pago) => pago.pag_estado === "Anulado").reduce((total, pago) => total + Number(pago.pag_monto || 0), 0);

  return (
    <div className="payments-history-modal">
      <div className="payments-history__dialog">
        <div className="payments-history__content">
          <div className="payments-history__header">
            <div>
              <h3>Historial de pagos</h3>
              <p>Movimientos registrados para el pedido #{idPedido}</p>
            </div>

            <button type="button" className="payments-history__close" onClick={onCerrar} aria-label="Cerrar historial">
              <X size={22} />
            </button>
          </div>

          {cargando ? (
            <div className="payments-history__loading">Consultando historial...</div>
          ) : (
            <>
              <div className="payments-history__summary">
                <div>
                  <span>Pagos vigentes</span>
                  <strong>{formatoMoneda(totalVigente)}</strong>
                </div>

                <div>
                  <span>Pagos anulados</span>
                  <strong>{formatoMoneda(totalAnulado)}</strong>
                </div>
              </div>

              {pagos.length === 0 ? (
                <div className="payments-history__empty">
                  <Receipt size={35} />
                  <h4>Sin movimientos registrados</h4>
                  <p>Este pedido todavía no tiene pagos registrados.</p>
                </div>
              ) : (
                <div className="payments-history__list">
                  {pagos.map((pago) => {
                    const anulado = pago.pag_estado === "Anulado";

                    return (
                      <article className="payments-history__item" key={pago.pag_id_pago}>
                        <div className="payments-history__item-header">
                          <div>
                            <span className="payments-history__id">Pago #{pago.pag_id_pago}</span>

                            <span className={`payments-history__status ${anulado ? "payments-history__status--cancelled" : "payments-history__status--active"}`}>
                              {pago.pag_estado || "Vigente"}
                            </span>
                          </div>

                          <strong className="payments-history__amount">{formatoMoneda(pago.pag_monto)}</strong>
                        </div>

                        <div className="payments-history__details">
                          <span>
                            <Calendar size={14} />
                            {formatoFecha(pago.pag_fecha_pago)}
                          </span>

                          <span>Tipo: {pago.tpag_nombre || "No especificado"}</span>

                          <span>Registrado por: {pago.usu_nombre || "No disponible"}</span>
                        </div>

                        {pago.pag_comprobante && (
                          <div className="payments-history__observation">
                            <strong>Comprobante:</strong>

                            <button
                              type="button"
                              className="payments-history__receipt-button"
                              onClick={() =>
                                setComprobanteSeleccionado({
                                  url: obtenerUrlComprobante(pago.pag_comprobante),
                                  id: pago.pag_id_pago,
                                })
                              }
                            >
                              <Eye size={16} />
                              Ver comprobante
                            </button>
                          </div>
                        )}

                        {pago.pag_notas && (
                          <div className="payments-history__observation">
                            <strong>Observaciones:</strong>
                            <p>{pago.pag_notas}</p>
                          </div>
                        )}

                        {anulado && (
                          <div className="payments-history__reason">
                            <strong>Motivo de anulación:</strong>
                            <p>{pago.pag_motivo_anulacion || "No se registró un motivo."}</p>

                            {pago.pag_fecha_anulacion && <small>Anulado el: {formatoFecha(pago.pag_fecha_anulacion)}</small>}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              <div className="payments-history__footer">
                <button type="button" onClick={onCerrar} className="payments-history__button">
                  Cerrar
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Modal para visualizar el comprobante */}
      {comprobanteSeleccionado && (
        <div className="payments-receipt-modal" onClick={() => setComprobanteSeleccionado(null)}>
          <div className="payments-receipt-modal__content" role="dialog" aria-modal="true" aria-label="Visualización del comprobante" onClick={(e) => e.stopPropagation()}>
            <div className="payments-receipt-modal__header">
              <h4>Comprobante del pago #{comprobanteSeleccionado.id}</h4>

              <button type="button" onClick={() => setComprobanteSeleccionado(null)} aria-label="Cerrar comprobante">
                <X size={22} />
              </button>
            </div>

            <div className="payments-receipt-modal__body">
              <img src={comprobanteSeleccionado.url} alt={`Comprobante del pago ${comprobanteSeleccionado.id}`} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
