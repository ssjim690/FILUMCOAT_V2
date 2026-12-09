// ============================================================
// Rutas básicas del CRUD de órdenes de servicio (PANEL).
// ============================================================

const express = require("express");
const conexion = require("../database");
const authMiddleware = require("../middlewares/auth");
const requirePermission = require("../middlewares/permissions");
const crypto = require("crypto");
const router = express.Router();

router.use(authMiddleware, requirePermission("ordenes", "ver"));

// ------------------------------------------------------------
// GET /api/ordenes/opciones — clientes y servicios activos
// ------------------------------------------------------------
router.get("/opciones", async (req, res) => {
    try {
        const [clientes] = await conexion.query(
            `SELECT cli_id_cliente, cli_nombre, cli_tipo
       FROM cliente
       WHERE cli_estado = 'Activo'
       ORDER BY cli_nombre ASC`,
        );

        const [servicios] = await conexion.query(
            `SELECT serv_id_servicio, serv_nombre, serv_detalle, serv_dirigido_a
       FROM servicio
       WHERE serv_estado = 'Activo'
       ORDER BY serv_nombre ASC`,
        );

        res.set("Cache-Control", "no-store");
        return res.json({ clientes, servicios });
    } catch (error) {
        console.error("Error al consultar opciones de órdenes de servicio:", error.message);
        return res.status(500).json({
            mensaje: "No fue posible cargar los clientes y servicios.",
        });
    }
});

// ------------------------------------------------------------
// GET /api/ordenes — listado de órdenes
// ------------------------------------------------------------
router.get("/", async (req, res) => {
    try {
        const [ordenes] = await conexion.query(
            `SELECT o.oser_id_orden_servicio,
              o.oser_consecutivo,
              o.oser_id_cliente,
              o.oser_id_servicio,
              o.oser_fecha_registro,
              o.oser_estado,
              o.oser_estado_pago,
              o.oser_estado_entrega,
              o.oser_notas,
              o.oser_motivo_cancelacion,
              o.oser_subtotal,
              o.oser_descuento,
              o.oser_iva,
              o.oser_total,
              c.cli_nombre,
              c.cli_tipo,
              c.cli_correo,
              s.serv_nombre,
              (SELECT GROUP_CONCAT(DISTINCT d.deto_nombre_producto
                                      ORDER BY d.deto_nombre_producto
                                      SEPARATOR ', ')
               FROM detalle_orden d
               WHERE d.deto_id_orden_servicio = o.oser_id_orden_servicio) AS productos,
              (SELECT COUNT(*)
               FROM detalle_orden d
               WHERE d.deto_id_orden_servicio = o.oser_id_orden_servicio) AS cantidad_items
       FROM orden_servicio o
       INNER JOIN cliente c ON c.cli_id_cliente = o.oser_id_cliente
       INNER JOIN servicio s ON s.serv_id_servicio = o.oser_id_servicio
       ORDER BY o.oser_fecha_registro DESC, o.oser_id_orden_servicio DESC`,
        );

        res.set("Cache-Control", "no-store");
        return res.json(ordenes);
    } catch (error) {
        console.error("Error al consultar órdenes de servicio:", error.message);
        return res.status(500).json({
            mensaje: "Error al consultar las órdenes de servicio.",
        });
    }
});

const ErrorNegocio = class extends Error {
    constructor(status, mensaje) {
        super(mensaje);
        this.status = status;
    }
}

function idValido(valor) {
    const numero = Number(valor);
    return Number.isInteger(numero) && numero > 0 ? numero : null;
}

function enteroValido(valor) {
    if (valor === null || valor === undefined || valor === "") return NaN;
    return Number(valor);
}

function idUsuario(req) {
    const id = Number(req.user?.id);
    return Number.isInteger(id) && id > 0 ? id : null;
}

