
export default function ProductsTable({
  productos,
  onEditar,
  onCambiarEstado,
  onEliminar,
  hayProductosRegistrados,
}) {
  if (productos.length === 0) {
    return (
      <div className="text-center py-5">
        <i className={`bi ${hayProductosRegistrados ? "bi-search" : "bi-box-seam"} fs-1 text-secondary`}></i>

        <h3 className="h5 mt-3">
          {hayProductosRegistrados
            ? "No se encontraron productos"
            : "No hay productos registrados"}
        </h3>

        <p className="text-secondary mb-0">
          {hayProductosRegistrados
            ? "No hay productos que coincidan con tu búsqueda o los filtros seleccionados. Intenta modificarlos."
            : "Cuando registres productos, aparecerán en este listado."}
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
            <th>Nombre</th>
            <th>Categoría</th>
            <th>Tipo</th>
            <th>Detalle</th>
            <th>Estado</th>
            <th className="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          {productos.map((producto) => {
            const estaActivo = producto.pro_estado === "Activo";
            const estaInactivo = producto.pro_estado === "Inactivo";
            const descontinuado = producto.pro_estado === "Descontinuado";

            return (
              <tr key={producto.pro_id_producto}>
                <td>{producto.pro_id_producto}</td>

                <td className="fw-semibold">{producto.pro_nombre}</td>

                <td>{producto.cat_nombre || producto.pro_id_categoria}</td>

                <td>{producto.tpro_nombre || producto.pro_id_tipo}</td>

                <td
                  className="text-truncate"
                  style={{ maxWidth: "250px" }}
                  title={producto.pro_detalle}
                >
                  {producto.pro_detalle}
                </td>

                <td>
                  <span
                    className={`badge ${
                      estaActivo
                        ? "text-bg-success"
                        : estaInactivo
                          ? "text-bg-danger"
                          : "text-bg-secondary"
                    }`}
                  >
                    {producto.pro_estado}
                  </span>
                </td>

                <td className="text-center">
                  <div className="d-flex justify-content-center gap-2">
                    <button
                      type="button"
                      className="btn btn-sm products__edit-button"
                      onClick={() => onEditar(producto)}
                      title="Editar producto"
                      aria-label={`Editar ${producto.pro_nombre}`}
                    >
                      <i className="bi bi-pencil-square"></i>
                    </button>

                    <button
                      type="button"
                      className={`btn btn-sm ${
                        estaActivo
                          ? "products__enable-button"
                          : "products__disable-button"
                      }`}
                      onClick={() => onCambiarEstado(producto)}
                      disabled={descontinuado}
                      title={
                        descontinuado
                          ? "El producto está descontinuado"
                          : estaActivo
                            ? "Desactivar producto"
                            : "Activar producto"
                      }
                      aria-label={
                        descontinuado
                          ? `${producto.pro_nombre} está descontinuado`
                          : estaActivo
                            ? `Desactivar ${producto.pro_nombre}`
                            : `Activar ${producto.pro_nombre}`
                      }
                    >
                      <i
                        className={`bi ${
                          estaActivo ? "bi-toggle-on" : "bi-toggle-off"
                        }`}
                      ></i>
                    </button>

                    <button
                      type="button"
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => onEliminar(producto)}
                      title="Eliminar producto"
                      aria-label={`Eliminar ${producto.pro_nombre}`}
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
