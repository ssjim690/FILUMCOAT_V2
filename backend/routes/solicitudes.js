// ============================================================
// Rutas del flujo de solicitudes de pedido.
// ============================================================

const express = require("express");
const conexion = require("../database");
const authMiddleware = require("../middlewares/auth");
const clientAuth = require("../middlewares/clientAuth");
const { enviarSolicitudAceptada, enviarSolicitudRechazada } = require("../services/mailService");

const router = express.Router();

const ESTADOS = ["Pendiente", "Aprobado", "Rechazado", "Cancelado"];

function idUsuarioSesion(req) {
  return req.user?.id ?? req.user?.usu_id_usuario ?? 1;
}

// ------------------------------------------------------------
// Busca la variante de un item del catálogo web.
// El catálogo tiene un sku con varias presentaciones (#2, #3, #4), pero en la
// BD cada presentación es una fila de variante_producto. Se aceptan dos formas
// de haberla registrado en el CRUD de productos:
//   1) varp_referencia = "<sku>-<presentación>"   (ej. LC-C2-01-#2)
//   2) varp_referencia = "<sku>" y varp_modelo = "<presentación>"
// ------------------------------------------------------------
async function buscarVariante(conn, referencia, presentacion) {
  const sku = String(referencia).trim();
  const pres = presentacion ? String(presentacion).trim() : "";

  if (pres) {
    const [porCompuesta] = await conn.query(
      `SELECT varp_id_variante FROM variante_producto
       WHERE varp_referencia = ? AND varp_estado = 'Activo' LIMIT 1`,
      [`${sku}-${pres}`],
    );
    if (porCompuesta.length) return porCompuesta[0];

    const [porModelo] = await conn.query(
      `SELECT varp_id_variante FROM variante_producto
       WHERE varp_referencia = ? AND varp_modelo = ? AND varp_estado = 'Activo' LIMIT 1`,
      [sku, pres],
    );
    return porModelo[0] || null;
  }

  const [porSku] = await conn.query(
    `SELECT varp_id_variante FROM variante_producto
     WHERE varp_referencia = ? AND varp_estado = 'Activo' LIMIT 1`,
    [sku],
  );
  return porSku[0] || null;
}

// ------------------------------------------------------------
// POST /api/solicitudes  (CLIENTE)
// Body: { notas?, items: [{ referencia, presentacion?, cantidad }] }
// La variante se busca por referencia + presentación (ver buscarVariante).
// Los precios se guardan en 0: los define el dueño al aceptar.
// ------------------------------------------------------------
router.post("/", clientAuth, async (req, res) => {
  const { notas = null, items } = req.body || {};

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ mensaje: "La solicitud debe incluir al menos un producto." });
  }

  for (const item of items) {
    const cantidad = Number(item.cantidad);
    if (!item.referencia || !Number.isInteger(cantidad) || cantidad <= 0) {
      return res.status(400).json({
        mensaje: "Cada producto debe tener referencia y una cantidad válida (entero mayor que 0).",
      });
    }
  }

  let conn;
  try {
    conn = await conexion.getConnection();
    await conn.beginTransaction();

    // 1. Resolver TODAS las variantes antes de crear nada: así, si faltan
    //    productos, se informan todos juntos y no queda una solicitud huérfana.
    const resueltos = [];
    const faltantes = [];

    for (const item of items) {
      const variante = await buscarVariante(conn, item.referencia, item.presentacion);
      if (!variante) {
        const pres = item.presentacion ? ` (${item.presentacion})` : "";
        faltantes.push(`${item.referencia}${pres}`);
        continue;
      }
      resueltos.push({ idVariante: variante.varp_id_variante, cantidad: Number(item.cantidad) });
    }

    if (faltantes.length > 0) {
      await conn.rollback();
      return res.status(400).json({
        mensaje: `No se encontraron estos productos en el inventario: ${faltantes.join(", ")}.`,
        faltantes,
      });
    }

    // 2. Crear la solicitud y su detalle.
    const [resultado] = await conn.query(
      `INSERT INTO solicitud_pedido
       (solp_id_cliente, solp_estado, solp_subtotal, solp_total, solp_notas)
       VALUES (?, 'Pendiente', 0, 0, ?)`,
      [req.client.cli_id_cliente, notas || null],
    );
    const idSolicitud = resultado.insertId;

    for (const r of resueltos) {
      await conn.query(
        `INSERT INTO detalle_solicitud
         (dets_id_solicitud, dets_id_variante, dets_cantidad, dets_precio_final)
         VALUES (?, ?, ?, 0)`,
        [idSolicitud, r.idVariante, r.cantidad],
      );
    }

    await conn.commit();

    return res.status(201).json({
      ok: true,
      mensaje: "Solicitud enviada correctamente. Te avisaremos cuando sea atendida.",
      id: idSolicitud,
    });
  } catch (error) {
    if (conn) await conn.rollback();
    console.error("Error al crear la solicitud:", error.message);
    return res.status(500).json({ mensaje: "No fue posible registrar la solicitud en este momento." });
  } finally {
    if (conn) conn.release();
  }
});

