// ============================================================
// Rutas básicas del CRUD de órdenes de servicio (PANEL).
// Fase 1: listado y opciones de selección.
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

function decimalACentavos(valor, campo) {
    if (valor === null || valor === undefined || valor === "") return null;

    if (typeof valor !== "number" && typeof valor !== "string") {
        throw new ErrorNegocio(400, `${campo} debe ser un valor decimal válido.`);
    }

    const texto = String(valor).trim().replace(",", ".");
    if (!/^\d+(?:\.\d{1,2})?$/.test(texto)) {
        throw new ErrorNegocio(400, `${campo} debe ser mayor que cero y tener máximo dos decimales.`);
    }

    const [entera, decimal = ""] = texto.split(".");
    const centavos = BigInt(entera || "0") * 100n + BigInt(decimal.padEnd(2, "0").slice(0, 2));

    if (centavos <= 0n) {
        throw new ErrorNegocio(400, `${campo} debe ser estrictamente mayor que cero.`);
    }
    if (centavos > 9999999999n) {
        throw new ErrorNegocio(400, `${campo} supera el máximo permitido por el campo decimal.`);
    }

    return centavos;
}

function centavosATexto(centavos) {
    const enteros = centavos / 100n;
    const decimales = centavos % 100n;
    return `${enteros}.${decimales.toString().padStart(2, "0")}`;
}

function dividirRedondeado(numerador, divisor) {
    const cociente = numerador / divisor;
    const residuo = numerador % divisor;
    return residuo * 2n >= divisor ? cociente + 1n : cociente;
}

function consecutivoTemporal() {
    const aleatorio = crypto.randomBytes(4).toString("base64url").slice(0, 7);
    return `TMP${aleatorio}`;
}

async function conTransaccion(req, res, mensajeError, fn) {
    const uid = idUsuario(req);
    if (!uid) return res.status(401).json({ mensaje: "La sesión no es válida." });

    let conn;
    try {
        conn = await conexion.getConnection();
        await conn.beginTransaction();
        await conn.query("SET @usuario_id = ?", [uid]);
        const resultado = await fn(conn, uid);
        await conn.commit();
        return res.status(201).json(resultado);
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

    if (!Array.isArray(body.items) || body.items.length === 0) {
        return res.status(400).json({ mensaje: "La orden debe incluir al menos un ítem." });
    }

    const lineas = [];
    let subtotalGeneralCentavos = 0n;

    try {
        for (const item of body.items) {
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
            let valorUnitarioCentavos = null;

            if (tieneCantidad) {
                cantidad = enteroValido(cantidadCruda);
                if (!Number.isInteger(cantidad) || cantidad <= 0 || cantidad > 65535) {
                    throw new ErrorNegocio(400, `La cantidad de ${nombre} debe ser un entero entre 1 y 65535.`);
                }
            }

            if (tieneValor) {
                valorUnitarioCentavos = decimalACentavos(valorCrudo, `El valor unitario de ${nombre}`);
            }

            let subtotalCentavos;
            if (tieneCantidad && tieneValor) {
                subtotalCentavos = valorUnitarioCentavos * BigInt(cantidad);
                if (subtotalCentavos <= 0n) {
                    throw new ErrorNegocio(400, `El subtotal de ${nombre} debe ser estrictamente mayor que cero.`);
                }
            } else {
                subtotalCentavos = decimalACentavos(subtotalCrudo, `El subtotal de ${nombre}`);
                if (subtotalCentavos === null) {
                    throw new ErrorNegocio(400, `El subtotal de ${nombre} es obligatorio cuando falte cantidad o valor unitario.`);
                }
            }

            if (subtotalCentavos > 9999999999n) {
                throw new ErrorNegocio(400, `El subtotal de ${nombre} supera el máximo permitido por el campo decimal.`);
            }

            subtotalGeneralCentavos += subtotalCentavos;
            lineas.push({
                nombre,
                cantidad,
                valorUnitarioCentavos,
                subtotalCentavos,
            });
        }
    } catch (error) {
        if (error instanceof ErrorNegocio) {
            return res.status(error.status).json({ mensaje: error.message });
        }
        throw error;
    }

    if (subtotalGeneralCentavos <= 0n || subtotalGeneralCentavos > 9999999999n) {
        return res.status(400).json({ mensaje: "El subtotal general debe ser mayor que cero y válido para DECIMAL(10,2)." });
    }

    const descuentoCentavos = dividirRedondeado(subtotalGeneralCentavos * BigInt(descuento), 100n);
    const subtotalDespuesDescuento = subtotalGeneralCentavos - descuentoCentavos;
    const ivaCentavos = dividirRedondeado(subtotalDespuesDescuento * 19n, 100n);
    const totalCentavos = subtotalDespuesDescuento + ivaCentavos;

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
                    linea.valorUnitarioCentavos === null ? null : centavosATexto(linea.valorUnitarioCentavos),
                    centavosATexto(linea.subtotalCentavos),
                ],
            );
        }

        await conn.query(
            `UPDATE orden_servicio
       SET oser_consecutivo = ?, oser_subtotal = ?, oser_iva = ?, oser_total = ?
       WHERE oser_id_orden_servicio = ?`,
            [
                `ORD-${idOrden}`,
                centavosATexto(subtotalGeneralCentavos),
                centavosATexto(ivaCentavos),
                centavosATexto(totalCentavos),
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

module.exports = router;
