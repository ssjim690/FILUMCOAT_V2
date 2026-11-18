import { useEffect, useState } from "react";
import "./UsersForm.css";

const formularioInicial = {
  usu_nombre: "",
  usu_usuario: "",
  usu_correo: "",
  usu_id_rol: "",
  usu_password: "",
  permisos: [],
};

function UsersForm({ usuarioInicial, roles = [], permisos = [], onGuardar, onCancelar, guardando = false }) {
  const modoEdicion = Boolean(usuarioInicial);

const [formulario, setFormulario] = useState(formularioInicial);

const esSuperadministrador = Number(formulario.usu_id_rol) === 1;

  useEffect(() => {
    if (usuarioInicial) {
      setFormulario({
        usu_nombre: usuarioInicial.usu_nombre || "",
        usu_usuario: usuarioInicial.usu_usuario || "",
        usu_correo: usuarioInicial.usu_correo || "",
        usu_id_rol: usuarioInicial.usu_id_rol || "",
        usu_password: "",
        permisos: Array.isArray(usuarioInicial.permisosExtra)
          ? usuarioInicial.permisosExtra.map((permiso) => Number(typeof permiso === "object" ? permiso.per_id_permiso : permiso))
          : [],
      });
    } else {
      setFormulario({
        ...formularioInicial,
        permisos: [],
      });
    }
  }, [usuarioInicial]);

function manejarCambio(e) {
  const { name, value } = e.target;

  setFormulario((anterior) => ({
    ...anterior,
    [name]: value,
    ...(name === "usu_id_rol" && Number(value) === 1
      ? { permisos: [] }
      : {}),
  }));
}

  function manejarPermiso(id) {
    const permisoId = Number(id);

    setFormulario((anterior) => {
      const seleccionados = anterior.permisos.includes(permisoId) ? anterior.permisos.filter((permiso) => permiso !== permisoId) : [...anterior.permisos, permisoId];

      return {
        ...anterior,
        permisos: seleccionados,
      };
    });
  }

  function manejarEnvio(e) {
    e.preventDefault();

    onGuardar({
      ...formulario,
      usu_id_rol: Number(formulario.usu_id_rol),
      permisosExtra: formulario.permisos.map(Number),
    });
  }

  return (
    <>
      <div className="modal show d-block users-form-modal" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-lg users-form__dialog">
          <div className="modal-content users-form__content">
            <form onSubmit={manejarEnvio}>
              {/* Encabezado */}
              <div className="modal-header users-form__header">
                <div>
                  <span className="users-form__eyebrow">
                    <i className="bi bi-person-gear me-2"></i>
                    GESTIÓN DE USUARIOS
                  </span>

                  <h2 className="modal-title fs-5">{modoEdicion ? "Editar usuario" : "Nuevo usuario"}</h2>

                  <p className="text-secondary small mb-0">Completa la información para registrar un usuario del sistema.</p>
                </div>

                <button type="button" className="btn-close" onClick={onCancelar} aria-label="Cerrar" disabled={guardando} />
              </div>

              {/* Cuerpo del formulario */}
              <div className="modal-body users-form__body">
                <div className="row g-3">
                  <div className="col-md-6 users-form__field">
                    <label htmlFor="usu_nombre" className="form-label">
                      Nombre completo
                    </label>

                    <input
                      id="usu_nombre"
                      type="text"
                      name="usu_nombre"
                      className="form-control"
                      placeholder="Ingresa el nombre completo"
                      value={formulario.usu_nombre}
                      onChange={manejarCambio}
                      required
                      maxLength="100"
                    />
                  </div>

                  <div className="col-md-6 users-form__field">
                    <label htmlFor="usu_usuario" className="form-label">
                      Nombre de usuario
                    </label>

                    <input
                      id="usu_usuario"
                      type="text"
                      name="usu_usuario"
                      className="form-control"
                      placeholder="Ingresa un nombre de usuario"
                      value={formulario.usu_usuario}
                      onChange={manejarCambio}
                      required
                      maxLength="50"
                    />
                  </div>

                  <div className="col-md-6 users-form__field">
                    <label htmlFor="usu_correo" className="form-label">
                      Correo electrónico
                    </label>

                    <input
                      id="usu_correo"
                      type="email"
                      name="usu_correo"
                      className="form-control"
                      placeholder="correo@ejemplo.com"
                      value={formulario.usu_correo}
                      onChange={manejarCambio}
                      required
                      maxLength="100"
                    />
                  </div>

                  <div className="col-md-6 users-form__field">
                    <label htmlFor="usu_id_rol" className="form-label">
                      Rol
                    </label>

                    <select id="usu_id_rol" name="usu_id_rol" className="form-select" value={formulario.usu_id_rol} onChange={manejarCambio} required>
                      <option value="">Selecciona un rol</option>

                      {roles.map((rol) => (
                        <option key={rol.rol_id_rol} value={rol.rol_id_rol}>
                          {rol.rol_nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-12 users-form__field">
                    <label htmlFor="usu_password" className="form-label">
                      Contraseña
                      {modoEdicion && <span className="text-secondary ms-2 small">(Déjala vacía si no deseas cambiarla)</span>}
                    </label>

                    <input
                      id="usu_password"
                      type="password"
                      name="usu_password"
                      className="form-control"
                      placeholder={modoEdicion ? "Nueva contraseña (opcional)" : "Ingresa una contraseña"}
                      value={formulario.usu_password}
                      onChange={manejarCambio}
                      required={!modoEdicion}
                      minLength="8"
                      autoComplete="new-password"
                    />
                  </div>
                  <div className="form-text">
  La contraseña debe contener:
  <ul className="mb-0">
    <li>Mínimo 8 caracteres.</li>
    <li>Una letra mayúscula.</li>
    <li>Una letra minúscula.</li>
    <li>Un número.</li>
    <li>Un carácter especial.</li>
  </ul>
</div>
                </div>

                <hr className="my-4" />

                {/* Permisos adicionales */}
<h6 className="users-form__section-title">
  <i className="bi bi-shield-check me-2"></i>
  Permisos adicionales
</h6>

{esSuperadministrador ? (
  <div className="alert alert-info d-flex align-items-start gap-2">
    <i className="bi bi-shield-fill-check fs-5"></i>
    <div>
      <strong>Acceso completo al sistema</strong>
      <p className="mb-0 small">
        Este rol cuenta con todos los permisos disponibles.
        No necesita permisos adicionales.
      </p>
    </div>
  </div>
) : (
  <>
    <p className="text-secondary small">
      El usuario recibe automáticamente los permisos de su rol.
      Selecciona aquí únicamente los permisos extra que necesite.
    </p>

    <div className="row g-2">
      {permisos.map((permiso) => (
        <div className="col-md-6" key={permiso.per_id_permiso}>
          <div className="form-check users-form__permission">
            <input
              className="form-check-input"
              type="checkbox"
              id={`permiso-${permiso.per_id_permiso}`}
              checked={formulario.permisos.includes(
                Number(permiso.per_id_permiso)
              )}
              onChange={() =>
                manejarPermiso(Number(permiso.per_id_permiso))
              }
            />

            <label
              className="form-check-label"
              htmlFor={`permiso-${permiso.per_id_permiso}`}
            >
              <span className="fw-semibold d-block">
                {permiso.per_nombre}
              </span>

              <small className="text-secondary">
                {permiso.per_detalle}
              </small>
            </label>
          </div>
        </div>
      ))}
    </div>
  </>
)}
              </div>

              {/* Botones */}
              <div className="modal-footer users-form__footer">
                <button type="button" className="btn btn-secondary" onClick={onCancelar} disabled={guardando}>
                  Cancelar
                </button>

                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                      Guardando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg me-2"></i>
                      {modoEdicion ? "Guardar cambios" : "Registrar usuario"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Fondo oscuro */}
      <div className="modal-backdrop show users-form__backdrop"></div>
    </>
  );
}

export default UsersForm;
