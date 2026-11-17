const conexion = require("../database");

async function findUserByEmail(email) {
    const correo = String(email || "").trim().toLowerCase();

    if (!correo) {
        return null;
    }

    const [rows] = await conexion.query(
        `SELECT u.*, r.rol_nombre
     FROM usuario u
     INNER JOIN rol r ON r.rol_id_rol = u.usu_id_rol
     WHERE LOWER(u.usu_correo) = ?
     LIMIT 1`,
        [correo],
    );

    return rows[0] || null;
}

async function findUserById(id) {
    const userId = Number(id);

    if (!Number.isInteger(userId)) {
        return null;
    }

    const [rows] = await conexion.query(
        `SELECT u.*, r.rol_nombre
     FROM usuario u
     INNER JOIN rol r ON r.rol_id_rol = u.usu_id_rol
     WHERE u.usu_id_usuario = ?
     LIMIT 1`,
        [userId],
    );

    return rows[0] || null;
}

async function findRolePermissions(roleId) {
    const role = Number(roleId);
    if (!Number.isInteger(role)) {
        return [];
    }

    const [rows] = await conexion.query(
        `SELECT p.per_nombre, p.per_id_permiso
     FROM rol_permiso rp
     INNER JOIN permiso p ON p.per_id_permiso = rp.rolp_id_permiso
     WHERE rp.rolp_id_rol = ?`,
        [role],
    );

    return rows;
}

async function findUserPermissions(userId) {
    const user = Number(userId);
    if (!Number.isInteger(user)) {
        return [];
    }

    const [rows] = await conexion.query(
        `SELECT p.per_nombre, p.per_id_permiso
     FROM usuario_permiso up
     INNER JOIN permiso p ON p.per_id_permiso = up.uper_id_permiso
     WHERE up.uper_id_usuario = ?`,
        [user],
    );

    return rows;
}

module.exports = {
    findUserByEmail,
    findUserById,
    findRolePermissions,
    findUserPermissions,
};
