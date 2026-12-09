const express = require("express");
const router = express.Router();

const fs = require("fs");
const path = require("path");

const conexion = require("../database");
const authMiddleware = require("../middlewares/auth");
const requirePermission = require("../middlewares/permissions");
const uploadComprobante = require("../middlewares/uploadComprobante");

// ==================================================
// UTILIDADES
// ==================================================

class ErrorNegocio extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

function idValido(valor) {
  const id = Number(valor);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function validarMonto(valor) {
  if (valor === null || valor === undefined || String(valor).trim() === "" || !/^\d+(\.\d{1,2})?$/.test(String(valor).trim())) {
    return null;
  }

  const monto = Number(valor);

  if (!Number.isFinite(monto) || monto <= 0) {
    return null;
  }

  return monto;
}

// Eliminar un comprobante del servidor.
async function eliminarComprobante(ruta) {
  if (!ruta) return;

  const archivo = path.join(__dirname, "../uploads", ruta);

  try {
    await fs.promises.unlink(archivo);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("No fue posible eliminar el comprobante:", error);
    }
  }
}

// Ejecuta operaciones dentro de una transacción.
// También identifica al usuario para los triggers de auditoría.
async function conTransaccion(req, res, mensajeError, fn) {
  const uid = idValido(req.user?.id);

  if (!uid) {
    return res.status(401).json({
      ok: false,
      mensaje: "La sesión no es válida.",
    });
  }

  let conn;

  try {
    conn = await conexion.getConnection();

    await conn.beginTransaction();
    await conn.query("SET @usuario_id = ?", [uid]);

    const resultado = await fn(conn, uid);

    await conn.commit();

    return res.json(resultado);
  } catch (error) {
    if (conn) await conn.rollback();

    if (error instanceof ErrorNegocio) {
      return res.status(error.status).json({
        ok: false,
        mensaje: error.message,
      });
    }

    console.error(`${mensajeError}:`, error);

    return res.status(500).json({
      ok: false,
      mensaje: `${mensajeError}.`,
    });
  } finally {
    if (conn) conn.release();
  }
}

// ==================================================
// OBTENER TODOS LOS PAGOS DE PEDIDOS
// GET /api/pagos
// ==================================================

router.get("/", authMiddleware, requirePermission("pagos", "ver"), async (req, res) => {
  try {
    const [pagos] = await conexion.query(
      `SELECT
            pg.pag_id_pago,
            pg.pag_id_pedido,
            pg.pag_id_usuario,
            pg.pag_id_tipo_pago,
            pg.pag_monto,
            pg.pag_notas,
            pg.pag_fecha_pago,
            pg.pag_comprobante,
            pg.pag_tipo_mov,
            pg.pag_estado,
            pg.pag_motivo_anulacion,
            pg.pag_fecha_anulacion,

            p.ped_total,
            p.ped_estado_pago,

            c.cli_nombre,
            u.usu_nombre,
            tp.tpag_nombre

         FROM pago pg

         INNER JOIN pedido p
            ON p.ped_id_pedido = pg.pag_id_pedido

         INNER JOIN cliente c
            ON c.cli_id_cliente = p.ped_id_cliente

         INNER JOIN usuario u
            ON u.usu_id_usuario = pg.pag_id_usuario

         INNER JOIN tipo_pago tp
            ON tp.tpag_id_tipo_pago = pg.pag_id_tipo_pago

         WHERE pg.pag_id_pedido IS NOT NULL
           AND pg.pag_tipo_mov = 'Ingreso'

         ORDER BY pg.pag_fecha_pago DESC, pg.pag_id_pago DESC`,
    );

    res.set("Cache-Control", "no-store");
    return res.json(pagos);
  } catch (error) {
    console.error("Error al consultar los pagos:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error al consultar los pagos.",
    });
  }
});

// ==================================================
// HISTORIAL DE PAGOS DE UN PEDIDO
// GET /api/pagos/pedido/:id
// ==================================================

