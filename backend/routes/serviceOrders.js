const express = require("express");
const router = express.Router();

const conexion = require("../database");
const authMiddleware = require("../middlewares/auth");
const requirePermission = require("../middlewares/permissions");

router.use(
    authMiddleware,
    requirePermission("ordenes")
);

// GET: consultar todas las órdenes de servicio.
router.get("/", async (req, res) => {
    try {
        const [ordenes] = await conexion.execute(`
      SELECT
        o.oser_id_orden_servicio,
        o.oser_consecutivo,
        o.oser_fecha_registro,
        o.oser_estado,
        o.oser_subtotal,
        o.oser_iva,
        o.oser_descuento,
        o.oser_total,
        o.oser_notas,
        c.cli_id_cliente,
        c.cli_nombre,
        s.serv_id_servicio,
        s.serv_nombre,
        COUNT(d.deto_id_detalle_orden) AS cantidad_detalles
      FROM orden_servicio o
      INNER JOIN cliente c ON c.cli_id_cliente = o.oser_id_cliente
      INNER JOIN servicio s ON s.serv_id_servicio = o.oser_id_servicio
      LEFT JOIN detalle_orden d ON d.deto_id_orden_servicio = o.oser_id_orden_servicio
      GROUP BY
        o.oser_id_orden_servicio,
        o.oser_consecutivo,
        o.oser_fecha_registro,
        o.oser_estado,
        o.oser_subtotal,
        o.oser_iva,
        o.oser_descuento,
        o.oser_total,
        o.oser_notas,
        c.cli_id_cliente,
        c.cli_nombre,
        s.serv_id_servicio,
        s.serv_nombre
      ORDER BY o.oser_fecha_registro DESC
    `);

        res.json(ordenes);
    } catch (error) {
        console.error("Error al consultar órdenes de servicio:", error.message);
        res.status(500).json({ mensaje: "Error al consultar las órdenes de servicio." });
    }
});

// GET: catálogos para los formularios de órdenes de servicio.
router.get("/catalogos", async (req, res) => {
    try {
        const [clientes] = await conexion.execute(`
      SELECT cli_id_cliente, cli_nombre, cli_tipo_documento, cli_numero_documento
      FROM cliente
      WHERE cli_estado = 'Activo'
      ORDER BY cli_nombre ASC
    `);

        const [servicios] = await conexion.execute(`
      SELECT serv_id_servicio, serv_nombre, serv_detalle
      FROM servicio
      WHERE serv_estado = 'Activo'
      ORDER BY serv_nombre ASC
    `);

        res.json({
            clientes,
            servicios,
            iva: 19,
        });
    } catch (error) {
        console.error("Error al consultar catálogos de órdenes:", error.message);
        res.status(500).json({ mensaje: "Error al consultar los catálogos de órdenes." });
    }
});

// GET: consultar una orden de servicio por su ID.
router.get("/:id", async (req, res) => {
    try {
        const [ordenes] = await conexion.execute(`
      SELECT
        o.oser_id_orden_servicio,
        o.oser_consecutivo,
        o.oser_fecha_registro,
        o.oser_estado,
        o.oser_subtotal,
        o.oser_iva,
        o.oser_descuento,
        o.oser_total,
        o.oser_notas,
        c.cli_id_cliente,
        c.cli_tipo,
        c.cli_nombre,
        c.cli_tipo_documento,
        c.cli_numero_documento,
        c.cli_telefono,
        c.cli_correo,
        c.cli_domicilio,
        c.cli_ciudad,
        s.serv_id_servicio,
        s.serv_nombre,
        s.serv_detalle
      FROM orden_servicio o
      INNER JOIN cliente c ON c.cli_id_cliente = o.oser_id_cliente
      INNER JOIN servicio s ON s.serv_id_servicio = o.oser_id_servicio
      WHERE o.oser_id_orden_servicio = ?
    `, [req.params.id]);

        if (ordenes.length === 0) {
            return res.status(404).json({ mensaje: "Orden de servicio no encontrada." });
        }

        const [detalles] = await conexion.execute(`
      SELECT
        deto_id_detalle_orden,
        deto_nombre_producto,
        deto_cantidad,
        deto_valor_unitario,
        deto_subtotal
      FROM detalle_orden
      WHERE deto_id_orden_servicio = ?
      ORDER BY deto_id_detalle_orden ASC
    `, [req.params.id]);

        res.json({
            ...ordenes[0],
            detalles,
        });
    } catch (error) {
        console.error("Error al consultar la orden de servicio:", error.message);
        res.status(500).json({ mensaje: "Error al consultar la orden de servicio." });
    }
});

