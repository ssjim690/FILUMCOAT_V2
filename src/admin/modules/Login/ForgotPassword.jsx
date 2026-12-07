import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Envelope, KeyFill } from "react-bootstrap-icons";
import "./AdminLogin.css";
import "./Recovery.css";
import { solicitarRecuperacion } from "@/admin/auth/recuperacionService";

export default function ForgotPassword() {
  const navigate = useNavigate();
  const [correo, setCorreo] = useState("");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  async function manejarEnvio(event) {
    event.preventDefault();
    if (cargando) return;

    const correoLimpio = correo.trim().toLowerCase();

    if (!correoLimpio) {
      setError("Debes ingresar tu correo");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
      setError("Debes ingresar un correo válido");
      return;
    }

    setError("");
    setCargando(true);

    try {
      await solicitarRecuperacion(correoLimpio);
      // Pasamos al paso 2 llevando el correo para que no tenga que escribirlo otra vez.
      navigate("/admin/restablecer-password", { state: { correo: correoLimpio } });
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }

  return (
    <main className="admin-login container-fluid d-flex align-items-center justify-content-center">
      <div className="admin-login__layout admin-login__layout--single container-fluid p-0">
        <div className="row g-0">
          <section className="admin-login__form-panel col-12 d-flex align-items-center justify-content-center p-4">
            <div className="admin-login__form-content w-100">
              <div className="admin-login__avatar d-flex align-items-center justify-content-center mx-auto mb-3">
                <KeyFill size={26} aria-hidden="true" />
              </div>

              <h1 className="h3 fw-bold text-center mb-2">Recuperar contraseña</h1>

              <p className="admin-login__description text-center mb-4">
                Ingresa el correo de tu cuenta y te enviaremos un código de 6 dígitos para crear una contraseña nueva.
              </p>

              <form onSubmit={manejarEnvio} noValidate>
                <div className="mb-4">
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
                      className={`form-control ${error ? "is-invalid" : ""}`}
                      placeholder="Ingresa tu correo"
                      autoComplete="username"
                      value={correo}
                      onChange={(event) => {
                        setCorreo(event.target.value);
                        setError("");
                      }}
                      aria-invalid={Boolean(error)}
                      aria-describedby={error ? "errorCorreo" : undefined}
                      required
                    />
                    {error && (
                      <div id="errorCorreo" className="invalid-feedback">
                        {error}
                      </div>
                    )}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary w-100 py-3 fw-semibold" disabled={cargando}>
                  {cargando ? (
                    <>
                      <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                      Enviando...
                    </>
                  ) : (
                    "Enviar código"
                  )}
                </button>
              </form>

              <div className="text-center mt-3">
                <Link to="/admin/login" className="admin-login__back">
                  Volver a iniciar sesión
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}