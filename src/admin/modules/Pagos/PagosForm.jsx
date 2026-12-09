import { useEffect, useState } from "react";
import { X, CashCoin } from "react-bootstrap-icons";
import { obtenerToken } from "../../auth/session";
import Swal from "sweetalert2";

import { crearPago, obtenerHistorialPagos } from "./pagosService";

import "./PagosForm.css";

const API_URL = "http://localhost:3000/api";

const formatoMoneda = (valor) =>
  new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number(valor) || 0);

// Consultar pedidos y tipos de pago.
async function consultarAPI(url) {
  const token = obtenerToken();

  const respuesta = await fetch(url, {
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const datos = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(datos.mensaje || "No fue posible consultar la información.");
  }

  return datos;
}

function obtenerLista(respuesta, propiedad) {
  if (Array.isArray(respuesta)) return respuesta;
  if (Array.isArray(respuesta[propiedad])) return respuesta[propiedad];

  return [];
}

export default function PagosForm({ onCerrar, onPagoCreado }) {
  const [pedidos, setPedidos] = useState([]);
  const [tiposPago, setTiposPago] = useState([]);

  const [idPedido, setIdPedido] = useState("");
  const [idTipoPago, setIdTipoPago] = useState("");
  const [monto, setMonto] = useState("");
  const [notas, setNotas] = useState("");

  // Archivo del comprobante.
  const [comprobante, setComprobante] = useState(null);

  // URL temporal para mostrar la imagen seleccionada.
  const [previsualizacion, setPrevisualizacion] = useState("");

  const [errorComprobante, setErrorComprobante] = useState("");

  const [pedidoSeleccionado, setPedidoSeleccionado] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [consultandoSaldo, setConsultandoSaldo] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  // Cargar pedidos y tipos de pago al abrir el formulario.
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        setCargando(true);
        setError("");

        const [respuestaPedidos, respuestaTipos] = await Promise.all([consultarAPI(`${API_URL}/pedidos`), consultarAPI(`${API_URL}/tipos-pago`)]);

        const listaPedidos = obtenerLista(respuestaPedidos, "pedidos");
        const listaTipos = obtenerLista(respuestaTipos, "tiposPago");

        setPedidos(
          listaPedidos.filter((pedido) => {
            const estadoPedido = String(pedido.ped_estado_pedido || "").toLowerCase();

            const estadoPago = String(pedido.ped_estado_pago || "").toLowerCase();

            return estadoPedido !== "cancelado" && estadoPago !== "pagado";
          }),
        );

        setTiposPago(listaTipos.filter((tipo) => tipo.tpag_estado === "Activo"));
      } catch (err) {
        setError(err.message || "No fue posible cargar los datos.");
      } finally {
        setCargando(false);
      }
    };

    cargarDatos();
  }, []);

  // Crear y liberar la URL temporal de previsualización.
  useEffect(() => {
    if (!comprobante) {
      setPrevisualizacion("");
      return;
    }

    const url = URL.createObjectURL(comprobante);

    setPrevisualizacion(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [comprobante]);

  // Consultar el saldo real cuando se selecciona un pedido.
  const manejarSeleccionPedido = async (valor) => {
    setIdPedido(valor);
    setPedidoSeleccionado(null);
    setMonto("");
    setError("");

    if (!valor) return;

    try {
      setConsultandoSaldo(true);

      const respuesta = await obtenerHistorialPagos(valor);

      setPedidoSeleccionado(respuesta.pedido || null);
    } catch (err) {
      setError(err.message || "No fue posible consultar el saldo del pedido.");
    } finally {
      setConsultandoSaldo(false);
    }
  };

  // Seleccionar el comprobante.
  const manejarComprobante = (e) => {
    const archivo = e.target.files[0];

    setErrorComprobante("");

    if (!archivo) return;

    const formatosPermitidos = ["image/jpeg", "image/png", "image/webp"];

    if (!formatosPermitidos.includes(archivo.type)) {
      setComprobante(null);
      setErrorComprobante("Solo se permiten imágenes JPG, PNG o WEBP.");
      e.target.value = "";
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setComprobante(null);
      setErrorComprobante("La imagen no puede superar los 5 MB.");
      e.target.value = "";
      return;
    }

    setComprobante(archivo);
    e.target.value = "";
  };

  // Quitar el comprobante seleccionado.
  const eliminarComprobante = () => {
    setComprobante(null);
    setErrorComprobante("");
  };

  const saldoPendiente = Number(pedidoSeleccionado?.saldo_pendiente || 0);

  // Validar el formulario.
  const validarFormulario = () => {
    if (!idPedido) {
      return "Debes seleccionar un pedido.";
    }

    if (!idTipoPago) {
      return "Debes seleccionar un tipo de pago.";
    }

    if (!monto || !Number.isFinite(Number(monto)) || Number(monto) <= 0) {
      return "Ingresa un monto válido mayor que cero.";
    }

    if (!/^\d+(\.\d{1,2})?$/.test(monto)) {
      return "El monto debe tener máximo dos decimales.";
    }

    if (Number(monto) > saldoPendiente) {
      return "El monto no puede superar el saldo pendiente.";
    }

    if (notas.trim().length > 255) {
      return "Las observaciones no pueden superar los 255 caracteres.";
    }

    if (errorComprobante) {
      return errorComprobante;
    }

    return null;
  };

  // Registrar el pago.
  const manejarSubmit = async (e) => {
    e.preventDefault();

    const mensajeError = validarFormulario();

    if (mensajeError) {
      setError(mensajeError);
      return;
    }

    try {
      setGuardando(true);
      setError("");

      await crearPago({
        idPedido: Number(idPedido),
        idTipoPago: Number(idTipoPago),
        monto: Number(monto),
        notas: notas.trim(),
        comprobante,
      });

      await Swal.fire({
        icon: "success",
        title: "Pago registrado",
        text: "El pago fue registrado correctamente.",
        confirmButtonColor: "#00364A",
      });

      onPagoCreado();
    } catch (err) {
      setError(err.message || "No fue posible registrar el pago.");
    } finally {
      setGuardando(false);
    }
  };

  // Bloquear el desplazamiento de la página detrás del modal.
  useEffect(() => {
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  return (
    <div className="payments-form-modal">
      <div className="payments-form__dialog">
        <div className="payments-form__content">
          <div className="payments-form__header">
            <div>
              <h3>Registrar pago</h3>
              <p>Registra un pago o abono asociado a un pedido.</p>
            </div>

            <button type="button" className="payments-form__close" onClick={onCerrar} disabled={guardando} aria-label="Cerrar formulario">
              <X size={22} />
            </button>
          </div>

          {cargando ? (
            <div className="payments-form__loading">Cargando información...</div>
          ) : (
            <form onSubmit={manejarSubmit}>
              {error && <div className="payments-form__error">{error}</div>}

              {/* Pedido */}
              <div className="payments-form__group">
                <label htmlFor="pago-pedido">
                  Pedido <span>*</span>
                </label>

                <select id="pago-pedido" value={idPedido} onChange={(e) => manejarSeleccionPedido(e.target.value)} disabled={guardando} required>
                  <option value="">Selecciona un pedido</option>

                  {pedidos.map((pedido) => (
                    <option key={pedido.ped_id_pedido} value={pedido.ped_id_pedido}>
                      Pedido #{pedido.ped_id_pedido} - {pedido.cli_nombre || "Cliente"}
                    </option>
                  ))}
                </select>

                {pedidos.length === 0 && <small>No hay pedidos disponibles con saldo pendiente.</small>}
              </div>

              {consultandoSaldo && <div className="payments-form__info">Consultando saldo del pedido...</div>}

              {/* Resumen del pedido */}
              {pedidoSeleccionado && (
                <div className="payments-form__balance">
                  <div>
                    <span>Total del pedido</span>
                    <strong>{formatoMoneda(pedidoSeleccionado.ped_total)}</strong>
                  </div>

                  <div>
                    <span>Total pagado</span>
                    <strong>{formatoMoneda(pedidoSeleccionado.total_pagado)}</strong>
                  </div>

                  <div className="payments-form__balance-pending">
                    <span>Saldo pendiente</span>
                    <strong>{formatoMoneda(saldoPendiente)}</strong>
                  </div>
                </div>
              )}

              {/* Tipo de pago */}
              <div className="payments-form__group">
                <label htmlFor="pago-tipo">
                  Tipo de pago <span>*</span>
                </label>

                <select id="pago-tipo" value={idTipoPago} onChange={(e) => setIdTipoPago(e.target.value)} disabled={guardando} required>
                  <option value="">Selecciona un tipo de pago</option>

                  {tiposPago.map((tipo) => (
                    <option key={tipo.tpag_id_tipo_pago} value={tipo.tpag_id_tipo_pago}>
                      {tipo.tpag_nombre}
                    </option>
                  ))}
                </select>
              </div>

              {/* Monto */}
              <div className="payments-form__group">
                <label htmlFor="pago-monto">
                  Valor del pago <span>*</span>
                </label>

                <div className="payments-form__input-money">
                  <span>$</span>

                  <input
                    id="pago-monto"
                    type="number"
                    min="0.01"
                    max={saldoPendiente || undefined}
                    step="0.01"
                    value={monto}
                    onChange={(e) => setMonto(e.target.value)}
                    placeholder="Ej. 150000"
                    disabled={guardando || !pedidoSeleccionado || consultandoSaldo}
                    required
                  />
                </div>

                <small>El valor no puede superar el saldo pendiente.</small>
              </div>

              {/* Comprobante de pago */}
              <div className="payments-form__group">
                <label htmlFor="pago-comprobante">Comprobante de pago</label>

                <input
                  id="pago-comprobante"
                  type="file"
                  className="payments-form__file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={manejarComprobante}
                  disabled={guardando}
                />

                <small>Adjunta una imagen del comprobante. Formatos JPG, PNG o WEBP. Máximo 5 MB.</small>

                {errorComprobante && <small className="payments-form__file-error">{errorComprobante}</small>}

                {/* Previsualización */}
                {previsualizacion && (
                  <div className="payments-form__receipt-preview">
                    <img src={previsualizacion} alt="Previsualización del comprobante de pago" />

                    <button type="button" onClick={eliminarComprobante} disabled={guardando} aria-label="Quitar comprobante">
                      <X size={16} />
                      Quitar imagen
                    </button>

                    <small>{comprobante?.name}</small>
                  </div>
                )}
              </div>

              {/* Observaciones */}
              <div className="payments-form__group">
                <label htmlFor="pago-notas">Observaciones</label>

                <textarea
                  id="pago-notas"
                  rows="3"
                  maxLength={255}
                  value={notas}
                  onChange={(e) => setNotas(e.target.value)}
                  placeholder="Información adicional del pago..."
                  disabled={guardando}
                />

                <small>{notas.length}/255 caracteres</small>
              </div>

              {/* Botones */}
              <div className="payments-form__footer">
                <button type="button" className="payments-form__button payments-form__button--secondary" onClick={onCerrar} disabled={guardando}>
                  Cancelar
                </button>

                <button type="submit" className="payments-form__button payments-form__button--primary" disabled={guardando || cargando || consultandoSaldo || !pedidoSeleccionado}>
                  <CashCoin size={17} />

                  {guardando ? "Registrando..." : "Registrar pago"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
