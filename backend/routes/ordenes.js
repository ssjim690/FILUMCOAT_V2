// ============================================================
// Rutas básicas del CRUD de órdenes de servicio (PANEL).
// Fase 1: listado y opciones de selección.
// ============================================================

const express = require("express");
const conexion = require("../database");
const authMiddleware = require("../middlewares/auth");
const requirePermission = require("../middlewares/permissions");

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

module.exports = router;