function validarPesoEntero(valor, campo, permitirCeroDecimal = false) {
    if (valor === null || valor === undefined || valor === "") return null;

    if (typeof valor === "number") {
        if (!Number.isInteger(valor) || valor <= 0) {
            throw new ErrorNegocio(400, `${campo} debe ser un número entero positivo.`);
        }
        if (valor > 99999999) {
            throw new ErrorNegocio(400, `${campo} supera el máximo permitido por el campo decimal.`);
        }
        return BigInt(valor);
    }

    if (typeof valor !== "string") {
        throw new ErrorNegocio(400, `${campo} debe ser un número entero positivo.`);
    }

    const texto = valor.trim();
    const enteroValido = /^\d+$/.test(texto);
    const almacenadoComoDecimalEntero = permitirCeroDecimal && /^\d+\.00$/.test(texto);

    if (!enteroValido && !almacenadoComoDecimalEntero) {
        throw new ErrorNegocio(400, `${campo} debe ser un número entero de pesos, sin decimales.`);
    }

    const parteEntera = texto.split(".")[0];
    const pesos = BigInt(parteEntera);

    if (pesos <= 0n) {
        throw new ErrorNegocio(400, `${campo} debe ser estrictamente mayor que cero.`);
    }
    if (pesos > 99999999n) {
        throw new ErrorNegocio(400, `${campo} supera el máximo permitido por el campo decimal.`);
    }

    return pesos;
}

function pesosATexto(pesos) {
    return `${pesos}.00`;
}

function redondearPeso(numerador, divisor) {
    const cociente = numerador / divisor;
    const residuo = numerador % divisor;
    return residuo * 2n >= divisor ? cociente + 1n : cociente;
}

async function conTransaccion(req, res, mensajeError, fn, status) {
    const uid = idUsuario(req);
    if (!uid) return res.status(401).json({ mensaje: "La sesión no es válida." });

    let conn;
    try {
        conn = await conexion.getConnection();
        await conn.beginTransaction();
        await conn.query("SET @usuario_id = ?", [uid]);
        const resultado = await fn(conn, uid);
        await conn.commit();
        const statusFinal = status ?? (req.method === "POST" ? 201 : 200);
        return res.status(statusFinal).json(resultado);
    } catch (error) {
        if (conn) await conn.rollback();
        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({ mensaje: error.message });
        }
        console.error(`${mensajeError}:`, error.message);
        return res.status(500).json({ mensaje: `${mensajeError}.` });
    } finally {
        if (conn) conn.release();
    }
}

function validarLineas(items, permitirCeroDecimalEnExistentes = false) {
    const lineas = [];
    let subtotalGeneralPesos = 0n;

    if (!Array.isArray(items) || items.length === 0) {
        throw new ErrorNegocio(400, "La orden debe incluir al menos un ítem.");
    }

    for (const item of items) {
        if (!item || typeof item !== "object") {
            throw new ErrorNegocio(400, "Cada ítem debe ser un objeto válido.");
        }

        const nombre = String(item.deto_nombre_producto ?? item.nombre_producto ?? item.nombre ?? "").trim();
        if (!nombre) throw new ErrorNegocio(400, "Cada ítem necesita un nombre de producto.");
        if (nombre.length > 150) {
            throw new ErrorNegocio(400, "El nombre del producto no puede superar los 150 caracteres.");
        }

        const cantidadCruda = item.deto_cantidad ?? item.cantidad;
        const valorCrudo = item.deto_valor_unitario ?? item.valor_unitario ?? item.precio;
        const subtotalCrudo = item.deto_subtotal ?? item.subtotal;

        const tieneCantidad = cantidadCruda !== null && cantidadCruda !== undefined && cantidadCruda !== "";
        const tieneValor = valorCrudo !== null && valorCrudo !== undefined && valorCrudo !== "";

        let cantidad = null;
        let valorUnitarioPesos = null;

        if (tieneCantidad) {
            cantidad = enteroValido(cantidadCruda);
            if (!Number.isInteger(cantidad) || cantidad <= 0 || cantidad > 65535) {
                throw new ErrorNegocio(400, `La cantidad de ${nombre} debe ser un entero entre 1 y 65535.`);
            }
        }

        if (tieneValor) {
            valorUnitarioPesos = validarPesoEntero(
                valorCrudo,
                `El valor unitario de ${nombre}`,
                permitirCeroDecimalEnExistentes,
            );
        }

        if (tieneCantidad !== tieneValor) {
            throw new ErrorNegocio(
                400,
                `Debes ingresar tanto la cantidad como el valor unitario de ${nombre}, o dejar ambos vacíos para ingresar el subtotal manualmente.`
            );
        }

        let subtotalPesos;

        if (tieneCantidad && tieneValor) {
            subtotalPesos = valorUnitarioPesos * BigInt(cantidad);
        } else {
            subtotalPesos = validarPesoEntero(
                subtotalCrudo,
                `El subtotal de ${nombre}`,
                permitirCeroDecimalEnExistentes,
            );

            if (subtotalPesos === null) {
                throw new ErrorNegocio(
                    400,
                    `El subtotal de ${nombre} es obligatorio cuando no se ingresan cantidad y valor unitario.`
                );
            }
        }

        if (subtotalPesos > 99999999n) {
            throw new ErrorNegocio(400, `El subtotal de ${nombre} supera el máximo permitido por el campo decimal.`);
        }

        subtotalGeneralPesos += subtotalPesos;
        lineas.push({
            id: idValido(item.deto_id_detalle_orden ?? item.detalle_id ?? item.id),
            nombre,
            cantidad,
            valorUnitarioPesos,
            subtotalPesos,
        });
    }

    if (subtotalGeneralPesos <= 0n || subtotalGeneralPesos > 99999999n) {
        throw new ErrorNegocio(400, "El subtotal general debe ser mayor que cero y válido para los campos monetarios.");
    }

    return { lineas, subtotalGeneralPesos };
}