// POST: registrar una orden de servicio.
router.post("/", async (req, res) => {
    let conn;
    let lockAdquirido = false;

    try {
        const body = req.body || {};
        const idCliente = parsePositiveId(
            body.oser_id_cliente ?? body.cli_id_cliente ?? body.clienteId ?? body.cliente,
            "El cliente"
        );
        const idServicio = parsePositiveId(
            body.oser_id_servicio ?? body.serv_id_servicio ?? body.servicioId ?? body.servicio,
            "El servicio"
        );
        const descuento = parseIntegerInRange(
            body.oser_descuento ?? body.descuento ?? 0,
            0,
            100,
            "El descuento"
        );

        const fecha = validarFecha(
            body.oser_fecha_registro ?? body.fecha ?? body.fecha_registro
        );

        const notasValue = body.oser_notas ?? body.notas;
        const notas = notasValue === undefined || notasValue === null
            ? null
            : String(notasValue).trim() || null;

        if (notas && notas.length > 500) {
            return res.status(400).json({ mensaje: "Las notas no pueden superar los 500 caracteres." });
        }

        const detalles = body.detalles ?? body.detalles_orden;
        if (!Array.isArray(detalles) || detalles.length === 0) {
            return res.status(400).json({ mensaje: "Debes incluir al menos un detalle." });
        }

        let subtotalOrdenCents = 0;
        const detallesCalculados = [];

        for (let indice = 0; indice < detalles.length; indice += 1) {
            const detalle = detalles[indice] || {};
            const nombre = String(
                detalle.deto_nombre_producto ?? detalle.nombre_pieza ?? detalle.nombre ?? ""
            ).trim();

            if (!nombre) {
                return res.status(400).json({ mensaje: `El detalle ${indice + 1} debe tener nombre de pieza.` });
            }
            if (nombre.length > 150) {
                return res.status(400).json({ mensaje: `El nombre de la pieza ${indice + 1} no puede superar los 150 caracteres.` });
            }

            const cantidad = parseOptionalQuantity(
                detalle.deto_cantidad ?? detalle.cantidad
            );
            const valorUnitario = parseMoneyToCents(
                detalle.deto_valor_unitario ?? detalle.valor_unitario,
                `El valor unitario del detalle ${indice + 1}`,
                true
            );

            let subtotalDetalleCents;
            if (cantidad !== null && valorUnitario !== null) {
                subtotalDetalleCents = cantidad * valorUnitario;
                if (!Number.isSafeInteger(subtotalDetalleCents) || subtotalDetalleCents > 9999999999) {
                    return res.status(400).json({ mensaje: `El subtotal del detalle ${indice + 1} excede el límite permitido.` });
                }
            } else {
                subtotalDetalleCents = parseMoneyToCents(
                    detalle.deto_subtotal ?? detalle.subtotal,
                    `El subtotal manual del detalle ${indice + 1}`
                );
            }

            subtotalOrdenCents += subtotalDetalleCents;
            if (!Number.isSafeInteger(subtotalOrdenCents) || subtotalOrdenCents > 9999999999) {
                return res.status(400).json({ mensaje: "El subtotal de la orden excede el límite permitido." });
            }

            detallesCalculados.push({
                nombre,
                cantidad,
                valorUnitario,
                subtotalDetalleCents,
            });
        }

        const descuentoCents = roundPercentageCents(subtotalOrdenCents, descuento);
        const baseIvaCents = subtotalOrdenCents - descuentoCents;
        const ivaCents = roundPercentageCents(baseIvaCents, 19);
        const totalCents = baseIvaCents + ivaCents;

        conn = await conexion.getConnection();

        const [[lockResult]] = await conn.execute(
            "SELECT GET_LOCK(?, 30) AS lock_result",
            ["filumcoat_service_order_consecutive"]
        );
        if (lockResult.lock_result !== 1) {
            return res.status(409).json({ mensaje: "No fue posible generar el consecutivo. Intenta nuevamente." });
        }
        lockAdquirido = true;

        await conn.execute("SET @usuario_id = ?", [Number(req.user.id)]);
        await conn.beginTransaction();

        const [[maximo]] = await conn.execute(`
            SELECT COALESCE(
                MAX(CAST(SUBSTRING(oser_consecutivo, 5) AS UNSIGNED)),
                0
            ) AS ultimo
            FROM orden_servicio
        `);

        const siguiente = Number(maximo.ultimo) + 1;
        if (!Number.isSafeInteger(siguiente) || siguiente > 999999) {
            await conn.rollback();
            return res.status(409).json({ mensaje: "Se alcanzó el límite permitido de consecutivos." });
        }

        const consecutivo = `ORD-${siguiente}`;

        const [existenciaCliente] = await conn.execute(
            "SELECT cli_id_cliente FROM cliente WHERE cli_id_cliente = ?",
            [idCliente]
        );
        if (existenciaCliente.length === 0) {
            await conn.rollback();
            return res.status(404).json({ mensaje: "Cliente no encontrado." });
        }

        const [existenciaServicio] = await conn.execute(
            "SELECT serv_id_servicio FROM servicio WHERE serv_id_servicio = ?",
            [idServicio]
        );
        if (existenciaServicio.length === 0) {
            await conn.rollback();
            return res.status(404).json({ mensaje: "Servicio no encontrado." });
        }

        const [resultado] = await conn.execute(`
            INSERT INTO orden_servicio
            (
                oser_id_servicio,
                oser_id_cliente,
                oser_total,
                oser_fecha_registro,
                oser_estado,
                oser_notas,
                oser_consecutivo,
                oser_subtotal,
                oser_iva,
                oser_descuento
            )
            VALUES (?, ?, ?, ?, 'Pendiente', ?, ?, ?, ?, ?)
        `, [
            idServicio,
            idCliente,
            centsToDecimal(totalCents),
            fecha,
            notas,
            consecutivo,
            centsToDecimal(subtotalOrdenCents),
            centsToDecimal(ivaCents),
            descuento,
        ]);

        for (const detalle of detallesCalculados) {
            await conn.execute(`
                INSERT INTO detalle_orden
                (
                    deto_id_orden_servicio,
                    deto_nombre_producto,
                    deto_cantidad,
                    deto_valor_unitario,
                    deto_subtotal
                )
                VALUES (?, ?, ?, ?, ?)
            `, [
                resultado.insertId,
                detalle.nombre,
                detalle.cantidad,
                detalle.valorUnitario === null ? null : centsToDecimal(detalle.valorUnitario),
                centsToDecimal(detalle.subtotalDetalleCents),
            ]);
        }

        await conn.commit();

        return res.status(201).json({
            mensaje: "Orden de servicio registrada correctamente.",
            id: resultado.insertId,
            consecutivo,
            subtotal: centsToDecimal(subtotalOrdenCents),
            iva: centsToDecimal(ivaCents),
            total: centsToDecimal(totalCents),
            descuento,
        });
    } catch (error) {
        if (conn) {
            try {
                await conn.rollback();
            } catch (_) {
                // La conexión ya puede haber sido cerrada por otro error.
            }
        }

        if (error && error.status) {
            return res.status(error.status).json({ mensaje: error.mensaje });
        }

        if (error && error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({ mensaje: "El consecutivo ya fue utilizado. Intenta nuevamente." });
        }

        console.error("Error al registrar la orden de servicio:", error?.message || error);
        return res.status(500).json({ mensaje: "Error al registrar la orden de servicio." });
    } finally {
        if (conn) {
            if (lockAdquirido) {
                try {
                    await conn.execute("SELECT RELEASE_LOCK(?)", ["filumcoat_service_order_consecutivo"]);
                } catch (_) {
                    // No impedir la liberación de la conexión.
                }
            }
            conn.release();
        }
    }
});

