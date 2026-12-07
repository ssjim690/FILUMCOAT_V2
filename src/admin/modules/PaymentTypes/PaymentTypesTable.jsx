export default function PaymentTypesTable({ tiposPago, onEditar, onCambiarEstado }) {
  if (tiposPago.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-credit-card fs-1 text-secondary"></i>

        <h3 className="h5 mt-3">No hay tipos de pago registrados</h3>

        <p className="text-secondary mb-0">Cuando registres tipos de pago, aparecerán en este listado.</p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-striped table-hover align-middle">
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre</th>
            <th>Estado</th>
            <th className="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          {tiposPago.map((tipoPago) => {
            const estaDeshabilitado = tipoPago.tpag_estado === "Deshabilitado";

            return (
              <tr key={tipoPago.tpag_id_tipo_pago}>
                <td>{tipoPago.tpag_id_tipo_pago}</td>

                <td className="fw-semibold">{tipoPago.tpag_nombre}</td>

                <td>
                  <span className={`badge ${tipoPago.tpag_estado === "Activo" ? "text-bg-success" : tipoPago.tpag_estado === "Inactivo" ? "text-bg-warning" : "text-bg-danger"}`}>
                    {tipoPago.tpag_estado}
                  </span>
                </td>

                <td className="text-center">
                  <div className="d-flex justify-content-center gap-2">
                    {/* EDITAR */}
                    <button
                      type="button"
                      className="btn btn-sm payment-types__edit-button"
                      onClick={() => onEditar(tipoPago)}
                      title="Editar tipo de pago"
                      aria-label={`Editar ${tipoPago.tpag_nombre}`}
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>

                    {/* HABILITAR / DESHABILITAR */}
                    <button
                      type="button"
                      className={`btn btn-sm ${estaDeshabilitado ? "payment-types__enable-button" : "payment-types__disable-button"}`}
                      onClick={() => onCambiarEstado(tipoPago)}
                      title={estaDeshabilitado ? "Habilitar tipo de pago" : "Deshabilitar tipo de pago"}
                      aria-label={estaDeshabilitado ? `Habilitar ${tipoPago.tpag_nombre}` : `Deshabilitar ${tipoPago.tpag_nombre}`}
                    >
                      <i className={`bi ${estaDeshabilitado ? "bi-check-circle" : "bi-slash-circle"}`}></i>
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
