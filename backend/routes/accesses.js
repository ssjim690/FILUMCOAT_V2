const express = require("express");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const argon2 = require("argon2");
const conexion = require("../database");
const authMiddleware = require("../middlewares/auth");
const { enviarCredencialesAcceso } = require("../services/mailService");

const router = express.Router();

// Código de 6 caracteres: letras mayúsculas + números (ajústalo aquí si quieres 8).
const CARACTERES_CODIGO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
const LONGITUD_CODIGO = 6;

function generarCodigoAcceso() {
  let codigo = "";
  const bytes = crypto.randomBytes(LONGITUD_CODIGO);
  for (let i = 0; i < LONGITUD_CODIGO; i++) {
    codigo += CARACTERES_CODIGO[bytes[i] % CARACTERES_CODIGO.length];
  }
  return codigo;
}


function idUsuarioSesion(req) {
  return req.user?.id ?? req.user?.usu_id_usuario ?? 1;
}

async function accesoConCliente(idAcceso) {
  const [filas] = await conexion.execute(
    `SELECT a.acc_id_acceso, a.acc_id_cliente, a.acc_fecha_creacion, a.acc_ultimo_acceso,
            c.cli_nombre, c.cli_correo, c.cli_telefono, c.cli_numero_documento,
            c.cli_tipo, c.cli_estado,
            u.usu_nombre AS generado_por
     FROM acceso_cliente a
     INNER JOIN cliente c ON c.cli_id_cliente = a.acc_id_cliente
     LEFT JOIN usuario u ON u.usu_id_usuario = a.acc_id_usuario
     WHERE a.acc_id_acceso = ?`,
    [idAcceso],
  );
  return filas[0] || null;
}

// GET: listar accesos (sin el hash: el código nunca sale del servidor).
router.get("/", authMiddleware, async (req, res) => {
  try {
    const [accesos] = await conexion.execute(
      `SELECT a.acc_id_acceso, a.acc_id_cliente, a.acc_fecha_creacion, a.acc_ultimo_acceso,
              c.cli_nombre, c.cli_correo, c.cli_tipo, c.cli_estado,
              u.usu_nombre AS generado_por
       FROM acceso_cliente a
       INNER JOIN cliente c ON c.cli_id_cliente = a.acc_id_cliente
       LEFT JOIN usuario u ON u.usu_id_usuario = a.acc_id_usuario
       ORDER BY a.acc_fecha_creacion DESC`,
    );
    res.json(accesos);
  } catch (error) {
    console.error("Error al consultar accesos:", error.message);
    res.status(500).json({ mensaje: "Error al consultar los accesos." });
  }
});

// GET: clientes para el modal de generación (con marca de los que ya tienen acceso).
router.get("/clientes", authMiddleware, async (req, res) => {
  try {
    const [clientes] = await conexion.execute(
      `SELECT c.cli_id_cliente, c.cli_nombre, c.cli_correo, c.cli_tipo, c.cli_estado,
              CASE WHEN a.acc_id_acceso IS NULL THEN 0 ELSE 1 END AS tiene_acceso
       FROM cliente c
       LEFT JOIN acceso_cliente a ON a.acc_id_cliente = c.cli_id_cliente
       WHERE c.cli_estado = 'Activo'
       ORDER BY c.cli_nombre ASC`,
    );
    res.json(clientes);
  } catch (error) {
    console.error("Error al consultar clientes para acceso:", error.message);
    res.status(500).json({ mensaje: "Error al consultar los clientes." });
  }
});

// GET: historial de un acceso (se lee desde la tabla auditoria).
router.get("/:id/historial", authMiddleware, async (req, res) => {
  try {
    const [historial] = await conexion.execute(
      `SELECT aud_id_aud, aud_evento, aud_detalle, aud_usuario_nombre, aud_fecha_registro
       FROM auditoria
       WHERE aud_tabla_afectada = 'acceso_cliente'
         AND aud_id_registro_origen = ?
       ORDER BY aud_fecha_registro DESC`,
      [req.params.id],
    );
    res.json(historial);
  } catch (error) {
    console.error("Error al consultar el historial del acceso:", error.message);
    res.status(500).json({ mensaje: "Error al consultar el historial." });
  }
});

// POST: generar acceso para un cliente. Devuelve el código en claro UNA sola vez.
router.post("/", authMiddleware, async (req, res) => {
  const { id_cliente } = req.body || {};

  if (!id_cliente) {
    return res.status(400).json({ mensaje: "Debes seleccionar un cliente." });
  }

  try {
    const [clientes] = await conexion.execute(
      "SELECT cli_id_cliente, cli_estado FROM cliente WHERE cli_id_cliente = ?",
      [id_cliente],
    );

    if (clientes.length === 0) {
      return res.status(404).json({ mensaje: "El cliente no existe." });
    }

    const codigo = generarCodigoAcceso();
    const hash = await argon2.hash(codigo);

    // Conexión dedicada: SET @usuario_id y el INSERT deben ir en la MISMA
    // conexión para que el trigger de auditoría tome el usuario correcto.
    const conn = await conexion.getConnection();
    let insertId;
    try {
      await conn.query("SET @usuario_id = ?", [idUsuarioSesion(req)]);
      const [resultado] = await conn.query(
        `INSERT INTO acceso_cliente
         (acc_id_cliente, acc_id_usuario, acc_codigo_acceso, acc_token_qr)
         VALUES (?, ?, ?, NULL)`,
        [id_cliente, idUsuarioSesion(req), hash],
      );
      insertId = resultado.insertId;
    } finally {
      conn.release();
    }

    const acceso = await accesoConCliente(insertId);

    res.status(201).json({
      mensaje: "Acceso generado correctamente.",
      codigo,
      acceso,
    });
  } catch (error) {
    if (error && error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ mensaje: "Este cliente ya tiene un acceso generado." });
    }
    console.error("Error al generar acceso:", error.message);
    res.status(500).json({ mensaje: "Error al generar el acceso." });
  }
});

