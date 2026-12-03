const API_BASE_URL = "http://localhost:3000";

function obtenerRutaImagen(variante) {
  const primeraImagen = variante.imagenes?.[0];

  if (!primeraImagen?.imap_ruta_imagen) {
    return null;
  }

  const ruta = primeraImagen.imap_ruta_imagen;

  // Si ya es una URL completa, se utiliza directamente.
  if (ruta.startsWith("http://") || ruta.startsWith("https://")) {
    return ruta;
  }

  // Las rutas antiguas están dentro de uploads.
  if (ruta.startsWith("productos/")) {
    return `${API_BASE_URL}/uploads/${ruta}`;
  }

  // Las nuevas rutas ya incluyen uploads.
  if (ruta.startsWith("uploads/")) {
    return `${API_BASE_URL}/${ruta}`;
  }

  return `${API_BASE_URL}/uploads/${ruta}`;
}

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
            <th>Imagen</th>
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

            const imagen = obtenerRutaImagen(variante);

            return (
              <tr key={variante.varp_id_variante}>
                <td>{variante.varp_id_variante}</td>

                <td className="fw-semibold">{variante.pro_nombre}</td>

                <td>
                  {imagen ? (
                    <img
                      src={imagen}
                      alt={`Imagen de ${variante.varp_modelo}`}
                      width="55"
                      height="55"
                      style={{
                        objectFit: "cover",
                        borderRadius: "8px",
                        border: "1px solid #dee2e6",
                      }}
                      onError={(e) => {
                        e.currentTarget.style.display = "none";
                      }}
                    />
                  ) : (
                    <div className="d-flex align-items-center justify-content-center bg-light rounded" style={{ width: "55px", height: "55px" }} title="Sin imagen">
                      <i className="bi bi-image text-secondary fs-4"></i>
                    </div>
                  )}
                </td>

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