// PUT: editar una orden de servicio existente.
router.put("/:id", async (req, res) => {
    let conn;

    try {
        const idOrden = parsePositiveId(req.params.id, "La orden");
        const body = req.body || {};
        const idCliente = parsePositiveId(
            body.oser_id_cliente ?? body.cli_id_cliente ?? body.clienteId ?? body.cliente,
            "El cliente"
        );
        const idServicio = parsePositiveId(
            body.oser_id_servicio ?? body.serv_id_servicio ?? body.servicioId ?? body.servicio,
            "El servicio"
        );
        const descuento = parseIntegerInRange(
            body.oser_descuento ?? body.descuento ?? 0,
            0,
            100,
            "El descuento"
        );

        const fecha = validarFecha(
            body.oser_fecha_registro ?? body.fecha ?? body.fecha_registro
        );

        const notasValue = body.oser_notas ?? body.notas;
        const notas = notasValue === undefined || notasValue === null
            ? null
            : String(notasValue).trim() || null;

        if (notas && notas.length > 500) {
            return res.status(400).json({ mensaje: "Las notas no pueden superar los 500 caracteres." });
        }

        const detalles = body.detalles ?? body.detalles_orden;
        if (!Array.isArray(detalles)) {
            return res.status(400).json({ mensaje: "Debes enviar la lista completa de detalles." });
        }

        let subtotalOrdenCents = 0;
        const detallesCalculados = [];

        for (let indice = 0; indice < detalles.length; indice += 1) {
            const detalle = detalles[indice] || {};
            const nombre = String(
                detalle.deto_nombre_producto ?? detalle.nombre_pieza ?? detalle.nombre ?? ""
            ).trim();

            if (!nombre) {
                return res.status(400).json({ mensaje: `El detalle ${indice + 1} debe tener nombre de pieza.` });
            }
            if (nombre.length > 150) {
                return res.status(400).json({ mensaje: `El nombre de la pieza ${indice + 1} no puede superar los 150 caracteres.` });
            }

            let idDetalle = null;
            const valorIdDetalle = detalle.deto_id_detalle_orden ?? detalle.id_detalle ?? detalle.id;
            if (valorIdDetalle !== undefined && valorIdDetalle !== null && String(valorIdDetalle).trim() !== "") {
                idDetalle = parsePositiveId(valorIdDetalle, `El ID del detalle ${indice + 1}`);
            }

            const cantidad = parseOptionalQuantity(detalle.deto_cantidad ?? detalle.cantidad);
            const valorUnitario = parseMoneyToCents(
                detalle.deto_valor_unitario ?? detalle.valor_unitario,
                `El valor unitario del detalle ${indice + 1}`,
                true
            );

            let subtotalDetalleCents;
            if (cantidad !== null && valorUnitario !== null) {
                subtotalDetalleCents = cantidad * valorUnitario;
                if (!Number.isSafeInteger(subtotalDetalleCents) || subtotalDetalleCents > 9999999999) {
                    return res.status(400).json({ mensaje: `El subtotal del detalle ${indice + 1} excede el límite permitido.` });
                }
            } else {
                subtotalDetalleCents = parseMoneyToCents(
                    detalle.deto_subtotal ?? detalle.subtotal,
                    `El subtotal manual del detalle ${indice + 1}`
                );
            }

            subtotalOrdenCents += subtotalDetalleCents;
            if (!Number.isSafeInteger(subtotalOrdenCents) || subtotalOrdenCents > 9999999999) {
                return res.status(400).json({ mensaje: "El subtotal de la orden excede el límite permitido." });
            }

            detallesCalculados.push({
                idDetalle,
                nombre,
                cantidad,
                valorUnitario,
                subtotalDetalleCents,
            });
        }

        const descuentoCents = roundPercentageCents(subtotalOrdenCents, descuento);
        const baseIvaCents = subtotalOrdenCents - descuentoCents;
        const ivaCents = roundPercentageCents(baseIvaCents, 19);
        const totalCents = baseIvaCents + ivaCents;

        conn = await conexion.getConnection();
        await conn.execute("SET @usuario_id = ?", [Number(req.user.id)]);
        await conn.beginTransaction();

        const [ordenes] = await conn.execute(`
            SELECT oser_id_orden_servicio
            FROM orden_servicio
            WHERE oser_id_orden_servicio = ?
            FOR UPDATE
        `, [idOrden]);

        if (ordenes.length === 0) {
            await conn.rollback();
            return res.status(404).json({ mensaje: "Orden de servicio no encontrada." });
        }

        const [existenciaCliente] = await conn.execute(
            "SELECT cli_id_cliente FROM cliente WHERE cli_id_cliente = ?",
            [idCliente]
        );
        if (existenciaCliente.length === 0) {
            await conn.rollback();
            return res.status(404).json({ mensaje: "Cliente no encontrado." });
        }

        const [existenciaServicio] = await conn.execute(
            "SELECT serv_id_servicio FROM servicio WHERE serv_id_servicio = ?",
            [idServicio]
        );
        if (existenciaServicio.length === 0) {
            await conn.rollback();
            return res.status(404).json({ mensaje: "Servicio no encontrado." });
        }

        const [detallesExistentes] = await conn.execute(`
            SELECT deto_id_detalle_orden
            FROM detalle_orden
            WHERE deto_id_orden_servicio = ?
            FOR UPDATE
        `, [idOrden]);

        const idsExistentes = new Set(detallesExistentes.map((detalle) => detalle.deto_id_detalle_orden));
        const idsEnviados = new Set();

        for (const detalle of detallesCalculados) {
            if (detalle.idDetalle === null) continue;

            if (idsEnviados.has(detalle.idDetalle)) {
                await conn.rollback();
                return res.status(400).json({ mensaje: "La lista contiene un ID de detalle repetido." });
            }
            idsEnviados.add(detalle.idDetalle);

            if (!idsExistentes.has(detalle.idDetalle)) {
                await conn.rollback();
                return res.status(400).json({ mensaje: "Uno o más IDs de detalle no pertenecen a esta orden." });
            }
        }

        await conn.execute(`
            UPDATE orden_servicio SET
                oser_id_cliente = ?,
                oser_id_servicio = ?,
                oser_fecha_registro = ?,
                oser_notas = ?,
                oser_descuento = ?,
                oser_subtotal = ?,
                oser_iva = ?,
                oser_total = ?
            WHERE oser_id_orden_servicio = ?
        `, [
            idCliente,
            idServicio,
            fecha,
            notas,
            descuento,
            centsToDecimal(subtotalOrdenCents),
            centsToDecimal(ivaCents),
            centsToDecimal(totalCents),
            idOrden,
        ]);

        for (const detalle of detallesCalculados) {
            if (detalle.idDetalle !== null) {
                await conn.execute(`
                    UPDATE detalle_orden SET
                        deto_nombre_producto = ?,
                        deto_cantidad = ?,
                        deto_valor_unitario = ?,
                        deto_subtotal = ?
                    WHERE deto_id_detalle_orden = ?
                      AND deto_id_orden_servicio = ?
                `, [
                    detalle.nombre,
                    detalle.cantidad,
                    detalle.valorUnitario === null ? null : centsToDecimal(detalle.valorUnitario),
                    centsToDecimal(detalle.subtotalDetalleCents),
                    detalle.idDetalle,
                    idOrden,
                ]);
            } else {
                await conn.execute(`
                    INSERT INTO detalle_orden
                    (
                        deto_id_orden_servicio,
                        deto_nombre_producto,
                        deto_cantidad,
                        deto_valor_unitario,
                        deto_subtotal
                    )
                    VALUES (?, ?, ?, ?, ?)
                `, [
                    idOrden,
                    detalle.nombre,
                    detalle.cantidad,
                    detalle.valorUnitario === null ? null : centsToDecimal(detalle.valorUnitario),
                    centsToDecimal(detalle.subtotalDetalleCents),
                ]);
            }
        }

        for (const detalleExistente of detallesExistentes) {
            const idDetalle = detalleExistente.deto_id_detalle_orden;
            if (!idsEnviados.has(idDetalle)) {
                await conn.execute(`
                    DELETE FROM detalle_orden
                    WHERE deto_id_detalle_orden = ?
                      AND deto_id_orden_servicio = ?
                `, [idDetalle, idOrden]);
            }
        }

        await conn.commit();

        return res.json({
            mensaje: "Orden de servicio actualizada correctamente.",
            id: idOrden,
            subtotal: centsToDecimal(subtotalOrdenCents),
            iva: centsToDecimal(ivaCents),
            total: centsToDecimal(totalCents),
            descuento,
        });
    } catch (error) {
        if (conn) {
            try {
                await conn.rollback();
            } catch (_) {
                // La conexión ya puede haber sido cerrada por otro error.
            }
        }

        if (error && error.status) {
            return res.status(error.status).json({ mensaje: error.mensaje });
        }

        if (error && (error.code === "ER_ROW_IS_REFERENCED_2" || error.code === "ER_NO_REFERENCED_ROW_2")) {
            return res.status(409).json({ mensaje: "No fue posible actualizar los detalles por integridad referencial. Se revertieron los cambios." });
        }

        console.error("Error al actualizar la orden de servicio:", error?.message || error);
        return res.status(500).json({ mensaje: "Error al actualizar la orden de servicio." });
    } finally {
        if (conn) conn.release();
    }
});

