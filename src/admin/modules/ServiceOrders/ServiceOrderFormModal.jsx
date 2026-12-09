import { useEffect, useMemo, useRef, useState } from "react";
import { Trash, X } from "react-bootstrap-icons";

const formatoCOP = new Intl.NumberFormat("es-CO", {
  style: "currency",
  currency: "COP",
  maximumFractionDigits: 0,
});

const formatearPesos = (valor) => {
  const numero = String(valor).replace(/\D/g, "");

  if (!numero) return "";

  return `$${new Intl.NumberFormat("es-CO").format(Number(numero))}`;
};

const limpiarPesos = (valor) => valor.replace(/\D/g, "");

const crearItem = (id) => ({
  id,
  detalleId: null,
  nombre: "",
  cantidad: "",
  valor_unitario: "",
  subtotal: "",
});

export default function ServiceOrderFormModal({ api, onClose, onCreated, ordenId = null, onUpdated }) {
  const siguienteId = useRef(3);
  const errorRef = useRef(null);

  const [clientes, setClientes] = useState([]);
  const [servicios, setServicios] = useState([]);
  const [cargandoOpciones, setCargandoOpciones] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [idCliente, setIdCliente] = useState("");
  const [idServicio, setIdServicio] = useState("");
  const [descuento, setDescuento] = useState("0");
  const [notas, setNotas] = useState("");
  const [items, setItems] = useState([crearItem(1), crearItem(2)]);

  const [cargandoOrden, setCargandoOrden] = useState(false);
  const [estadoOriginal, setEstadoOriginal] = useState("");
  const [estadoDestino, setEstadoDestino] = useState("Pendiente");

  const esEdicion = Boolean(ordenId);
  const esEnProceso = estadoOriginal === "En_proceso";
  const camposBloqueados = esEdicion && esEnProceso;

  const itemsActivos = items.filter((item) => {
    const cantidadVacia = item.cantidad.trim() === "";
    const valorVacio = item.valor_unitario.trim() === "";

    const tieneDatos = item.nombre.trim() !== "" || !cantidadVacia || !valorVacio || item.subtotal.trim() !== "";

    if (!tieneDatos) {
      return false;
    }

    return true;
  });

  const calcularSubtotalItem = (item) => {
    const cantidad = item.cantidad.trim();
    const valor = item.valor_unitario.trim();

    // Si ambos campos están vacíos, se utiliza el subtotal manual.
    if (cantidad === "" && valor === "") {
      const subtotalManual = Number(item.subtotal);

      return item.subtotal.trim() !== "" && Number.isSafeInteger(subtotalManual) && subtotalManual > 0 ? subtotalManual : 0;
    }

    // Si solo uno tiene información, el detalle todavía está incompleto.
    if (cantidad === "" || valor === "") {
      return 0;
    }

    const cantidadNumero = Number(cantidad);
    const valorNumero = Number(valor);

    if (!Number.isInteger(cantidadNumero) || cantidadNumero < 1 || cantidadNumero > 65535 || !Number.isSafeInteger(valorNumero) || valorNumero < 1) {
      return 0;
    }

    return cantidadNumero * valorNumero;
  };

  const [error, setError] = useState("");
  const [exito, setExito] = useState("");

  useEffect(() => {
    const cargarOpciones = async () => {
      try {
        setCargandoOpciones(true);
        setError("");

        const resultado = await api("/opciones");

        setClientes(resultado.clientes || []);
        setServicios(resultado.servicios || []);
      } catch (err) {
        setError(err.message || "No fue posible cargar los datos.");
      } finally {
        setCargandoOpciones(false);
      }
    };

    cargarOpciones();
  }, [api]);

  useEffect(() => {
    if (!ordenId) return;

    let activo = true;

    const cargarOrden = async () => {
      try {
        setCargandoOrden(true);
        setError("");

        const orden = await api(`/${ordenId}`);

        if (!activo) return;

        setIdCliente(String(orden.oser_id_cliente));
        setIdServicio(String(orden.oser_id_servicio));
        setDescuento(String(orden.oser_descuento ?? 0));
        setNotas(orden.oser_notas ?? "");

        setEstadoOriginal(orden.oser_estado);
        setEstadoDestino(orden.oser_estado);

        const itemsCargados = (orden.items ?? []).map((item) => ({
          id: item.deto_id_detalle_orden,
          detalleId: item.deto_id_detalle_orden,
          nombre: item.deto_nombre_producto ?? "",
          cantidad: item.deto_cantidad == null ? "" : String(item.deto_cantidad),
          valor_unitario: item.deto_valor_unitario == null ? "" : String(Math.round(Number(item.deto_valor_unitario))),
          subtotal: String(Math.round(Number(item.deto_subtotal))),
        }));

        siguienteId.current = Math.max(0, ...itemsCargados.map((item) => Number(item.id) || 0)) + 1;

        setItems([...itemsCargados, crearItem(siguienteId.current++)]);
      } catch (error) {
        if (activo) {
          setError(error.message || "No fue posible cargar la orden.");
        }
      } finally {
        if (activo) setCargandoOrden(false);
      }
    };

    cargarOrden();

    return () => {
      activo = false;
    };
  }, [ordenId, api]);

  useEffect(() => {
    const manejarEscape = (event) => {
      if (event.key === "Escape" && !guardando) {
        onClose();
      }
    };

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    document.addEventListener("keydown", manejarEscape);

    return () => {
      document.body.style.overflow = overflowAnterior;
      document.removeEventListener("keydown", manejarEscape);
    };
  }, [onClose, guardando]);

  const totales = useMemo(() => {
    const subtotal = itemsActivos.reduce((total, item) => {
      return total + calcularSubtotalItem(item);
    }, 0);

    const porcentaje = Number(descuento);
    const descuentoValor = Math.round(subtotal * (porcentaje / 100));

    const base = subtotal - descuentoValor;
    const iva = Math.round(base * 0.19);
    const total = base + iva;

    return {
      subtotal,
      descuento: descuentoValor,
      iva,
      total,
    };
  }, [itemsActivos, descuento]);

  const actualizarItem = (id, campo, valor) => {
    setItems((actuales) => {
      const actualizados = actuales.map((item) => {
        if (item.id !== id) {
          return item;
        }

        const valorLimpio = campo === "valor_unitario" || campo === "subtotal" ? limpiarPesos(valor) : valor;

        const itemModificado = { ...item, [campo]: valorLimpio };

        if (campo === "cantidad" || campo === "valor_unitario") {
          itemModificado.subtotal = "";
        }

        return itemModificado;
      });

      const ultimoItem = actualizados[actualizados.length - 1];

      if (ultimoItem?.id === id && ultimoItem.nombre.trim() !== "") {
        actualizados.push(crearItem(siguienteId.current++));
      }

      return actualizados;
    });
  };

  const manejarCambioMonetario = (event, id, campo) => {
    const input = event.target;
    const valorOriginal = input.value;
    const posicionOriginal = input.selectionStart ?? valorOriginal.length;

    const digitosAntesDelCursor = valorOriginal.slice(0, posicionOriginal).replace(/\D/g, "").length;

    const valorLimpio = limpiarPesos(valorOriginal);
    const valorFormateado = formatearPesos(valorLimpio);

    actualizarItem(id, campo, valorLimpio);

    requestAnimationFrame(() => {
      const digitos = valorFormateado.replace(/\D/g, "");

      if (!input.isConnected) return;

      if (digitosAntesDelCursor === 0) {
        input.setSelectionRange(valorFormateado.startsWith("$") ? 1 : 0, valorFormateado.startsWith("$") ? 1 : 0);
        return;
      }

      let encontrados = 0;
      let nuevaPosicion = valorFormateado.length;

      for (let i = 0; i < valorFormateado.length; i++) {
        if (/\d/.test(valorFormateado[i])) {
          encontrados++;

          if (encontrados === digitosAntesDelCursor) {
            nuevaPosicion = i + 1;
            break;
          }
        }
      }

      input.setSelectionRange(nuevaPosicion, nuevaPosicion);
    });
  };

  const agregarItem = () => {
    const id = siguienteId.current++;

    setItems((actuales) => [...actuales, crearItem(id)]);
  };

  const eliminarItem = (id) => {
    setItems((actuales) => {
      const restantes = actuales.filter((item) => item.id !== id);

      // Siempre conservamos como mínimo dos filas.
      if (restantes.length < 2) {
        restantes.push(crearItem(siguienteId.current++));
      }

      // Si la última fila tiene información, agregamos otra en espera.
      const ultimoItem = restantes[restantes.length - 1];

      if (ultimoItem.nombre.trim() !== "") {
        restantes.push(crearItem(siguienteId.current++));
      }

      return restantes;
    });
  };

  const validarFormulario = () => {
    if (notas.length > 500) {
      return "Las notas no pueden superar los 500 caracteres.";
    }

    if (esEdicion && esEnProceso) {
      return "";
    }
    if (!idCliente) {
      return "Selecciona un cliente.";
    }

    if (!idServicio) {
      return "Selecciona un servicio.";
    }

    const porcentaje = Number(descuento);

    if (descuento.trim() === "" || !Number.isInteger(porcentaje) || porcentaje < 0 || porcentaje > 100) {
      return "El descuento debe ser un número entero entre 0 y 100.";
    }

    if (itemsActivos.length === 0) {
      return "Agrega al menos un producto o pieza.";
    }

    for (let i = 0; i < itemsActivos.length; i++) {
      const item = itemsActivos[i];
      const numero = i + 1;

      const nombre = item.nombre.trim();
      const cantidadVacia = item.cantidad.trim() === "";
      const valorVacio = item.valor_unitario.trim() === "";
      const subtotalVacio = item.subtotal.trim() === "";

      if (nombre.length < 3) {
        return `El nombre del producto o pieza ${numero} debe tener al menos 3 caracteres.`;
      }

      if (nombre.length > 150) {
        return `El nombre del producto o pieza ${numero} supera los 150 caracteres.`;
      }

      if (cantidadVacia !== valorVacio) {
        return `Debes ingresar tanto la cantidad como el valor unitario del elemento ${numero}, o dejar ambos vacíos para ingresar el subtotal manualmente.`;
      }

      if (cantidadVacia && valorVacio) {
        if (subtotalVacio) {
          return `Ingresa el subtotal manual del elemento ${numero}.`;
        }

        const subtotal = Number(item.subtotal);

        if (!Number.isSafeInteger(subtotal) || subtotal < 1 || subtotal > 99999999) {
          return `El subtotal del elemento ${numero} debe ser un entero positivo y no superar $99.999.999.`;
        }
      } else {
        const cantidad = Number(item.cantidad);
        const valor = Number(item.valor_unitario);

        if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 65535) {
          return `La cantidad del elemento ${numero} no es válida.`;
        }

        if (!Number.isSafeInteger(valor) || valor < 1 || valor > 99999999) {
          return `El valor unitario del elemento ${numero} debe ser un entero positivo y no superar $99.999.999.`;
        }

        if (cantidad * valor > 99999999) {
          return `El subtotal del elemento ${numero} supera el máximo permitido de $99.999.999.`;
        }
      }
    }

    return "";
  };

  const registrarOrden = async (event) => {
    event.preventDefault();

    setError("");

    const mensajeValidacion = validarFormulario();

    if (mensajeValidacion) {
      setError(mensajeValidacion);

      requestAnimationFrame(() => {
        errorRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });

        errorRef.current?.focus({ preventScroll: true });
      });

      return;
    }

    try {
      setGuardando(true);

      let resultado;

      if (ordenId) {
        let datosActualizacion;

        if (estadoOriginal === "En_proceso") {
          datosActualizacion = {
            notas: notas.trim(),
            estado: estadoDestino,
          };
        } else {
          datosActualizacion = {
            id_cliente: Number(idCliente),
            id_servicio: Number(idServicio),
            descuento: Number(descuento),
            notas: notas.trim(),
            estado: estadoDestino,
            items: itemsActivos.map((item) => ({
              deto_id_detalle_orden: item.detalleId ?? undefined,
              nombre: item.nombre.trim(),
              cantidad: item.cantidad.trim() === "" ? null : Number(item.cantidad),
              valor_unitario: item.valor_unitario.trim() === "" ? null : Number(item.valor_unitario),
              subtotal: calcularSubtotalItem(item),
            })),
          };
        }

        resultado = await api(`/${ordenId}`, {
          method: "PUT",
          body: JSON.stringify(datosActualizacion),
        });

        setExito(resultado.mensaje || "La orden fue actualizada correctamente.");

        if (onUpdated) {
          try {
            await onUpdated();
          } catch (err) {
            console.error("No fue posible actualizar el listado:", err);
          }
        }
      } else {
        resultado = await api("", {
          method: "POST",
          body: JSON.stringify({
            id_cliente: Number(idCliente),
            id_servicio: Number(idServicio),
            descuento: Number(descuento),
            notas: notas.trim(),
            items: itemsActivos.map((item) => {
              const cantidadVacia = item.cantidad.trim() === "";
              const valorVacio = item.valor_unitario.trim() === "";

              return {
                nombre: item.nombre.trim(),
                cantidad: cantidadVacia ? null : Number(item.cantidad),
                valor_unitario: valorVacio ? null : Number(item.valor_unitario),
                subtotal: calcularSubtotalItem(item),
              };
            }),
          }),
        });

        setExito(resultado.mensaje || `La orden ${resultado.consecutivo || ""} fue registrada correctamente.`);

        if (onCreated) {
          try {
            await onCreated();
          } catch (err) {
            console.error("No fue posible actualizar el listado:", err);
          }
        }
      }
    } catch (err) {
      setError(err.message || "No fue posible guardar la orden.");
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div
      className="sor-modal"
      onClick={(event) => {
        if (event.target === event.currentTarget && !guardando) {
          onClose();
        }
      }}
    >
      <div className="sor-modal__overlay" onClick={() => !guardando && onClose()} />
      <div className="sor-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="sor-form-title">
        <div className="sor-modal__header">
          <div>
            <h2 id="sor-form-title">{esEdicion ? "Editar orden de servicio" : "Registrar orden de servicio"}</h2>
            <p>{esEdicion ? "Modifica la información permitida de la orden." : "Ingresa la información de la nueva orden."}</p>
          </div>

          <button type="button" className="sor-icon-btn" onClick={onClose} disabled={guardando} aria-label="Cerrar">
            <X />
          </button>
        </div>

        <div className="sor-modal__body">
          {exito ? (
            <div className="alert alert-success mb-0">
              <h5 className="mb-2">{esEdicion ? "Orden actualizada correctamente" : "Orden registrada correctamente"}</h5>
              <p className="mb-3">{exito}</p>

              <button type="button" className="btn btn-success" onClick={onClose}>
                Cerrar
              </button>
            </div>
          ) : (
            <form id="sor-register-form" noValidate onSubmit={registrarOrden}>
              {error && (
                <div ref={errorRef} className="alert alert-danger" role="alert" tabIndex={-1}>
                  {error}
                </div>
              )}

              {cargandoOpciones || cargandoOrden ? (
                <p className="text-center py-4">{cargandoOrden ? "Cargando orden de servicio..." : "Cargando clientes y servicios..."}</p>
              ) : (
                <>
                  <div className="row g-3 mb-4">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="sor-cliente">
                        Cliente *
                      </label>

                      <select id="sor-cliente" className="form-select" value={idCliente} onChange={(e) => setIdCliente(e.target.value)} disabled={camposBloqueados} required>
                        <option value="">Seleccionar cliente</option>

                        {clientes.map((cliente) => (
                          <option key={cliente.cli_id_cliente} value={cliente.cli_id_cliente}>
                            {cliente.cli_nombre}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="col-md-6">
                      <label className="form-label" htmlFor="sor-servicio">
                        Servicio *
                      </label>

                      <select id="sor-servicio" className="form-select" value={idServicio} onChange={(e) => setIdServicio(e.target.value)} disabled={camposBloqueados} required>
                        <option value="">Seleccionar servicio</option>

                        {servicios.map((servicio) => (
                          <option key={servicio.serv_id_servicio} value={servicio.serv_id_servicio}>
                            {servicio.serv_nombre}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <h5 className="mb-0">Productos o piezas recibidas</h5>
                  </div>

                  <div className="sor-items-list">
                    {items.map((item, index) => {
                      const esEnEspera = index === items.length - 1 && !item.nombre.trim() && !item.cantidad.trim() && !item.valor_unitario.trim() && !item.subtotal.trim();

                      const cantidadYValorCompletos = item.cantidad.trim() !== "" && item.valor_unitario.trim() !== "";

                      const subtotalAutomatico = cantidadYValorCompletos;

                      return (
                        <div className={`sor-item-row ${esEnEspera ? "sor-item-row--waiting" : ""}`} key={item.id}>
                          <div className="sor-item-field sor-item-name">
                            <label className="form-label">Producto o pieza</label>
                            <input
                              type="text"
                              className="form-control"
                              maxLength={150}
                              value={item.nombre}
                              onChange={(e) => actualizarItem(item.id, "nombre", e.target.value)}
                              disabled={camposBloqueados}
                              placeholder="Ej. Pieza metálica"
                            />
                          </div>

                          <div className="sor-item-field">
                            <label className="form-label">Cantidad</label>
                            <input
                              type="number"
                              className="form-control"
                              min="1"
                              max="65535"
                              step="1"
                              value={item.cantidad}
                              onChange={(e) => actualizarItem(item.id, "cantidad", e.target.value)}
                              onWheel={(e) => e.currentTarget.blur()}
                              disabled={camposBloqueados}
                              placeholder="—"
                            />
                          </div>

                          <div className="sor-item-field">
                            <label className="form-label">Valor unitario</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              className="form-control"
                              value={formatearPesos(item.valor_unitario)}
                              onChange={(e) => manejarCambioMonetario(e, item.id, "valor_unitario")}
                              disabled={camposBloqueados}
                              placeholder="—"
                            />
                          </div>

                          <div className="sor-item-field">
                            <label className="form-label">Subtotal (COP)</label>
                            <input
                              type="text"
                              inputMode="numeric"
                              className="form-control"
                              value={subtotalAutomatico ? formatearPesos(calcularSubtotalItem(item) || "") : formatearPesos(item.subtotal)}
                              onChange={(e) => manejarCambioMonetario(e, item.id, "subtotal")}
                              placeholder={subtotalAutomatico ? "Calculado" : "Subtotal manual"}
                              readOnly={subtotalAutomatico}
                              disabled={camposBloqueados || (!cantidadYValorCompletos && (item.cantidad.trim() !== "" || item.valor_unitario.trim() !== ""))}
                            />
                          </div>

                          <div className="sor-item-actions">
                            {!esEnEspera && items.length > 1 && (
                              <button
                                type="button"
                                className="btn btn-outline-danger btn-sm"
                                onClick={() => eliminarItem(item.id)}
                                aria-label={`Eliminar elemento ${index + 1}`}
                                disabled={camposBloqueados}
                                title="Eliminar elemento"
                              >
                                <Trash />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="row g-3 mt-2">
                    <div className="col-md-6">
                      <label className="form-label" htmlFor="sor-descuento">
                        Descuento (%)
                      </label>

                      <input
                        id="sor-descuento"
                        type="number"
                        className="form-control"
                        min="0"
                        max="100"
                        step="1"
                        value={descuento}
                        disabled={camposBloqueados}
                        onChange={(e) => setDescuento(e.target.value)}
                        onWheel={(e) => e.currentTarget.blur()}
                      />
                    </div>

                    <div className="col-md-6">
                      <label className="form-label" htmlFor="sor-notas">
                        Notas
                      </label>

                      <textarea
                        id="sor-notas"
                        className="form-control"
                        rows="2"
                        maxLength={500}
                        value={notas}
                        onChange={(e) => setNotas(e.target.value)}
                        placeholder="Observaciones de la orden..."
                      />
                    </div>
                    {esEdicion && (
                      <div className="col-md-6">
                        <label className="form-label" htmlFor="sor-estado">
                          Estado de la orden
                        </label>

                        <select id="sor-estado" className="form-select" value={estadoDestino} onChange={(e) => setEstadoDestino(e.target.value)}>
                          {estadoOriginal === "Pendiente" ? (
                            <>
                              <option value="Pendiente">Pendiente</option>
                              <option value="En_proceso">En proceso</option>
                            </>
                          ) : (
                            <>
                              <option value="En_proceso">En proceso</option>
                              <option value="Listo">Listo</option>
                            </>
                          )}
                        </select>
                      </div>
                    )}
                  </div>

                  <div className="border rounded p-3 mt-4">
                    <h5 className="mb-3">Resumen económico</h5>

                    <div className="d-flex justify-content-between mb-2">
                      <span>Subtotal</span>
                      <strong>{formatoCOP.format(totales.subtotal)}</strong>
                    </div>

                    <div className="d-flex justify-content-between mb-2">
                      <span>Descuento ({descuento || 0}%)</span>
                      <strong>- {formatoCOP.format(totales.descuento)}</strong>
                    </div>

                    <div className="d-flex justify-content-between mb-2">
                      <span>IVA (19%)</span>
                      <strong>{formatoCOP.format(totales.iva)}</strong>
                    </div>

                    <hr />

                    <div className="d-flex justify-content-between">
                      <strong>Total</strong>
                      <strong>{formatoCOP.format(totales.total)}</strong>
                    </div>
                  </div>

                  <p className="text-muted small mt-3 mb-0">* Campos obligatorios</p>
                </>
              )}
            </form>
          )}
        </div>

        {!exito && (
          <div className="sor-modal__footer">
            <button type="button" className="sor-btn sor-btn--outline" onClick={onClose} disabled={guardando}>
              Cancelar
            </button>

            <button type="submit" form="sor-register-form" className="sor-btn sor-btn--primary" disabled={guardando || cargandoOpciones || cargandoOrden}>
              {guardando ? (esEdicion ? "Guardando cambios..." : "Registrando...") : esEdicion ? "Guardar cambios" : "Registrar orden"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
