import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ShieldLock, Lock, BarChart, Whatsapp, Eye, EyeSlash, Envelope } from "react-bootstrap-icons";
import "./AdminLogin.css";
import { iniciarSesion, haySesionActiva } from "@/admin/auth/session";

// Ruta a la que se vuelve tras iniciar sesión: la que el usuario intentó abrir
// (la envía AdminRouteGuard en location.state) o el dashboard por defecto.
function obtenerDestino(state) {
  const ruta = state?.from?.pathname;
  if (typeof ruta === "string" && ruta === "/admin/dashboard") {
    return ruta;
  }
  return "/admin/dashboard";
}

export default function AdminLogin() {
  const navigate = useNavigate();
  const location = useLocation();
  const destino = obtenerDestino(location.state);

  // Se evalúa solo al montar: si ya había sesión al entrar, se redirige.
  // (Si se evaluara en cada render, tras un login exitoso saltaría el
  // mensaje de confirmación.)
  const [yaAutenticado] = useState(() => haySesionActiva());
  const [cargando, setCargando] = useState(false);

  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);

  const [errores, setErrores] = useState({
    correo: "",
    password: "",
  });

  const [mensaje, setMensaje] = useState("");
  const [tipoMensaje, setTipoMensaje] = useState("");

  function manejarInicioSesion(event) {
    event.preventDefault();

    if (cargando) return;
    setCargando(true);

    setMensaje("");
    setTipoMensaje("");

    const nuevosErrores = {
      correo: "",
      password: "",
    };

    // Validar el correo
    if (!correo.trim()) {
      nuevosErrores.correo = "Debes ingresar tu correo";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      nuevosErrores.correo = "Debes ingresar un correo válido";
    }

    // Validar la contraseña vacía
    if (password.length === 0) {
      nuevosErrores.password = "Debes ingresar tu contraseña";
    }

    setErrores(nuevosErrores);

    // Detener el proceso si faltan datos o son inválidos
    if (nuevosErrores.correo || nuevosErrores.password) {
      setCargando(false);
      return;
    }

    // Autenticar contra el sistema de usuarios
    const resultado = iniciarSesion(correo.trim(), password);

    if (!resultado.ok) {
      setMensaje(resultado.mensaje);
      setTipoMensaje("danger");
      setCargando(false);
      return;
    }

    // Mostrar confirmación antes de entrar
    navigate(destino, { replace: true });
  }

  if (yaAutenticado) {
    return <Navigate to={destino} replace />;
  }

  return (
    <main className="admin-login container-fluid d-flex align-items-center justify-content-center">
      <div className="admin-login__layout container-fluid p-0">
        <div className="row g-0">
          {/* Panel informativo */}
          <section className="admin-login__panel col-12 col-md-6 d-flex align-items-center p-4 p-lg-5">
            <div className="w-100 px-4">
              <span className="admin-login__eyebrow d-inline-block mb-3">FILUMCOAT · ADMINISTRACIÓN</span>

              <h1 className="display-5 fw-bold mb-3">Panel de Administración</h1>

              <p className="admin-login__intro mb-4">Sistema de gestión integral para inventario, pedidos y clientes de FILUMCOAT.</p>

              <div className="d-flex flex-column gap-3">
                <div className="admin-login__feature d-flex align-items-center gap-3 p-3">
                  <ShieldLock size={22} aria-hidden="true" />
                  <span>Acceso exclusivo para administradores y empleados</span>
                </div>

                <div className="admin-login__feature d-flex align-items-center gap-3 p-3">
                  <BarChart size={22} aria-hidden="true" />
                  <span>Gestión de inventario en tiempo real</span>
                </div>

                <div className="admin-login__feature d-flex align-items-center gap-3 p-3">
                  <Whatsapp size={22} aria-hidden="true" />
                  <span>Integración con WhatsApp activa</span>
                </div>
              </div>
            </div>
          </section>

          {/* Formulario de inicio de sesión */}
          <section className="admin-login__form-panel col-12 col-md-6 d-flex align-items-center justify-content-center p-4 p-lg-5">
            <div className="admin-login__form-content w-100">
              <div className="admin-login__avatar d-flex align-items-center justify-content-center mx-auto mb-3">
                <ShieldLock size={30} aria-hidden="true" />
              </div>

              <h2 className="h3 fw-bold text-center mb-2">Acceso Administrativo</h2>

              <p className="admin-login__description text-center mb-4">Ingresa tus credenciales para acceder al panel de FILUMCOAT.</p>

              <form onSubmit={manejarInicioSesion} noValidate>
                <div className="mb-3">
                  <label htmlFor="correo" className="form-label fw-semibold">
                    Correo electrónico
                  </label>

                  <div className="input-group">
                    <span className="input-group-text">
                      <Envelope aria-hidden="true" />
                    </span>

                    <input
                      id="correo"
                      name="correo"
                      type="email"
                      className={`form-control ${errores.correo ? "is-invalid" : ""}`}
                      placeholder="Ingresa tu correo"
                      autoComplete="username"
                      value={correo}
                      onChange={(event) => {
                        setCorreo(event.target.value);
                        setErrores((actuales) => ({
                          ...actuales,
                          correo: "",
                        }));
                        setMensaje("");
                        setTipoMensaje("");
                      }}
                      aria-invalid={Boolean(errores.correo)}
                      aria-describedby={errores.correo ? "errorCorreo" : undefined}
                      required
                    />

                    {errores.correo && (
                      <div id="errorCorreo" className="invalid-feedback">
                        {errores.correo}
                      </div>
                    )}
                  </div>
                </div>

                {/* Campo de contraseña */}
                <div className="mb-4">
                  <label htmlFor="password" className="form-label fw-semibold">
                    Contraseña
                  </label>

                  <div className="input-group">
                    <span className="input-group-text">
                      <Lock aria-hidden="true" />
                    </span>

                    <input
                      id="password"
                      name="password"
                      type={mostrarPassword ? "text" : "password"}
                      className={`form-control ${errores.password ? "is-invalid" : ""}`}
                      placeholder="Ingresa tu contraseña"
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => {
                        setPassword(event.target.value);
                        setErrores((actuales) => ({
                          ...actuales,
                          password: "",
                        }));
                        setMensaje("");
                        setTipoMensaje("");
                      }}
                      aria-invalid={Boolean(errores.password)}
                      aria-describedby={errores.password ? "errorPassword" : undefined}
                      required
                    />

                    <button
                      type="button"
                      className="admin-login__toggle input-group-text"
                      onClick={() => setMostrarPassword((actual) => !actual)}
                      aria-label={mostrarPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                    >
                      {mostrarPassword ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
                    </button>

                    {errores.password && (
                      <div id="errorPassword" className="invalid-feedback">
                        {errores.password}
                      </div>
                    )}
                  </div>
                </div>

                {/* Mensaje de éxito o error */}
                {mensaje && (
                  <div className={`alert alert-${tipoMensaje} py-2`} role="alert" aria-live="polite">
                    {mensaje}
                  </div>
                )}

                <button type="submit" className="btn btn-primary w-100 py-3 fw-semibold" disabled={cargando}>
                  {cargando ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                      Ingresando...
                    </>
                  ) : (
                    <>
                      <Lock className="me-2" aria-hidden="true" />
                      Iniciar Sesión
                    </>
                  )}
                </button>
              </form>

              {/* Aviso de demostración */}
              <div className="admin-login__notice d-flex gap-2 align-items-start mt-4 p-3">
                <ShieldLock className="flex-shrink-0 mt-1" aria-hidden="true" />
                <small>La autenticación real aún no está conectada al backend.</small>
              </div>

              {/* Credenciales para las pruebas */}
              <div className="admin-login__demo-credentials mt-3 p-3">
                <p className="fw-semibold mb-2">Credenciales de prueba</p>

                <div className="mb-2">
                  <p className="mb-0">
                    <strong>Administrador:</strong>
                  </p>
                  <p className="mb-0">admin@filumcoat.com / Admin123!</p>
                </div>

                <div>
                  <p className="mb-0">
                    <strong>Empleado:</strong>
                  </p>
                  <p className="mb-0">empleado@filumcoat.com / Empleado123!</p>
                </div>
              </div>

              <div className="text-center mt-3">
                <Link to="/" className="admin-login__back">
                  Volver al sitio principal
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
