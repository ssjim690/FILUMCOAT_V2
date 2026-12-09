// ============================================================
// Rutas del CRUD de pedidos (PANEL).
// ============================================================

const express = require("express");
const conexion = require("../database");
const authMiddleware = require("../middlewares/auth");
const requirePermission = require("../middlewares/permissions");

const router = express.Router();

// En la sesión solo "ver" es true (crear/editar/eliminar siempre vienen en false),
// por eso todas las rutas se protegen con "ver".
router.use(authMiddleware, requirePermission("pedidos", "ver"));

// Valores del esquema (enums de la tabla pedido).
const PRIORIDADES = ["Urgente", "Alta", "Media", "Baja"];
// "Cancelado" no se puede poner por edición: se hace con /cancelar.
const ESTADOS_EDITABLES = ["Pendiente", "En_proceso", "En_produccion", "Listo"];

class ErrorNegocio extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

function idUsuario(req) {
  const id = Number(req.user?.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function aEntero(valor) {
  if (valor === null || valor === undefined || valor === "") return NaN;
  return Number(valor);
}

function idValido(valor) {
  const n = aEntero(valor);
  return Number.isInteger(n) && n > 0 ? n : null;
}

// Valida los campos comunes de crear/editar. Devuelve { error } o { datos }.
function validarCabecera(body, { conEstado }) {
  const prioridad = body.prioridad ?? "Media";
  if (!PRIORIDADES.includes(prioridad)) return { error: "La prioridad no es válida." };

  let estado = "Pendiente";
  if (conEstado) {
    estado = body.estado_pedido;
    if (!ESTADOS_EDITABLES.includes(estado)) return { error: "El estado del pedido no es válido." };
  }

  const descuento = aEntero(body.descuento ?? 0);
  if (!Number.isInteger(descuento) || descuento < 0 || descuento > 100) {
    return { error: "El descuento debe ser un entero entre 0 y 100." };
  }

  let fecha = null;
  if (body.fecha_estimada_entrega) {
    const texto = String(body.fecha_estimada_entrega);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || Number.isNaN(new Date(texto).getTime())) {
      return { error: "La fecha estimada de entrega no es válida." };
    }
    fecha = texto;
  }

  const notas = body.notas ? String(body.notas).trim() : "";
  if (notas.length > 500) return { error: "Las notas no pueden superar los 500 caracteres." };

  return { datos: { prioridad, estado, descuento, fecha, notas: notas || null } };
}

// Bloquea y devuelve una variante con el nombre de su producto.
async function bloquearVariante(conn, idVariante) {
  const [filas] = await conn.query(
    `SELECT v.varp_id_variante, v.varp_referencia, v.varp_modelo, v.varp_estado,
            v.varp_stock_disponible, v.varp_stock_minimo, v.varp_precio_venta, p.pro_nombre
     FROM variante_producto v
     INNER JOIN producto p ON p.pro_id_producto = v.varp_id_producto
     WHERE v.varp_id_variante = ?
     FOR UPDATE`,
    [idVariante],
  );
  return filas[0] || null;
}

const nombreVariante = (v) => `${v.pro_nombre} (${v.varp_referencia || v.varp_modelo})`;

// Suma al stock disponible (cancelación o menos cantidad). Si la variante
// estaba inactiva y vuelve a superar el mínimo, se reactiva.
async function devolverStock(conn, idVariante, cantidad) {
  await conn.query("UPDATE variante_producto SET varp_stock_disponible = varp_stock_disponible + ? WHERE varp_id_variante = ?", [cantidad, idVariante]);
  await conn.query(
    `UPDATE variante_producto SET varp_estado = 'Activo'
     WHERE varp_id_variante = ? AND varp_estado = 'Inactivo' AND varp_stock_disponible > varp_stock_minimo`,
    [idVariante],
  );
}

// Resta del stock disponible (más cantidad en una edición). Si llega al
// mínimo o menos, la variante queda inactiva por bajo stock.
async function reservarStock(conn, idVariante, cantidad) {
  await conn.query("UPDATE variante_producto SET varp_stock_disponible = varp_stock_disponible - ? WHERE varp_id_variante = ?", [cantidad, idVariante]);
  await conn.query(
    `UPDATE variante_producto SET varp_estado = 'Inactivo'
     WHERE varp_id_variante = ? AND varp_estado = 'Activo' AND varp_stock_disponible <= varp_stock_minimo`,
    [idVariante],
  );
}

// Recalcula subtotal y total (los triggers solo cubren INSERT/UPDATE del detalle,
// no el borrado de ítems ni el cambio de descuento).
async function recalcularTotales(conn, idPedido) {
  const [[sub]] = await conn.query("SELECT COALESCE(SUM(detp_cantidad * detp_precio_unitario), 0) AS subtotal FROM detalle_pedido WHERE detp_id_pedido = ?", [idPedido]);
  const [[ped]] = await conn.query("SELECT ped_descuento FROM pedido WHERE ped_id_pedido = ?", [idPedido]);

  const subtotal = Number(sub.subtotal);
  const total = Math.round(subtotal * (100 - Number(ped.ped_descuento))) / 100;

  await conn.query("UPDATE pedido SET ped_subtotal = ?, ped_total = ? WHERE ped_id_pedido = ?", [subtotal, total, idPedido]);
}

// Ejecuta una función dentro de una transacción con manejo de errores común.
async function conTransaccion(req, res, mensajeError, fn) {
  const uid = idUsuario(req);
  if (!uid) return res.status(401).json({ mensaje: "La sesión no es válida." });

  let conn;
  try {
    conn = await conexion.getConnection();
    await conn.beginTransaction();
    await conn.query("SET @usuario_id = ?", [uid]); // para la auditoría
    const resultado = await fn(conn, uid);
    await conn.commit();
    return res.json(resultado);
  } catch (error) {
    if (conn) await conn.rollback();
    if (error instanceof ErrorNegocio) return res.status(error.status).json({ mensaje: error.message });
    console.error(`${mensajeError}:`, error.message);
    return res.status(500).json({ mensaje: `${mensajeError}.` });
  } finally {
    if (conn) conn.release();
  }
}

// ------------------------------------------------------------
// GET /api/pedidos/opciones — clientes y variantes disponibles
// ------------------------------------------------------------
router.get("/opciones", async (req, res) => {
  try {
    const [clientes] = await conexion.query(
      `SELECT cli_id_cliente, cli_nombre, cli_tipo
       FROM cliente WHERE cli_estado = 'Activo' ORDER BY cli_nombre ASC`,
    );

    const [variantes] = await conexion.query(
      `SELECT v.varp_id_variante, v.varp_referencia, v.varp_modelo, v.varp_stock_disponible,
              v.varp_precio_venta, p.pro_nombre
       FROM variante_producto v
       INNER JOIN producto p ON p.pro_id_producto = v.varp_id_producto
       WHERE v.varp_estado = 'Activo' AND v.varp_stock_disponible > 0
       ORDER BY p.pro_nombre ASC, v.varp_modelo ASC`,
    );

    res.set("Cache-Control", "no-store");
    return res.json({ clientes, variantes });
  } catch (error) {
    console.error("Error al consultar opciones de pedidos:", error.message);
    return res.status(500).json({ mensaje: "No fue posible cargar los clientes y productos." });
  }
});

// ------------------------------------------------------------
// GET /api/pedidos — listado
// ------------------------------------------------------------
router.get("/", async (req, res) => {
  try {
    const [pedidos] = await conexion.query(
      `SELECT p.ped_id_pedido, p.ped_id_solicitud, p.ped_prioridad, p.ped_estado_pedido,
              p.ped_estado_pago, p.ped_estado_entrega, p.ped_fecha_registro, p.ped_fecha_entrega,
              DATE_FORMAT(p.ped_fecha_estimada_entrega, '%Y-%m-%d') AS fecha_estimada,
              p.ped_subtotal, p.ped_descuento, p.ped_total,
              c.cli_nombre, c.cli_correo,
              (SELECT GROUP_CONCAT(DISTINCT pr.pro_nombre ORDER BY pr.pro_nombre SEPARATOR ', ')
               FROM detalle_pedido d
               INNER JOIN variante_producto v ON v.varp_id_variante = d.detp_id_variante
               INNER JOIN producto pr ON pr.pro_id_producto = v.varp_id_producto
               WHERE d.detp_id_pedido = p.ped_id_pedido) AS productos,
              (SELECT COUNT(*) FROM detalle_pedido d WHERE d.detp_id_pedido = p.ped_id_pedido) AS cantidad_items
       FROM pedido p
       INNER JOIN cliente c ON c.cli_id_cliente = p.ped_id_cliente
       ORDER BY p.ped_fecha_registro DESC, p.ped_id_pedido DESC`,
    );

    res.set("Cache-Control", "no-store");
    return res.json(pedidos);
  } catch (error) {
    console.error("Error al consultar pedidos:", error.message);
    return res.status(500).json({ mensaje: "Error al consultar los pedidos." });
  }
});

// ------------------------------------------------------------
// GET /api/pedidos/:id — detalle completo
// ------------------------------------------------------------
router.get("/:id", async (req, res) => {
  const id = idValido(req.params.id);
  if (!id) return res.status(400).json({ mensaje: "El ID del pedido no es válido." });

  try {
    const [pedidos] = await conexion.query(
      `SELECT p.*, DATE_FORMAT(p.ped_fecha_estimada_entrega, '%Y-%m-%d') AS fecha_estimada,
              c.cli_nombre, c.cli_correo, c.cli_telefono, c.cli_tipo, c.cli_ciudad,
              u.usu_nombre AS atendido_por,
              (SELECT COALESCE(SUM(pag_monto), 0) FROM pago
 WHERE pag_id_pedido = p.ped_id_pedido
   AND pag_tipo_mov = 'Ingreso'
   AND pag_estado = 'Vigente') AS total_pagado
       FROM pedido p
       INNER JOIN cliente c ON c.cli_id_cliente = p.ped_id_cliente
       LEFT JOIN usuario u ON u.usu_id_usuario = p.ped_id_usuario
       WHERE p.ped_id_pedido = ?`,
      [id],
    );

    if (pedidos.length === 0) return res.status(404).json({ mensaje: "Pedido no encontrado." });

    const [items] = await conexion.query(
      `SELECT d.detp_id_detalle_pedido, d.detp_id_variante, d.detp_cantidad, d.detp_precio_unitario,
              (d.detp_cantidad * d.detp_precio_unitario) AS subtotal,
              v.varp_referencia, v.varp_modelo, v.varp_stock_disponible, pr.pro_nombre
       FROM detalle_pedido d
       INNER JOIN variante_producto v ON v.varp_id_variante = d.detp_id_variante
       INNER JOIN producto pr ON pr.pro_id_producto = v.varp_id_producto
       WHERE d.detp_id_pedido = ?
       ORDER BY d.detp_id_detalle_pedido ASC`,
      [id],
    );

    res.set("Cache-Control", "no-store");
    return res.json({ ...pedidos[0], items });
  } catch (error) {
    console.error("Error al consultar el pedido:", error.message);
    return res.status(500).json({ mensaje: "Error al consultar el pedido." });
  }
});

// ------------------------------------------------------------
// POST /api/pedidos — pedido manual (sin solicitud)
// Body: { id_cliente, prioridad?, fecha_estimada_entrega?, notas?, descuento?,
//         items: [{ id_variante, cantidad, precio? }] }
// Si no llega el precio se usa varp_precio_venta.
// ------------------------------------------------------------
router.post("/", async (req, res) => {
  const body = req.body || {};

  const idCliente = idValido(body.id_cliente);
  if (!idCliente) return res.status(400).json({ mensaje: "Debes seleccionar un cliente." });

  const { error, datos } = validarCabecera(body, { conEstado: false });
  if (error) return res.status(400).json({ mensaje: error });

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return res.status(400).json({ mensaje: "El pedido debe incluir al menos un producto." });
  }

  const vistos = new Set();
  for (const item of body.items) {
    const idVariante = idValido(item.id_variante);
    const cantidad = aEntero(item.cantidad);
    if (!idVariante || !Number.isInteger(cantidad) || cantidad <= 0) {
      return res.status(400).json({ mensaje: "Cada producto necesita una variante y una cantidad entera mayor que 0." });
    }
    if (item.precio !== undefined && item.precio !== null && item.precio !== "" && !(Number(item.precio) > 0)) {
      return res.status(400).json({ mensaje: "El precio de cada producto debe ser mayor que 0." });
    }
    if (vistos.has(idVariante)) {
      return res.status(400).json({ mensaje: "Hay un producto repetido: suma las cantidades en una sola línea." });
    }
    vistos.add(idVariante);
  }

  return conTransaccion(req, res, "No fue posible crear el pedido", async (conn, uid) => {
    const [clientes] = await conn.query("SELECT cli_estado FROM cliente WHERE cli_id_cliente = ?", [idCliente]);
    if (clientes.length === 0) throw new ErrorNegocio(400, "El cliente seleccionado no existe.");
    if (clientes[0].cli_estado !== "Activo") throw new ErrorNegocio(409, "El cliente seleccionado no está activo.");

    // Validar todas las variantes y el stock antes de crear nada.
    const lineas = [];
    for (const item of body.items) {
      const variante = await bloquearVariante(conn, Number(item.id_variante));
      if (!variante) throw new ErrorNegocio(400, "Uno de los productos seleccionados no existe.");
      if (variante.varp_estado !== "Activo") {
        throw new ErrorNegocio(409, `${nombreVariante(variante)} no está activo.`);
      }

      const cantidad = Number(item.cantidad);
      if (Number(variante.varp_stock_disponible) < cantidad) {
        throw new ErrorNegocio(409, `Stock insuficiente de ${nombreVariante(variante)}. Disponible: ${variante.varp_stock_disponible}, solicitado: ${cantidad}.`);
      }

      const precio = item.precio ? Number(item.precio) : Number(variante.varp_precio_venta);
      if (!(precio > 0)) throw new ErrorNegocio(400, `Define el precio de ${nombreVariante(variante)}.`);

      lineas.push({ idVariante: variante.varp_id_variante, cantidad, precio });
    }

    const [resultado] = await conn.query(
      `INSERT INTO pedido
       (ped_id_cliente, ped_id_solicitud, ped_id_usuario, ped_prioridad,
        ped_estado_pedido, ped_estado_pago, ped_fecha_estimada_entrega, ped_notas,
        ped_subtotal, ped_descuento, ped_total, ped_iva, ped_estado_entrega)
       VALUES (?, NULL, ?, ?, 'Pendiente', 'Pendiente', ?, ?, 0, ?, 0, 0, 'Pendiente')`,
      [idCliente, uid, datos.prioridad, datos.fecha, datos.notas, datos.descuento],
    );
    const idPedido = resultado.insertId;

    // Los triggers del detalle calculan totales y reservan el stock disponible.
    for (const l of lineas) {
      await conn.query(
        `INSERT INTO detalle_pedido (detp_id_pedido, detp_id_variante, detp_cantidad, detp_precio_unitario)
         VALUES (?, ?, ?, ?)`,
        [idPedido, l.idVariante, l.cantidad, l.precio],
      );
    }

    return { ok: true, mensaje: `Pedido #${idPedido} creado correctamente.`, id: idPedido };
  });
});