function calcularTotales(subtotalGeneralPesos, descuento) {
    const descuentoPesos = redondearPeso(subtotalGeneralPesos * BigInt(descuento), 100n);
    const baseDespuesDescuento = subtotalGeneralPesos - descuentoPesos;
    const ivaPesos = redondearPeso(baseDespuesDescuento * 19n, 100n);
    const totalPesos = baseDespuesDescuento + ivaPesos;

    if (ivaPesos > 99999999n || totalPesos > 99999999n) {
        throw new ErrorNegocio(400, "Los valores calculados superan el máximo permitido por los campos monetarios.");
    }

    return { descuentoPesos, baseDespuesDescuento, ivaPesos, totalPesos };
}

// ------------------------------------------------------------
// POST /api/ordenes — crear orden de servicio
// ------------------------------------------------------------
router.post("/", async (req, res) => {
    const body = req.body || {};
    const idCliente = idValido(body.id_cliente);
    const idServicio = idValido(body.id_servicio);

    if (!idCliente) return res.status(400).json({ mensaje: "Debes seleccionar un cliente." });
    if (!idServicio) return res.status(400).json({ mensaje: "Debes seleccionar un servicio." });

    const descuento = enteroValido(body.descuento ?? 0);
    if (!Number.isInteger(descuento) || descuento < 0 || descuento > 100) {
        return res.status(400).json({ mensaje: "El descuento debe ser un entero entre 0 y 100." });
    }

    const notas = body.notas ? String(body.notas).trim() : "";
    if (notas.length > 500) {
        return res.status(400).json({ mensaje: "Las notas no pueden superar los 500 caracteres." });
    }

    let lineas;
    let subtotalGeneralPesos;
    try {
        const resultadoItems = validarLineas(body.items);
        lineas = resultadoItems.lineas;
        subtotalGeneralPesos = resultadoItems.subtotalGeneralPesos;
    } catch (error) {
        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({ mensaje: error.message });
        }
        throw error;
    }

    if (subtotalGeneralPesos <= 0n || subtotalGeneralPesos > 99999999n) {
        return res.status(400).json({ mensaje: "El subtotal general debe ser mayor que cero y válido para los campos monetarios." });
    }

    const { descuentoPesos, baseDespuesDescuento, ivaPesos, totalPesos } = calcularTotales(subtotalGeneralPesos, descuento);

    return conTransaccion(req, res, "No fue posible crear la orden de servicio", async (conn) => {
        const [clientes] = await conn.query(
            "SELECT cli_estado FROM cliente WHERE cli_id_cliente = ? FOR UPDATE",
            [idCliente],
        );
        if (clientes.length === 0) throw new ErrorNegocio(400, "El cliente seleccionado no existe.");
        if (clientes[0].cli_estado !== "Activo") {
            throw new ErrorNegocio(409, "El cliente seleccionado no está activo.");
        }

        const [servicios] = await conn.query(
            "SELECT serv_estado FROM servicio WHERE serv_id_servicio = ? FOR UPDATE",
            [idServicio],
        );
        if (servicios.length === 0) throw new ErrorNegocio(400, "El servicio seleccionado no existe.");
        if (servicios[0].serv_estado !== "Activo") {
            throw new ErrorNegocio(409, "El servicio seleccionado no está activo.");
        }

        const [resultado] = await conn.query(
            `INSERT INTO orden_servicio
       (oser_id_servicio, oser_id_cliente, oser_total, oser_notas,
        oser_consecutivo, oser_subtotal, oser_iva, oser_descuento)
       VALUES (?, ?, 0, ?, ?, 0, 0, ?)`,
            [idServicio, idCliente, notas || null, consecutivoTemporal(), descuento],
        );

        const idOrden = resultado.insertId;

        for (const linea of lineas) {
            await conn.query(
                `INSERT INTO detalle_orden
         (deto_id_orden_servicio, deto_nombre_producto, deto_cantidad,
          deto_valor_unitario, deto_subtotal)
         VALUES (?, ?, ?, ?, ?)`,
                [
                    idOrden,
                    linea.nombre,
                    linea.cantidad,
                    linea.valorUnitarioPesos === null ? null : pesosATexto(linea.valorUnitarioPesos),
                    pesosATexto(linea.subtotalPesos),
                ],
            );
        }

        await conn.query(
            `UPDATE orden_servicio
       SET oser_consecutivo = ?, oser_subtotal = ?, oser_iva = ?, oser_total = ?
       WHERE oser_id_orden_servicio = ?`,
            [
                `ORD-${idOrden}`,
                pesosATexto(subtotalGeneralPesos),
                pesosATexto(ivaPesos),
                pesosATexto(totalPesos),
                idOrden,
            ],
        );

        return {
            ok: true,
            mensaje: `Orden de servicio ${`ORD-${idOrden}`} creada correctamente.`,
            id: idOrden,
            consecutivo: `ORD-${idOrden}`,
        };
    });
});