// ------------------------------------------------------------
// GET /api/solicitudes  (PANEL) — listado del CRUD
// ------------------------------------------------------------
router.get("/", authMiddleware, async (req, res) => {
  try {
    const { estado } = req.query;
    const parametros = [];
    let filtro = "";

    if (estado && ESTADOS.includes(estado)) {
      filtro = "WHERE s.solp_estado = ?";
      parametros.push(estado);
    }

    const [solicitudes] = await conexion.execute(
      `SELECT s.solp_id_solicitud, s.solp_estado, s.solp_subtotal, s.solp_descuento,
              s.solp_total, s.solp_notas, s.solp_fecha_registro, s.solp_fecha_respuesta,
              s.solp_motivo_rechazo, s.solp_notificacion_leida,
              c.cli_nombre, c.cli_correo, c.cli_tipo,
              u.usu_nombre AS atendida_por,
              (SELECT COUNT(*) FROM detalle_solicitud d WHERE d.dets_id_solicitud = s.solp_id_solicitud) AS cantidad_items
       FROM solicitud_pedido s
       INNER JOIN cliente c ON c.cli_id_cliente = s.solp_id_cliente
       LEFT JOIN usuario u ON u.usu_id_usuario = s.solp_id_usuario
       ${filtro}
       ORDER BY s.solp_fecha_registro DESC`,
      parametros,
    );

    return res.json(solicitudes);
  } catch (error) {
    console.error("Error al consultar solicitudes:", error.message);
    return res.status(500).json({ mensaje: "Error al consultar las solicitudes." });
  }
});

// ------------------------------------------------------------
// GET /api/solicitudes/pendientes-count  (PANEL) — para la campanita.
// ------------------------------------------------------------
router.get("/pendientes-count", authMiddleware, async (req, res) => {
  try {
    const [[resumen]] = await conexion.execute(
      `SELECT
         COUNT(*) AS pendientes,
         SUM(CASE WHEN solp_notificacion_leida = 0 THEN 1 ELSE 0 END) AS sin_leer
       FROM solicitud_pedido
       WHERE solp_estado = 'Pendiente'`,
    );

    const [recientes] = await conexion.execute(
      `SELECT s.solp_id_solicitud, c.cli_nombre, s.solp_fecha_registro
       FROM solicitud_pedido s
       INNER JOIN cliente c ON c.cli_id_cliente = s.solp_id_cliente
       WHERE s.solp_estado = 'Pendiente'
       ORDER BY s.solp_fecha_registro DESC
       LIMIT 5`,
    );

    return res.json({
      pendientes: Number(resumen?.pendientes || 0),
      sinLeer: Number(resumen?.sin_leer || 0),
      recientes,
    });
  } catch (error) {
    console.error("Error al consultar notificaciones:", error.message);
    return res.status(500).json({ mensaje: "Error al consultar las notificaciones." });
  }
});

