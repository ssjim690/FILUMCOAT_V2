import { useEffect, useState } from "react";
import "./PaymentTypesForm.css";

export default function PaymentTypesForm({ onGuardar, onCancelar, guardando, tipoPagoInicial, modoEdicion }) {
  const [nombre, setNombre] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setNombre(tipoPagoInicial?.tpag_nombre || "");
    setError("");
  }, [tipoPagoInicial]);

  function manejarEnvio(e) {
    e.preventDefault();

    const nombreLimpio = nombre.trim();

    if (!nombreLimpio) {
      setError("El nombre del tipo de pago es obligatorio.");
      return;
    }

    if (nombreLimpio.length > 50) {
      setError("El nombre no puede superar los 50 caracteres.");
      return;
    }

    onGuardar({ tpag_nombre: nombreLimpio });
  }

  return (
    <>
      <div className="modal show d-block payment-types-form-modal" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-dialog-centered payment-types-form__dialog">
          <div className="modal-content payment-types-form__content">
            <form onSubmit={manejarEnvio}>
              {/* Encabezado */}
              <div className="modal-header payment-types-form__header">
                <div>
                  <span className="payment-types-form__eyebrow">
                    <i className="bi bi-credit-card me-2"></i>
                    GESTIÓN DE TIPOS DE PAGO
                  </span>

                  <h2 className="modal-title fs-5">{modoEdicion ? "Editar tipo de pago" : "Nuevo tipo de pago"}</h2>

                  <p className="text-secondary small mb-0">
                    {modoEdicion ? "Modifica la información del método de pago." : "Completa la información para registrar un método de pago."}
                  </p>
                </div>

                <button type="button" className="btn-close" onClick={onCancelar} aria-label="Cerrar" disabled={guardando} />
              </div>

              {/* Formulario */}
              <div className="modal-body payment-types-form__body">
                <div className="payment-types-form__field">
                  <label htmlFor="nombreTipoPago" className="form-label">
                    Nombre del tipo de pago
                    <span className="text-danger"> *</span>
                  </label>

                  <input
                    id="nombreTipoPago"
                    type="text"
                    className="form-control"
                    placeholder="Ej. Efectivo, Transferencia..."
                    value={nombre}
                    onChange={(e) => {
                      setNombre(e.target.value);
                      setError("");
                    }}
                    maxLength={50}
                    disabled={guardando}
                    autoFocus
                    required
                  />

                  <div className="d-flex justify-content-between mt-1">
                    <small className="text-secondary">Máximo 50 caracteres.</small>

                    <small className="text-secondary">{nombre.length}/50</small>
                  </div>

                  {error && <div className="alert alert-danger mt-3 mb-0">{error}</div>}
                </div>
              </div>

              {/* Botones */}
              <div className="modal-footer payment-types-form__footer">
                <button type="button" className="btn btn-secondary" onClick={onCancelar} disabled={guardando}>
                  Cancelar
                </button>

                <button type="submit" className="btn btn-primary" disabled={guardando}>
                  {guardando ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
                      Guardando...
                    </>
                  ) : (
                    <>
                      <i className="bi bi-check-lg me-2"></i>
                      {modoEdicion ? "Guardar cambios" : "Registrar tipo de pago"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="modal-backdrop show payment-types-form__backdrop" />
    </>
  );
}
