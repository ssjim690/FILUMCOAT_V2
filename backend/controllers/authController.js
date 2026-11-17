const { authenticate, getSessionFromToken } = require("../services/authService");

async function login(req, res) {
    try {
        const { correo, password } = req.body || {};

        if (!correo || !password) {
            return res.status(400).json({
                ok: false,
                mensaje: "Correo y contraseña son obligatorios.",
            });
        }

        const data = await authenticate(correo, password);

        if (!data) {
            return res.status(401).json({
                ok: false,
                mensaje: "Correo o contraseña incorrectos.",
            });
        }

        return res.json({
            ok: true,
            mensaje: "Inicio de sesión correcto.",
            token: data.token,
            usuario: data.usuario,
        });
    } catch (error) {
        console.error("Error al iniciar sesión:", error.message);
        return res.status(500).json({
            ok: false,
            mensaje: "No fue posible iniciar la sesión en este momento.",
        });
    }
}

async function me(req, res) {
    try {
        const usuario = req.user;

        res.set("Cache-Control", "no-store");

        if (!usuario) {
            return res.status(401).json({
                ok: false,
                mensaje: "Sesión no válida.",
            });
        }

        return res.json({
            ok: true,
            usuario,
        });
    } catch (error) {
        console.error("Error al obtener la sesión:", error.message);
        return res.status(500).json({
            ok: false,
            mensaje: "No fue posible recuperar la sesión.",
        });
    }
}

async function logout(req, res) {
    return res.json({
        ok: true,
        mensaje: "Sesión cerrada correctamente.",
    });
}

module.exports = {
    login,
    me,
    logout,
};
