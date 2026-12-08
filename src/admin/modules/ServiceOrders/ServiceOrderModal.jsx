import { useEffect, useState } from "react";
import { X } from "react-bootstrap-icons";

const ESTADOS = {
  Pendiente: "Pendiente",
  En_proceso: "En proceso",
  Listo: "Listo",
  Cancelado: "Cancelado",
};

const ESTADOS_PAGO = {
  Pendiente: "Pendiente",
  Abonado: "Abonado",
  Pagado: "Pagado",
};

const ESTADOS_ENTREGA = {
  Pendiente: "Pendiente",
  Entrega_parcial: "Entrega parcial",
  Entregado: "Entregado",
};

const dinero = (valor) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

const fecha = (valor) => {
  if (!valor) return "—";

  const date = new Date(valor);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
};

const mostrar = (valor) => {
  if (valor === null || valor === undefined || valor === "") {
    return "—";
  }

  return valor;
};

function Badge({ children, color = "gris" }) {
  return <span className={`sor-badge sor-badge--${color}`}>{children}</span>;
}

function estadoColor(estado) {
  switch (estado) {
    case "Pendiente":
      return "ambar";
    case "En_proceso":
      return "azul";
    case "Listo":
      return "verde";
    case "Cancelado":
      return "rojo";
    default:
      return "gris";
  }
}

function estadoPagoColor(estado) {
  switch (estado) {
    case "Pagado":
      return "verde";
    case "Abonado":
      return "azul";
    default:
      return "ambar";
  }
}

function estadoEntregaColor(estado) {
  switch (estado) {
    case "Entregado":
      return "verde";
    case "Entrega_parcial":
      return "azul";
    default:
      return "ambar";
  }
}