router.get("/pedido/:id", authMiddleware, requirePermission("pagos", "ver"), async (req, res) => {
  const idPedido = idValido(req.params.id);

  if (!idPedido) {
    return res.status(400).json({
      ok: false,
      mensaje: "El ID del pedido no es válido.",
    });
  }

  try {
    const [pedidos] = await conexion.query(
      `SELECT
            p.ped_id_pedido,
            p.ped_total,
            p.ped_estado_pago,
            c.cli_nombre,

            COALESCE(SUM(
                CASE
                    WHEN pg.pag_estado = 'Vigente'
                     AND pg.pag_tipo_mov = 'Ingreso'
                    THEN pg.pag_monto
                    ELSE 0
                END
            ), 0) AS total_pagado

         FROM pedido p

         INNER JOIN cliente c
            ON c.cli_id_cliente = p.ped_id_cliente

         LEFT JOIN pago pg
            ON pg.pag_id_pedido = p.ped_id_pedido

         WHERE p.ped_id_pedido = ?

         GROUP BY
            p.ped_id_pedido,
            p.ped_total,
            p.ped_estado_pago,
            c.cli_nombre`,
      [idPedido],
    );

    if (pedidos.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "El pedido no existe.",
      });
    }

    const pedido = pedidos[0];

    const [pagos] = await conexion.query(
      `SELECT
            pg.pag_id_pago,
            pg.pag_id_pedido,
            pg.pag_id_usuario,
            pg.pag_id_tipo_pago,
            pg.pag_monto,
            pg.pag_notas,
            pg.pag_fecha_pago,
            pg.pag_comprobante,
            pg.pag_estado,
            pg.pag_motivo_anulacion,
            pg.pag_fecha_anulacion,
            u.usu_nombre,
            tp.tpag_nombre

         FROM pago pg

         INNER JOIN usuario u
            ON u.usu_id_usuario = pg.pag_id_usuario

         INNER JOIN tipo_pago tp
            ON tp.tpag_id_tipo_pago = pg.pag_id_tipo_pago

         WHERE pg.pag_id_pedido = ?
           AND pg.pag_tipo_mov = 'Ingreso'

         ORDER BY pg.pag_fecha_pago DESC, pg.pag_id_pago DESC`,
      [idPedido],
    );

    const total = Number(pedido.ped_total);
    const pagado = Number(pedido.total_pagado);

    res.set("Cache-Control", "no-store");

    return res.json({
      pedido: {
        ...pedido,
        total_pagado: pagado,
        saldo_pendiente: Math.max(0, total - pagado),
      },
      pagos,
    });
  } catch (error) {
    console.error("Error al consultar el historial de pagos:", error);

    return res.status(500).json({
      ok: false,
      mensaje: "Error al consultar el historial de pagos.",
    });
  }
});

// ==================================================
// REGISTRAR UN PAGO O ABONO
// POST /api/pagos
//
// FormData:
// pag_id_pedido
// pag_id_tipo_pago
// pag_monto
// pag_notas
// pag_comprobante (archivo opcional)
// ==================================================

router.post(
  "/",
  authMiddleware,
  requirePermission("pagos", "crear"),
  (req, res, next) => {
    uploadComprobante.single("pag_comprobante")(req, res, (error) => {
      if (error) {
        const mensaje = error.code === "LIMIT_FILE_SIZE" ? "El comprobante no puede superar los 5 MB." : error.message;

        return res.status(400).json({
          ok: false,
          mensaje,
        });
      }

      next();
    });
  },
  async (req, res) => {
    const body = req.body || {};

    const idPedido = idValido(body.pag_id_pedido);
    const idTipoPago = idValido(body.pag_id_tipo_pago);
    const monto = validarMonto(body.pag_monto);

    const rutaComprobante = req.file ? `comprobantes/${req.file.filename}` : null;

    // Validar pedido.
    if (!idPedido) {
      await eliminarComprobante(rutaComprobante);

      return res.status(400).json({
        ok: false,
        mensaje: "Debes seleccionar un pedido válido.",
      });
    }

    // Validar tipo de pago.
    if (!idTipoPago) {
      await eliminarComprobante(rutaComprobante);

      return res.status(400).json({
        ok: false,
        mensaje: "Debes seleccionar un tipo de pago válido.",
      });
    }

    // Validar monto.
    if (monto === null) {
      await eliminarComprobante(rutaComprobante);

      return res.status(400).json({
        ok: false,
        mensaje: "El monto debe ser mayor que cero y tener máximo dos decimales.",
      });
    }

    const notas = body.pag_notas ? String(body.pag_notas).trim() : null;

    if (notas && notas.length > 255) {
      await eliminarComprobante(rutaComprobante);

      return res.status(400).json({
        ok: false,
        mensaje: "Las notas no pueden superar los 255 caracteres.",
      });
    }

    // Registrar el pago dentro de una transacción.
    const respuesta = await conTransaccion(req, res, "No fue posible registrar el pago", async (conn, uid) => {
      // Bloquear el pedido para evitar pagos simultáneos
      // que superen su valor total.
      const [pedidos] = await conn.query(
        `SELECT
              ped_id_pedido,
              ped_total,
              ped_estado_pedido
           FROM pedido
           WHERE ped_id_pedido = ?
           FOR UPDATE`,
        [idPedido],
      );

      if (pedidos.length === 0) {
        throw new ErrorNegocio(404, "El pedido no existe.");
      }

      const pedido = pedidos[0];

      if (pedido.ped_estado_pedido === "Cancelado") {
        throw new ErrorNegocio(409, "No puedes registrar pagos para un pedido cancelado.");
      }

      // Verificar que el tipo de pago esté activo.
      const [tiposPago] = await conn.query(
        `SELECT tpag_id_tipo_pago
           FROM tipo_pago
           WHERE tpag_id_tipo_pago = ?
             AND tpag_estado = 'Activo'`,
        [idTipoPago],
      );

      if (tiposPago.length === 0) {
        throw new ErrorNegocio(409, "El tipo de pago no existe o no está activo.");
      }

      // Calcular el dinero recibido mediante pagos vigentes.
      const [[resumen]] = await conn.query(
        `SELECT COALESCE(SUM(pag_monto), 0) AS total_pagado
           FROM pago
           WHERE pag_id_pedido = ?
             AND pag_tipo_mov = 'Ingreso'
             AND pag_estado = 'Vigente'`,
        [idPedido],
      );

      const totalPedido = Number(pedido.ped_total);
      const totalPagado = Number(resumen.total_pagado);
      const saldoPendiente = totalPedido - totalPagado;

      if (saldoPendiente <= 0) {
        throw new ErrorNegocio(409, "Este pedido ya se encuentra completamente pagado.");
      }

      if (monto > saldoPendiente + 0.000001) {
        throw new ErrorNegocio(409, `El monto supera el saldo pendiente de $${saldoPendiente.toFixed(2)}.`);
      }

      // Insertar el pago y la ruta del comprobante.
      const [resultado] = await conn.query(
        `INSERT INTO pago (
              pag_id_pedido,
              pag_id_usuario,
              pag_id_tipo_pago,
              pag_monto,
              pag_notas,
              pag_comprobante,
              pag_tipo_mov,
              pag_estado
           )
           VALUES (?, ?, ?, ?, ?, ?, 'Ingreso', 'Vigente')`,
        [idPedido, uid, idTipoPago, monto, notas, rutaComprobante],
      );

      return {
        ok: true,
        mensaje: "Pago registrado correctamente.",
        id: resultado.insertId,
      };
    });

    // Si la transacción falla, eliminar el archivo subido.
    if (res.statusCode >= 400 && rutaComprobante) {
      await eliminarComprobante(rutaComprobante);
    }

    return respuesta;
  },
);

