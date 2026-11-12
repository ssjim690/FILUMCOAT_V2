export default function ClientsTable({ clientes, onEditar, onCambiarEstado }) {
  if (clientes.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-people fs-1 text-secondary"></i>
        <h3 className="h5 mt-3">No hay clientes registrados</h3>
        <p className="text-secondary mb-0">Cuando registres clientes, aparecerán en este listado.</p>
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
            <th>Tipo</th>
            <th>Documento</th>
            <th>Teléfono</th>
            <th>Correo</th>
            <th>Ciudad</th>
            <th>Estado</th>
            <th className="text-center">Acciones</th>
          </tr>
        </thead>

        <tbody>
          {clientes.map((cliente) => (
            <tr key={cliente.cli_id_cliente}>
              <td>{cliente.cli_id_cliente}</td>
              <td className="fw-semibold">{cliente.cli_nombre}</td>
              <td>{cliente.cli_tipo}</td>
              <td className="text-nowrap" title={`Tipo de documento: ${cliente.cli_tipo_documento}`}>
                {cliente.cli_numero_documento}
              </td>
              <td>{cliente.cli_telefono}</td>
              <td>{cliente.cli_correo}</td>
              <td>{cliente.cli_ciudad || "No especificada"}</td>
              <td>
                <span className={`badge ${cliente.cli_estado === "Activo" ? "text-bg-success" : cliente.cli_estado === "Inactivo" ? "text-bg-warning" : "text-bg-danger"}`}>
                  {cliente.cli_estado}
                </span>
              </td>
              <td className="text-center">
                <div className="d-flex justify-content-center gap-2">
                  <button
                    type="button"
                    className="btn btn-sm clients__edit-button"
                    onClick={() => onEditar(cliente)}
                    title="Editar cliente"
                    aria-label={`Editar ${cliente.cli_nombre}`}
                  >
                    <i className="bi bi-pencil-square"></i>
                  </button>

                  <button
                    type="button"
                    className={`btn btn-sm ${cliente.cli_estado === "Deshabilitado" ? "clients__enable-button" : "clients__disable-button"}`}
                    onClick={() => onCambiarEstado(cliente)}
                    title={cliente.cli_estado === "Deshabilitado" ? "Habilitar cliente" : "Deshabilitar cliente"}
                    aria-label={cliente.cli_estado === "Deshabilitado" ? `Habilitar ${cliente.cli_nombre}` : `Deshabilitar ${cliente.cli_nombre}`}
                  >
                    <i className={`bi ${cliente.cli_estado === "Deshabilitado" ? "bi-person-check" : "bi-person-slash"}`}></i>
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
