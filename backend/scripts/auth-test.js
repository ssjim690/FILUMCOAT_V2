const path = require("path");
const dotenv = require("dotenv");
const jwt = require("jsonwebtoken");

// Load backend/.env only for JWT test signing and optional local API configuration.
dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const API_URL = (process.env.TEST_API_URL || `http://localhost:${process.env.PORT || 3000}`).replace(/\/$/, "");

const TEST_ADMIN_EMAIL = process.env.TEST_ADMIN_EMAIL;
const TEST_ADMIN_PASSWORD = process.env.TEST_ADMIN_PASSWORD;
const TEST_EMPLOYEE_EMAIL = process.env.TEST_EMPLOYEE_EMAIL;
const TEST_EMPLOYEE_PASSWORD = process.env.TEST_EMPLOYEE_PASSWORD;
const TEST_SUPERADMIN_EMAIL = process.env.TEST_SUPERADMIN_EMAIL;
const TEST_SUPERADMIN_PASSWORD = process.env.TEST_SUPERADMIN_PASSWORD;

const results = [];
let adminToken = null;
let employeeToken = null;
let superadminToken = null;
let adminLoginData = null;
let employeeLoginData = null;
let superadminLoginData = null;

function addResult(name, passed, expectedStatus, receivedStatus, description = "") {
    results.push({ name, passed, expectedStatus, receivedStatus, description });
}

function printResult(result) {
    const statusLabel = result.passed ? "PASS" : "FAIL";
    const codes = result.expectedStatus === null
        ? ""
        : ` | HTTP esperado: ${result.expectedStatus} | HTTP recibido: ${result.receivedStatus ?? "N/A"}`;
    const detail = result.description ? ` | ${result.description}` : "";
    console.log(`${statusLabel} - ${result.name}${codes}${detail}`);
}

async function request(method, route, options = {}) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);

    try {
        const response = await fetch(`${API_URL}${route}`, {
            method,
            cache: "no-store",
            signal: controller.signal,
            headers: options.headers,
            body: options.body,
        });

        const text = await response.text();
        let data = null;
        if (text) {
            try {
                data = JSON.parse(text);
            } catch {
                data = null;
            }
        }

        return { status: response.status, data };
    } catch (error) {
        if (error.name === "AbortError") {
            throw new Error("Tiempo de espera agotado al contactar el backend.");
        }
        throw new Error("No fue posible conectar con el backend.");
    } finally {
        clearTimeout(timeout);
    }
}

async function login(email, password) {
    return request("POST", "/api/auth/login", {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ correo: email, password }),
    });
}

async function me(token) {
    const headers = token
        ? { Authorization: `Bearer ${token}` }
        : undefined;

    return request("GET", "/api/auth/me", { headers });
}

async function testEstado() {
    try {
        const response = await request("GET", "/api/estado");
        const expected = 200;
        addResult(
            "Disponibilidad GET /api/estado",
            response.status === expected && Boolean(response.data?.mensaje),
            expected,
            response.status,
            response.status === expected ? "" : "El servidor no devolvió la respuesta esperada.",
        );
    } catch (error) {
        addResult("Disponibilidad GET /api/estado", false, 200, null, error.message);
    }
}

async function testLoginAdmin() {
    if (!TEST_ADMIN_EMAIL || !TEST_ADMIN_PASSWORD) {
        addResult("Login correcto de administrador", false, 200, null, "Credenciales de administrador no configuradas.");
        return;
    }

    try {
        const response = await login(TEST_ADMIN_EMAIL, TEST_ADMIN_PASSWORD);
        const passed = response.status === 200 && Boolean(response.data?.token) && Boolean(response.data?.usuario);
        if (passed) {
            adminToken = response.data.token;
            adminLoginData = response.data;
        }
        addResult("Login correcto de administrador", passed, 200, response.status, passed ? "" : "No se recibió token y sesión válidos.");
    } catch (error) {
        addResult("Login correcto de administrador", false, 200, null, error.message);
    }
}

async function testLoginEmpleado() {
    if (!TEST_EMPLOYEE_EMAIL || !TEST_EMPLOYEE_PASSWORD) {
        addResult("Login correcto de empleado", false, 200, null, "Credenciales de empleado no configuradas.");
        return;
    }

    try {
        const response = await login(TEST_EMPLOYEE_EMAIL, TEST_EMPLOYEE_PASSWORD);
        const passed = response.status === 200 && Boolean(response.data?.token) && Boolean(response.data?.usuario);
        if (passed) {
            employeeToken = response.data.token;
            employeeLoginData = response.data;
        }
        addResult("Login correcto de empleado", passed, 200, response.status, passed ? "" : "No se recibió token y sesión válidos.");
    } catch (error) {
        addResult("Login correcto de empleado", false, 200, null, error.message);
    }
}

