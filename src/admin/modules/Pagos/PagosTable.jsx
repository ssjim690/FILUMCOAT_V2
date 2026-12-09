import { Eye, Ban, CreditCard, Calendar } from "react-bootstrap-icons";
import "./PagosTable.css";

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

  return fechaValida.toLocaleDateString("es-CO", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export default function PagosTable({ pagos = [], hayPagosRegistrados = false, onVerHistorial, onAnular }) {
  if (pagos.length === 0) {
    return (
      <div className="payments__empty">
        <i className="bi bi-credit-card fs-1"></i>

        <h3>{hayPagosRegistrados ? "No se encontraron pagos" : "No hay pagos registrados"}</h3>

        <p>{hayPagosRegistrados ? "Prueba modificando los términos de búsqueda o los filtros." : "Cuando registres un pago o abono, aparecerá en este listado."}</p>
      </div>
    );
  }

  return (
    <div className="table-responsive payments__table-container">
      <table className="table table-striped table-hover align-middle payments__table">
        <thead>
          <tr>
            <th>ID</th>
            <th>Pedido</th>
            <th>Cliente</th>
            <th>Tipo de pago</th>
            <th>Fecha</th>
            <th>Valor</th>
            <th>Estado</th>
            <th className="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          {pagos.map((pago) => {
            const anulado = pago.pag_estado === "Anulado";

            return (
              <tr key={pago.pag_id_pago}>
                <td>
                  <span className="payments__id">#{pago.pag_id_pago}</span>
                </td>

                <td className="text-nowrap">#{pago.pag_id_pedido}</td>

                <td className="fw-semibold">{pago.cli_nombre || "Sin cliente"}</td>

                <td>{pago.tpag_nombre || "Sin especificar"}</td>

                <td className="text-nowrap">
                  <span className="payments__date">
                    <Calendar size={14} />
                    {formatoFecha(pago.pag_fecha_pago)}
                  </span>
                </td>

                <td className="payments__amount">{formatoMoneda(pago.pag_monto)}</td>

                <td>
                  <span className={`badge ${anulado ? "text-bg-danger" : "text-bg-success"}`}>{pago.pag_estado || "Vigente"}</span>
                </td>

                <td className="text-center">
                  <div className="d-flex justify-content-center gap-2">
                    <button
                      type="button"
                      className="payments__action payments__action--history"
                      onClick={() => onVerHistorial(pago.pag_id_pedido)}
                      title="Ver historial del pedido"
                      aria-label={`Ver historial del pedido ${pago.pag_id_pedido}`}
                    >
                      <Eye size={16} />
                    </button>

                    {!anulado && (
                      <button
                        type="button"
                        className="payments__action payments__action--cancel"
                        onClick={() => onAnular(pago)}
                        title="Anular pago"
                        aria-label={`Anular pago ${pago.pag_id_pago}`}
                      >
                        <Ban size={16} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