// POST: regenerar código. El hash anterior se sobrescribe: el código viejo queda bloqueado.
router.post("/:id/regenerar", authMiddleware, async (req, res) => {
  try {
    const [accesos] = await conexion.execute(
      "SELECT acc_id_acceso FROM acceso_cliente WHERE acc_id_acceso = ?",
      [req.params.id],
    );

    if (accesos.length === 0) {
      return res.status(404).json({ mensaje: "Acceso no encontrado." });
    }

    const codigo = generarCodigoAcceso();
    const hash = await argon2.hash(codigo);

    const conn = await conexion.getConnection();
    try {
      await conn.query("SET @usuario_id = ?", [idUsuarioSesion(req)]);
      await conn.query(
        `UPDATE acceso_cliente
         SET acc_codigo_acceso = ?, acc_id_usuario = ?, acc_ultimo_acceso = CURRENT_TIMESTAMP
         WHERE acc_id_acceso = ?`,
        [hash, idUsuarioSesion(req), req.params.id],
      );
    } finally {
      conn.release();
    }

    const acceso = await accesoConCliente(req.params.id);

    res.json({
      mensaje: "Acceso regenerado correctamente. El código anterior quedó bloqueado.",
      codigo,
      acceso,
    });
  } catch (error) {
    console.error("Error al regenerar acceso:", error.message);
    res.status(500).json({ mensaje: "Error al regenerar el acceso." });
  }
});

// POST: enviar credenciales por correo. El frontend envía el código mostrado
// en la vista temporal; el backend lo verifica contra el hash antes de enviar.
router.post("/:id/enviar-correo", authMiddleware, async (req, res) => {
  const { codigo } = req.body || {};

  if (!codigo) {
    return res.status(400).json({ mensaje: "Falta el código a enviar." });
  }

  try {
    const [accesos] = await conexion.execute(
      `SELECT a.acc_codigo_acceso, c.cli_nombre, c.cli_correo
       FROM acceso_cliente a
       INNER JOIN cliente c ON c.cli_id_cliente = a.acc_id_cliente
       WHERE a.acc_id_acceso = ?`,
      [req.params.id],
    );

    if (accesos.length === 0) {
      return res.status(404).json({ mensaje: "Acceso no encontrado." });
    }

    const coincide = await argon2.verify(accesos[0].acc_codigo_acceso, String(codigo));
    if (!coincide) {
      return res.status(400).json({ mensaje: "El código no coincide con el acceso actual." });
    }

    await enviarCredencialesAcceso({
      correo: accesos[0].cli_correo,
      nombre: accesos[0].cli_nombre,
      codigo: String(codigo),
    });

    res.json({ mensaje: "Credenciales enviadas correctamente." });
  } catch (error) {
    console.error("Error al enviar credenciales:", error.message);
    res.status(500).json({
      mensaje: error.message || "No fue posible enviar el correo.",
    });
  }
});

// POST: validar código desde la página pública (sin autenticación).
router.post("/validar", async (req, res) => {
  const { codigo } = req.body || {};
  const limpio = String(codigo || "").trim().toUpperCase();

  if (!/^[A-Z0-9]{6}$/.test(limpio)) {
    return res.status(400).json({ mensaje: "El código debe tener 6 caracteres (letras y números)." });
  }

  try {
    const [accesos] = await conexion.execute(
      `SELECT a.acc_id_acceso, a.acc_codigo_acceso,
              c.cli_id_cliente, c.cli_nombre, c.cli_correo, c.cli_tipo
       FROM acceso_cliente a
       INNER JOIN cliente c ON c.cli_id_cliente = a.acc_id_cliente
       WHERE c.cli_estado = 'Activo'`,
    );

    for (const acceso of accesos) {
      const coincide = await argon2.verify(acceso.acc_codigo_acceso, limpio);
      if (coincide) {
        // Actualiza "último acceso" (no dispara auditoría: el trigger solo
        // registra cuando cambia el hash).
        await conexion.execute(
          "UPDATE acceso_cliente SET acc_ultimo_acceso = CURRENT_TIMESTAMP WHERE acc_id_acceso = ?",
          [acceso.acc_id_acceso],
        );

        // Token de sesión del cliente: lo usa el frontend para crear solicitudes.
        const tokenCliente = jwt.sign(
          {
            sub: String(acceso.cli_id_cliente),
            tipo: "cliente",
            nombre: acceso.cli_nombre,
          },
          process.env.JWT_SECRET,
          { expiresIn: process.env.CLIENT_TOKEN_EXPIRES_IN || "12h" },
        );

        return res.json({
          mensaje: "Código válido.",
          token: tokenCliente,
          cliente: {
            id: acceso.cli_id_cliente,
            nombre: acceso.cli_nombre,
            correo: acceso.cli_correo,
            tipo: acceso.cli_tipo,
          },
        });
      }
    }

    return res.status(401).json({ mensaje: "Código no válido. Verifica con la empresa tu código de cliente." });
  } catch (error) {
    console.error("Error al validar código:", error.message);
    res.status(500).json({ mensaje: "No fue posible validar el código en este momento." });
  }
});

module.exports = router;