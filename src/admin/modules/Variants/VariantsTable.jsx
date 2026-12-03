export default function VariantsTable({ variantes, onEditar, onCambiarEstado, onEliminar, hayVariantesRegistradas }) {
  if (variantes.length === 0) {
    return (
      <div className="text-center py-5">
        <i className={`bi ${hayVariantesRegistradas ? "bi-search" : "bi-box-seam"} fs-1 text-secondary`}></i>

        <h3 className="h5 mt-3">{hayVariantesRegistradas ? "No se encontraron variantes" : "No hay variantes registradas"}</h3>

        <p className="text-secondary mb-0">
          {hayVariantesRegistradas ? "Intenta modificar la búsqueda o los filtros." : "Cuando registres variantes, aparecerán en este listado."}
        </p>
      </div>
    );
  }

  return (
    <div className="table-responsive">
      <table className="table table-striped table-hover align-middle">
        <thead>
          <tr>
            <th>ID</th>
            <th>Producto</th>
            <th>Referencia</th>
            <th>Modelo</th>
            <th>Stock disponible</th>
            <th>Precio venta</th>
            <th>Estado</th>
            <th className="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          {variantes.map((variante) => {
            const estaActiva = variante.varp_estado === "Activo";

            const estaInactiva = variante.varp_estado === "Inactivo";

            const descontinuada = variante.varp_estado === "Descontiuado";

            return (
              <tr key={variante.varp_id_variante}>
                <td>{variante.varp_id_variante}</td>

                <td className="fw-semibold">{variante.pro_nombre}</td>

                <td>{variante.varp_referencia || "—"}</td>

                <td>{variante.varp_modelo}</td>

                <td>{variante.varp_stock_disponible}</td>

                <td>
                  {Number(variante.varp_precio_venta).toLocaleString("es-CO", {
                    style: "currency",
                    currency: "COP",
                    maximumFractionDigits: 0,
                  })}
                </td>

                <td>
                  <span className={`badge ${estaActiva ? "text-bg-success" : estaInactiva ? "text-bg-danger" : "text-bg-secondary"}`}>{variante.varp_estado}</span>
                </td>

                <td className="text-center">
                  <div className="d-flex justify-content-center gap-2">
                    <button
                      type="button"
                      className="btn btn-sm variants__edit-button"
                      onClick={() => onEditar(variante)}
                      title="Editar variante"
                      aria-label={`Editar ${variante.varp_modelo}`}
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>

                    <button
                      type="button"
                      className={`btn btn-sm ${estaActiva ? "variants__enable-button" : "variants__disable-button"}`}
                      onClick={() => onCambiarEstado(variante)}
                      disabled={descontinuada}
                      title={descontinuada ? "La variante está descontinuada" : estaActiva ? "Desactivar variante" : "Activar variante"}
                      aria-label={estaActiva ? `Desactivar ${variante.varp_modelo}` : `Activar ${variante.varp_modelo}`}
                    >
                      <i className={`bi ${estaActiva ? "bi-toggle-on" : "bi-toggle-off"}`}></i>
                    </button>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => onEliminar(variante)}
                      title="Eliminar variante"
                      aria-label={`Eliminar ${variante.varp_modelo}`}
                    >
                      <i className="bi bi-trash"></i>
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