// ------------------------------------------------------------
// GET /api/ordenes/:id — detalle completo
// ------------------------------------------------------------
router.get("/:id", async (req, res) => {
    const idOrden = idValido(req.params.id);
    if (!idOrden) return res.status(400).json({ mensaje: "El ID de la orden no es válido." });

    try {
        const [ordenes] = await conexion.query(
            `SELECT o.*,
                    c.cli_nombre, c.cli_tipo, c.cli_tipo_documento, c.cli_numero_documento,
                    c.cli_telefono, c.cli_correo, c.cli_domicilio, c.cli_ciudad,
                    s.serv_nombre, s.serv_detalle, s.serv_dirigido_a
             FROM orden_servicio o
             INNER JOIN cliente c ON c.cli_id_cliente = o.oser_id_cliente
             INNER JOIN servicio s ON s.serv_id_servicio = o.oser_id_servicio
             WHERE o.oser_id_orden_servicio = ?`,
            [idOrden],
        );

        if (ordenes.length === 0) {
            return res.status(404).json({ mensaje: "Orden de servicio no encontrada." });
        }

        const [items] = await conexion.query(
            `SELECT deto_id_detalle_orden, deto_nombre_producto,
                    deto_cantidad, deto_valor_unitario, deto_subtotal
             FROM detalle_orden
             WHERE deto_id_orden_servicio = ?
             ORDER BY deto_id_detalle_orden ASC`,
            [idOrden],
        );

        res.set("Cache-Control", "no-store");
        return res.json({ ...ordenes[0], items });
    } catch (error) {
        console.error("Error al consultar la orden de servicio:", error.message);
        return res.status(500).json({ mensaje: "Error al consultar la orden de servicio." });
    }
});

