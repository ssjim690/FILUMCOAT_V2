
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

        // 1. Validar el token
        const payload = jwt.verify(token, process.env.JWT_SECRET);

        console.log("1. Token validado:", payload.sub);

        // 2. Buscar el usuario
        const usuario = await getSessionFromToken(payload.sub);

        console.log("2. Usuario encontrado:", !!usuario);

        if (!usuario) {
            return res.status(401).json({
                ok: false,
                mensaje: "La sesión no es válida o el usuario ya no existe.",
            });
        }

        // 3. Guardar usuario en la petición
        req.user = usuario;

        return next();

    } catch (error) {
        console.error("ERROR DE AUTENTICACIÓN:", error.message);

        return res.status(401).json({
            ok: false,
            mensaje: "Token inválido o expirado.",
        });
    }
}

module.exports = authMiddleware;
