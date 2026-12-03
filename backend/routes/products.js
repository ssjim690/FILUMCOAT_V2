const express = require("express");
const router = express.Router();
const conexion = require("../database");

// Estados permitidos para los productos.
const estadosProducto = ["Activo", "Inactivo", "Descontinuado"];

// Validar los datos recibidos.
function validarProducto(datos) {
  const { pro_id_categoria, pro_id_tipo, pro_nombre, pro_detalle, pro_estado } = datos;

  if (!pro_id_categoria || !Number.isInteger(Number(pro_id_categoria)) || Number(pro_id_categoria) <= 0) {
    return "Debes seleccionar una categoría válida.";
  }

  if (!pro_id_tipo || !Number.isInteger(Number(pro_id_tipo)) || Number(pro_id_tipo) <= 0) {
    return "Debes seleccionar un tipo de producto válido.";
  }

  if (!pro_nombre || !pro_nombre.trim()) {
    return "El nombre del producto es obligatorio.";
  }

  if (pro_nombre.trim().length > 80) {
    return "El nombre no puede superar los 80 caracteres.";
  }

  if (!pro_detalle || !pro_detalle.trim()) {
    return "El detalle del producto es obligatorio.";
  }

  if (pro_detalle.trim().length > 500) {
    return "El detalle no puede superar los 500 caracteres.";
  }

  if (pro_estado && !estadosProducto.includes(pro_estado)) {
    return "El estado del producto no es válido.";
  }

  return null;
}

// ==================================================
// OBTENER CATEGORÍAS Y TIPOS
// GET /api/products/catalogos
// ==================================================

router.get("/catalogos", async (req, res) => {
  try {
    const [categorias] = await conexion.execute(
      `SELECT cat_id_categoria, cat_nombre
       FROM categoria
       ORDER BY cat_nombre ASC`
    );

    const [tipos] = await conexion.execute(
      `SELECT tpro_id_tipo, tpro_nombre
       FROM tipo_producto
       ORDER BY tpro_nombre ASC`
    );

    res.json({
      categorias,
      tipos,
    });
  } catch (error) {
    console.error("Error al consultar los catálogos:", error);

    res.status(500).json({
      ok: false,
      mensaje: "No fue posible cargar las categorías y tipos.",
    });
  }
});


// ==================================================
// OBTENER TODOS LOS PRODUCTOS
// GET /api/products
// ==================================================

router.get("/", async (req, res) => {
  try {
    const [productos] = await conexion.execute(
      `SELECT
        p.*,
        c.cat_nombre,
        t.tpro_nombre
      FROM producto p
      INNER JOIN categoria c
        ON p.pro_id_categoria = c.cat_id_categoria
      INNER JOIN tipo_producto t
        ON p.pro_id_tipo = t.tpro_id_tipo
      ORDER BY p.pro_id_producto DESC`
    );

    res.json(productos);
  } catch (error) {
    console.error("Error al consultar los productos:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al obtener los productos.",
    });
  }
});


// ==================================================
// OBTENER UN PRODUCTO POR ID
// GET /api/products/:id
// ==================================================

router.get("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "El ID del producto no es válido.",
      });
    }

    const [productos] = await conexion.execute(
      `SELECT
        p.*,
        c.cat_nombre,
        t.tpro_nombre
      FROM producto p
      INNER JOIN categoria c
        ON p.pro_id_categoria = c.cat_id_categoria
      INNER JOIN tipo_producto t
        ON p.pro_id_tipo = t.tpro_id_tipo
      WHERE p.pro_id_producto = ?`,
      [id]
    );

    if (productos.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado.",
      });
    }

    res.json(productos[0]);
  } catch (error) {
    console.error("Error al consultar el producto:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al obtener el producto.",
    });
  }
});

// ==================================================
// REGISTRAR UN PRODUCTO
// POST /api/products
// ==================================================

