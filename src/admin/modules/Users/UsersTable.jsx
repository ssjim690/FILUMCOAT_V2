function UsersTable({ usuarios = [], cargando = false, onEditar, onCambiarEstado, paginaActual = 1, totalPaginas = 1, totalUsuarios = 0, onCambiarPagina }) {
  if (cargando) {
    return (
      <div className="text-center py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Cargando...</span>
        </div>
        <p className="text-secondary mt-2">Cargando usuarios...</p>
      </div>
    );
  }

  if (usuarios.length === 0) {
    return (
      <div className="text-center py-5">
        <i className="bi bi-people fs-1 text-secondary"></i>
        <h6 className="mt-3 fw-semibold">No hay usuarios registrados</h6>
        <p className="text-secondary mb-0">Los usuarios que registres aparecerán aquí.</p>
      </div>
    );
  }

  const indiceInicial = (paginaActual - 1) * 10 + 1;
  const indiceFinal = Math.min(paginaActual * 10, totalUsuarios);

  return (
    <>
      <div className="table-responsive">
        <table className="table table-hover align-middle">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Nombre</th>
              <th>Usuario</th>
              <th>Correo</th>
              <th>Rol</th>
              <th>Estado</th>
              <th className="text-center">Acciones</th>
            </tr>
          </thead>

          <tbody>
            {usuarios.map((usuario) => (
              <tr key={usuario.usu_id_usuario}>
                <td>{usuario.usu_id_usuario}</td>

                <td className="fw-semibold">{usuario.usu_nombre}</td>

                <td>{usuario.usu_usuario}</td>

                <td>{usuario.usu_correo}</td>

                <td>
                  <span className="badge bg-info-subtle text-info-emphasis">{usuario.rol_nombre}</span>
                </td>

                <td>
                  <span
                    className={`badge ${
                      usuario.usu_estado === "Activo"
                        ? "bg-success-subtle text-success-emphasis"
                        : usuario.usu_estado === "Inactivo"
                          ? "bg-warning-subtle text-warning-emphasis"
                          : "bg-danger-subtle text-danger-emphasis"
                    }`}
                  >
                    {usuario.usu_estado}
                  </span>
                </td>

                <td>
                  <div className="d-flex justify-content-center gap-2">
                    <button type="button" className="btn btn-sm btn-outline-primary" title="Editar usuario" onClick={() => onEditar(usuario)}>
                      <i className="bi bi-pencil-square"></i>
                    </button>

                    {usuario.usu_estado === "Activo" ? (
                      <button type="button" className="btn btn-sm btn-outline-danger" title="Deshabilitar usuario" onClick={() => onCambiarEstado(usuario)}>
                        <i className="bi bi-person-x"></i>
                      </button>
                    ) : (
                      <button type="button" className="btn btn-sm btn-outline-success" title="Activar usuario" onClick={() => onCambiarEstado(usuario)}>
                        <i className="bi bi-person-check"></i>
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Paginación */}
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-center gap-3 mt-3">
        <small className="text-secondary">
          Mostrando {indiceInicial} - {indiceFinal} de {totalUsuarios} usuarios
        </small>

        <nav aria-label="Paginación de usuarios">
          <ul className="pagination pagination-sm mb-0">
            <li className={`page-item ${paginaActual === 1 ? "disabled" : ""}`}>
              <button type="button" className="page-link" onClick={() => onCambiarPagina(paginaActual - 1)} disabled={paginaActual === 1}>
                Anterior
              </button>
            </li>

            {Array.from({ length: totalPaginas }, (_, indice) => indice + 1).map((pagina) => (
              <li key={pagina} className={`page-item ${paginaActual === pagina ? "active" : ""}`}>
                <button type="button" className="page-link" onClick={() => onCambiarPagina(pagina)}>
                  {pagina}
                </button>
              </li>
            ))}

            <li className={`page-item ${paginaActual === totalPaginas ? "disabled" : ""}`}>
              <button type="button" className="page-link" onClick={() => onCambiarPagina(paginaActual + 1)} disabled={paginaActual === totalPaginas}>
                Siguiente
              </button>
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}

export default UsersTable;
