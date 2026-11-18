
const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const router = express.Router();
const conexion = require("../database");

// ==========================================
// 1. CONFIGURACIÓN DE IMÁGENES
// ==========================================

// Carpeta donde se guardarán las imágenes.
const carpetaImagenes = path.join(
  __dirname,
  "../uploads/services"
);

// Crear la carpeta automáticamente si no existe.
fs.mkdirSync(carpetaImagenes, { recursive: true });

// Configuración del almacenamiento.
const almacenamiento = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, carpetaImagenes);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();
    const nombreArchivo = `servicio-${Date.now()}${extension}`;

    cb(null, nombreArchivo);
  },
});

// Configuración de Multer.
const upload = multer({
  storage: almacenamiento,

  limits: {
    fileSize: 5 * 1024 * 1024, // Máximo 5 MB.
  },

  fileFilter: (req, file, cb) => {
    const tiposPermitidos = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (tiposPermitidos.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Solo se permiten imágenes JPG, PNG, WEBP o GIF."));
    }
  },
});

// Manejar errores al recibir imágenes.
const recibirImagen = (req, res, next) => {
  upload.single("imagen")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        mensaje: error.message,
      });
    }

    next();
  });
};

// Obtener la ruta de la imagen guardada.
const obtenerRutaImagen = (archivo) => {
  return archivo
    ? `/uploads/services/${archivo.filename}`
    : null;
};

// Eliminar un archivo de imagen guardado localmente.
const eliminarArchivoImagen = async (ruta) => {
  if (!ruta || !ruta.startsWith("/uploads/services/")) {
    return;
  }

  const nombreArchivo = path.basename(ruta);
  const rutaArchivo = path.join(carpetaImagenes, nombreArchivo);

  try {
    await fs.promises.unlink(rutaArchivo);
  } catch (error) {
    if (error.code !== "ENOENT") {
      console.error("Error al eliminar imagen:", error.message);
    }
  }
};

// ==========================================
// 2. VALORES PERMITIDOS
// ==========================================

const estadosServicio = [
  "Activo",
  "Inactivo",
  "Deshabilitado",
];

const dirigidosA = [
  "Empresas",
  "Mayoristas",
  "Clientes",
  "Publico general",
];

// ==========================================
// 3. GET: CONSULTAR TODOS LOS SERVICIOS
// ==========================================

router.get("/", async (req, res) => {
  try {
    const [servicios] = await conexion.execute(
      "SELECT * FROM servicio ORDER BY serv_id_servicio DESC"
    );

    res.json(servicios);
  } catch (error) {
    console.error("Error al consultar servicios:", error.message);

    res.status(500).json({
      mensaje: "Error al consultar los servicios.",
    });
  }
});

// ==========================================
// 4. GET: CONSULTAR SERVICIO POR ID
// ==========================================

router.get("/:id", async (req, res) => {
  try {
    const [servicios] = await conexion.execute(
      "SELECT * FROM servicio WHERE serv_id_servicio = ?",
      [req.params.id]
    );

    if (servicios.length === 0) {
      return res.status(404).json({
        mensaje: "Servicio no encontrado.",
      });
    }

    res.json(servicios[0]);
  } catch (error) {
    console.error("Error al consultar el servicio:", error.message);

    res.status(500).json({
      mensaje: "Error al consultar el servicio.",
    });
  }
});

// ==========================================
// 5. POST: REGISTRAR UN SERVICIO
// ==========================================

router.post("/", recibirImagen, async (req, res) => {
  try {
    const {
      serv_nombre,
      serv_detalle = null,
      serv_estado = "Activo",
      serv_dirigido_a = "Empresas",
    } = req.body;

    const serv_imagen = obtenerRutaImagen(req.file);

    if (!serv_nombre || !serv_nombre.trim()) {
      await eliminarArchivoImagen(serv_imagen);

      return res.status(400).json({
        mensaje: "El nombre del servicio es obligatorio.",
      });
    }

    if (serv_nombre.trim().length > 50) {
      await eliminarArchivoImagen(serv_imagen);

      return res.status(400).json({
        mensaje: "El nombre no puede superar los 50 caracteres.",
      });
    }

    if (serv_detalle && serv_detalle.length > 500) {
      await eliminarArchivoImagen(serv_imagen);

      return res.status(400).json({
        mensaje: "El detalle no puede superar los 500 caracteres.",
      });
    }

    if (
      !estadosServicio.includes(serv_estado) ||
      !dirigidosA.includes(serv_dirigido_a)
    ) {
      await eliminarArchivoImagen(serv_imagen);

      return res.status(400).json({
        mensaje: "El estado o el público dirigido no son válidos.",
      });
    }

    const [resultado] = await conexion.execute(
      `INSERT INTO servicio
      (serv_nombre, serv_detalle, serv_imagen, serv_estado, serv_dirigido_a)
      VALUES (?, ?, ?, ?, ?)`,
      [
        serv_nombre.trim(),
        serv_detalle,
        serv_imagen,
        serv_estado,
        serv_dirigido_a,
      ]
    );

    res.status(201).json({
      mensaje: "Servicio registrado correctamente.",
      id: resultado.insertId,
      imagen: serv_imagen,
    });
  } catch (error) {
    await eliminarArchivoImagen(obtenerRutaImagen(req.file));

    console.error("Error al registrar servicio:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "Ya existe un servicio con ese nombre.",
      });
    }

    res.status(500).json({
      mensaje: "Error al registrar el servicio.",
    });
  }
});

