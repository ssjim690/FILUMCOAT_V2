import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Envelope, Lock, Eye, EyeSlash, KeyFill, CheckCircleFill, Circle } from "react-bootstrap-icons";
import "./AdminLogin.css";
import "./Recovery.css";
import { restablecerPassword } from "@/admin/auth/recuperacionService";

// Mismas reglas que valida el backend.
const REGLAS = [
  { id: "largo", texto: "Mínimo 8 caracteres", cumple: (p) => p.length >= 8 },
  { id: "mayus", texto: "Una mayúscula", cumple: (p) => /[A-Z]/.test(p) },
  { id: "minus", texto: "Una minúscula", cumple: (p) => /[a-z]/.test(p) },
  { id: "numero", texto: "Un número", cumple: (p) => /[0-9]/.test(p) },
  { id: "especial", texto: "Un carácter especial", cumple: (p) => /[^A-Za-z0-9\s]/.test(p) },
];

export default function ResetPassword() {
  const location = useLocation();

  // El correo llega desde el paso 1; si recargan la página, lo pueden escribir de nuevo.
  const [correo, setCorreo] = useState(location.state?.correo || "");
  const [codigo, setCodigo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmacion, setConfirmacion] = useState("");
  const [mostrar, setMostrar] = useState(false);
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);
  const [cargando, setCargando] = useState(false);

  const cumpleTodo = REGLAS.every((regla) => regla.cumple(password));

  async function manejarEnvio(event) {
    event.preventDefault();
    if (cargando) return;

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setError("Debes ingresar un correo válido.");
      return;
    }
    if (!/^\d{6}$/.test(codigo)) {
      setError("El código tiene 6 dígitos.");
      return;
    }
    if (!cumpleTodo) {
      setError("La contraseña no cumple todos los requisitos.");
      return;
    }
    if (password !== confirmacion) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setError("");
    setCargando(true);

    try {
      await restablecerPassword({
        correo: correo.trim().toLowerCase(),
        codigo,
        nuevaPassword: password,
      });
      setListo(true);
      setPassword("");
      setConfirmacion("");
      setCodigo("");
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

              <h1 className="h3 fw-bold text-center mb-2">Crear contraseña nueva</h1>

              {listo ? (
                <>
                  <div className="alert alert-success py-2 mt-3" role="status" aria-live="polite">
                    Contraseña actualizada correctamente.
                  </div>
                  <Link to="/admin/login" className="btn btn-primary w-100 py-3 fw-semibold">
                    Ir a iniciar sesión
                  </Link>
                </>
              ) : (
                <>
                  <p className="admin-login__description text-center mb-4">
                    Si el correo está registrado, te enviamos un código de 6 dígitos. Vence en 10 minutos.
                  </p>

                  <form onSubmit={manejarEnvio} noValidate>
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
                          type="email"
                          className="form-control"
                          autoComplete="username"
                          value={correo}
                          onChange={(event) => {
                            setCorreo(event.target.value);
                            setError("");
                          }}
                          required
                        />
                      </div>
                    </div>

                    <div className="mb-3">
                      <label htmlFor="codigo" className="form-label fw-semibold">
                        Código de verificación
                      </label>
                      <input
                        id="codigo"
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={6}
                        autoComplete="one-time-code"
                        placeholder="000000"
                        className="form-control recovery__code"
                        value={codigo}
                        onChange={(event) => {
                          setCodigo(event.target.value.replace(/\D/g, "").slice(0, 6));
                          setError("");
                        }}
                        required
                      />
                    </div>

                    <div className="mb-3">
                      <label htmlFor="password" className="form-label fw-semibold">
                        Contraseña nueva
                      </label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <Lock aria-hidden="true" />
                        </span>
                        <input
                          id="password"
                          type={mostrar ? "text" : "password"}
                          className="form-control"
                          autoComplete="new-password"
                          value={password}
                          onChange={(event) => {
                            setPassword(event.target.value);
                            setError("");
                          }}
                          required
                        />
                        <button
                          type="button"
                          className="admin-login__toggle input-group-text"
                          onClick={() => setMostrar((actual) => !actual)}
                          aria-label={mostrar ? "Ocultar contraseña" : "Mostrar contraseña"}
                        >
                          {mostrar ? <EyeSlash aria-hidden="true" /> : <Eye aria-hidden="true" />}
                        </button>
                      </div>
                    </div>

                    <ul className="recovery__rules" aria-label="Requisitos de la contraseña">
                      {REGLAS.map((regla) => {
                        const ok = regla.cumple(password);
                        return (
                          <li key={regla.id} className={ok ? "is-ok" : ""}>
                            {ok ? <CheckCircleFill aria-hidden="true" /> : <Circle aria-hidden="true" />}
                            {regla.texto}
                          </li>
                        );
                      })}
                    </ul>

                    <div className="mb-4">
                      <label htmlFor="confirmacion" className="form-label fw-semibold">
                        Confirmar contraseña
                      </label>
                      <div className="input-group">
                        <span className="input-group-text">
                          <Lock aria-hidden="true" />
                        </span>
                        <input
                          id="confirmacion"
                          type={mostrar ? "text" : "password"}
                          className="form-control"
                          autoComplete="new-password"
                          value={confirmacion}
                          onChange={(event) => {
                            setConfirmacion(event.target.value);
                            setError("");
                          }}
                          required
                        />
                      </div>
                    </div>

                    {error && (
                      <div className="alert alert-danger py-2" role="alert" aria-live="polite">
                        {error}
                      </div>
                    )}

                    <button type="submit" className="btn btn-primary w-100 py-3 fw-semibold" disabled={cargando}>
                      {cargando ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                          Guardando...
                        </>
                      ) : (
                        "Cambiar contraseña"
                      )}
                    </button>
                  </form>

                  <div className="text-center mt-3">
                    <Link to="/admin/recuperar-password" className="admin-login__back">
                      Pedir otro código
                    </Link>
                  </div>
                </>
              )}

              {listo ? null : (
                <div className="text-center mt-2">
                  <Link to="/admin/login" className="admin-login__back">
                    Volver a iniciar sesión
                  </Link>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}