// ==================================================
// ANULAR UN PAGO
// PATCH /api/pagos/:id/anular
// ==================================================

router.patch("/:id/anular", authMiddleware, requirePermission("pagos", "editar"), async (req, res) => {
  const idPago = idValido(req.params.id);

  if (!idPago) {
    return res.status(400).json({
      ok: false,
      mensaje: "El ID del pago no es válido.",
    });
  }

  const motivo = req.body?.motivo ? String(req.body.motivo).trim() : "";

  if (!motivo) {
    return res.status(400).json({
      ok: false,
      mensaje: "Debes indicar el motivo de la anulación.",
    });
  }

  if (motivo.length > 255) {
    return res.status(400).json({
      ok: false,
      mensaje: "El motivo no puede superar los 255 caracteres.",
    });
  }

  return conTransaccion(req, res, "No fue posible anular el pago", async (conn) => {
    // Consultar el pago para identificar su pedido.
    const [pagosIniciales] = await conn.query(
      `SELECT pag_id_pedido, pag_tipo_mov
         FROM pago
         WHERE pag_id_pago = ?`,
      [idPago],
    );

    if (pagosIniciales.length === 0) {
      throw new ErrorNegocio(404, "El pago no existe.");
    }

    const pagoInicial = pagosIniciales[0];

    if (!pagoInicial.pag_id_pedido || pagoInicial.pag_tipo_mov !== "Ingreso") {
      throw new ErrorNegocio(409, "Este módulo solo permite anular pagos de pedidos.");
    }

    // Bloquear primero el pedido.
    const [pedidos] = await conn.query(
      `SELECT ped_id_pedido
         FROM pedido
         WHERE ped_id_pedido = ?
         FOR UPDATE`,
      [pagoInicial.pag_id_pedido],
    );

    if (pedidos.length === 0) {
      throw new ErrorNegocio(404, "El pedido asociado no existe.");
    }

    // Bloquear y volver a consultar el pago.
    const [pagos] = await conn.query(
      `SELECT pag_estado, pag_id_pedido, pag_tipo_mov
         FROM pago
         WHERE pag_id_pago = ?
         FOR UPDATE`,
      [idPago],
    );

    if (pagos.length === 0) {
      throw new ErrorNegocio(404, "El pago no existe.");
    }

    const pago = pagos[0];

    if (Number(pago.pag_id_pedido) !== Number(pagoInicial.pag_id_pedido) || pago.pag_tipo_mov !== "Ingreso") {
      throw new ErrorNegocio(409, "El pago ya no corresponde a un ingreso de pedido.");
    }

    if (pago.pag_estado === "Anulado") {
      throw new ErrorNegocio(409, "Este pago ya se encuentra anulado.");
    }

    if (pago.pag_estado !== "Vigente") {
      throw new ErrorNegocio(409, "El estado actual del pago no permite anularlo.");
    }

    await conn.query(
      `UPDATE pago
         SET pag_estado = 'Anulado',
             pag_motivo_anulacion = ?,
             pag_fecha_anulacion = NOW()
         WHERE pag_id_pago = ?`,
      [motivo, idPago],
    );

    return {
      ok: true,
      mensaje: "Pago anulado correctamente.",
    };
  });
});

module.exports = router;
