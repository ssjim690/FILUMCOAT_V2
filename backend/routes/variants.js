const express = require("express");
const router = express.Router();
const conexion = require("../database");
const upload = require("../middlewares/upload");
const path = require("path");
const fs = require("fs");

// ==================================================
// CONFIGURACIÓN
// ==================================================

const ESTADOS_VALIDOS = ["Activo", "Inactivo", "Descontiuado"];

const carpetaVariantes = path.join(__dirname, "../uploads/variantes");

// ==================================================
// FUNCIONES AUXILIARES
// ==================================================

function validarDatosVariante(datos) {
  const { varp_id_producto, varp_modelo, varp_referencia, varp_detalle, varp_stock_minimo = 0, varp_precio_costo, varp_precio_venta, colores } = datos;

  if (!Number.isInteger(Number(varp_id_producto)) || Number(varp_id_producto) <= 0) {
    return "Debes seleccionar un producto válido.";
  }

  if (typeof varp_modelo !== "string" || !varp_modelo.trim() || varp_modelo.trim().length > 30) {
    return "El modelo es obligatorio y debe tener máximo 30 caracteres.";
  }

  if (varp_referencia != null && (typeof varp_referencia !== "string" || varp_referencia.length > 30)) {
    return "La referencia debe tener máximo 30 caracteres.";
  }

  if (varp_detalle != null && (typeof varp_detalle !== "string" || varp_detalle.length > 255)) {
    return "El detalle debe tener máximo 255 caracteres.";
  }

  if (!Number.isInteger(Number(varp_stock_minimo)) || Number(varp_stock_minimo) < 0 || Number(varp_stock_minimo) > 65535) {
    return "El stock mínimo debe ser un número entero válido.";
  }

  if (varp_precio_costo === "" || varp_precio_costo == null || !Number.isFinite(Number(varp_precio_costo)) || Number(varp_precio_costo) < 0) {
    return "El precio de costo debe ser un número válido.";
  }

  if (varp_precio_venta === "" || varp_precio_venta == null || !Number.isFinite(Number(varp_precio_venta)) || Number(varp_precio_venta) < 0) {
    return "El precio de venta debe ser un número válido.";
  }

  if (!Array.isArray(colores) || colores.length === 0 || colores.some((id) => !Number.isInteger(Number(id)) || Number(id) <= 0)) {
    return "Debes seleccionar al menos un color válido.";
  }

  return null;
}

// Comprueba que los colores enviados existan.
async function validarColores(db, colores) {
  const ids = [...new Set(colores.map(Number))];
  const placeholders = ids.map(() => "?").join(",");

  const [resultado] = await db.execute(
    `SELECT col_id_color
     FROM color
     WHERE col_id_color IN (${placeholders})`,
    ids,
  );

  return resultado.length === ids.length;
}

// Registra las relaciones entre una variante y sus colores.
async function registrarColores(db, idVariante, colores) {
  const ids = [...new Set(colores.map(Number))];

  for (const idColor of ids) {
    await db.execute(
      `INSERT INTO variante_color
       (vcol_id_variante, vcol_id_color)
       VALUES (?, ?)`,
      [idVariante, idColor],
    );
  }
}

// Registra las imágenes relacionadas con una variante.
async function registrarImagenes(db, idVariante, archivos, ordenInicial = 0) {
  for (let i = 0; i < archivos.length; i++) {
    const rutaImagen = `variantes/${archivos[i].filename}`;

    await db.execute(
      `INSERT INTO imagen_producto (
        imap_id_variante,
        imap_orden,
        imap_ruta_imagen,
        imap_id_color
      )
      VALUES (?, ?, ?, NULL)`,
      [idVariante, ordenInicial + i + 1, rutaImagen],
    );
  }
}

// Elimina archivos subidos cuando una operación no se completa.
function eliminarArchivosSubidos(archivos = []) {
  for (const archivo of archivos) {
    const ruta = path.join(carpetaVariantes, archivo.filename);

    if (fs.existsSync(ruta)) {
      fs.unlinkSync(ruta);
    }
  }
}

