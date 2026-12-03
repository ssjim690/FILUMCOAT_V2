import { useState } from "react";
import "./ProductsForm.css";

const formularioInicial = {
  pro_id_categoria: "",
  pro_id_tipo: "",
  pro_nombre: "",
  pro_detalle: "",
  pro_estado: "Activo",
};

export default function ProductsForm({ onGuardar, onCancelar, guardando, productoInicial = null, categorias = [], tipos = [], modoEdicion = false }) {
  const [formulario, setFormulario] = useState(() => ({
    ...formularioInicial,
    ...(productoInicial || {}),
    pro_id_categoria: productoInicial?.pro_id_categoria?.toString() || "",
    pro_id_tipo: productoInicial?.pro_id_tipo?.toString() || "",
  }));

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
      pro_id_categoria: Number(formulario.pro_id_categoria),
      pro_id_tipo: Number(formulario.pro_id_tipo),
      pro_nombre: formulario.pro_nombre.trim(),
      pro_detalle: formulario.pro_detalle.trim(),
    });
  }

  return (
    <>
      <div className="modal show d-block products-form-modal" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-lg modal-dialog-centered products-form__dialog">
          <div className="modal-content products-form__content">
            <form onSubmit={manejarEnvio}>
              {/* Encabezado */}
              <div className="modal-header products-form__header">
                <div>
                  <span className="products-form__eyebrow">
                    <i className="bi bi-box-seam me-2"></i>
                    GESTIÓN DE PRODUCTOS
                  </span>

                  <h2 className="modal-title fs-5">{modoEdicion ? "Editar producto" : "Nuevo producto"}</h2>

                  <p className="text-secondary small mb-0">Completa la información para registrar un producto.</p>
                </div>

                <button type="button" className="btn-close" onClick={onCancelar} aria-label="Cerrar" disabled={guardando} />
              </div>

              {/* Formulario */}
              <div className="modal-body products-form__body">
                <div className="row g-3">
                  {/* Categoría */}
                  <div className="col-md-6 products-form__field">
                    <label htmlFor="pro_id_categoria" className="form-label">
                      Categoría
                    </label>

                    <select id="pro_id_categoria" name="pro_id_categoria" className="form-select" value={formulario.pro_id_categoria} onChange={manejarCambio} required>
                      <option value="">Selecciona una categoría</option>

                      {categorias.map((categoria) => (
                        <option key={categoria.cat_id_categoria} value={categoria.cat_id_categoria}>
                          {categoria.cat_nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tipo */}
                  <div className="col-md-6 products-form__field">
                    <label htmlFor="pro_id_tipo" className="form-label">
                      Tipo de producto
                    </label>

                    <select id="pro_id_tipo" name="pro_id_tipo" className="form-select" value={formulario.pro_id_tipo} onChange={manejarCambio} required>
                      <option value="">Selecciona un tipo</option>

                      {tipos.map((tipo) => (
                        <option key={tipo.tpro_id_tipo} value={tipo.tpro_id_tipo}>
                          {tipo.tpro_nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Nombre */}
                  <div className="col-12 products-form__field">
                    <label htmlFor="pro_nombre" className="form-label">
                      Nombre del producto
                    </label>

                    <input
                      id="pro_nombre"
                      name="pro_nombre"
                      type="text"
                      className="form-control"
                      placeholder="Ingresa el nombre del producto"
                      value={formulario.pro_nombre}
                      onChange={manejarCambio}
                      maxLength={80}
                      required
                    />
                  </div>

                  {/* Detalle */}
                  <div className="col-12 products-form__field">
                    <label htmlFor="pro_detalle" className="form-label">
                      Descripción del producto
                    </label>

                    <textarea
                      id="pro_detalle"
                      name="pro_detalle"
                      className="form-control"
                      placeholder="Describe las características del producto"
                      value={formulario.pro_detalle}
                      onChange={manejarCambio}
                      maxLength={500}
                      rows={4}
                      required
                    />
                    <small className="text-secondary">Máximo 500 caracteres.</small>
                  </div>

                  {/* Estado */}
                  <div className="col-md-6 products-form__field">
                    <label htmlFor="pro_estado" className="form-label">
                      Estado
                    </label>

                    <select id="pro_estado" name="pro_estado" className="form-select" value={formulario.pro_estado} onChange={manejarCambio} required>
                      <option value="Activo">Activo</option>
                      <option value="Inactivo">Inactivo</option>
                      <option value="Descontinuado">Descontinuado</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Botones */}
              <div className="modal-footer products-form__footer">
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
                      {modoEdicion ? "Guardar cambios" : "Guardar producto"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="modal-backdrop show products-form__backdrop" />
    </>
  );
}