// ==========================================
// 6. PUT: ACTUALIZAR UN SERVICIO
// ==========================================

router.put("/:id", recibirImagen, async (req, res) => {
  try {
    const {
      serv_nombre,
      serv_detalle = null,
      serv_estado,
      serv_dirigido_a,
    } = req.body;

    // Consultar el servicio actual.
    const [servicios] = await conexion.execute(
      "SELECT * FROM servicio WHERE serv_id_servicio = ?",
      [req.params.id]
    );

    if (servicios.length === 0) {
      await eliminarArchivoImagen(obtenerRutaImagen(req.file));

      return res.status(404).json({
        mensaje: "Servicio no encontrado.",
      });
    }

    const servicioActual = servicios[0];

    // Si se selecciona una imagen nueva, usarla.
    // Si no, conservar la imagen anterior.
    const serv_imagen = req.file
      ? obtenerRutaImagen(req.file)
      : servicioActual.serv_imagen;

    if (!serv_nombre || !serv_nombre.trim()) {
      await eliminarArchivoImagen(obtenerRutaImagen(req.file));

      return res.status(400).json({
        mensaje: "El nombre del servicio es obligatorio.",
      });
    }

    if (
      serv_nombre.trim().length > 50 ||
      (serv_detalle && serv_detalle.length > 500)
    ) {
      await eliminarArchivoImagen(obtenerRutaImagen(req.file));

      return res.status(400).json({
        mensaje: "Uno de los campos supera la longitud permitida.",
      });
    }

    if (
      !estadosServicio.includes(serv_estado) ||
      !dirigidosA.includes(serv_dirigido_a)
    ) {
      await eliminarArchivoImagen(obtenerRutaImagen(req.file));

      return res.status(400).json({
        mensaje: "El estado o el público dirigido no son válidos.",
      });
    }

    await conexion.execute(
      `UPDATE servicio SET
        serv_nombre = ?,
        serv_detalle = ?,
        serv_imagen = ?,
        serv_estado = ?,
        serv_dirigido_a = ?
      WHERE serv_id_servicio = ?`,
      [
        serv_nombre.trim(),
        serv_detalle,
        serv_imagen,
        serv_estado,
        serv_dirigido_a,
        req.params.id,
      ]
    );

    // Eliminar la imagen anterior si fue reemplazada.
    if (req.file && servicioActual.serv_imagen) {
      await eliminarArchivoImagen(servicioActual.serv_imagen);
    }

    res.json({
      mensaje: "Servicio actualizado correctamente.",
      imagen: serv_imagen,
    });
  } catch (error) {
    await eliminarArchivoImagen(obtenerRutaImagen(req.file));

    console.error("Error al actualizar servicio:", error.message);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        mensaje: "Ya existe un servicio con ese nombre.",
      });
    }

    res.status(500).json({
      mensaje: "Error al actualizar el servicio.",
    });
  }
});

// ==========================================
// 7. DELETE: ELIMINAR UN SERVICIO
// ==========================================

router.delete("/:id", async (req, res) => {
  try {
    const [servicios] = await conexion.execute(
      "SELECT serv_imagen FROM servicio WHERE serv_id_servicio = ?",
      [req.params.id]
    );

    if (servicios.length === 0) {
      return res.status(404).json({
        mensaje: "Servicio no encontrado.",
      });
    }

    const imagenAnterior = servicios[0].serv_imagen;

    const [resultado] = await conexion.execute(
      "DELETE FROM servicio WHERE serv_id_servicio = ?",
      [req.params.id]
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensaje: "Servicio no encontrado.",
      });
    }

    await eliminarArchivoImagen(imagenAnterior);

    res.json({
      mensaje: "Servicio eliminado correctamente.",
    });
  } catch (error) {
    console.error("Error al eliminar servicio:", error.message);

    res.status(500).json({
      mensaje: "No se pudo eliminar el servicio. Puede tener registros relacionados.",
    });
  }
});

// ==========================================
// 8. PATCH: CAMBIAR EL ESTADO
// ==========================================

router.patch("/:id/estado", async (req, res) => {
  try {
    const { estado } = req.body;

    if (!estadosServicio.includes(estado)) {
      return res.status(400).json({
        mensaje: "El estado del servicio no es válido.",
      });
    }

    const [resultado] = await conexion.execute(
      "UPDATE servicio SET serv_estado = ? WHERE serv_id_servicio = ?",
      [estado, req.params.id]
    );

    if (resultado.affectedRows === 0) {
      const [existe] = await conexion.execute(
        "SELECT serv_id_servicio FROM servicio WHERE serv_id_servicio = ?",
        [req.params.id]
      );

      if (existe.length === 0) {
        return res.status(404).json({
          mensaje: "Servicio no encontrado.",
        });
      }
    }

    res.json({
      mensaje: "Estado actualizado correctamente.",
    });
  } catch (error) {
    console.error("Error al cambiar el estado:", error.message);

    res.status(500).json({
      mensaje: "No fue posible actualizar el estado.",
    });
  }
});

// ==========================================
// 9. EXPORTAR RUTAS
// ==========================================

module.exports = router;