export default function ServiceOrderModal({ id, onClose, api }) {
  const [orden, setOrden] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let activo = true;

    const cargarDetalle = async () => {
      try {
        setCargando(true);
        setError("");

        const resultado = await api(`/${id}`);

        if (activo) {
          setOrden(resultado);
        }
      } catch (err) {
        if (activo) {
          setError(err.message || "Ocurrió un error al consultar la orden.");
        }
      } finally {
        if (activo) {
          setCargando(false);
        }
      }
    };

    cargarDetalle();

    return () => {
      activo = false;
    };
  }, [id, api]);

  useEffect(() => {
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    const manejarEscape = (event) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", manejarEscape);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", manejarEscape);
    };
  }, [onClose]);

  const cerrarAlHacerClickFuera = (event) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  return (
    <div className="sor-modal" role="dialog" aria-modal="true" aria-labelledby="service-order-modal-title" onMouseDown={cerrarAlHacerClickFuera}>
      <div className="sor-modal__overlay" />

      <section className="sor-modal__dialog">
        <header className="sor-modal__header">
          <div>
            <h2 id="service-order-modal-title">{orden?.oser_consecutivo ? `Orden ${orden.oser_consecutivo}` : "Detalle de orden de servicio"}</h2>
            <p>Información general y detalles de la orden</p>
          </div>

          <button type="button" className="sor-icon-btn" onClick={onClose} aria-label="Cerrar">
            <X size={22} />
          </button>
        </header>

        <div className="sor-modal__body">
          {cargando && (
            <div className="text-center py-5">
              <div className="spinner-border" role="status" aria-label="Cargando" />
              <p className="mt-3 mb-0">Cargando información de la orden...</p>
            </div>
          )}

          {!cargando && error && (
            <div className="alert alert-danger" role="alert">
              {error}
            </div>
          )}

          {!cargando && orden && (
            <>
              <section className="mb-4">
                <h3 className="h6 fw-bold mb-3">Información general</h3>

                <div className="row g-3">
                  <div className="col-md-6">
                    <small className="text-muted d-block">Consecutivo</small>
                    <strong>{mostrar(orden.oser_consecutivo)}</strong>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Fecha de registro</small>
                    <strong>{fecha(orden.oser_fecha_registro)}</strong>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Estado de la orden</small>
                    <Badge color={estadoColor(orden.oser_estado)}>{ESTADOS[orden.oser_estado] || mostrar(orden.oser_estado)}</Badge>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Estado de pago</small>

                    {orden.oser_estado === "Cancelado" && orden.oser_estado_pago === "Pendiente" ? (
                      <span>—</span>
                    ) : (
                      <Badge color={estadoPagoColor(orden.oser_estado_pago)}>{ESTADOS_PAGO[orden.oser_estado_pago] || mostrar(orden.oser_estado_pago)}</Badge>
                    )}
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Estado de entrega</small>

                    {orden.oser_estado === "Cancelado" && orden.oser_estado_entrega === "Pendiente" ? (
                      <span>—</span>
                    ) : (
                      <Badge color={estadoEntregaColor(orden.oser_estado_entrega)}>{ESTADOS_ENTREGA[orden.oser_estado_entrega] || mostrar(orden.oser_estado_entrega)}</Badge>
                    )}
                  </div>
                </div>
              </section>

              <hr />

              <section className="mb-4">
                <h3 className="h6 fw-bold mb-3">Información del cliente</h3>

                <div className="row g-3">
                  <div className="col-md-6">
                    <small className="text-muted d-block">Cliente</small>
                    <strong>{mostrar(orden.cli_nombre)}</strong>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Tipo de cliente</small>
                    <span>{mostrar(orden.cli_tipo)}</span>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Documento</small>
                    <span>
                      {mostrar(orden.cli_tipo_documento)}
                      {mostrar(orden.cli_numero_documento)}
                    </span>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Teléfono</small>
                    <span>{mostrar(orden.cli_telefono)}</span>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Correo</small>
                    <span>{mostrar(orden.cli_correo)}</span>
                  </div>

                  <div className="col-md-6">
                    <small className="text-muted d-block">Ciudad</small>
                    <span>{mostrar(orden.cli_ciudad)}</span>
                  </div>

                  <div className="col-12">
                    <small className="text-muted d-block">Domicilio</small>
                    <span>{mostrar(orden.cli_domicilio)}</span>
                  </div>
                </div>
              </section>

              <hr />

              <section className="mb-4">
                <h3 className="h6 fw-bold mb-3">Servicio contratado</h3>

                <p className="mb-1">
                  <strong>{mostrar(orden.serv_nombre)}</strong>
                </p>

                {orden.serv_detalle && <p className="text-muted mb-1">{orden.serv_detalle}</p>}

                {orden.serv_dirigido_a && <small className="text-muted">Dirigido a: {orden.serv_dirigido_a}</small>}
              </section>

              <hr />

              <section className="mb-4">
                <h3 className="h6 fw-bold mb-3">Productos o piezas recibidas</h3>

                {Array.isArray(orden.items) && orden.items.length > 0 ? (
                  <div className="table-responsive">
                    <table className="table table-sm table-bordered align-middle">
                      <thead className="table-light">
                        <tr>
                          <th>Descripción</th>
                          <th className="text-center">Cantidad</th>
                          <th className="text-end">Valor unitario</th>
                          <th className="text-end">Subtotal</th>
                        </tr>
                      </thead>

                      <tbody>
                        {orden.items.map((item) => (
                          <tr key={item.deto_id_detalle_orden}>
                            <td>{item.deto_nombre_producto}</td>
                            <td className="text-center">{mostrar(item.deto_cantidad)}</td>
                            <td className="text-end">{item.deto_valor_unitario == null ? "—" : dinero(item.deto_valor_unitario)}</td>
                            <td className="text-end">{dinero(item.deto_subtotal)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-muted">Esta orden no tiene detalles registrados.</p>
                )}
              </section>

              <hr />

              <section className="mb-4">
                <h3 className="h6 fw-bold mb-3">Resumen económico</h3>

                <div className="row justify-content-end">
                  <div className="col-md-6">
                    <div className="d-flex justify-content-between mb-2">
                      <span>Subtotal</span>
                      <strong>{dinero(orden.oser_subtotal)}</strong>
                    </div>

                    <div className="d-flex justify-content-between mb-2">
                      <span>Descuento ({Number(orden.oser_descuento) || 0}%)</span>
                      <strong>{dinero(Math.round((Number(orden.oser_subtotal) * (Number(orden.oser_descuento) || 0)) / 100))}</strong>
                    </div>

                    <div className="d-flex justify-content-between mb-2">
                      <span>IVA</span>
                      <strong>{dinero(orden.oser_iva)}</strong>
                    </div>

                    <hr />

                    <div className="d-flex justify-content-between">
                      <strong>Total</strong>
                      <strong className="fs-5">{dinero(orden.oser_total)}</strong>
                    </div>
                  </div>
                </div>
              </section>

              {orden.oser_notas && (
                <>
                  <hr />
                  <section className="mb-4">
                    <h3 className="h6 fw-bold mb-2">Notas</h3>
                    <p className="mb-0 text-break">{orden.oser_notas}</p>
                  </section>
                </>
              )}

              {orden.oser_estado === "Cancelado" && orden.oser_motivo_cancelacion && (
                <>
                  <hr />
                  <section>
                    <h3 className="h6 fw-bold mb-2 text-danger">Motivo de cancelación</h3>
                    <p className="mb-0 text-break">{orden.oser_motivo_cancelacion}</p>
                  </section>
                </>
              )}
            </>
          )}
        </div>

        <footer className="sor-modal__footer">
          <button type="button" className="sor-btn sor-btn--outline" onClick={onClose}>
            Cerrar
          </button>
        </footer>
      </section>
    </div>
  );
}