// ------------------------------------------------------------
// Aplica los cambios de ítems de una edición (con ajuste de stock).
// items: [{ detp_id, cantidad }]            -> línea existente
//        [{ id_variante, cantidad }]        -> línea nueva (precio de la BD)
// Las líneas existentes que no vengan en la lista se eliminan.
// Los precios de líneas existentes no se modifican.
// ------------------------------------------------------------
async function aplicarItems(conn, idPedido, items) {
  const [actuales] = await conn.query(
    `SELECT detp_id_detalle_pedido AS id, detp_id_variante AS idVariante, detp_cantidad AS cantidad
     FROM detalle_pedido WHERE detp_id_pedido = ? FOR UPDATE`,
    [idPedido],
  );
  const porId = new Map(actuales.map((r) => [r.id, r]));

  const existentes = [];
  const nuevos = [];
  const vistos = new Set();
  const variantesFinales = new Set();

  for (const item of items.filter((i) => i.detp_id)) {
    const fila = porId.get(Number(item.detp_id));
    if (!fila) throw new ErrorNegocio(400, "Uno de los productos no pertenece a este pedido.");
    if (vistos.has(fila.id)) throw new ErrorNegocio(400, "Hay una línea repetida en el pedido.");
    vistos.add(fila.id);
    variantesFinales.add(fila.idVariante);
    existentes.push({ fila, cantidad: Number(item.cantidad) });
  }

  for (const item of items.filter((i) => !i.detp_id)) {
    const idVariante = Number(item.id_variante);
    if (variantesFinales.has(idVariante)) {
      throw new ErrorNegocio(400, "Ese producto ya está en el pedido: edita su cantidad en vez de agregarlo de nuevo.");
    }
    variantesFinales.add(idVariante);
    nuevos.push({ idVariante, cantidad: Number(item.cantidad) });
  }

  // 1. Líneas eliminadas: se devuelve su stock.
  for (const fila of actuales.filter((r) => !vistos.has(r.id))) {
    await conn.query("DELETE FROM detalle_pedido WHERE detp_id_detalle_pedido = ?", [fila.id]);
    await devolverStock(conn, fila.idVariante, fila.cantidad);
  }

  // 2. Líneas existentes con otra cantidad.
  for (const { fila, cantidad } of existentes) {
    const diferencia = cantidad - fila.cantidad;
    if (diferencia === 0) continue;

    if (diferencia > 0) {
      const variante = await bloquearVariante(conn, fila.idVariante);
      if (Number(variante.varp_stock_disponible) < diferencia) {
        throw new ErrorNegocio(409, `Stock insuficiente de ${nombreVariante(variante)}. Puedes agregar hasta ${variante.varp_stock_disponible} unidad(es) más.`);
      }
      await reservarStock(conn, fila.idVariante, diferencia);
    } else {
      await devolverStock(conn, fila.idVariante, -diferencia);
    }

    await conn.query("UPDATE detalle_pedido SET detp_cantidad = ? WHERE detp_id_detalle_pedido = ?", [cantidad, fila.id]);
  }

  // 3. Líneas nuevas (el trigger reserva el stock al insertar).
  for (const { idVariante, cantidad } of nuevos) {
    const variante = await bloquearVariante(conn, idVariante);
    if (!variante) throw new ErrorNegocio(400, "Uno de los productos seleccionados no existe.");
    if (variante.varp_estado !== "Activo") {
      throw new ErrorNegocio(409, `${nombreVariante(variante)} no está activo.`);
    }
    if (Number(variante.varp_stock_disponible) < cantidad) {
      throw new ErrorNegocio(409, `Stock insuficiente de ${nombreVariante(variante)}. Disponible: ${variante.varp_stock_disponible}, solicitado: ${cantidad}.`);
    }
    const precio = Number(variante.varp_precio_venta);
    if (!(precio > 0)) throw new ErrorNegocio(400, `${nombreVariante(variante)} no tiene precio de venta.`);

    await conn.query(
      `INSERT INTO detalle_pedido (detp_id_pedido, detp_id_variante, detp_cantidad, detp_precio_unitario)
       VALUES (?, ?, ?, ?)`,
      [idPedido, idVariante, cantidad, precio],
    );
  }
}

