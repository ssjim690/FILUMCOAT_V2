const express = require("express");
const router = express.Router();

const argon2 = require("argon2");
const conexion = require("../database");

// Middlewares de seguridad
const authMiddleware = require("../middlewares/auth");
const requirePermission = require("../middlewares/permissions");

// Proteger todas las rutas de usuarios
router.use(
  authMiddleware,
  requirePermission("usuarios")
);

const estadosUsuario = ["Activo", "Inactivo", "Deshabilitado"];

// Validar que los IDs recibidos sean números válidos.
function validarIds(ids) {
  return Array.isArray(ids) && ids.every((id) => Number.isInteger(Number(id)) && Number(id) > 0);
}
// Validar la seguridad de la contraseña.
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

// GET: consultar los roles y permisos disponibles.
router.get("/catalogos", async (req, res) => {
  try {
    const [roles] = await conexion.execute("SELECT rol_id_rol, rol_nombre, rol_detalle FROM rol ORDER BY rol_id_rol");

    const [permisos] = await conexion.execute("SELECT per_id_permiso, per_nombre, per_detalle FROM permiso ORDER BY per_id_permiso");

    res.json({ roles, permisos });
  } catch (error) {
    console.error("Error al consultar los catálogos:", error.message);
    res.status(500).json({
      mensaje: "Error al consultar los roles y permisos.",
    });
  }
});

// GET: consultar todos los usuarios.
router.get("/", async (req, res) => {
  try {
    const [usuarios] = await conexion.execute(`
      SELECT
        u.usu_id_usuario,
        u.usu_id_rol,
        u.usu_usuario,
        u.usu_nombre,
        u.usu_correo,
        u.usu_estado,
        u.usu_fecha_registro,
        r.rol_nombre
      FROM usuario u
      INNER JOIN rol r ON u.usu_id_rol = r.rol_id_rol
      ORDER BY u.usu_id_usuario DESC
    `);

    res.json(usuarios);
  } catch (error) {
    console.error("Error al consultar usuarios:", error.message);
    res.status(500).json({
      mensaje: "Error al consultar los usuarios.",
    });
  }
});

// GET: consultar un usuario por su ID y sus permisos.
router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    const [usuarios] = await conexion.execute(
      `SELECT
        usu_id_usuario,
        usu_id_rol,
        usu_usuario,
        usu_nombre,
        usu_correo,
        usu_estado,
        usu_fecha_registro
      FROM usuario
      WHERE usu_id_usuario = ?`,
      [id],
    );

    if (usuarios.length === 0) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    const [permisosRol] = await conexion.execute(
      `SELECT p.per_id_permiso, p.per_nombre, p.per_detalle
       FROM rol_permiso rp
       INNER JOIN permiso p
         ON rp.rolp_id_permiso = p.per_id_permiso
       WHERE rp.rolp_id_rol = ?`,
      [usuarios[0].usu_id_rol],
    );

    const [permisosExtra] = await conexion.execute(
      `SELECT p.per_id_permiso, p.per_nombre, p.per_detalle
       FROM usuario_permiso up
       INNER JOIN permiso p
         ON up.uper_id_permiso = p.per_id_permiso
       WHERE up.uper_id_usuario = ?`,
      [id],
    );

    res.json({
      ...usuarios[0],
      permisosRol,
      permisosExtra,
    });
  } catch (error) {
    console.error("Error al consultar el usuario:", error.message);
    res.status(500).json({
      mensaje: "Error al consultar el usuario.",
    });
  }
});

