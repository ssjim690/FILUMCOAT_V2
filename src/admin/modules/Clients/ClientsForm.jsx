
import { useState } from "react";
import "./ClientsForm.css";

const formularioInicial = {
  cli_tipo: "Persona",
  cli_estado: "Activo",
  cli_nombre: "",
  cli_tipo_documento: "CC",
  cli_numero_documento: "",
  cli_telefono: "",
  cli_correo: "",
  cli_domicilio: "",
  cli_ciudad: "Bogotá",
};

export default function ClientsForm({
  onGuardar,
  onCancelar,
  guardando,
}) {
  const [formulario, setFormulario] = useState(formularioInicial);

  function manejarCambio(event) {
    const { name, value } = event.target;

    setFormulario((actual) => ({
      ...actual,
      [name]: value,
    }));
  }

  async function manejarEnvio(event) {
    event.preventDefault();

    await onGuardar({
      ...formulario,
      cli_domicilio: formulario.cli_domicilio.trim() || null,
    });
  }

  return (
    <>
      <div
        className="modal show d-block clients-form-modal"
        tabIndex="-1"
        role="dialog"
        aria-modal="true"
      >
        <div className="modal-dialog modal-lg modal-dialog-centered clients-form__dialog">
          <div className="modal-content clients-form__content">
            <form onSubmit={manejarEnvio}>
              {/* Encabezado */}
              <div className="modal-header clients-form__header">
                <div>
                  <span className="clients-form__eyebrow">
                    <i className="bi bi-person-plus me-2"></i>
                    GESTIÓN DE CLIENTES
                  </span>

                  <h2 className="modal-title fs-5">
                    Nuevo cliente
                  </h2>

                  <p className="text-secondary small mb-0">
                    Completa la información para registrar un cliente.
                  </p>
                </div>

                <button
                  type="button"
                  className="btn-close"
                  onClick={onCancelar}
                  aria-label="Cerrar"
                  disabled={guardando}
                />
              </div>

              {/* Formulario */}
              <div className="modal-body clients-form__body">
                <div className="row g-3">

                  <div className="col-md-6 clients-form__field">
                    <label htmlFor="cli_tipo" className="form-label">
                      Tipo de cliente
                    </label>

                    <select
                      id="cli_tipo"
                      name="cli_tipo"
                      className="form-select"
                      value={formulario.cli_tipo}
                      onChange={manejarCambio}
                      required
                    >
                      <option value="Persona">Persona</option>
                      <option value="Empresa">Empresa</option>
                      <option value="Distribuidora">Distribuidora</option>
                    </select>
                  </div>

                  <div className="col-md-6 clients-form__field">
                    <label htmlFor="cli_estado" className="form-label">
                      Estado
                    </label>

                    <select
                      id="cli_estado"
                      name="cli_estado"
                      className="form-select"
                      value={formulario.cli_estado}
                      onChange={manejarCambio}
                      required
                    >
                      <option value="Activo">Activo</option>
                      <option value="Inactivo">Inactivo</option>
                      <option value="Deshabilitado">Deshabilitado</option>
                    </select>
                  </div>

                  <div className="col-12 clients-form__field">
                    <label htmlFor="cli_nombre" className="form-label">
                      Nombre o razón social
                    </label>

                    <input
                      id="cli_nombre"
                      name="cli_nombre"
                      type="text"
                      className="form-control"
                      placeholder="Ingresa el nombre del cliente"
                      value={formulario.cli_nombre}
                      onChange={manejarCambio}
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="col-md-6 clients-form__field">
                    <label
                      htmlFor="cli_tipo_documento"
                      className="form-label"
                    >
                      Tipo de documento
                    </label>

                    <select
                      id="cli_tipo_documento"
                      name="cli_tipo_documento"
                      className="form-select"
                      value={formulario.cli_tipo_documento}
                      onChange={manejarCambio}
                      required
                    >
                      <option value="CC">
                        Cédula de ciudadanía (CC)
                      </option>
                      <option value="NIT">NIT</option>
                    </select>
                  </div>

                  <div className="col-md-6 clients-form__field">
                    <label
                      htmlFor="cli_numero_documento"
                      className="form-label"
                    >
                      Número de documento
                    </label>

                    <input
                      id="cli_numero_documento"
                      name="cli_numero_documento"
                      type="text"
                      className="form-control"
                      placeholder="Número de documento"
                      value={formulario.cli_numero_documento}
                      onChange={manejarCambio}
                      maxLength={20}
                      required
                    />
                  </div>

                  <div className="col-md-6 clients-form__field">
                    <label htmlFor="cli_telefono" className="form-label">
                      Teléfono
                    </label>

                    <input
                      id="cli_telefono"
                      name="cli_telefono"
                      type="tel"
                      className="form-control"
                      placeholder="Número de contacto"
                      value={formulario.cli_telefono}
                      onChange={manejarCambio}
                      maxLength={20}
                      required
                    />
                  </div>

                  <div className="col-md-6 clients-form__field">
                    <label htmlFor="cli_correo" className="form-label">
                      Correo electrónico
                    </label>

                    <input
                      id="cli_correo"
                      name="cli_correo"
                      type="email"
                      className="form-control"
                      placeholder="correo@ejemplo.com"
                      value={formulario.cli_correo}
                      onChange={manejarCambio}
                      maxLength={100}
                      required
                    />
                  </div>

                  <div className="col-12 clients-form__field">
                    <label htmlFor="cli_domicilio" className="form-label">
                      Domicilio
                      <span className="text-secondary fw-normal ms-1">
                        (Opcional)
                      </span>
                    </label>

                    <input
                      id="cli_domicilio"
                      name="cli_domicilio"
                      type="text"
                      className="form-control"
                      placeholder="Dirección del cliente"
                      value={formulario.cli_domicilio}
                      onChange={manejarCambio}
                      maxLength={150}
                    />
                  </div>

                  <div className="col-md-6 clients-form__field">
                    <label htmlFor="cli_ciudad" className="form-label">
                      Ciudad
                    </label>

                    <input
                      id="cli_ciudad"
                      name="cli_ciudad"
                      type="text"
                      className="form-control"
                      placeholder="Ciudad"
                      value={formulario.cli_ciudad}
                      onChange={manejarCambio}
                      maxLength={50}
                    />
                  </div>

                </div>
              </div>

              {/* Botones */}
              <div className="modal-footer clients-form__footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={onCancelar}
                  disabled={guardando}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={guardando}
                >
                  {guardando ? (
                    <>
                      <span
                        className="spinner-border spinner-border-sm me-2"
                        aria-hidden="true"
                      ></span>
                      Guardando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg me-2"></i>
                      Guardar cliente
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="modal-backdrop show clients-form__backdrop" />
    </>
  );
}
