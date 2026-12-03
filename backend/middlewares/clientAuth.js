// Middleware de autenticación para CLIENTES.

const jwt = require("jsonwebtoken");
const conexion = require("../database");

async function clientAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization || "";
        const token = authHeader.startsWith("Bearer ")
            ? authHeader.slice(7).trim()
            : "";

        if (!token) {
            return res.status(401).json({
                ok: false,
                mensaje: "Debes ingresar con tu código de cliente para continuar.",
            });
        }

        const payload = jwt.verify(token, process.env.JWT_SECRET);

        if (payload.tipo !== "cliente") {
            return res.status(401).json({
                ok: false,
                mensaje: "La sesión no corresponde a un cliente.",
            });
        }

        const [filas] = await conexion.execute(
            `SELECT cli_id_cliente, cli_nombre, cli_correo, cli_estado
             FROM cliente
             WHERE cli_id_cliente = ?
             LIMIT 1`,
            [payload.sub],
        );

        const cliente = filas[0];

        if (!cliente || cliente.cli_estado !== "Activo") {
            return res.status(401).json({
                ok: false,
                mensaje: "El cliente ya no tiene acceso activo.",
            });
        }

        req.client = cliente;
        return next();
    } catch (error) {
        return res.status(401).json({
            ok: false,
            mensaje: "Sesión de cliente inválida o expirada. Ingresa nuevamente con tu código.",
        });
    }
}

module.exports = clientAuth;