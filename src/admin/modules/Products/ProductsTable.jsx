export default function ProductsTable({ productos, onEditar, onCambiarEstado, onEliminar }) {
  if (productos.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-box-seam fs-1 text-secondary"></i>

        <h3 className="h5 mt-3">No hay productos registrados</h3>

        <p className="text-secondary mb-0">Cuando registres productos, aparecerán en este listado.</p>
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
          {productos.map((producto) => (
            <tr key={producto.pro_id_producto}>
              <td>{producto.pro_id_producto}</td>

              <td className="fw-semibold">{producto.pro_nombre}</td>

              <td>{producto.cat_nombre || producto.pro_id_categoria}</td>

              <td>{producto.tpro_nombre || producto.pro_id_tipo}</td>

              <td className="text-truncate" style={{ maxWidth: "250px" }} title={producto.pro_detalle}>
                {producto.pro_detalle}
              </td>

              <td>
                <span className={`badge ${producto.pro_estado === "Activo" ? "text-bg-success" : producto.pro_estado === "Inactivo" ? "text-bg-warning" : "text-bg-danger"}`}>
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
                    className={`btn btn-sm ${producto.pro_estado === "Inactivo" ? "products__enable-button" : "products__disable-button"}`}
                    onClick={() => onCambiarEstado(producto)}
                    disabled={producto.pro_estado === "Descontinuado"}
                    title={
                      producto.pro_estado === "Descontinuado" ? "El producto está descontinuado" : producto.pro_estado === "Inactivo" ? "Activar producto" : "Desactivar producto"
                    }
                    aria-label={
                      producto.pro_estado === "Descontinuado"
                        ? `${producto.pro_nombre} está descontinuado`
                        : producto.pro_estado === "Inactivo"
                          ? `Activar ${producto.pro_nombre}`
                          : `Desactivar ${producto.pro_nombre}`
                    }
                  >
                    <i className={`bi ${producto.pro_estado === "Inactivo" ? "bi-toggle-on" : "bi-toggle-off"}`}></i>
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
          ))}
        </tbody>
      </table>
    </div>
  );
}