// ------------------------------------------------------------
// GET /api/solicitudes/:id  (PANEL) — detalle completo
// Incluye varp_precio_venta como precio sugerido para la aceptación.
// ------------------------------------------------------------
router.get("/:id", authMiddleware, async (req, res) => {
  try {
    const [solicitudes] = await conexion.execute(
      `SELECT s.*, c.cli_nombre, c.cli_correo, c.cli_telefono, c.cli_tipo, c.cli_ciudad,
              u.usu_nombre AS atendida_por
       FROM solicitud_pedido s
       INNER JOIN cliente c ON c.cli_id_cliente = s.solp_id_cliente
       LEFT JOIN usuario u ON u.usu_id_usuario = s.solp_id_usuario
       WHERE s.solp_id_solicitud = ?`,
      [req.params.id],
    );

    if (solicitudes.length === 0) {
      return res.status(404).json({ mensaje: "Solicitud no encontrada." });
    }

    const [items] = await conexion.execute(
      `SELECT d.dets_id_detalle_solicitud, d.dets_cantidad, d.dets_precio_final,
              v.varp_id_variante, v.varp_referencia, v.varp_modelo, v.varp_stock_disponible,
              v.varp_precio_venta,
              p.pro_nombre
       FROM detalle_solicitud d
       INNER JOIN variante_producto v ON v.varp_id_variante = d.dets_id_variante
       INNER JOIN producto p ON p.pro_id_producto = v.varp_id_producto
       WHERE d.dets_id_solicitud = ?
       ORDER BY d.dets_id_detalle_solicitud ASC`,
      [req.params.id],
    );

    return res.json({ ...solicitudes[0], items });
  } catch (error) {
    console.error("Error al consultar la solicitud:", error.message);
    return res.status(500).json({ mensaje: "Error al consultar la solicitud." });
  }
});

// ------------------------------------------------------------
// POST /api/solicitudes/:id/marcar-leida  (PANEL)
// ------------------------------------------------------------
router.post("/:id/marcar-leida", authMiddleware, async (req, res) => {
  try {
    await conexion.execute(
      `UPDATE solicitud_pedido SET solp_notificacion_leida = 1 WHERE solp_id_solicitud = ?`,
      [req.params.id],
    );
    return res.json({ mensaje: "Notificación marcada como leída." });
  } catch (error) {
    console.error("Error al marcar como leída:", error.message);
    return res.status(500).json({ mensaje: "No fue posible actualizar la notificación." });
  }
});

