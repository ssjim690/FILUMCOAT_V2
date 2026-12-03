function requirePermission(modulo, accion = "ver") {
  return (req, res, next) => {
    // Comprobar que exista una sesión.
    if (!req.user) {
      return res.status(401).json({
        ok: false,
        mensaje: "Debes iniciar sesión.",
      });
    }

    // Obtener los permisos del usuario.
    const permisos = req.user.permisos;

    // Comprobar si tiene autorización.
    if (!permisos || permisos[modulo]?.[accion] !== true) {
      return res.status(403).json({
        ok: false,
        mensaje: "No tienes permisos para acceder a este módulo.",
      });
    }

    next();
  };
}

module.exports = requirePermission;