async function testLoginSuperadministrador() {
    if (!TEST_SUPERADMIN_EMAIL || !TEST_SUPERADMIN_PASSWORD) {
        addResult("Login correcto de superadministrador", false, 200, null, "Credenciales de superadministrador no configuradas.");
        return;
    }

    try {
        const response = await login(TEST_SUPERADMIN_EMAIL, TEST_SUPERADMIN_PASSWORD);
        const passed = response.status === 200 && Boolean(response.data?.token) && Boolean(response.data?.usuario);
        if (passed) {
            superadminToken = response.data.token;
            superadminLoginData = response.data;
        }
        addResult("Login correcto de superadministrador", passed, 200, response.status, passed ? "" : "No se recibió token y sesión válidos.");
    } catch (error) {
        addResult("Login correcto de superadministrador", false, 200, null, error.message);
    }
}

async function testPasswordIncorrecta() {
    if (!TEST_ADMIN_EMAIL) {
        addResult("Login con contraseña incorrecta", false, 401, null, "Correo de administrador no configurado.");
        return;
    }

    try {
        const response = await login(TEST_ADMIN_EMAIL, `${TEST_ADMIN_PASSWORD || "prueba"}-incorrecta`);
        addResult("Login con contraseña incorrecta", response.status === 401, 401, response.status, response.status === 401 ? "" : "La respuesta no fue HTTP 401.");
    } catch (error) {
        addResult("Login con contraseña incorrecta", false, 401, null, error.message);
    }
}

async function testCorreoInexistente() {
    try {
        const response = await login("usuario.inexistente.filumcoat@test.invalid", "ClaveSinUso123*");
        addResult("Login con correo inexistente", response.status === 401, 401, response.status, response.status === 401 ? "" : "La respuesta no fue HTTP 401.");
    } catch (error) {
        addResult("Login con correo inexistente", false, 401, null, error.message);
    }
}

async function testMe(name, token, expectedStatus) {
    try {
        const response = await me(token);
        const passed = response.status === expectedStatus
            && (expectedStatus === 200 ? Boolean(response.data?.usuario) : true);
        addResult(name, passed, expectedStatus, response.status, passed ? "" : "Respuesta inesperada de /api/auth/me.");
    } catch (error) {
        addResult(name, false, expectedStatus, null, error.message);
    }
}

function testPermisos() {
    const adminUsuario = adminLoginData?.usuario;
    const employeeUsuario = employeeLoginData?.usuario;
    const superadminUsuario = superadminLoginData?.usuario;

    const adminExpected = ["clientes", "solicitudes", "pedidos", "productos", "inventario"];
    const employeeExpected = ["clientes", "servicios", "ordenes"];
    const allModules = ["dashboard", "clientes", "solicitudes", "pedidos", "productos", "inventario", "servicios", "ordenes", "usuarios", "remisiones"];

    if (adminUsuario) {
        const permisos = adminUsuario.permisos || {};
        const dashboard = permisos.dashboard?.ver === true;
        const especficos = adminExpected.every((modulo) => permisos[modulo]?.ver === true);
        const extraInesperado = ["servicios", "ordenes", "usuarios", "remisiones"]
            .some((modulo) => permisos[modulo]?.ver === true);

        addResult("Rol y permisos de administrador", adminUsuario.rol === "administrador", null, null, adminUsuario.rol === "administrador" ? "" : "El rol recibido no fue administrador.");
        addResult("Dashboard disponible para administrador", dashboard, null, null, dashboard ? "" : "Dashboard no tiene ver=true.");
        addResult(
            "Permisos específicos de administrador",
            especficos && !extraInesperado,
            null,
            null,
            especficos && !extraInesperado ? "" : "Los módulos visibles no coinciden con la distribución esperada.",
        );
    } else {
        addResult("Rol y permisos de administrador", false, null, null, "Login de administrador no disponible.");
        addResult("Dashboard disponible para administrador", false, null, null, "Login de administrador no disponible.");
        addResult("Permisos específicos de administrador", false, null, null, "Login de administrador no disponible.");
    }

    if (employeeUsuario) {
        const permisos = employeeUsuario.permisos || {};
        const dashboard = permisos.dashboard?.ver === true;
        const especificos = employeeExpected.every((modulo) => permisos[modulo]?.ver === true);
        const extraInesperado = ["solicitudes", "pedidos", "productos", "inventario", "usuarios", "remisiones"]
            .some((modulo) => permisos[modulo]?.ver === true);

        addResult("Rol y permisos de empleado", employeeUsuario.rol === "empleado", null, null, employeeUsuario.rol === "empleado" ? "" : "El rol recibido no fue empleado.");
        addResult("Dashboard disponible para empleado", dashboard, null, null, dashboard ? "" : "Dashboard no tiene ver=true.");
        addResult(
            "Permisos específicos de empleado",
            especificos && !extraInesperado,
            null,
            null,
            especificos && !extraInesperado ? "" : "Los módulos visibles no coinciden con la distribución esperada.",
        );
    } else {
        addResult("Rol y permisos de empleado", false, null, null, "Login de empleado no disponible.");
        addResult("Dashboard disponible para empleado", false, null, null, "Login de empleado no disponible.");
        addResult("Permisos específicos de empleado", false, null, null, "Login de empleado no disponible.");
    }

    if (superadminUsuario) {
        const permisos = superadminUsuario.permisos || {};
        const allEnabled = allModules.every((modulo) => permisos[modulo]?.ver === true);

        addResult("Rol y permisos de superadministrador", superadminUsuario.rol === "administrador", null, null, superadminUsuario.rol === "administrador" ? "" : "El rol normalizado recibido no fue administrador.");
        addResult("Dashboard disponible para superadministrador", permisos.dashboard?.ver === true, null, null, permisos.dashboard?.ver === true ? "" : "Dashboard no tiene ver=true.");
        addResult("Todos los módulos disponibles para superadministrador", allEnabled, null, null, allEnabled ? "" : "Falta algún módulo con ver=true.");
    } else {
        addResult("Rol y permisos de superadministrador", false, null, null, "Login de superadministrador no disponible.");
        addResult("Dashboard disponible para superadministrador", false, null, null, "Login de superadministrador no disponible.");
        addResult("Todos los módulos disponibles para superadministrador", false, null, null, "Login de superadministrador no disponible.");
    }
}

