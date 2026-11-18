const jwt = require("jsonwebtoken");
const { getSessionFromToken } = require("../services/authService");

async function authMiddleware(req, res, next) {
    try {
        if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
            return res.status(500).json({
                ok: false,
                mensaje: "JWT_SECRET no está configurado.",
            });
        }

        const authHeader = req.headers.authorization || "";
        const token = authHeader.startsWith("Bearer ")
            ? authHeader.slice(7).trim()
            : "";

        if (!token) {
            return res.status(401).json({
                ok: false,
                mensaje: "No hay una sesión activa.",
            });
        }

        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const usuario = await getSessionFromToken(payload.sub);

        if (!usuario) {
            return res.status(401).json({
                ok: false,
                mensaje: "La sesión no es válida o el usuario ya no existe.",
            });
        }

        req.user = usuario;
        return next();
    } catch (error) {
        return res.status(401).json({
            ok: false,
            mensaje: "Token inválido o expirado.",
        });
    }
}

module.exports = authMiddleware;