// Elimina del disco las imágenes antiguas que ya no están relacionadas.
function eliminarImagenesAntiguas(imagenes = []) {
  for (const imagen of imagenes) {
    const rutaGuardada = imagen.imap_ruta_imagen;

    // Solo elimina archivos pertenecientes a la carpeta de variantes.
    if (!rutaGuardada?.startsWith("variantes/")) {
      continue;
    }

    const nombreArchivo = path.basename(rutaGuardada);
    const rutaArchivo = path.join(carpetaVariantes, nombreArchivo);

    if (fs.existsSync(rutaArchivo)) {
      fs.unlinkSync(rutaArchivo);
    }
  }
}

// Convierte los colores enviados mediante FormData en un arreglo.
function obtenerDatosFormulario(body) {
  return {
    ...body,
    colores: JSON.parse(body.colores || "[]"),
  };
}

// ==================================================
// OBTENER TODAS LAS VARIANTES
// GET /api/variants
// ==================================================

router.get("/", async (req, res) => {
  try {
    const [variantes] = await conexion.execute(
      `SELECT
        v.varp_id_variante,
        v.varp_id_producto,
        p.pro_nombre,
        v.varp_referencia,
        v.varp_modelo,
        v.varp_detalle,
        v.varp_stock_actual,
        v.varp_stock_disponible,
        v.varp_stock_minimo,
        v.varp_precio_costo,
        v.varp_precio_venta,
        v.varp_estado
      FROM variante_producto v
      INNER JOIN producto p
        ON v.varp_id_producto = p.pro_id_producto
      ORDER BY v.varp_id_variante DESC`,
    );

    const [colores] = await conexion.execute(
      `SELECT
        vc.vcol_id_variante,
        c.col_id_color,
        c.col_nombre,
        c.col_codigo_hex
      FROM variante_color vc
      INNER JOIN color c
        ON vc.vcol_id_color = c.col_id_color`,
    );

    const [imagenes] = await conexion.execute(
      `SELECT
        imap_id_imagen,
        imap_id_variante,
        imap_orden,
        imap_ruta_imagen,
        imap_id_color
      FROM imagen_producto
      ORDER BY imap_orden ASC`,
    );

    const resultado = variantes.map((variante) => ({
      ...variante,
      colores: colores.filter((color) => color.vcol_id_variante === variante.varp_id_variante),
      imagenes: imagenes.filter((imagen) => imagen.imap_id_variante === variante.varp_id_variante),
    }));

    res.json(resultado);
  } catch (error) {
    console.error("Error al consultar las variantes:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al consultar las variantes.",
    });
  }
});

// ==================================================
// OBTENER CATÁLOGOS
// GET /api/variants/catalogos
// ==================================================

router.get("/catalogos", async (req, res) => {
  try {
    const [productos] = await conexion.execute(
      `SELECT pro_id_producto, pro_nombre
       FROM producto
       ORDER BY pro_nombre ASC`,
    );

    const [colores] = await conexion.execute(
      `SELECT col_id_color, col_nombre, col_codigo_hex
       FROM color
       ORDER BY col_nombre ASC`,
    );

    res.json({ productos, colores });
  } catch (error) {
    console.error("Error al consultar los catálogos:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al consultar los catálogos.",
    });
  }
});

// ==================================================
// OBTENER UNA VARIANTE POR ID
// GET /api/variants/:id
// ==================================================

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id) || Number(id) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "El identificador de la variante no es válido.",
      });
    }

    const [variantes] = await conexion.execute(
      `SELECT v.*, p.pro_nombre
       FROM variante_producto v
       INNER JOIN producto p
         ON v.varp_id_producto = p.pro_id_producto
       WHERE v.varp_id_variante = ?`,
      [id],
    );

    if (variantes.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "La variante no existe.",
      });
    }

    const [colores] = await conexion.execute(
      `SELECT
        c.col_id_color,
        c.col_nombre,
        c.col_codigo_hex
      FROM variante_color vc
      INNER JOIN color c
        ON vc.vcol_id_color = c.col_id_color
      WHERE vc.vcol_id_variante = ?`,
      [id],
    );

    const [imagenes] = await conexion.execute(
      `SELECT
        imap_id_imagen,
        imap_id_variante,
        imap_orden,
        imap_ruta_imagen,
        imap_id_color
      FROM imagen_producto
      WHERE imap_id_variante = ?
      ORDER BY imap_orden ASC`,
      [id],
    );

    res.json({
      ...variantes[0],
      colores,
      imagenes,
    });
  } catch (error) {
    console.error("Error al consultar la variante:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al consultar la variante.",
    });
  }
});