// ------------------------------------------------------------
// POST /api/solicitudes/:id/aceptar  (PANEL)
// ------------------------------------------------------------
router.post("/:id/aceptar", authMiddleware, async (req, res) => {
  const { descuento = 0, items } = req.body || {};
  const idSolicitud = Number(req.params.id);

  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ mensaje: "Debes enviar los items con sus precios finales." });
  }
  if (!Number.isInteger(Number(descuento)) || Number(descuento) < 0 || Number(descuento) > 100) {
    return res.status(400).json({ mensaje: "El descuento debe estar entre 0 y 100." });
  }

  for (const item of items) {
    const cantidad = Number(item.cantidad);
    const precio = Number(item.precio);
    if (!item.dets_id || !Number.isInteger(cantidad) || cantidad <= 0 || !(precio >= 0)) {
      return res.status(400).json({
        mensaje: "Cada item debe tener dets_id, cantidad válida y precio mayor o igual a 0.",
      });
    }
  }

  let conn;
  try {
    conn = await conexion.getConnection();
    await conn.beginTransaction();

    await conn.query("SET @usuario_id = ?", [idUsuarioSesion(req)]);

    // 1. Estado actual + bloqueo de fila.
    const [solicitudes] = await conn.query(
      "SELECT solp_estado FROM solicitud_pedido WHERE solp_id_solicitud = ? FOR UPDATE",
      [idSolicitud],
    );

    if (solicitudes.length === 0) {
      await conn.rollback();
      return res.status(404).json({ mensaje: "Solicitud no encontrada." });
    }
    if (solicitudes[0].solp_estado !== "Pendiente") {
      await conn.rollback();
      return res.status(409).json({
        mensaje: `La solicitud ya fue ${solicitudes[0].solp_estado.toLowerCase()} y no se puede modificar.`,
      });
    }

    // 2. Validar items contra el detalle real y el stock disponible.
    const [detalleReal] = await conn.query(
      `SELECT d.dets_id_detalle_solicitud, d.dets_id_variante, v.varp_referencia, p.pro_nombre
       FROM detalle_solicitud d
       INNER JOIN variante_producto v ON v.varp_id_variante = d.dets_id_variante
       INNER JOIN producto p ON p.pro_id_producto = v.varp_id_producto
       WHERE d.dets_id_solicitud = ?`,
      [idSolicitud],
    );

    for (const item of items) {
      const real = detalleReal.find((d) => d.dets_id_detalle_solicitud === Number(item.dets_id));
      if (!real) {
        await conn.rollback();
        return res.status(400).json({ mensaje: "Uno de los items no pertenece a esta solicitud." });
      }

      const [[variante]] = await conn.query(
        "SELECT varp_stock_disponible FROM variante_producto WHERE varp_id_variante = ? FOR UPDATE",
        [real.dets_id_variante],
      );

      if (Number(variante.varp_stock_disponible) < Number(item.cantidad)) {
        await conn.rollback();
        return res.status(409).json({
          mensaje: `Stock insuficiente de ${real.pro_nombre} (${real.varp_referencia}). Disponible: ${variante.varp_stock_disponible}, solicitado: ${item.cantidad}.`,
        });
      }
    }

    // 3. Solicitud -> Aprobado + precios finales (el trigger recalcula totales).
    await conn.query(
      `UPDATE solicitud_pedido
       SET solp_estado = 'Aprobado',
           solp_fecha_respuesta = NOW(),
           solp_descuento = ?,
           solp_id_usuario = ?
       WHERE solp_id_solicitud = ?`,
      [Number(descuento), idUsuarioSesion(req), idSolicitud],
    );

    for (const item of items) {
      await conn.query(
        `UPDATE detalle_solicitud
         SET dets_cantidad = ?, dets_precio_final = ?
         WHERE dets_id_detalle_solicitud = ? AND dets_id_solicitud = ?`,
        [Number(item.cantidad), Number(item.precio), Number(item.dets_id), idSolicitud],
      );
    }

    // 4. Crear el pedido a partir de la solicitud.
    const [[solicitud]] = await conn.query(
      "SELECT solp_id_cliente, solp_notas, solp_subtotal, solp_descuento, solp_total FROM solicitud_pedido WHERE solp_id_solicitud = ?",
      [idSolicitud],
    );

    const [pedidoResult] = await conn.query(
      `INSERT INTO pedido
       (ped_id_cliente, ped_id_solicitud, ped_id_usuario, ped_prioridad,
        ped_estado_pedido, ped_estado_pago, ped_notas,
        ped_subtotal, ped_descuento, ped_total, ped_iva, ped_estado_entrega)
       VALUES (?, ?, ?, 'Media', 'Pendiente', 'Pendiente', ?, ?, ?, ?, 0, 'Pendiente')`,
      [
        solicitud.solp_id_cliente,
        idSolicitud,
        idUsuarioSesion(req),
        solicitud.solp_notas,
        solicitud.solp_subtotal,
        solicitud.solp_descuento,
        solicitud.solp_total,
      ],
    );
    const idPedido = pedidoResult.insertId;

    // 5. Detalle del pedido (descuenta stock disponible vía trigger).
    const [detalleFinal] = await conn.query(
      `SELECT d.dets_id_variante, d.dets_cantidad, d.dets_precio_final
       FROM detalle_solicitud d WHERE d.dets_id_solicitud = ?`,
      [idSolicitud],
    );

    for (const item of detalleFinal) {
      await conn.query(
        `INSERT INTO detalle_pedido
         (detp_id_pedido, detp_id_variante, detp_cantidad, detp_precio_unitario)
         VALUES (?, ?, ?, ?)`,
        [idPedido, item.dets_id_variante, item.dets_cantidad, item.dets_precio_final],
      );
    }

    // 6. Datos para el correo.
    const [[correoCliente]] = await conn.query(
      "SELECT cli_nombre, cli_correo FROM cliente WHERE cli_id_cliente = ?",
      [solicitud.solp_id_cliente],
    );

    const [itemsCorreo] = await conn.query(
      `SELECT d.dets_cantidad AS cantidad, d.dets_precio_final AS precio,
              v.varp_referencia AS referencia, p.pro_nombre AS producto
       FROM detalle_solicitud d
       INNER JOIN variante_producto v ON v.varp_id_variante = d.dets_id_variante
       INNER JOIN producto p ON p.pro_id_producto = v.varp_id_producto
       WHERE d.dets_id_solicitud = ?`,
      [idSolicitud],
    );

    await conn.commit();

    // Correo fuera de la transacción: si falla, la aceptación ya quedó hecha
    // y solo se registra el error en el log.
    try {
      await enviarSolicitudAceptada({
        correo: correoCliente.cli_correo,
        nombre: correoCliente.cli_nombre,
        idSolicitud,
        items: itemsCorreo,
        subtotal: solicitud.solp_subtotal,
        descuento: solicitud.solp_descuento,
        total: solicitud.solp_total,
      });
    } catch (errorCorreo) {
      console.error("Aceptación OK pero falló el correo al cliente:", errorCorreo.message);
    }

    return res.json({
      ok: true,
      mensaje: `Solicitud #${idSolicitud} aceptada. Se creó el pedido #${idPedido} y se notificó al cliente.`,
      idPedido,
    });
  } catch (error) {
    if (conn) await conn.rollback();
    console.error("Error al aceptar la solicitud:", error.message);
    return res.status(500).json({ mensaje: "No fue posible aceptar la solicitud en este momento." });
  } finally {
    if (conn) conn.release();
  }
});