function parsePositiveId(value, nombre) {
    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) {
        throw { status: 400, mensaje: `${nombre} no es válido.` };
    }

    const id = Number(text);
    if (!Number.isSafeInteger(id) || id <= 0) {
        throw { status: 400, mensaje: `${nombre} no es válido.` };
    }

    return id;
}

function parseIntegerInRange(value, minimo, maximo, nombre) {
    if (typeof value === "number") {
        if (!Number.isInteger(value) || value < minimo || value > maximo) {
            throw { status: 400, mensaje: `${nombre} debe ser un número entero entre ${minimo} y ${maximo}.` };
        }
        return value;
    }

    const text = String(value ?? "").trim();
    if (!/^\d+$/.test(text)) {
        throw { status: 400, mensaje: `${nombre} debe ser un número entero entre ${minimo} y ${maximo}.` };
    }

    const numero = Number(text);
    if (!Number.isSafeInteger(numero) || numero < minimo || numero > maximo) {
        throw { status: 400, mensaje: `${nombre} debe ser un número entero entre ${minimo} y ${maximo}.` };
    }

    return numero;
}

function parseOptionalQuantity(value) {
    if (value === undefined || value === null || String(value).trim() === "") {
        return null;
    }

    const text = String(value).trim();
    if (!/^\d+$/.test(text)) {
        throw { status: 400, mensaje: "La cantidad debe ser un número entero." };
    }

    const cantidad = Number(text);
    if (!Number.isSafeInteger(cantidad) || cantidad > 65535) {
        throw { status: 400, mensaje: "La cantidad no es válida." };
    }

    return cantidad;
}

