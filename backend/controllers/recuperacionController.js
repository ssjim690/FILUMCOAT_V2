const crypto = require("crypto");
const argon2 = require("argon2");
const conexion = require("../database");
const { findUserByEmail } = require("../repositories/userRepository");
const { enviarCodigoRecuperacion } = require("../services/mailService");

const MINUTOS_EXPIRACION = 10;
const MAX_INTENTOS = 3;
const SEGUNDOS_ENTRE_ENVIOS = 60;

const MENSAJE_GENERICO =
  "Si el correo está registrado, te enviamos un código de 6 dígitos para recuperar tu contraseña.";
const MENSAJE_CODIGO_INVALIDO =
  "El código es incorrecto o ha vencido. Si fallaste varias veces, solicita uno nuevo.";

const REGEX_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Código de 6 dígitos con generador criptográfico (Math.random no sirve para seguridad).
function generarCodigo() {
  return String(crypto.randomInt(0, 1000000)).padStart(6, "0");
}

// Misma regla que ya usas en routes/users.js
function validarPassword(password) {
  if (typeof password !== "string") return false;
  return (
    password.length >= 8 &&
    /[A-Z]/.test(password) &&
    /[a-z]/.test(password) &&
    /[0-9]/.test(password) &&
    /[^A-Za-z0-9\s]/.test(password)
  );
}

function usuarioActivo(usuario) {
  return Boolean(usuario) && String(usuario.usu_estado || "").toLowerCase() === "activo";
}

// ─────────────────────────────────────────────
// 1. Solicitar el código de recuperación
// ─────────────────────────────────────────────
async function solicitarRecuperacion(req, res) {
  try {
    const correo = String(req.body?.correo || "").trim().toLowerCase();

    if (!REGEX_CORREO.test(correo)) {
      return res.status(400).json({ ok: false, mensaje: "Ingresa un correo válido." });
    }

    const usuario = await findUserByEmail(correo);

    // Misma respuesta exista o no el correo, para que nadie averigüe quién está registrado.
    if (!usuarioActivo(usuario)) {
      await argon2.hash(generarCodigo()); // gasta el mismo tiempo que un correo real
      return res.json({ ok: true, mensaje: MENSAJE_GENERICO });
    }

    // Anti-spam: máximo un código por minuto para la misma cuenta.
    const [recientes] = await conexion.query(
      `SELECT rec_id_recuperacion
       FROM recuperacion_password
       WHERE rec_id_usuario = ?
         AND rec_fecha_creacion > DATE_SUB(NOW(), INTERVAL ? SECOND)
       LIMIT 1`,
      [usuario.usu_id_usuario, SEGUNDOS_ENTRE_ENVIOS],
    );

    if (recientes.length > 0) {
      return res.json({ ok: true, mensaje: MENSAJE_GENERICO });
    }

    const codigo = generarCodigo();
    const codigoHash = await argon2.hash(codigo);

    // Los códigos anteriores sin usar quedan invalidados: solo vale el más reciente.
    await conexion.query(
      `UPDATE recuperacion_password
       SET rec_utilizado = 1
       WHERE rec_id_usuario = ? AND rec_utilizado = 0`,
      [usuario.usu_id_usuario],
    );

    // La expiración se calcula en SQL (NOW) para evitar líos de zona horaria entre Node y MariaDB.
    await conexion.query(
      `INSERT INTO recuperacion_password
         (rec_id_usuario, rec_codigo_hash, rec_fecha_expiracion)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL ? MINUTE))`,
      [usuario.usu_id_usuario, codigoHash, MINUTOS_EXPIRACION],
    );

    // Para probar sin depender del correo mientras desarrollas.
    if (process.env.NODE_ENV !== "production") {
      console.log(`[recuperación] Código para ${correo}: ${codigo}`);
    }

    // Sin await: la respuesta no depende de que el correo salga.
    enviarCodigoRecuperacion({
      correo: usuario.usu_correo,
      nombre: usuario.usu_nombre,
      codigo,
      minutos: MINUTOS_EXPIRACION,
      maxIntentos: MAX_INTENTOS,
    }).catch((error) => {
      console.error("No se pudo enviar el correo de recuperación:", error.message);
    });

    return res.json({ ok: true, mensaje: MENSAJE_GENERICO });
  } catch (error) {
    console.error("Error al solicitar recuperación:", error.message);
    return res.status(500).json({
      ok: false,
      mensaje: "No fue posible procesar la solicitud en este momento.",
    });
  }
}