router.post("/", async (req, res) => {
  try {
    const { pro_id_categoria, pro_id_tipo, pro_nombre, pro_detalle, pro_estado } = req.body;

    const errorValidacion = validarProducto(req.body);

    if (errorValidacion) {
      return res.status(400).json({
        ok: false,
        mensaje: errorValidacion,
      });
    }

    const [resultado] = await conexion.execute(
      `INSERT INTO producto
            (
                pro_id_categoria,
                pro_id_tipo,
                pro_nombre,
                pro_detalle,
                pro_estado
            )
            VALUES (?, ?, ?, ?, ?)`,
      [pro_id_categoria, pro_id_tipo, pro_nombre.trim(), pro_detalle.trim(), pro_estado || "Activo"],
    );

    res.status(201).json({
      ok: true,
      mensaje: "Producto registrado correctamente.",
      id: resultado.insertId,
    });
  } catch (error) {
    console.error("Error al registrar el producto:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        ok: false,
        mensaje: "Ya existe un producto con ese nombre.",
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        ok: false,
        mensaje: "La categoría o el tipo de producto seleccionado no existe.",
      });
    }

    res.status(500).json({
      ok: false,
      mensaje: "Error al registrar el producto.",
    });
  }
});

// ==================================================
// ACTUALIZAR UN PRODUCTO
// PUT /api/products/:id
// ==================================================

router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "El ID del producto no es válido.",
      });
    }

    const errorValidacion = validarProducto(req.body);

    if (errorValidacion) {
      return res.status(400).json({
        ok: false,
        mensaje: errorValidacion,
      });
    }

    const [productos] = await conexion.execute("SELECT pro_id_producto FROM producto WHERE pro_id_producto = ?", [id]);

    if (productos.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado.",
      });
    }

    const { pro_id_categoria, pro_id_tipo, pro_nombre, pro_detalle, pro_estado } = req.body;

    await conexion.execute(
      `UPDATE producto SET
                pro_id_categoria = ?,
                pro_id_tipo = ?,
                pro_nombre = ?,
                pro_detalle = ?,
                pro_estado = ?
            WHERE pro_id_producto = ?`,
      [pro_id_categoria, pro_id_tipo, pro_nombre.trim(), pro_detalle.trim(), pro_estado || "Activo", id],
    );

    res.json({
      ok: true,
      mensaje: "Producto actualizado correctamente.",
    });
  } catch (error) {
    console.error("Error al actualizar el producto:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        ok: false,
        mensaje: "Ya existe otro producto con ese nombre.",
      });
    }

    if (error.code === "ER_NO_REFERENCED_ROW_2") {
      return res.status(400).json({
        ok: false,
        mensaje: "La categoría o el tipo de producto seleccionado no existe.",
      });
    }

    res.status(500).json({
      ok: false,
      mensaje: "Error al actualizar el producto.",
    });
  }
});

// ==================================================
// ELIMINAR UN PRODUCTO
// DELETE /api/products/:id
// ==================================================

router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "El ID del producto no es válido.",
      });
    }

    const [resultado] = await conexion.execute("DELETE FROM producto WHERE pro_id_producto = ?", [id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado.",
      });
    }

    res.json({
      ok: true,
      mensaje: "Producto eliminado correctamente.",
    });
  } catch (error) {
    console.error("Error al eliminar el producto:", error);

    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return res.status(409).json({
        ok: false,
        mensaje: "No se puede eliminar este producto porque tiene registros relacionados.",
      });
    }

    res.status(500).json({
      ok: false,
      mensaje: "Error al eliminar el producto.",
    });
  }
});

// ==================================================
// ACTUALIZAR ESTADO DEL PRODUCTO
// PATCH /api/products/:id/estado
// ==================================================

router.patch("/:id/estado", async (req, res) => {
  try {
    const { id } = req.params;
    const { pro_estado } = req.body;

    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
      return res.status(400).json({
        ok: false,
        mensaje: "El ID del producto no es válido.",
      });
    }

    if (!estadosProducto.includes(pro_estado)) {
      return res.status(400).json({
        ok: false,
        mensaje: "El estado del producto no es válido.",
      });
    }

    const [productos] = await conexion.execute("SELECT pro_id_producto FROM producto WHERE pro_id_producto = ?", [id]);

    if (productos.length === 0) {
      return res.status(404).json({
        ok: false,
        mensaje: "Producto no encontrado.",
      });
    }

    await conexion.execute("UPDATE producto SET pro_estado = ? WHERE pro_id_producto = ?", [pro_estado, id]);

    res.json({
      ok: true,
      mensaje: "Estado del producto actualizado correctamente.",
    });
  } catch (error) {
    console.error("Error al actualizar el estado:", error);

    res.status(500).json({
      ok: false,
      mensaje: "Error al actualizar el estado del producto.",
    });
  }
});

module.exports = router;