// POST: registrar un usuario.
router.post("/", async (req, res) => {
  let connection;

  try {
    const { usu_id_rol, usu_usuario, usu_nombre, usu_correo, usu_password, permisosExtra = [] } = req.body;

    if (!usu_id_rol || !usu_usuario?.trim() || !usu_nombre?.trim() || !usu_correo?.trim() || !usu_password) {
      return res.status(400).json({
        mensaje: "Completa todos los campos obligatorios.",
      });
    }

    if (!Number.isInteger(Number(usu_id_rol)) || Number(usu_id_rol) <= 0) {
      return res.status(400).json({
        mensaje: "El rol seleccionado no es válido.",
      });
    }
    // Validar la seguridad de la contraseña.
    if (!validarPassword(usu_password)) {
      return res.status(400).json({
        mensaje: "La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.",
      });
    }

    // Validar la longitud de los demás campos.
    if (
      usu_usuario.trim().length > 50 ||
      usu_nombre.trim().length > 100 ||
      usu_correo.trim().length > 100 ||
      !validarIds(permisosExtra)
    ) {
      return res.status(400).json({
        mensaje: "Verifica los datos ingresados.",
      });
    }

    connection = await conexion.getConnection();
    await connection.beginTransaction();

    // Verificar que el rol exista.
    const [roles] = await connection.execute("SELECT rol_id_rol FROM rol WHERE rol_id_rol = ?", [usu_id_rol]);

    if (roles.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        mensaje: "El rol seleccionado no existe.",
      });
    }

    // Verificar que los permisos adicionales existan.
    const idsExtra = [...new Set(permisosExtra.map(Number))];

    if (idsExtra.length > 0) {
      const [permisos] = await connection.execute(
        `SELECT per_id_permiso FROM permiso
         WHERE per_id_permiso IN (${idsExtra.map(() => "?").join(",")})`,
        idsExtra,
      );

      if (permisos.length !== idsExtra.length) {
        await connection.rollback();
        return res.status(400).json({
          mensaje: "Uno o varios permisos seleccionados no existen.",
        });
      }
    }

    // Consultar los permisos que ya hereda el rol.
    const [heredados] = await connection.execute(
      `SELECT rolp_id_permiso
       FROM rol_permiso
       WHERE rolp_id_rol = ?`,
      [usu_id_rol],
    );

    const idsHeredados = new Set(heredados.map((permiso) => Number(permiso.rolp_id_permiso)));

    // Guardar solamente los permisos que no vienen del rol.
    const extrasParaGuardar = idsExtra.filter((id) => !idsHeredados.has(id));

    // Encriptar mediante hash la contraseña.
    const passwordHash = await argon2.hash(usu_password);

    const [resultado] = await connection.execute(
      `INSERT INTO usuario
       (usu_id_rol, usu_usuario, usu_nombre, usu_correo,
        usu_password, usu_estado, usu_fecha_registro)
       VALUES (?, ?, ?, ?, ?, 'Activo', NOW())`,
      [usu_id_rol, usu_usuario.trim(), usu_nombre.trim(), usu_correo.trim(), passwordHash],
    );

    // Registrar los permisos adicionales.
    for (const permisoId of extrasParaGuardar) {
      await connection.execute(
        `INSERT INTO usuario_permiso
         (uper_id_usuario, uper_id_permiso)
         VALUES (?, ?)`,
        [resultado.insertId, permisoId],
      );
    }

    await connection.commit();

    res.status(201).json({
      mensaje: "Usuario registrado correctamente.",
      id: resultado.insertId,
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Error al registrar usuario:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "El nombre de usuario o correo electrónico ya está registrado.",
      });
    }

    res.status(500).json({
      mensaje: "Error al registrar el usuario.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// PUT: actualizar un usuario.
router.put("/:id", async (req, res) => {
  let connection;

  try {
    const { id } = req.params;

    const { usu_id_rol, usu_usuario, usu_nombre, usu_correo, usu_password, permisosExtra = [] } = req.body;

    if (!usu_id_rol || !usu_usuario?.trim() || !usu_nombre?.trim() || !usu_correo?.trim() || !validarIds(permisosExtra)) {
      return res.status(400).json({
        mensaje: "Completa los campos obligatorios.",
      });
    }

    if (
  !Number.isInteger(Number(usu_id_rol)) ||
  Number(usu_id_rol) <= 0 ||
  usu_usuario.trim().length > 50 ||
  usu_nombre.trim().length > 100 ||
  usu_correo.trim().length > 100
) {
      return res.status(400).json({
        mensaje: "Verifica los datos ingresados.",
      });
    }

    
if (usu_password && !validarPassword(usu_password)) {
  return res.status(400).json({
    mensaje:
      "La contraseña debe tener mínimo 8 caracteres, una mayúscula, una minúscula, un número y un carácter especial.",
  });
}

    connection = await conexion.getConnection();
    await connection.beginTransaction();

    const [usuarios] = await connection.execute("SELECT usu_id_usuario FROM usuario WHERE usu_id_usuario = ?", [id]);

    if (usuarios.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    const [roles] = await connection.execute("SELECT rol_id_rol FROM rol WHERE rol_id_rol = ?", [usu_id_rol]);

    if (roles.length === 0) {
      await connection.rollback();
      return res.status(400).json({
        mensaje: "El rol seleccionado no existe.",
      });
    }

    const idsExtra = [...new Set(permisosExtra.map(Number))];

    if (idsExtra.length > 0) {
      const [permisos] = await connection.execute(
        `SELECT per_id_permiso FROM permiso
         WHERE per_id_permiso IN (${idsExtra.map(() => "?").join(",")})`,
        idsExtra,
      );

      if (permisos.length !== idsExtra.length) {
        await connection.rollback();
        return res.status(400).json({
          mensaje: "Uno o varios permisos seleccionados no existen.",
        });
      }
    }

    const [heredados] = await connection.execute(
      `SELECT rolp_id_permiso
       FROM rol_permiso
       WHERE rolp_id_rol = ?`,
      [usu_id_rol],
    );

    const idsHeredados = new Set(heredados.map((permiso) => Number(permiso.rolp_id_permiso)));

    const extrasParaGuardar = idsExtra.filter((permisoId) => !idsHeredados.has(permisoId));

    // Actualizar la contraseña solamente si se ingresó una nueva.
    let consulta;
    let valores;

    if (usu_password) {
      const passwordHash = await argon2.hash(usu_password);

      consulta = `UPDATE usuario SET
        usu_id_rol = ?,
        usu_usuario = ?,
        usu_nombre = ?,
        usu_correo = ?,
        usu_password = ?
        WHERE usu_id_usuario = ?`;

      valores = [usu_id_rol, usu_usuario.trim(), usu_nombre.trim(), usu_correo.trim(), passwordHash, id];
    } else {
      consulta = `UPDATE usuario SET
        usu_id_rol = ?,
        usu_usuario = ?,
        usu_nombre = ?,
        usu_correo = ?
        WHERE usu_id_usuario = ?`;

      valores = [usu_id_rol, usu_usuario.trim(), usu_nombre.trim(), usu_correo.trim(), id];
    }

    await connection.execute(consulta, valores);

    // Reemplazar los permisos adicionales anteriores.
    await connection.execute("DELETE FROM usuario_permiso WHERE uper_id_usuario = ?", [id]);

    for (const permisoId of extrasParaGuardar) {
      await connection.execute(
        `INSERT INTO usuario_permiso
         (uper_id_usuario, uper_id_permiso)
         VALUES (?, ?)`,
        [id, permisoId],
      );
    }

    await connection.commit();

    res.json({
      mensaje: "Usuario actualizado correctamente.",
    });
  } catch (error) {
    if (connection) await connection.rollback();

    console.error("Error al actualizar usuario:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "El nombre de usuario o correo electrónico ya está registrado.",
      });
    }

    res.status(500).json({
      mensaje: "Error al actualizar el usuario.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// PATCH: cambiar el estado de un usuario.
router.patch("/:id/estado", async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    if (!estadosUsuario.includes(estado)) {
      return res.status(400).json({
        mensaje: "El estado del usuario no es válido.",
      });
    }

    const [resultado] = await conexion.execute("UPDATE usuario SET usu_estado = ? WHERE usu_id_usuario = ?", [estado, id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: "Usuario no encontrado.",
      });
    }

    res.json({
      mensaje: "El estado del usuario se actualizó correctamente.",
    });
  } catch (error) {
    console.error("Error al cambiar el estado:", error.message);

    res.status(500).json({
      mensaje: "No fue posible actualizar el estado del usuario.",
    });
  }
});

module.exports = router;
