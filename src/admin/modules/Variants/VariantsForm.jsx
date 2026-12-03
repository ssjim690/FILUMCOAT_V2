// Esta parte nos permite porque asociar varios colores a una misma variante

import { useEffect, useState } from "react";

export default function VariantsForm({ onGuardar, onCancelar, guardando, varianteInicial, productos, colores, modoEdicion }) {
  const [formulario, setFormulario] = useState({
    varp_id_producto: "",
    varp_referencia: "",
    varp_modelo: "",
    varp_detalle: "",
    varp_stock_minimo: 0,
    varp_precio_costo: "",
    varp_precio_venta: "",
    colores: [],
  });

  useEffect(() => {
    if (varianteInicial) {
      setFormulario({
        varp_id_producto: String(varianteInicial.varp_id_producto),
        varp_referencia: varianteInicial.varp_referencia || "",
        varp_modelo: varianteInicial.varp_modelo || "",
        varp_detalle: varianteInicial.varp_detalle || "",
        varp_stock_minimo: varianteInicial.varp_stock_minimo ?? 0,
        varp_precio_costo: varianteInicial.varp_precio_costo ?? "",
        varp_precio_venta: varianteInicial.varp_precio_venta ?? "",
        colores: (varianteInicial.colores || []).map((color) => String(color.col_id_color)),
      });
    }
  }, [varianteInicial]);

  function manejarCambio(e) {
    const { name, value } = e.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  function manejarColor(idColor) {
    setFormulario((anterior) => {
      const yaSeleccionado = anterior.colores.includes(idColor);

      return {
        ...anterior,
        colores: yaSeleccionado ? anterior.colores.filter((id) => id !== idColor) : [...anterior.colores, idColor],
      };
    });
  }

  function manejarEnvio(e) {
    e.preventDefault();

    onGuardar({
      ...formulario,
      varp_id_producto: Number(formulario.varp_id_producto),
      varp_stock_minimo: Number(formulario.varp_stock_minimo),
      varp_precio_costo: Number(formulario.varp_precio_costo),
      varp_precio_venta: Number(formulario.varp_precio_venta),
      colores: formulario.colores.map(Number),
    });
  }

  return (
    <div className="modal d-block" tabIndex="-1" role="dialog" style={{ backgroundColor: "rgba(0,0,0,0.5)" }}>
      <div className="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
        <div className="modal-content">
          <form onSubmit={manejarEnvio}>
            <div className="modal-header">
              <h5 className="modal-title">{modoEdicion ? "Editar variante" : "Nueva variante"}</h5>

              <button type="button" className="btn-close" onClick={onCancelar} disabled={guardando} aria-label="Cerrar"></button>
            </div>

            <div className="modal-body">
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Producto *</label>

                  <select className="form-select" name="varp_id_producto" value={formulario.varp_id_producto} onChange={manejarCambio} required>
                    <option value="">Selecciona un producto</option>

                    {productos.map((producto) => (
                      <option key={producto.pro_id_producto} value={producto.pro_id_producto}>
                        {producto.pro_nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Referencia</label>

                  <input type="text" className="form-control" name="varp_referencia" value={formulario.varp_referencia} onChange={manejarCambio} maxLength="30" />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Modelo *</label>

                  <input type="text" className="form-control" name="varp_modelo" value={formulario.varp_modelo} onChange={manejarCambio} maxLength="30" required />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Stock mínimo *</label>

                  <input
                    type="number"
                    className="form-control"
                    name="varp_stock_minimo"
                    value={formulario.varp_stock_minimo}
                    onChange={manejarCambio}
                    min="0"
                    max="65535"
                    step="1"
                    required
                  />
                </div>

                <div className="col-12">
                  <label className="form-label">Detalle</label>

                  <textarea className="form-control" name="varp_detalle" value={formulario.varp_detalle} onChange={manejarCambio} maxLength="255" rows="3"></textarea>
                </div>

                <div className="col-md-6">
                  <label className="form-label">Precio de costo *</label>

                  <input
                    type="number"
                    className="form-control"
                    name="varp_precio_costo"
                    value={formulario.varp_precio_costo}
                    onChange={manejarCambio}
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div className="col-md-6">
                  <label className="form-label">Precio de venta *</label>

                  <input
                    type="number"
                    className="form-control"
                    name="varp_precio_venta"
                    value={formulario.varp_precio_venta}
                    onChange={manejarCambio}
                    min="0"
                    step="0.01"
                    required
                  />
                </div>

                <div className="col-12">
                  <label className="form-label">Colores disponibles *</label>

                  <div className="border rounded p-3">
                    <div className="row g-2">
                      {colores.map((color) => {
                        const idColor = String(color.col_id_color);

                        return (
                          <div className="col-6 col-md-4" key={idColor}>
                            <label className="d-flex align-items-center gap-2">
                              <input type="checkbox" className="form-check-input mt-0" checked={formulario.colores.includes(idColor)} onChange={() => manejarColor(idColor)} />

                              {color.col_codigo_hex && (
                                <span
                                  className="rounded-circle border"
                                  style={{
                                    width: "18px",
                                    height: "18px",
                                    backgroundColor: color.col_codigo_hex,
                                    display: "inline-block",
                                    flexShrink: 0,
                                  }}
                                ></span>
                              )}

                              <span>{color.col_nombre}</span>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <small className="text-secondary">Selecciona uno o varios colores para esta variante.</small>
                </div>
              </div>
            </div>

            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={onCancelar} disabled={guardando}>
                Cancelar
              </button>

              <button type="submit" className="btn btn-primary" disabled={guardando}>
                {guardando ? "Guardando..." : modoEdicion ? "Guardar cambios" : "Registrar variante"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