// ------------------------------------------------------------
// PUT /api/pedidos/:id — editar
// Body: { prioridad, estado_pedido, fecha_estimada_entrega, notas, descuento, items? }
// No se editan: cliente, precios de líneas existentes ni estado de pago.
// "items" solo se acepta mientras la entrega siga Pendiente.
// ------------------------------------------------------------
router.put("/:id", async (req, res) => {
  const idPedido = idValido(req.params.id);
  if (!idPedido) return res.status(400).json({ mensaje: "El ID del pedido no es válido." });

  const body = req.body || {};
  const { error, datos } = validarCabecera(body, { conEstado: true });
  if (error) return res.status(400).json({ mensaje: error });

  const items = body.items;
  if (items !== undefined) {
    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ mensaje: "El pedido debe conservar al menos un producto." });
    }
    for (const item of items) {
      const cantidad = aEntero(item.cantidad);
      if (!Number.isInteger(cantidad) || cantidad <= 0 || (!idValido(item.detp_id) && !idValido(item.id_variante))) {
        return res.status(400).json({ mensaje: "Cada producto necesita una cantidad entera mayor que 0." });
      }
    }
  }

  return conTransaccion(req, res, "No fue posible actualizar el pedido", async (conn) => {
    const [pedidos] = await conn.query("SELECT ped_estado_pedido, ped_estado_entrega FROM pedido WHERE ped_id_pedido = ? FOR UPDATE", [idPedido]);
    if (pedidos.length === 0) throw new ErrorNegocio(404, "Pedido no encontrado.");

    if (pedidos[0].ped_estado_pedido === "Cancelado") {
      throw new ErrorNegocio(409, "El pedido está cancelado y no se puede modificar.");
    }
    if (items !== undefined && pedidos[0].ped_estado_entrega !== "Pendiente") {
      throw new ErrorNegocio(409, "El pedido ya tiene entregas registradas: no se pueden cambiar sus productos.");
    }

    // El descuento se guarda primero para que los triggers del detalle lo usen.
    await conn.query("UPDATE pedido SET ped_descuento = ? WHERE ped_id_pedido = ?", [datos.descuento, idPedido]);

    if (items !== undefined) await aplicarItems(conn, idPedido, items);

    await conn.query(
      `UPDATE pedido
       SET ped_prioridad = ?, ped_estado_pedido = ?, ped_fecha_estimada_entrega = ?, ped_notas = ?
       WHERE ped_id_pedido = ?`,
      [datos.prioridad, datos.estado, datos.fecha, datos.notas, idPedido],
    );

    await recalcularTotales(conn, idPedido);

// Consultar el nuevo total del pedido y sus pagos vigentes.
const [[resumenPago]] = await conn.query(
  `SELECT
     p.ped_total,
     COALESCE(SUM(
       CASE
         WHEN pg.pag_estado = 'Vigente'
          AND pg.pag_tipo_mov = 'Ingreso'
         THEN pg.pag_monto
         ELSE 0
       END
     ), 0) AS total_pagado
   FROM pedido p
   LEFT JOIN pago pg ON pg.pag_id_pedido = p.ped_id_pedido
   WHERE p.ped_id_pedido = ?
   GROUP BY p.ped_id_pedido, p.ped_total`,
  [idPedido],
);

if (Number(resumenPago.ped_total) < Number(resumenPago.total_pagado)) {
  throw new ErrorNegocio(
    409,
    "No puedes reducir el total del pedido por debajo del valor que ya se ha pagado.",
  );
}

return { ok: true, mensaje: `Pedido #${idPedido} actualizado correctamente.` };
  });
});

