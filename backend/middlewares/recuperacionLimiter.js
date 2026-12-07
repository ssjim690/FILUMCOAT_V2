const rateLimit = require("express-rate-limit");

// Límite para pedir el enlace: 5 solicitudes por IP cada 15 minutos.
const solicitarLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    mensaje: "Demasiadas solicitudes. Intenta de nuevo en unos minutos.",
  },
});

// Límite para restablecer: 10 intentos por IP cada 15 minutos (frena adivinar tokens).
const restablecerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    ok: false,
    mensaje: "Demasiados intentos. Intenta de nuevo en unos minutos.",
  },
});

module.exports = { solicitarLimiter, restablecerLimiter };