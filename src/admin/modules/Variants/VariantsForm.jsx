import { useEffect, useState } from "react";
import "./VariantsForm.css";

const API_BASE_URL = "http://localhost:3000";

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

  // Imágenes que ya están guardadas.
  const [imagenesExistentes, setImagenesExistentes] = useState([]);

  // Archivos nuevos seleccionados.
  const [imagenes, setImagenes] = useState([]);

  const [previsualizaciones, setPrevisualizaciones] = useState([]);
  const [errorImagen, setErrorImagen] = useState("");

  // Cargar información de la variante.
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

      setImagenesExistentes(varianteInicial.imagenes || []);
    } else {
      setFormulario({
        varp_id_producto: "",
        varp_referencia: "",
        varp_modelo: "",
        varp_detalle: "",
        varp_stock_minimo: 0,
        varp_precio_costo: "",
        varp_precio_venta: "",
        colores: [],
      });

      setImagenesExistentes([]);
    }

    setImagenes([]);
    setErrorImagen("");
  }, [varianteInicial]);

  // Crear vistas previas de las imágenes nuevas.
  useEffect(() => {
    const urls = imagenes.map((imagen) => URL.createObjectURL(imagen));

    setPrevisualizaciones(urls);

    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [imagenes]);

  // Construir URL de las imágenes existentes.
  function obtenerRutaImagen(ruta) {
    if (!ruta) return "";

    if (ruta.startsWith("http://") || ruta.startsWith("https://")) {
      return ruta;
    }

    return `${API_BASE_URL}/uploads/${ruta.replace(/^\/+/, "")}`;
  }

  function manejarCambio(event) {
    const { name, value } = event.target;

    setFormulario((anterior) => ({
      ...anterior,
      [name]: value,
    }));
  }

  // Seleccionar colores.
  function manejarColor(idColor) {
    setFormulario((anterior) => {
      const yaSeleccionado = anterior.colores.includes(idColor);

      return {
        ...anterior,
        colores: yaSeleccionado ? anterior.colores.filter((id) => id !== idColor) : [...anterior.colores, idColor],
      };
    });
  }

  // Seleccionar imágenes nuevas.
  function manejarImagenes(event) {
    const archivos = Array.from(event.target.files);

    setErrorImagen("");

    const validos = archivos.filter((archivo) => ["image/jpeg", "image/png", "image/webp"].includes(archivo.type));

    if (validos.length !== archivos.length) {
      setErrorImagen("Solo se permiten imágenes JPG, PNG o WEBP.");
    }

    const archivosPermitidos = validos.filter((archivo) => archivo.size <= 5 * 1024 * 1024);

    if (archivosPermitidos.length !== validos.length) {
      setErrorImagen("Cada imagen debe pesar máximo 5 MB.");
    }

    const disponibles = Math.max(0, 5 - imagenesExistentes.length - imagenes.length);

    if (archivosPermitidos.length > disponibles) {
      setErrorImagen(`Solo puedes agregar ${disponibles} imagen(es) más. El máximo es 5.`);
    }

    setImagenes((anteriores) => [...anteriores, ...archivosPermitidos.slice(0, disponibles)]);

    event.target.value = "";
  }

  // Quitar una imagen existente.
  function eliminarImagenExistente(idImagen) {
    setImagenesExistentes((anteriores) => anteriores.filter((imagen) => imagen.imap_id_imagen !== idImagen));
  }

  // Quitar una imagen nueva.
  function eliminarImagenNueva(indice) {
    setImagenes((anteriores) => anteriores.filter((_, i) => i !== indice));
  }

  // Enviar formulario.
  function manejarEnvio(event) {
    event.preventDefault();

    onGuardar({
      ...formulario,
      varp_id_producto: Number(formulario.varp_id_producto),
      varp_stock_minimo: Number(formulario.varp_stock_minimo),
      varp_precio_costo: Number(formulario.varp_precio_costo),
      varp_precio_venta: Number(formulario.varp_precio_venta),
      colores: formulario.colores.map(Number),

      // IDs de imágenes que deben conservarse.
      imagenesExistentes: imagenesExistentes.map((imagen) => Number(imagen.imap_id_imagen)),

      // Archivos nuevos.
      imagenes,
    });
  }

  const totalImagenes = imagenesExistentes.length + imagenes.length;

  return (
    <>
      <div className="modal show d-block variants-form-modal" tabIndex="-1" role="dialog" aria-modal="true">
        <div className="modal-dialog modal-lg modal-dialog-centered variants-form__dialog">
          <div className="modal-content variants-form__content">
            <form onSubmit={manejarEnvio}>
              {/* Encabezado */}
              <div className="modal-header variants-form__header">
                <div>
                  <span className="variants-form__eyebrow">
                    <i className="bi bi-layers me-2"></i>
                    GESTIÓN DE VARIANTES
                  </span>

                  <h2 className="modal-title fs-5">{modoEdicion ? "Editar variante" : "Nueva variante"}</h2>

                  <p className="text-secondary small mb-0">Completa la información, colores e imágenes de la variante.</p>
                </div>

                <button type="button" className="btn-close" onClick={onCancelar} disabled={guardando} aria-label="Cerrar" />
              </div>

              {/* Formulario */}
              <div className="modal-body variants-form__body">
                <div className="row g-3">
                  {/* Producto */}
                  <div className="col-md-6 variants-form__field">
                    <label htmlFor="varp_id_producto" className="form-label">
                      Producto *
                    </label>

                    <select id="varp_id_producto" name="varp_id_producto" className="form-select" value={formulario.varp_id_producto} onChange={manejarCambio} required>
                      <option value="">Selecciona un producto</option>

                      {productos.map((producto) => (
                        <option key={producto.pro_id_producto} value={producto.pro_id_producto}>
                          {producto.pro_nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Referencia */}
                  <div className="col-md-6 variants-form__field">
                    <label htmlFor="varp_referencia" className="form-label">
                      Referencia
                    </label>

                    <input
                      id="varp_referencia"
                      name="varp_referencia"
                      type="text"
                      className="form-control"
                      value={formulario.varp_referencia}
                      onChange={manejarCambio}
                      maxLength={30}
                    />
                  </div>

                  {/* Modelo */}
                  <div className="col-md-6 variants-form__field">
                    <label htmlFor="varp_modelo" className="form-label">
                      Modelo *
                    </label>

                    <input
                      id="varp_modelo"
                      name="varp_modelo"
                      type="text"
                      className="form-control"
                      value={formulario.varp_modelo}
                      onChange={manejarCambio}
                      maxLength={30}
                      required
                    />
                  </div>

                  {/* Stock mínimo */}
                  <div className="col-md-6 variants-form__field">
                    <label htmlFor="varp_stock_minimo" className="form-label">
                      Stock mínimo *
                    </label>

                    <input
                      id="varp_stock_minimo"
                      name="varp_stock_minimo"
                      type="number"
                      className="form-control"
                      value={formulario.varp_stock_minimo}
                      onChange={manejarCambio}
                      min={0}
                      max={65535}
                      step={1}
                      required
                    />
                  </div>

                  {/* Detalle */}
                  <div className="col-12 variants-form__field">
                    <label htmlFor="varp_detalle" className="form-label">
                      Detalle
                    </label>

                    <textarea id="varp_detalle" name="varp_detalle" className="form-control" value={formulario.varp_detalle} onChange={manejarCambio} maxLength={255} rows={3} />
                  </div>

                  {/* Precio de costo */}
                  <div className="col-md-6 variants-form__field">
                    <label htmlFor="varp_precio_costo" className="form-label">
                      Precio de costo *
                    </label>

                    <input
                      id="varp_precio_costo"
                      name="varp_precio_costo"
                      type="number"
                      className="form-control"
                      value={formulario.varp_precio_costo}
                      onChange={manejarCambio}
                      min={0}
                      step="0.01"
                      required
                    />
                  </div>

                  {/* Precio de venta */}
                  <div className="col-md-6 variants-form__field">
                    <label htmlFor="varp_precio_venta" className="form-label">
                      Precio de venta *
                    </label>

                    <input
                      id="varp_precio_venta"
                      name="varp_precio_venta"
                      type="number"
                      className="form-control"
                      value={formulario.varp_precio_venta}
                      onChange={manejarCambio}
                      min={0}
                      step="0.01"
                      required
                    />
                  </div>

                  {/* Colores */}
                  <div className="col-12 variants-form__field">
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
                                  />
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

                  {/* Imágenes existentes */}
                  {modoEdicion && imagenesExistentes.length > 0 && (
                    <div className="col-12 variants-form__field">
                      <label className="form-label">Imágenes guardadas</label>

                      <div className="variants-form__images">
                        {imagenesExistentes.map((imagen, indice) => (
                          <div className="variants-form__image" key={imagen.imap_id_imagen}>
                            <img
                              src={obtenerRutaImagen(imagen.imap_ruta_imagen)}
                              alt={`Imagen guardada ${indice + 1}`}
                              onError={(event) => {
                                event.currentTarget.style.display = "none";
                              }}
                            />

                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => eliminarImagenExistente(imagen.imap_id_imagen)}
                              disabled={guardando}
                              aria-label={`Quitar imagen guardada ${indice + 1}`}
                            >
                              <i className="bi bi-x-lg"></i>
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Agregar imágenes */}
                  <div className="col-12 variants-form__field">
                    <label htmlFor="imagenes" className="form-label">
                      Agregar imágenes
                    </label>

                    <input
                      id="imagenes"
                      type="file"
                      className="form-control"
                      accept="image/jpeg,image/png,image/webp"
                      multiple
                      onChange={manejarImagenes}
                      disabled={totalImagenes >= 5 || guardando}
                    />

                    <small className="text-secondary">JPG, PNG o WEBP. Máximo 5 MB por imagen.</small>

                    {errorImagen && <small className="text-danger d-block mt-2">{errorImagen}</small>}

                    {/* Previsualización de imágenes nuevas */}
                    {previsualizaciones.length > 0 && (
                      <div className="variants-form__images">
                        {previsualizaciones.map((url, indice) => (
                          <div className="variants-form__image" key={url}>
                            <img src={url} alt={`Imagen nueva ${indice + 1}`} />

                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => eliminarImagenNueva(indice)}
                              disabled={guardando}
                              aria-label={`Quitar imagen nueva ${indice + 1}`}
                            >
                              <i className="bi bi-x-lg"></i>
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    <small className="text-secondary d-block mt-2">Imágenes seleccionadas: {totalImagenes}/5</small>
                  </div>
                </div>
              </div>

              {/* Botones */}
              <div className="modal-footer variants-form__footer">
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
                      {modoEdicion ? "Guardar cambios" : "Registrar variante"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="modal-backdrop show variants-form-backdrop" />
    </>
  );
}
