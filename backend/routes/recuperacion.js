const express = require("express");
const {
  solicitarRecuperacion,
  restablecerPassword,
} = require("../controllers/recuperacionController");
const {
  solicitarLimiter,
  restablecerLimiter,
} = require("../middlewares/recuperacionLimiter");

const router = express.Router();

router.post("/solicitar", solicitarLimiter, solicitarRecuperacion);
router.post("/restablecer", restablecerLimiter, restablecerPassword);

module.exports = router;