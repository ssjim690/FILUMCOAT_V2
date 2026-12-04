function normalizarTexto(valor) {
  return String(valor ?? "").trim();
}

function claseEstado(estado) {
  const valor = normalizarTexto(estado);
  if (valor === "Pendiente") return "text-bg-warning";
  if (valor === "En_proceso") return "text-bg-info";
  if (valor === "Listo") return "text-bg-success";
  if (valor === "Cancelado") return "text-bg-danger";
  return "text-bg-secondary";
}

function nombreEstado(estado) {
  const valor = normalizarTexto(estado);
  if (!valor) return "Sin estado";
  if (!["Pendiente", "En_proceso", "Listo", "Cancelado"].includes(valor)) {
    return "Sin estado";
  }
  return valor.replaceAll("_", " ");
}

function formatearFecha(fecha) {
  try {
    return fecha ? new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(fecha)) : "Sin fecha";
  } catch {
    return "Fecha inválida";
  }
}

export default function ServiceOrdersTable({ ordenes, onConsultar, onEditar }) {
  if (ordenes.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-calendar3 fs-1 text-secondary"></i>
        <h3 className="h5 mt-3">No hay órdenes de servicio</h3>
        <p className="text-secondary mb-0">Cuando registres órdenes, aparecerán en este listado.</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-striped table-hover align-middle">
        <thead>
          <tr>
            <th>Consecutivo</th>
            <th>Cliente</th>
            <th>Servicio</th>
            <th>Fecha</th>
            <th>Estado</th>
            <th className="text-end">Total</th>
            <th className="text-center">Acciones</th>
          </tr>
        </thead>
        <tbody>
          {ordenes.map((orden) => {
            const id = orden.oser_id_orden_servicio;
            const total = Number(orden.oser_total);
            const fecha = orden.oser_fecha_registro
              ? new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short" }).format(new Date(orden.oser_fecha_registro))
              : "Sin fecha";

            return (
              <tr key={id}>
                <td className="fw-semibold text-nowrap">{normalizarTexto(orden.oser_consecutivo) || `#${id}`}</td>
                <td>{normalizarTexto(orden.cli_nombre) || "Sin cliente"}</td>
                <td>{normalizarTexto(orden.serv_nombre) || "Sin servicio"}</td>
                <td className="text-nowrap">{fecha}</td>
                <td>
                  <span className={`badge ${claseEstado(orden.oser_estado)}`}>{nombreEstado(orden.oser_estado)}</span>
                </td>
                <td className="text-end text-nowrap">
                  {Number.isFinite(total) ? new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 2 }).format(total) : "Sin total"}
                </td>
                <td className="text-center">
                  <div className="d-flex justify-content-center gap-2">
                    <button
                      type="button"
                      className="btn btn-sm service-orders__view-button"
                      onClick={() => onConsultar(orden)}
                      title="Consultar orden"
                      aria-label={`Consultar ${orden.oser_consecutivo || `orden ${id}`}`}
                    >
                      <i className="bi bi-eye"></i>
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm service-orders__edit-button"
                      onClick={() => onEditar(orden)}
                      title="Editar orden"
                      aria-label={`Editar ${orden.oser_consecutivo || `orden ${id}`}`}
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>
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
