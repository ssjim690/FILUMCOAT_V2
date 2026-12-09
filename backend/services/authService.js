const jwt = require("jsonwebtoken");
const argon2 = require("argon2");
const conexion = require("../database");
const {
    findRolePermissions,
    findUserByEmail,
    findUserById,
    findUserPermissions,
} = require("../repositories/userRepository");

const MODULOS = [
    "dashboard",
    "clientes",
    "solicitudes",
    "pedidos",
    "productos",
    "variantes",
    "inventario",
    "servicios",
    "ordenes",
    "usuarios",
    "remisiones",
    "accesos",
    "pagos",
    "tipos_pago",
];

const MAPEO_PERMISOS = {
    "Acceso a clientes": "clientes",
    "Acceso a solicitudes": "solicitudes",
    "Acceso a pedidos": "pedidos",
    "Acceso a productos": "productos",
    "Acceso a variantes": "variantes",
    "Acceso a inventario": "inventario",
    "Acceso a servicios": "servicios",
    "Acceso a órdenes de servicio": "ordenes",
    "Acceso a usuarios": "usuarios",
    "Acceso a remisiones": "remisiones",
    "Acceso a pagos": "pagos",
    "Acceso a tipos de pago": "tipos_pago",
};

function createEmptyPermissions() {
    return MODULOS.reduce((accumulator, modulo) => {
        accumulator[modulo] = { ver: false, crear: false, editar: false, eliminar: false };
        return accumulator;
    }, {});
}

function normalizeRole(rolNombre) {
    const nombre = String(rolNombre || "").trim();

    if (!nombre) return "empleado";

    const value = nombre.toLowerCase();
    if (value.includes("super") || value.includes("admin")) return "administrador";
    return "empleado";
}

function getModuleFromPermission(permissionName) {
    const nombre = String(permissionName || "").trim();
    return MAPEO_PERMISOS[nombre] || null;
}

function buildPermissions(permissionNames, roleId) {
    const permisos = createEmptyPermissions();

    permisos.dashboard = {
        ver: true,
        crear: false,
        editar: false,
        eliminar: false,
    };


const roleIdNumber = Number(roleId);

if (roleIdNumber === 1) {
    for (const modulo of MODULOS) {
        if (modulo === "pagos") {
  permisos[modulo] = {
    ver: true,
    crear: true,
    editar: true,
    eliminar: false,
  };
} else {
  permisos[modulo] = {
    ver: true,
    crear: false,
    editar: false,
    eliminar: false,
  };
}
    }

    return permisos;
}


    const nombresUnicos = new Set(
        (permissionNames || []).map((nombre) => String(nombre || "").trim()).filter(Boolean),
    );

    for (const nombre of nombresUnicos) {
        const modulo = getModuleFromPermission(nombre);
        if (!modulo) continue;

        permisos[modulo] = {
            ver: true,
            crear: false,
            editar: false,
            eliminar: false,
        };
    }

    return permisos;
}

async function buildSessionFromUser(usuario) {
    const rolePermissions = await findRolePermissions(usuario.usu_id_rol);
    const userPermissions = await findUserPermissions(usuario.usu_id_usuario);
    const permissionNames = [
        ...rolePermissions.map((permiso) => permiso.per_nombre),
        ...userPermissions.map((permiso) => permiso.per_nombre),
    ];

    const permisosEfectivos = buildPermissions(
        [...new Set(permissionNames.map((nombre) => String(nombre || "").trim()).filter(Boolean))],
        usuario.usu_id_rol,
    );

    return {
        id: String(usuario.usu_id_usuario),
        nombre: usuario.usu_nombre,
        correo: usuario.usu_correo,
        rol: normalizeRole(usuario.rol_nombre),
        permisos: permisosEfectivos,
    };
}

async function authenticate(email, password) {
    const ingreso = String(email || "").trim().toLowerCase();
    const clave = String(password || "");

    if (!ingreso || !clave) {
        return null;
    }

    const usuario = await findUserByEmail(ingreso);

    if (!usuario) {
        return null;
    }

    if (String(usuario.usu_estado || "").toLowerCase() !== "activo") {
        return null;
    }

    const hashActual = String(usuario.usu_password || "");

    let passwordMatches = false;
    try {
        passwordMatches = await argon2.verify(hashActual, clave);
    } catch {
        return null;
    }

    if (!passwordMatches) {
        return null;
    }

    const sessionUser = await buildSessionFromUser(usuario);

    if (!process.env.JWT_SECRET || !String(process.env.JWT_SECRET).trim()) {
        throw new Error("JWT_SECRET no está configurado.");
    }

    const token = jwt.sign(
        {
            sub: String(usuario.usu_id_usuario),
            email: usuario.usu_correo,
            rol: sessionUser.rol,
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "8h",
        },
    );

    return {
        token,
        usuario: sessionUser,
    };
}

async function getSessionFromToken(userId) {
    const user = await findUserById(userId);

    if (!user) {
        return null;
    }

    if (String(user.usu_estado || "").toLowerCase() !== "activo") {
        return null;
    }

    return buildSessionFromUser(user);
}

module.exports = {
    authenticate,
    getSessionFromToken,
};
