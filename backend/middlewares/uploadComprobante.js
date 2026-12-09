const multer = require("multer");
const path = require("path");
const fs = require("fs");

const carpetaComprobantes = path.join(__dirname, "../uploads/comprobantes");

fs.mkdirSync(carpetaComprobantes, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, carpetaComprobantes);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname).toLowerCase();

    const nombreUnico = `comprobante-${Date.now()}-${Math.round(Math.random() * 1e9)}${extension}`;

    cb(null, nombreUnico);
  },
});

const fileFilter = (req, file, cb) => {
  const formatosPermitidos = ["image/jpeg", "image/png", "image/webp"];

  if (formatosPermitidos.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Solo se permiten imágenes JPG, PNG o WEBP."));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

module.exports = upload;
