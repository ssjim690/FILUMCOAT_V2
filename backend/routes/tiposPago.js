  const express = require("express");
  const router = express.Router();

  const conexion = require("../database");
  const authMiddleware = require("../middlewares/auth");
  const requirePermission = require("../middlewares/permissions");

  // Estados permitidos
  const ESTADOS = ["Activo", "Inactivo", "Deshabilitado"];
  

  // ==================================================
  // OBTENER TODOS LOS TIPOS DE PAGO
  // GET /api/tipos-pago
  // ==================================================

  router.get("/", authMiddleware, requirePermission("tipos_pago", "ver"), async (req, res) => {
    try {
      const [tiposPago] = await conexion.execute(
        `SELECT *
          FROM tipo_pago
          ORDER BY tpag_id_tipo_pago DESC`,
      );

      res.json(tiposPago);
    } catch (error) {
      console.error("Error al consultar los tipos de pago:", error);

      res.status(500).json({
        ok: false,
        mensaje: "Error al consultar los tipos de pago.",
      });
    }
  });

  // ==================================================
  // OBTENER UN TIPO DE PAGO POR ID
  // GET /api/tipos-pago/:id
  // ==================================================

  router.get("/:id", authMiddleware, requirePermission("tipos_pago", "ver"), async (req, res) => {
    try {
      const { id } = req.params;

      if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({
          ok: false,
          mensaje: "El ID del tipo de pago no es válido.",
        });
      }

      const [tiposPago] = await conexion.execute(
        `SELECT *
          FROM tipo_pago
          WHERE tpag_id_tipo_pago = ?`,
        [id],
      );

      if (tiposPago.length === 0) {
        return res.status(404).json({
          ok: false,
          mensaje: "El tipo de pago no existe.",
        });
      }

      res.json(tiposPago[0]);
    } catch (error) {
      console.error("Error al consultar el tipo de pago:", error);

      res.status(500).json({
        ok: false,
        mensaje: "Error al consultar el tipo de pago.",
      });
    }
  });

  // ==================================================
  // REGISTRAR UN TIPO DE PAGO
  // POST /api/tipos-pago
  // ==================================================

  router.post("/", authMiddleware, requirePermission("tipos_pago", "crear"), async (req, res) => {
    try {
      const { tpag_nombre } = req.body;

      if (!tpag_nombre || typeof tpag_nombre !== "string" || !tpag_nombre.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: "El nombre del tipo de pago es obligatorio.",
        });
      }

      const nombre = tpag_nombre.trim();

      if (nombre.length > 50) {
        return res.status(400).json({
          ok: false,
          mensaje: "El nombre no puede superar los 50 caracteres.",
        });
      }

      // Verificar que no exista otro tipo de pago con el mismo nombre
      const [existente] = await conexion.execute(
        `SELECT tpag_id_tipo_pago
          FROM tipo_pago
          WHERE LOWER(tpag_nombre) = LOWER(?)`,
        [nombre],
      );

      if (existente.length > 0) {
        return res.status(409).json({
          ok: false,
          mensaje: "Ya existe un tipo de pago con ese nombre.",
        });
      }

      const [resultado] = await conexion.execute(
        `INSERT INTO tipo_pago (tpag_nombre)
          VALUES (?)`,
        [nombre],
      );

      res.status(201).json({
        ok: true,
        mensaje: "Tipo de pago registrado correctamente.",
        id: resultado.insertId,
      });
    } catch (error) {
      console.error("Error al registrar el tipo de pago:", error);

      res.status(500).json({
        ok: false,
        mensaje: "Error al registrar el tipo de pago.",
      });
    }
  });

  // ==================================================
  // ACTUALIZAR UN TIPO DE PAGO
  // PUT /api/tipos-pago/:id
  // ==================================================

  router.put("/:id", authMiddleware, requirePermission("tipos_pago", "editar"), async (req, res) => {
    try {
      const { id } = req.params;
      const { tpag_nombre } = req.body;

      if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({
          ok: false,
          mensaje: "El ID del tipo de pago no es válido.",
        });
      }

      if (!tpag_nombre || typeof tpag_nombre !== "string" || !tpag_nombre.trim()) {
        return res.status(400).json({
          ok: false,
          mensaje: "El nombre del tipo de pago es obligatorio.",
        });
      }

      const nombre = tpag_nombre.trim();

      if (nombre.length > 50) {
        return res.status(400).json({
          ok: false,
          mensaje: "El nombre no puede superar los 50 caracteres.",
        });
      }

      // Verificar que el tipo de pago exista
      const [tipoActual] = await conexion.execute(
        `SELECT tpag_id_tipo_pago
          FROM tipo_pago
          WHERE tpag_id_tipo_pago = ?`,
        [id],
      );

      if (tipoActual.length === 0) {
        return res.status(404).json({
          ok: false,
          mensaje: "El tipo de pago no existe.",
        });
      }

      // Evitar nombres duplicados en otros registros
      const [existente] = await conexion.execute(
        `SELECT tpag_id_tipo_pago
          FROM tipo_pago
          WHERE LOWER(tpag_nombre) = LOWER(?)
          AND tpag_id_tipo_pago <> ?`,
        [nombre, id],
      );

      if (existente.length > 0) {
        return res.status(409).json({
          ok: false,
          mensaje: "Ya existe otro tipo de pago con ese nombre.",
        });
      }

      await conexion.execute(
        `UPDATE tipo_pago
          SET tpag_nombre = ?
          WHERE tpag_id_tipo_pago = ?`,
        [nombre, id],
      );

      res.json({
        ok: true,
        mensaje: "Tipo de pago actualizado correctamente.",
      });
    } catch (error) {
      console.error("Error al actualizar el tipo de pago:", error);

      res.status(500).json({
        ok: false,
        mensaje: "Error al actualizar el tipo de pago.",
      });
    }
  });

  // ==================================================
  // CAMBIAR ESTADO DE UN TIPO DE PAGO
  // PATCH /api/tipos-pago/:id/estado
  // ==================================================

  router.patch("/:id/estado", authMiddleware, requirePermission("tipos_pago", "editar"), async (req, res) => {
    try {
      const { id } = req.params;
      const { tpag_estado } = req.body;

      if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        return res.status(400).json({
          ok: false,
          mensaje: "El ID del tipo de pago no es válido.",
        });
      }

      if (!ESTADOS.includes(tpag_estado)) {
        return res.status(400).json({
          ok: false,
          mensaje: "El estado proporcionado no es válido.",
        });
      }

      const [tipoPago] = await conexion.execute(
        `SELECT tpag_id_tipo_pago
          FROM tipo_pago
          WHERE tpag_id_tipo_pago = ?`,
        [id],
      );

      if (tipoPago.length === 0) {
        return res.status(404).json({
          ok: false,
          mensaje: "El tipo de pago no existe.",
        });
      }

      await conexion.execute(
        `UPDATE tipo_pago
          SET tpag_estado = ?
          WHERE tpag_id_tipo_pago = ?`,
        [tpag_estado, id],
      );

      res.json({
        ok: true,
        mensaje: "Estado del tipo de pago actualizado correctamente.",
      });
    } catch (error) {
      console.error("Error al cambiar el estado del tipo de pago:", error);

      res.status(500).json({
        ok: false,
        mensaje: "Error al cambiar el estado del tipo de pago.",
      });
    }
  });

  module.exports = router;