function parseMoneyToCents(value, nombre, permitirNulo = false) {
    if (value === undefined || value === null || String(value).trim() === "") {
        if (permitirNulo) return null;
        throw { status: 400, mensaje: `${nombre} no es válido.` };
    }

    const text = String(value).trim().replace(",", ".");
    if (!/^\d+(?:\.\d{1,2})?$/.test(text)) {
        throw { status: 400, mensaje: `${nombre} debe tener como máximo dos decimales.` };
    }

    const [entero, decimales = ""] = text.split(".");
    const centavos = Number(entero) * 100 + Number(decimales.padEnd(2, "0"));

    if (!Number.isSafeInteger(centavos) || centavos > 9999999999) {
        throw { status: 400, mensaje: `${nombre} excede el límite permitido.` };
    }

    return centavos;
}

function centsToDecimal(cents) {
    return (cents / 100).toFixed(2);
}

function roundPercentageCents(cents, percentage) {
    const producto = cents * percentage;
    return Math.floor((producto + 50) / 100);
}

function validarFecha(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2})?)?$/.test(value.trim())) {
        throw { status: 400, mensaje: "La fecha no tiene un formato válido." };
    }

    const texto = value.trim().replace("T", " ");
    const [fecha, hora] = texto.split(" ");
    const [anio, mes, dia] = fecha.split("-").map(Number);

    const fechaBase = new Date(Date.UTC(anio, mes - 1, dia));
    if (
        fechaBase.getUTCFullYear() !== anio ||
        fechaBase.getUTCMonth() !== mes - 1 ||
        fechaBase.getUTCDate() !== dia
    ) {
        throw { status: 400, mensaje: "La fecha no es válida." };
    }

    if (hora) {
        const partes = hora.split(":").map(Number);
        if (
            partes[0] < 0 || partes[0] > 23 ||
            partes[1] < 0 || partes[1] > 59 ||
            (partes[2] !== undefined && (partes[2] < 0 || partes[2] > 59))
        ) {
            throw { status: 400, mensaje: "La hora no es válida." };
        }
    }

    return texto;
}

module.exports = router;