// ------------------------------------------------------------
// PUT /api/ordenes/:id — editar según el estado actual
// ------------------------------------------------------------
router.put("/:id", async (req, res) => {
    const idOrden = idValido(req.params.id);
    if (!idOrden) return res.status(400).json({ mensaje: "El ID de la orden no es válido." });

    const body = req.body || {};

    return conTransaccion(req, res, "No fue posible actualizar la orden de servicio", async (conn) => {
        const [ordenes] = await conn.query(
            `SELECT oser_id_cliente, oser_id_servicio, oser_estado,
                    oser_notas, oser_descuento
             FROM orden_servicio
             WHERE oser_id_orden_servicio = ?
             FOR UPDATE`,
            [idOrden],
        );

        if (ordenes.length === 0) throw new ErrorNegocio(404, "Orden de servicio no encontrada.");

        const orden = ordenes[0];
        const estado = orden.oser_estado;

        if (estado === "Cancelado") {
            throw new ErrorNegocio(409, "La orden está cancelada y no se puede modificar ni reactivar.");
        }
        if (estado === "Listo") {
            throw new ErrorNegocio(409, "La orden está lista y solo permite consulta.");
        }

        const estadoSolicitado = body.estado ?? body.oser_estado ?? body.estado_orden;
        const camposProtegidosPago = Object.prototype.hasOwnProperty.call(body, "oser_estado_pago")
            || Object.prototype.hasOwnProperty.call(body, "estado_pago");
        const camposProtegidosEntrega = Object.prototype.hasOwnProperty.call(body, "oser_estado_entrega")
            || Object.prototype.hasOwnProperty.call(body, "estado_entrega");

        if (camposProtegidosPago || camposProtegidosEntrega) {
            throw new ErrorNegocio(400, "Los estados de pago y entrega no se pueden editar desde este CRUD.");
        }

        if (estadoSolicitado !== undefined && estadoSolicitado !== null && estadoSolicitado !== "") {
            if (estadoSolicitado !== "Pendiente" && estadoSolicitado !== "En_proceso" && estadoSolicitado !== "Listo") {
                throw new ErrorNegocio(400, "El estado solicitado no es válido.");
            }
            if (estado === "Pendiente" && estadoSolicitado !== "Pendiente" && estadoSolicitado !== "En_proceso") {
                throw new ErrorNegocio(409, "Una orden pendiente no puede pasar directamente a Listo.");
            }
            if (estado === "En_proceso" && estadoSolicitado !== "En_proceso" && estadoSolicitado !== "Listo") {
                throw new ErrorNegocio(409, "Desde En_proceso solo se puede conservar el estado o pasar a Listo.");
            }
        }

        if (estado === "En_proceso") {
            const cambiosProhibidos = [
                "id_cliente", "oser_id_cliente", "cliente",
                "id_servicio", "oser_id_servicio", "servicio",
                "items", "detalles", "deto_nombre_producto",
                "descuento", "oser_descuento",
            ];

            if (cambiosProhibidos.some((campo) => Object.prototype.hasOwnProperty.call(body, campo))) {
                throw new ErrorNegocio(409, "En estado En_proceso solo se permiten notas y la transición a Listo.");
            }

            let notasEnProceso = orden.oser_notas;
            if (Object.prototype.hasOwnProperty.call(body, "notas")) {
                notasEnProceso = body.notas ? String(body.notas).trim() : "";
            }
            if (notasEnProceso && notasEnProceso.length > 500) {
                throw new ErrorNegocio(400, "Las notas no pueden superar los 500 caracteres.");
            }

            await conn.query(
                "UPDATE orden_servicio SET oser_notas = ?, oser_estado = ? WHERE oser_id_orden_servicio = ?",
                [notasEnProceso || null, estadoSolicitado || "En_proceso", idOrden],
            );

            return { ok: true, mensaje: `Orden de servicio ${`ORD-${idOrden}`} actualizada correctamente.` };
        }

        const idCliente = Object.prototype.hasOwnProperty.call(body, "id_cliente")
            ? idValido(body.id_cliente)
            : Object.prototype.hasOwnProperty.call(body, "oser_id_cliente")
                ? idValido(body.oser_id_cliente)
                : orden.oser_id_cliente;
        const idServicio = Object.prototype.hasOwnProperty.call(body, "id_servicio")
            ? idValido(body.id_servicio)
            : Object.prototype.hasOwnProperty.call(body, "oser_id_servicio")
                ? idValido(body.oser_id_servicio)
                : orden.oser_id_servicio;

        if (!idCliente) throw new ErrorNegocio(400, "Debes seleccionar un cliente válido.");
        if (!idServicio) throw new ErrorNegocio(400, "Debes seleccionar un servicio válido.");

        const [clientes] = await conn.query(
            "SELECT cli_estado FROM cliente WHERE cli_id_cliente = ? FOR UPDATE",
            [idCliente],
        );
        if (clientes.length === 0) throw new ErrorNegocio(400, "El cliente seleccionado no existe.");
        if (clientes[0].cli_estado !== "Activo") throw new ErrorNegocio(409, "El cliente seleccionado no está activo.");

        const [servicios] = await conn.query(
            "SELECT serv_estado FROM servicio WHERE serv_id_servicio = ? FOR UPDATE",
            [idServicio],
        );
        if (servicios.length === 0) throw new ErrorNegocio(400, "El servicio seleccionado no existe.");
        if (servicios[0].serv_estado !== "Activo") throw new ErrorNegocio(409, "El servicio seleccionado no está activo.");

        const descuento = Object.prototype.hasOwnProperty.call(body, "descuento")
            ? enteroValido(body.descuento)
            : Object.prototype.hasOwnProperty.call(body, "oser_descuento")
                ? enteroValido(body.oser_descuento)
                : Number(orden.oser_descuento);

        if (!Number.isInteger(descuento) || descuento < 0 || descuento > 100) {
            throw new ErrorNegocio(400, "El descuento debe ser un entero entre 0 y 100.");
        }

        const notas = Object.prototype.hasOwnProperty.call(body, "notas")
            ? (body.notas ? String(body.notas).trim() : "")
            : (orden.oser_notas ? String(orden.oser_notas) : "");
        if (notas.length > 500) throw new ErrorNegocio(400, "Las notas no pueden superar los 500 caracteres.");

        let lineas;
        let subtotalGeneralPesos;
        try {
            const resultadoItems = Object.prototype.hasOwnProperty.call(body, "items") || Object.prototype.hasOwnProperty.call(body, "detalles")
                ? validarLineas(body.items ?? body.detalles)
                : await (async () => {
                    const [detallesActuales] = await conn.query(
                        `SELECT deto_id_detalle_orden,
                                deto_nombre_producto,
                                deto_cantidad,
                                deto_valor_unitario,
                                deto_subtotal
                         FROM detalle_orden
                         WHERE deto_id_orden_servicio = ?
                         FOR UPDATE`,
                        [idOrden],
                    );
                    return validarLineas(detallesActuales.map((d) => ({
                        deto_id_detalle_orden: d.deto_id_detalle_orden,
                        deto_nombre_producto: d.deto_nombre_producto,
                        deto_cantidad: d.deto_cantidad,
                        deto_valor_unitario: d.deto_valor_unitario,
                        deto_subtotal: d.deto_subtotal,
                    })), true);
                })();
            lineas = resultadoItems.lineas;
            subtotalGeneralPesos = resultadoItems.subtotalGeneralPesos;
        } catch (error) {
            if (error instanceof ErrorNegocio) {
                throw error;
            }
            throw error;
        }

        const totales = calcularTotales(subtotalGeneralPesos, descuento);

        if (Object.prototype.hasOwnProperty.call(body, "items") || Object.prototype.hasOwnProperty.call(body, "detalles")) {
            const [actuales] = await conn.query(
                "SELECT deto_id_detalle_orden FROM detalle_orden WHERE deto_id_orden_servicio = ? FOR UPDATE",
                [idOrden],
            );
            const idsActuales = new Set(actuales.map((d) => d.deto_id_detalle_orden));
            const idsEnviados = new Set();

            for (const linea of lineas) {
                if (linea.id) {
                    if (!idsActuales.has(linea.id)) {
                        throw new ErrorNegocio(400, "Uno de los detalles no pertenece a esta orden.");
                    }
                    idsEnviados.add(linea.id);

                    await conn.query(
                        `UPDATE detalle_orden
                         SET deto_nombre_producto = ?, deto_cantidad = ?,
                             deto_valor_unitario = ?, deto_subtotal = ?
                         WHERE deto_id_detalle_orden = ? AND deto_id_orden_servicio = ?`,
                        [
                            linea.nombre,
                            linea.cantidad,
                            linea.valorUnitarioPesos === null ? null : pesosATexto(linea.valorUnitarioPesos),
                            pesosATexto(linea.subtotalPesos),
                            linea.id,
                            idOrden,
                        ],
                    );
                }
            }

            for (const idActual of idsActuales) {
                if (!idsEnviados.has(idActual)) {
                    await conn.query("DELETE FROM detalle_orden WHERE deto_id_detalle_orden = ? AND deto_id_orden_servicio = ?", [idActual, idOrden]);
                }
            }

            for (const linea of lineas) {
                if (!linea.id) {
                    await conn.query(
                        `INSERT INTO detalle_orden
                         (deto_id_orden_servicio, deto_nombre_producto, deto_cantidad,
                          deto_valor_unitario, deto_subtotal)
                         VALUES (?, ?, ?, ?, ?)`,
                        [
                            idOrden,
                            linea.nombre,
                            linea.cantidad,
                            linea.valorUnitarioPesos === null ? null : pesosATexto(linea.valorUnitarioPesos),
                            pesosATexto(linea.subtotalPesos),
                        ],
                    );
                }
            }
        }

        await conn.query(
            `UPDATE orden_servicio
             SET oser_id_cliente = ?, oser_id_servicio = ?, oser_notas = ?,
                 oser_descuento = ?, oser_subtotal = ?, oser_iva = ?, oser_total = ?,
                 oser_estado = ?
             WHERE oser_id_orden_servicio = ?`,
            [
                idCliente,
                idServicio,
                notas || null,
                descuento,
                pesosATexto(subtotalGeneralPesos),
                pesosATexto(totales.ivaPesos),
                pesosATexto(totales.totalPesos),
                estadoSolicitado === "En_proceso" ? "En_proceso" : "Pendiente",
                idOrden,
            ],
        );

        return { ok: true, mensaje: `Orden de servicio ${`ORD-${idOrden}`} actualizada correctamente.` };
    });
});