async function testTokenExpirado() {
    if (!adminLoginData?.usuario?.id || !process.env.JWT_SECRET) {
        addResult("GET /api/auth/me con token expirado", false, 401, null, "No fue posible generar el token de prueba.");
        return;
    }

    try {
        const expiredToken = jwt.sign(
            {
                sub: String(adminLoginData.usuario.id),
                email: adminLoginData.usuario.correo,
                rol: adminLoginData.usuario.rol,
            },
            process.env.JWT_SECRET,
            { expiresIn: -1 },
        );

        await testMe("GET /api/auth/me con token expirado", expiredToken, 401);
    } catch {
        addResult("GET /api/auth/me con token expirado", false, 401, null, "No fue posible generar el token expirado.");
    }
}

async function testTokenModificado() {
    if (!adminToken) {
        addResult("GET /api/auth/me con token modificado", false, 401, null, "Token de administrador no disponible.");
        return;
    }

    const modifiedToken = `${adminToken.slice(0, -1)}${adminToken.endsWith("a") ? "b" : "a"}`;
    await testMe("GET /api/auth/me con token modificado", modifiedToken, 401);
}

async function testTokenInventado() {
    if (!process.env.JWT_SECRET) {
        addResult("GET /api/auth/me con token inventado", false, 401, null, "JWT_SECRET no disponible.");
        return;
    }

    const inventedToken = jwt.sign(
        { sub: "999999", email: "inventado@test.invalid", rol: "empleado" },
        "secreto-inventado-para-prueba",
        { expiresIn: "5m" },
    );

    await testMe("GET /api/auth/me con token inventado", inventedToken, 401);
}

async function main() {
    console.log("Suite de autenticación y permisos - FILUMCOAT");
    console.log(`Backend objetivo: ${API_URL}`);

    await testEstado();
    await testLoginAdmin();
    await testLoginEmpleado();
    await testLoginSuperadministrador();
    await testPasswordIncorrecta();
    await testCorreoInexistente();

    if (adminToken) {
        await testMe("GET /api/auth/me con token de administrador", adminToken, 200);
    } else {
        addResult("GET /api/auth/me con token de administrador", false, 200, null, "Token de administrador no disponible.");
    }

    if (employeeToken) {
        await testMe("GET /api/auth/me con token de empleado", employeeToken, 200);
    } else {
        addResult("GET /api/auth/me con token de empleado", false, 200, null, "Token de empleado no disponible.");
    }

    if (superadminToken) {
        await testMe("GET /api/auth/me con token de superadministrador", superadminToken, 200);
    } else {
        addResult("GET /api/auth/me con token de superadministrador", false, 200, null, "Token de superadministrador no disponible.");
    }

    await testMe("GET /api/auth/me sin token", null, 401);
    await testTokenInventado();
    await testTokenModificado();
    await testTokenExpirado();

    testPermisos();

    console.log("\nDetalle de pruebas:");
    results.forEach(printResult);

    const passed = results.filter((result) => result.passed).length;
    const failed = results.length - passed;

    console.log("\nResumen:");
    console.log(`Total de pruebas: ${results.length}`);
    console.log(`Pruebas aprobadas: ${passed}`);
    console.log(`Pruebas fallidas: ${failed}`);
    console.log(`Resultado general: ${failed === 0 ? "PASS" : "FAIL"}`);

    process.exitCode = failed === 0 ? 0 : 1;
}

main();
