// ============================================================
// Catálogo público de la tienda (sin login).
// GET /api/catalogo
// Devuelve los productos Activos con sus variantes Activas e imágenes.
// No expone precios: los define el dueño al aceptar la solicitud.
// ============================================================

const express = require("express");
const router = express.Router();
const conexion = require("../database");

router.get("/", async (req, res) => {
  try {
    const [productos] = await conexion.execute(
      `SELECT p.pro_id_producto, p.pro_nombre, p.pro_detalle,
              c.cat_nombre, t.tpro_nombre
       FROM producto p
       INNER JOIN categoria c ON c.cat_id_categoria = p.pro_id_categoria
       INNER JOIN tipo_producto t ON t.tpro_id_tipo = p.pro_id_tipo
       WHERE p.pro_estado = 'Activo'
       ORDER BY p.pro_nombre ASC`,
    );

    const [variantes] = await conexion.execute(
      `SELECT v.varp_id_variante, v.varp_id_producto, v.varp_referencia,
              v.varp_modelo, v.varp_detalle, v.varp_stock_disponible
       FROM variante_producto v
       INNER JOIN producto p ON p.pro_id_producto = v.varp_id_producto
       WHERE p.pro_estado = 'Activo'
         AND v.varp_estado = 'Activo'
         AND v.varp_referencia IS NOT NULL
       ORDER BY v.varp_modelo ASC, v.varp_id_variante ASC`,
    );

    const [imagenes] = await conexion.execute(
      `SELECT i.imap_id_variante, i.imap_ruta_imagen
       FROM imagen_producto i
       INNER JOIN variante_producto v ON v.varp_id_variante = i.imap_id_variante
       INNER JOIN producto p ON p.pro_id_producto = v.varp_id_producto
       WHERE p.pro_estado = 'Activo' AND v.varp_estado = 'Activo'
       ORDER BY i.imap_orden ASC, i.imap_id_imagen ASC`,
    );

    const imagenesPorVariante = new Map();
    for (const img of imagenes) {
      if (!imagenesPorVariante.has(img.imap_id_variante)) {
        imagenesPorVariante.set(img.imap_id_variante, []);
      }
      imagenesPorVariante.get(img.imap_id_variante).push(img.imap_ruta_imagen);
    }

    const variantesPorProducto = new Map();
    for (const v of variantes) {
      if (!variantesPorProducto.has(v.varp_id_producto)) {
        variantesPorProducto.set(v.varp_id_producto, []);
      }
      variantesPorProducto.get(v.varp_id_producto).push({
        id: v.varp_id_variante,
        referencia: v.varp_referencia,
        modelo: v.varp_modelo,
        detalle: v.varp_detalle,
        stock: Number(v.varp_stock_disponible),
        imagenes: imagenesPorVariante.get(v.varp_id_variante) || [],
      });
    }

    // Un producto sin variantes activas no se puede pedir: no se muestra.
    const catalogo = productos
      .filter((p) => variantesPorProducto.has(p.pro_id_producto))
      .map((p) => ({
        id: p.pro_id_producto,
        nombre: p.pro_nombre,
        detalle: p.pro_detalle,
        categoria: p.cat_nombre,
        tipo: p.tpro_nombre,
        variantes: variantesPorProducto.get(p.pro_id_producto),
      }));

    res.set("Cache-Control", "no-store");
    return res.json(catalogo);
  } catch (error) {
    console.error("Error al consultar el catálogo:", error.message);
    return res.status(500).json({ mensaje: "No fue posible cargar el catálogo." });
  }
});

module.exports = router;