// ------------------------------------------------------------
// POST /api/ordenes/:id/cancelar — cancelación con motivo
// ------------------------------------------------------------
router.post("/:id/cancelar", async (req, res) => {
    const idOrden = idValido(req.params.id);
    if (!idOrden) return res.status(400).json({ mensaje: "El ID de la orden no es válido." });

    const motivo = req.body?.motivo ?? req.body?.oser_motivo_cancelacion;
    const motivoTexto = motivo ? String(motivo).trim() : "";

    if (!motivoTexto) {
        return res.status(400).json({ mensaje: "El motivo de cancelación es obligatorio." });
    }
    if (motivoTexto.length > 255) {
        return res.status(400).json({ mensaje: "El motivo no puede superar los 255 caracteres." });
    }

    return conTransaccion(req, res, "No fue posible cancelar la orden de servicio", async (conn) => {
        const [ordenes] = await conn.query(
            "SELECT oser_estado FROM orden_servicio WHERE oser_id_orden_servicio = ? FOR UPDATE",
            [idOrden],
        );

        if (ordenes.length === 0) throw new ErrorNegocio(404, "Orden de servicio no encontrada.");

        const estado = ordenes[0].oser_estado;
        if (estado === "Cancelado") {
            throw new ErrorNegocio(409, "La orden ya estaba cancelada.");
        }
        if (estado !== "Pendiente" && estado !== "En_proceso") {
            throw new ErrorNegocio(409, "Solo se pueden cancelar órdenes Pendientes o En proceso.");
        }

        await conn.query(
            `UPDATE orden_servicio
             SET oser_estado = 'Cancelado', oser_motivo_cancelacion = ?
             WHERE oser_id_orden_servicio = ?`,
            [motivoTexto, idOrden],
        );

        return {
            ok: true,
            mensaje: `Orden de servicio ${`ORD-${idOrden}`} cancelada correctamente.`,
        };
    }, 200);
});

function consecutivoTemporal() {
    const aleatorio = crypto.randomBytes(4).toString("base64url").slice(0, 7);
    return `TMP${aleatorio}`;
}

module.exports = router;
