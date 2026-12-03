const express = require("express");
const router = express.Router();

const conexion = require("../database");

//Middlewares de seguridad

const authMiddleware = require("../middlewares/auth");
const requirePermission = require("../middlewares/permissions");

// Proteger todas las rutas de clientes
router.use(
  authMiddleware,
  requirePermission("clientes")
);

// Valores permitidos en la base de datos.
const tiposCliente = ["Persona", "Empresa", "Distribuidora"];
const estadosCliente = ["Activo", "Inactivo", "Deshabilitado"];
const tiposDocumento = ["CC", "NIT"];

// GET: consultar todos los clientes.
router.get("/", async (req, res) => {
  try {
    const [clientes] = await conexion.execute("SELECT * FROM cliente ORDER BY cli_id_cliente DESC");

    res.json(clientes);
  } catch (error) {
    console.error("Error al consultar clientes:", error.message);
    res.status(500).json({ mensaje: "Error al consultar los clientes." });
  }
});

// GET: consultar un cliente por su ID.
router.get("/:id", async (req, res) => {
  try {
    const [clientes] = await conexion.execute("SELECT * FROM cliente WHERE cli_id_cliente = ?", [req.params.id]);

    if (clientes.length === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado." });
    }

    res.json(clientes[0]);
  } catch (error) {
    console.error("Error al consultar el cliente:", error.message);
    res.status(500).json({ mensaje: "Error al consultar el cliente." });
  }
});

// POST: registrar un cliente.
router.post("/", async (req, res) => {
  try {
    const {
      cli_tipo = "Persona",
      cli_estado = "Activo",
      cli_nombre,
      cli_tipo_documento = "CC",
      cli_numero_documento,
      cli_telefono,
      cli_correo,
      cli_domicilio = null,
      cli_ciudad = "Bogotá",
    } = req.body;

    if (!cli_nombre || !cli_numero_documento || !cli_telefono || !cli_correo) {
      return res.status(400).json({
        mensaje: "Completa los campos obligatorios.",
      });
    }

    if (!tiposCliente.includes(cli_tipo) || !estadosCliente.includes(cli_estado) || !tiposDocumento.includes(cli_tipo_documento)) {
      return res.status(400).json({
        mensaje: "Los valores de tipo, estado o documento no son válidos.",
      });
    }

    const [resultado] = await conexion.execute(
      `INSERT INTO cliente
      (cli_tipo, cli_estado, cli_nombre, cli_tipo_documento,
       cli_numero_documento, cli_telefono, cli_correo,
       cli_domicilio, cli_ciudad)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [cli_tipo, cli_estado, cli_nombre, cli_tipo_documento, cli_numero_documento, cli_telefono, cli_correo, cli_domicilio, cli_ciudad],
    );

    res.status(201).json({
      mensaje: "Cliente registrado correctamente.",
      id: resultado.insertId,
    });
  } catch (error) {
    console.error("Error al registrar cliente:", error.message);
    res.status(500).json({ mensaje: "Error al registrar el cliente." });
  }
});

// PUT: actualizar un cliente.
router.put("/:id", async (req, res) => {
  try {
    const { cli_tipo, cli_estado, cli_nombre, cli_tipo_documento, cli_numero_documento, cli_telefono, cli_correo, cli_domicilio, cli_ciudad } = req.body;

    if (!cli_nombre || !cli_numero_documento || !cli_telefono || !cli_correo) {
      return res.status(400).json({
        mensaje: "Completa los campos obligatorios.",
      });
    }

    if (!tiposCliente.includes(cli_tipo) || !estadosCliente.includes(cli_estado) || !tiposDocumento.includes(cli_tipo_documento)) {
      return res.status(400).json({
        mensaje: "Los valores de tipo, estado o documento no son válidos.",
      });
    }
    const [resultado] = await conexion.execute(
      `UPDATE cliente SET
        cli_tipo = ?,
        cli_estado = ?,
        cli_nombre = ?,
        cli_tipo_documento = ?,
        cli_numero_documento = ?,
        cli_telefono = ?,
        cli_correo = ?,
        cli_domicilio = ?,
        cli_ciudad = ?
      WHERE cli_id_cliente = ?`,
      [cli_tipo, cli_estado, cli_nombre, cli_tipo_documento, cli_numero_documento, cli_telefono, cli_correo, cli_domicilio || null, cli_ciudad || "Bogotá", req.params.id],
    );

    const [clienteExiste] = await conexion.execute("SELECT cli_id_cliente FROM cliente WHERE cli_id_cliente = ?", [req.params.id]);
    if (clienteExiste.length === 0) {
      return res.status(404).json({
        mensaje: "Cliente no encontrado",
      });
    }

    res.json({ mensaje: "Cliente actualizado correctamente." });
  } catch (error) {
    console.error("Error al actualizar cliente:", error.message);
    res.status(500).json({ mensaje: "Error al actualizar el cliente." });
  }
});

// DELETE: eliminar un cliente.
router.delete("/:id", async (req, res) => {
  try {
    const [resultado] = await conexion.execute("DELETE FROM cliente WHERE cli_id_cliente = ?", [req.params.id]);

    if (resultado.affectedRows === 0) {
      return res.status(404).json({ mensaje: "Cliente no encontrado." });
    }

    res.json({ mensaje: "Cliente eliminado correctamente." });
  } catch (error) {
    console.error("Error al eliminar cliente:", error.message);
    res.status(500).json({
      mensaje: "No se pudo eliminar el cliente. Puede tener registros relacionados.",
    });
  }
});

// PATCH: cambiar el estado de un cliente
router.patch("/:id/estado", async (req, res) => {
  try {
    const { id } = req.params;
    const { estado } = req.body;

    const estadosPermitidos = ["Activo", "Inactivo", "Deshabilitado"];

    // Validar el estado recibido
    if (!estadosPermitidos.includes(estado)) {
      return res.status(400).json({
        mensaje: "El estado del cliente no es válido.",
      });
    }

    // Verificar que el cliente exista
    const [clientes] = await conexion.query("SELECT cli_id_cliente FROM cliente WHERE cli_id_cliente = ?", [id]);

    if (clientes.length === 0) {
      return res.status(404).json({
        mensaje: "No se encontró el cliente.",
      });
    }

    // Actualizar únicamente el estado
    await conexion.query("UPDATE cliente SET cli_estado = ? WHERE cli_id_cliente = ?", [estado, id]);

    res.json({
      mensaje: "El estado del cliente se actualizó correctamente.",
    });
  } catch (error) {
    console.error("Error al cambiar el estado del cliente:", error);

    res.status(500).json({
      mensaje: "No fue posible actualizar el estado del cliente.",
    });
  }
});

module.exports = router;
