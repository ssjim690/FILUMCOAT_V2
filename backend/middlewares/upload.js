const multer = require("multer");
const path = require("path");
const fs = require("fs");

// Carpeta donde se guardarán las imágenes
const carpetaVariantes = path.join(__dirname, "../uploads/variantes");

// Crear la carpeta si todavía no existe
fs.mkdirSync(carpetaVariantes, { recursive: true });

// Configuración del almacenamiento
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, carpetaVariantes);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const nombreUnico = `variante-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;

    cb(null, nombreUnico);
  },
});

// Validar formatos permitidos
const fileFilter = (req, file, cb) => {
  const formatosPermitidos = ["image/jpeg", "image/png", "image/webp"];

  if (formatosPermitidos.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Formato no permitido. Usa JPG, PNG o WEBP."));
  }
};

// Configuración final de Multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB por imagen
  },
});

module.exports = upload;