// ------------------------------------------------------------
// POST /api/pedidos/:id/cancelar
// Body: { motivo? }
// No elimina el registro: pasa a "Cancelado", guarda motivo y fecha y devuelve
// el stock disponible. Un pedido cancelado no se puede reactivar.
// ------------------------------------------------------------
router.post("/:id/cancelar", async (req, res) => {
  const idPedido = idValido(req.params.id);
  if (!idPedido) return res.status(400).json({ mensaje: "El ID del pedido no es válido." });

  const motivo = req.body?.motivo ? String(req.body.motivo).trim() : "";
  if (motivo.length > 255) return res.status(400).json({ mensaje: "El motivo no puede superar los 255 caracteres." });

  return conTransaccion(req, res, "No fue posible cancelar el pedido", async (conn) => {
    const [pedidos] = await conn.query("SELECT ped_estado_pedido, ped_estado_entrega FROM pedido WHERE ped_id_pedido = ? FOR UPDATE", [idPedido]);
    if (pedidos.length === 0) throw new ErrorNegocio(404, "Pedido no encontrado.");

    if (pedidos[0].ped_estado_pedido === "Cancelado") {
      throw new ErrorNegocio(409, "El pedido ya estaba cancelado.");
    }
    if (pedidos[0].ped_estado_entrega !== "Pendiente") {
      throw new ErrorNegocio(409, "El pedido ya tiene entregas registradas y no se puede cancelar.");
    }
    // Verificar si el pedido tiene pagos vigentes.
const [[resumenPago]] = await conn.query(
  `SELECT COALESCE(SUM(pag_monto), 0) AS total_pagado
   FROM pago
   WHERE pag_id_pedido = ?
     AND pag_tipo_mov = 'Ingreso'
     AND pag_estado = 'Vigente'`,
  [idPedido],
);

if (Number(resumenPago.total_pagado) > 0) {
  throw new ErrorNegocio(
    409,
    "No puedes cancelar este pedido porque tiene pagos vigentes registrados.",
  );
}

    const [[remisiones]] = await conn.query("SELECT COUNT(*) AS activas FROM remision WHERE rem_id_pedido = ? AND rem_estado <> 'Anulada'", [idPedido]);
    if (Number(remisiones.activas) > 0) {
      throw new ErrorNegocio(409, "El pedido tiene remisiones activas. Anúlalas antes de cancelarlo.");
    }

    const [detalle] = await conn.query("SELECT detp_id_variante, detp_cantidad FROM detalle_pedido WHERE detp_id_pedido = ?", [idPedido]);
    for (const d of detalle) {
      await devolverStock(conn, d.detp_id_variante, d.detp_cantidad);
    }

    await conn.query(
      `UPDATE pedido
       SET ped_estado_pedido = 'Cancelado', ped_motivo_cancelacion = ?, ped_fecha_cancelacion = NOW()
       WHERE ped_id_pedido = ?`,
      [motivo || null, idPedido],
    );

    return { ok: true, mensaje: `Pedido #${idPedido} cancelado. El stock disponible fue devuelto.` };
  });
});

module.exports = router;