// ─────────────────────────────────────────────
// 2. Restablecer la contraseña con el código
// ─────────────────────────────────────────────
async function restablecerPassword(req, res) {
  try {
    const correo = String(req.body?.correo || "").trim().toLowerCase();
    const codigo = String(req.body?.codigo || "").trim();
    const { nuevaPassword } = req.body || {};

    if (!REGEX_CORREO.test(correo) || !/^\d{6}$/.test(codigo)) {
      return res.status(400).json({ ok: false, mensaje: MENSAJE_CODIGO_INVALIDO });
    }

    if (!validarPassword(nuevaPassword)) {
      return res.status(400).json({
        ok: false,
        mensaje:
          "La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.",
      });
    }

    const usuario = await findUserByEmail(correo);

    if (!usuarioActivo(usuario)) {
      return res.status(400).json({ ok: false, mensaje: MENSAJE_CODIGO_INVALIDO });
    }

    const conn = await conexion.getConnection();

    try {
      await conn.beginTransaction();

      // Solo cuenta el código más reciente, sin usar y sin vencer. FOR UPDATE bloquea la fila.
      const [registros] = await conn.query(
        `SELECT rec_id_recuperacion, rec_codigo_hash, rec_intentos
         FROM recuperacion_password
         WHERE rec_id_usuario = ?
           AND rec_utilizado = 0
           AND rec_fecha_expiracion > NOW()
         ORDER BY rec_id_recuperacion DESC
         LIMIT 1
         FOR UPDATE`,
        [usuario.usu_id_usuario],
      );

      if (registros.length === 0) {
        await conn.rollback();
        return res.status(400).json({ ok: false, mensaje: MENSAJE_CODIGO_INVALIDO });
      }

      const registro = registros[0];
      const coincide = await argon2.verify(registro.rec_codigo_hash, codigo).catch(() => false);

      if (!coincide) {
        // El intento fallido SÍ se guarda (commit, no rollback). Al llegar al máximo, el código se quema.
        const intentos = registro.rec_intentos + 1;
        await conn.query(
          `UPDATE recuperacion_password
           SET rec_intentos = ?, rec_utilizado = ?
           WHERE rec_id_recuperacion = ?`,
          [intentos, intentos >= MAX_INTENTOS ? 1 : 0, registro.rec_id_recuperacion],
        );
        await conn.commit();

        return res.status(400).json({ ok: false, mensaje: MENSAJE_CODIGO_INVALIDO });
      }

      const passwordHash = await argon2.hash(nuevaPassword);

      // El trigger trg_usuario_auditoria_update registra el cambio usando @usuario_id;
      // sin esta línea quedaría a nombre del usuario 1 (superadmin).
      await conn.query("SET @usuario_id = ?", [usuario.usu_id_usuario]);

      const [resultado] = await conn.query(
        `UPDATE usuario SET usu_password = ? WHERE usu_id_usuario = ?`,
        [passwordHash, usuario.usu_id_usuario],
      );

      if (resultado.affectedRows !== 1) {
        throw new Error("No se pudo actualizar el usuario.");
      }

      // Se queman todos los códigos pendientes del usuario.
      await conn.query(
        `UPDATE recuperacion_password
         SET rec_utilizado = 1
         WHERE rec_id_usuario = ? AND rec_utilizado = 0`,
        [usuario.usu_id_usuario],
      );

      await conn.commit();

      return res.json({
        ok: true,
        mensaje: "Contraseña actualizada correctamente.",
      });
    } catch (error) {
      await conn.rollback();
      throw error;
    } finally {
      // La variable de sesión vive en la conexión del pool: se limpia antes de devolverla.
      await conn.query("SET @usuario_id = NULL").catch(() => {});
      conn.release();
    }
  } catch (error) {
    console.error("Error al restablecer contraseña:", error.message);
    return res.status(500).json({
      ok: false,
      mensaje: "No fue posible restablecer la contraseña en este momento.",
    });
  }
}

module.exports = { solicitarRecuperacion, restablecerPassword };