// ------------------------------------------------------------
// POST /api/solicitudes/:id/rechazar  (PANEL)
// Body: { motivo? }
// ------------------------------------------------------------
router.post("/:id/rechazar", authMiddleware, async (req, res) => {
  const { motivo = null } = req.body || {};
  const idSolicitud = Number(req.params.id);

  let conn;
  try {
    conn = await conexion.getConnection();
    await conn.beginTransaction();

    await conn.query("SET @usuario_id = ?", [idUsuarioSesion(req)]);

    const [solicitudes] = await conn.query(
      "SELECT solp_estado, solp_id_cliente FROM solicitud_pedido WHERE solp_id_solicitud = ? FOR UPDATE",
      [idSolicitud],
    );

    if (solicitudes.length === 0) {
      await conn.rollback();
      return res.status(404).json({ mensaje: "Solicitud no encontrada." });
    }
    if (solicitudes[0].solp_estado !== "Pendiente") {
      await conn.rollback();
      return res.status(409).json({
        mensaje: `La solicitud ya fue ${solicitudes[0].solp_estado.toLowerCase()} y no se puede modificar.`,
      });
    }

    await conn.query(
      `UPDATE solicitud_pedido
       SET solp_estado = 'Rechazado',
           solp_motivo_rechazo = ?,
           solp_fecha_respuesta = NOW(),
           solp_id_usuario = ?
       WHERE solp_id_solicitud = ?`,
      [motivo, idUsuarioSesion(req), idSolicitud],
    );

    const [[correoCliente]] = await conn.query(
      "SELECT cli_nombre, cli_correo FROM cliente WHERE cli_id_cliente = ?",
      [solicitudes[0].solp_id_cliente],
    );

    await conn.commit();

    try {
      await enviarSolicitudRechazada({
        correo: correoCliente.cli_correo,
        nombre: correoCliente.cli_nombre,
        idSolicitud,
        motivo,
      });
    } catch (errorCorreo) {
      console.error("Rechazo OK pero falló el correo al cliente:", errorCorreo.message);
    }

    return res.json({ ok: true, mensaje: `Solicitud #${idSolicitud} rechazada y cliente notificado.` });
  } catch (error) {
    if (conn) await conn.rollback();
    console.error("Error al rechazar la solicitud:", error.message);
    return res.status(500).json({ mensaje: "No fue posible rechazar la solicitud en este momento." });
  } finally {
    if (conn) conn.release();
  }
});

module.exports = router;