// ==================================================
// REGISTRAR UNA VARIANTE
// POST /api/variants
// ==================================================

router.post("/", upload.array("imagenes", 5), async (req, res) => {
  let connection;

  try {
    const datos = obtenerDatosFormulario(req.body);
    const errorValidacion = validarDatosVariante(datos);

    if (errorValidacion) {
      eliminarArchivosSubidos(req.files);

      return res.status(400).json({
        ok: false,
        mensaje: errorValidacion,
      });
    }

    const { varp_id_producto, varp_referencia, varp_modelo, varp_detalle, varp_stock_minimo = 0, varp_precio_costo, varp_precio_venta, colores } = datos;

    connection = await conexion.getConnection();
    await connection.beginTransaction();

    const coloresValidos = await validarColores(connection, colores);

    if (!coloresValidos) {
      await connection.rollback();
      eliminarArchivosSubidos(req.files);

      return res.status(400).json({
        ok: false,
        mensaje: "Uno o más colores seleccionados no existen.",
      });
    }

    const [resultado] = await connection.execute(
      `INSERT INTO variante_producto (
        varp_id_producto,
        varp_referencia,
        varp_modelo,
        varp_detalle,
        varp_stock_minimo,
        varp_precio_costo,
        varp_precio_venta
      )
      VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        Number(varp_id_producto),
        varp_referencia?.trim() || null,
        varp_modelo.trim(),
        varp_detalle?.trim() || null,
        Number(varp_stock_minimo),
        Number(varp_precio_costo),
        Number(varp_precio_venta),
      ],
    );

    const idVariante = resultado.insertId;

    await registrarColores(connection, idVariante, colores);
    await registrarImagenes(connection, idVariante, req.files || []);

    await connection.commit();

    res.status(201).json({
      ok: true,
      mensaje: "Variante registrada correctamente.",
      id: idVariante,
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    eliminarArchivosSubidos(req.files);

    console.error("Error al registrar la variante:", error);

    if (error instanceof SyntaxError) {
      return res.status(400).json({
        ok: false,
        mensaje: "Los colores enviados no tienen un formato válido.",
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        ok: false,
        mensaje: "El producto seleccionado no existe.",
      });
    }

    res.status(500).json({
      ok: false,
      mensaje: "Error al registrar la variante.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// ==================================================
// ACTUALIZAR UNA VARIANTE
// PUT /api/variants/:id
// ==================================================

// ==================================================
// ACTUALIZAR UNA VARIANTE
// PUT /api/variants/:id
// ==================================================

router.put("/:id", upload.array("imagenes", 5), async (req, res) => {
  const { id } = req.params;

  let connection;
  let archivosAntiguos = [];

  // Validar identificador.
  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    eliminarArchivosSubidos(req.files);

    return res.status(400).json({
      ok: false,
      mensaje: "El identificador de la variante no es válido.",
    });
  }

  try {
    // Convertir los datos recibidos mediante FormData.
    const datos = obtenerDatosFormulario(req.body);

    const errorValidacion = validarDatosVariante(datos);

    if (errorValidacion) {
      eliminarArchivosSubidos(req.files);

      return res.status(400).json({
        ok: false,
        mensaje: errorValidacion,
      });
    }

    const {
      varp_id_producto,
      varp_referencia,
      varp_modelo,
      varp_detalle,
      varp_stock_minimo = 0,
      varp_precio_costo,
      varp_precio_venta,
      colores,
    } = datos;

    // Obtener los ID de las imágenes que se conservarán.
    const imagenesExistentes = JSON.parse(
      req.body.imagenesExistentes || "[]",
    );

    if (
      !Array.isArray(imagenesExistentes) ||
      imagenesExistentes.some(
        (imagenId) =>
          !Number.isInteger(Number(imagenId)) || Number(imagenId) <= 0,
      )
    ) {
      eliminarArchivosSubidos(req.files);

      return res.status(400).json({
        ok: false,
        mensaje: "Los identificadores de las imágenes no son válidos.",
      });
    }

    const idsConservar = [...new Set(imagenesExistentes.map(Number))];
    const archivosNuevos = req.files || [];

    // Validar que el total no supere cinco imágenes.
    if (idsConservar.length + archivosNuevos.length > 5) {
      eliminarArchivosSubidos(archivosNuevos);

      return res.status(400).json({
        ok: false,
        mensaje: "Una variante puede tener máximo 5 imágenes.",
      });
    }

    connection = await conexion.getConnection();
    await connection.beginTransaction();

    // Comprobar que la variante exista.
    const [existente] = await connection.execute(
      `SELECT varp_id_variante
       FROM variante_producto
       WHERE varp_id_variante = ?
       FOR UPDATE`,
      [id],
    );

    if (existente.length === 0) {
      await connection.rollback();
      eliminarArchivosSubidos(archivosNuevos);

      return res.status(404).json({
        ok: false,
        mensaje: "La variante no existe.",
      });
    }

    // Consultar las imágenes actuales de esta variante.
    const [imagenesActuales] = await connection.execute(
      `SELECT
        imap_id_imagen,
        imap_ruta_imagen
       FROM imagen_producto
       WHERE imap_id_variante = ?
       FOR UPDATE`,
      [id],
    );

    // Verificar que las imágenes que se conservarán pertenezcan
    // realmente a esta variante.
    const idsActuales = imagenesActuales.map(
      (imagen) => imagen.imap_id_imagen,
    );

    const imagenesValidas = idsConservar.every(
      (imagenId) => idsActuales.includes(imagenId),
    );

    if (!imagenesValidas) {
      await connection.rollback();
      eliminarArchivosSubidos(archivosNuevos);

      return res.status(400).json({
        ok: false,
        mensaje: "Una o más imágenes no pertenecen a esta variante.",
      });
    }

    // Identificar las imágenes que se eliminarán.
    archivosAntiguos = imagenesActuales.filter(
      (imagen) => !idsConservar.includes(imagen.imap_id_imagen),
    );

    // Validar colores.
    const coloresValidos = await validarColores(connection, colores);

    if (!coloresValidos) {
      await connection.rollback();
      eliminarArchivosSubidos(archivosNuevos);

      return res.status(400).json({
        ok: false,
        mensaje: "Uno o más colores seleccionados no existen.",
      });
    }

    // Actualizar información de la variante.
    await connection.execute(
      `UPDATE variante_producto
       SET
        varp_id_producto = ?,
        varp_referencia = ?,
        varp_modelo = ?,
        varp_detalle = ?,
        varp_stock_minimo = ?,
        varp_precio_costo = ?,
        varp_precio_venta = ?
       WHERE varp_id_variante = ?`,
      [
        Number(varp_id_producto),
        varp_referencia?.trim() || null,
        varp_modelo.trim(),
        varp_detalle?.trim() || null,
        Number(varp_stock_minimo),
        Number(varp_precio_costo),
        Number(varp_precio_venta),
        id,
      ],
    );

    // Actualizar colores.
    await connection.execute(
      `DELETE FROM variante_color
       WHERE vcol_id_variante = ?`,
      [id],
    );

    await registrarColores(connection, id, colores);

    // Eliminar de la base de datos las imágenes que no se conservarán.
    if (archivosAntiguos.length > 0) {
      const idsEliminar = archivosAntiguos.map(
        (imagen) => imagen.imap_id_imagen,
      );

      const placeholders = idsEliminar.map(() => "?").join(",");

      await connection.execute(
        `DELETE FROM imagen_producto
         WHERE imap_id_imagen IN (${placeholders})`,
        idsEliminar,
      );
    }

    // Registrar las nuevas imágenes después de las conservadas.
    await registrarImagenes(
      connection,
      id,
      archivosNuevos,
      idsConservar.length,
    );

    await connection.commit();

    // Eliminar del disco las imágenes que ya no se utilizan.
    eliminarImagenesAntiguas(archivosAntiguos);

    res.json({
      ok: true,
      mensaje: "Variante actualizada correctamente.",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    eliminarArchivosSubidos(req.files);

    console.error("Error al actualizar la variante:", error);

    if (error instanceof SyntaxError) {
      return res.status(400).json({
        ok: false,
        mensaje: "Los datos de colores o imágenes no tienen un formato válido.",
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        ok: false,
        mensaje: "El producto seleccionado no existe.",
      });
    }

    res.status(500).json({
      ok: false,
      mensaje: "Error al actualizar la variante.",
    });
  } finally {
    if (connection) connection.release();
  }
});

// ==================================================
// CAMBIAR ESTADO DE UNA VARIANTE
// PATCH /api/variants/:id/estado
// ==================================================

router.patch("/:id/estado", async (req, res) => {
  try {
    const { id } = req.params;
    const { varp_estado } = req.body;

    if (!/^\d+$/.test(id) || Number(id) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "El identificador de la variante no es válido.",
      });
    }

    if (!ESTADOS_VALIDOS.includes(varp_estado)) {
      return res.status(400).json({
        ok: false,
        mensaje: "El estado seleccionado no es válido.",
      });
    }

    const [resultado] = await conexion.execute(
      `UPDATE variante_producto
       SET varp_estado = ?
       WHERE varp_id_variante = ?`,
      [varp_estado, id],
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "La variante no existe.",
      });
    }

    res.json({
      ok: true,
      mensaje: "Estado de la variante actualizado correctamente.",
    });
  } catch (error) {
    console.error("Error al cambiar el estado:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al cambiar el estado de la variante.",
    });
  }
});

// ==================================================
// ELIMINAR UNA VARIANTE
// DELETE /api/variants/:id
// ==================================================

// ==================================================
// ELIMINAR UNA VARIANTE
// DELETE /api/variants/:id
// ==================================================

router.delete("/:id", async (req, res) => {
  const { id } = req.params;
  let connection;

  // Guardar las imágenes para eliminarlas del disco después.
  let imagenesEliminar = [];

  if (!/^\d+$/.test(id) || Number(id) <= 0) {
    return res.status(400).json({
      ok: false,
      mensaje: "El identificador de la variante no es válido.",
    });
  }

  try {
    connection = await conexion.getConnection();
    await connection.beginTransaction();

    // Comprobar que la variante exista.
    const [variantes] = await connection.execute(
      `SELECT varp_id_variante
       FROM variante_producto
       WHERE varp_id_variante = ?
       FOR UPDATE`,
      [id],
    );

    if (variantes.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        ok: false,
        mensaje: "La variante no existe.",
      });
    }

    // Comprobar si la variante está relacionada con pedidos.
    const [pedidos] = await connection.execute(
      `SELECT detp_id_detalle_pedido
       FROM detalle_pedido
       WHERE detp_id_variante = ?
       LIMIT 1`,
      [id],
    );

    if (pedidos.length > 0) {
      await connection.rollback();

      return res.status(409).json({
        ok: false,
        mensaje: "No se puede eliminar esta variante porque está relacionada con pedidos. Puedes cambiar su estado.",
      });
    }

    // Consultar las rutas de las imágenes antes de eliminarlas.
    const [imagenes] = await connection.execute(
      `SELECT imap_ruta_imagen
       FROM imagen_producto
       WHERE imap_id_variante = ?`,
      [id],
    );

    imagenesEliminar = imagenes;

    // Eliminar los registros de imágenes.
    await connection.execute(
      `DELETE FROM imagen_producto
       WHERE imap_id_variante = ?`,
      [id],
    );

    // Eliminar las relaciones con los colores.
    await connection.execute(
      `DELETE FROM variante_color
       WHERE vcol_id_variante = ?`,
      [id],
    );

    // Eliminar la variante.
    await connection.execute(
      `DELETE FROM variante_producto
       WHERE varp_id_variante = ?`,
      [id],
    );

    // Confirmar los cambios en la base de datos.
    await connection.commit();

    // Eliminar los archivos físicos de las imágenes.
    eliminarImagenesAntiguas(imagenesEliminar);

    res.json({
      ok: true,
      mensaje: "Variante e imágenes eliminadas correctamente.",
    });

  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Error al eliminar la variante:", error);

    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        ok: false,
        mensaje: "No se puede eliminar esta variante porque tiene registros relacionados.",
      });
    }

    res.status(500).json({
      ok: false,
      mensaje: "Error al eliminar la variante.",
    });

  } finally {
    if (connection) connection.release();
  }
});


module.exports = router;
