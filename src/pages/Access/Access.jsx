import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { PersonCheck, ShieldLock } from 'react-bootstrap-icons'
import { useClient } from '@/context/ClientContext'
import { isValidClientCode } from '@/data/clientCodes'
import './Access.css'

export default function Access() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isClient, clientCode, login, logout } = useClient()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)

  // Si venía del checkout, regresamos ahí después de ingresar
  const from = location.state?.from ?? '/catalog'

  const handleSubmit = (e) => {
    e.preventDefault()
    setTouched(true)
    const clean = code.trim().toUpperCase()

    if (!/^[A-Z0-9]{4,6}$/.test(clean)) {
      setError('El código debe tener entre 4 y 6 caracteres (solo letras y números).')
      return
    }
    if (!isValidClientCode(clean)) {
      setError('Código no válido. Verifica con la empresa tu código de cliente.')
      return
    }

    login(clean)
    navigate(from, { replace: true })
  }

  if (isClient) {
    return (
      <main className="access-page">
        <div className="container access-container">
          <section className="access-card">
            <PersonCheck className="access-card__icon access-card__icon--ok" />
            <h1>Sesión de cliente activa</h1>
            <p>
              Ingresaste con el código <strong>{clientCode}</strong>. Ya puedes enviar solicitudes
              de pedido directamente desde el carrito.
            </p>
            <div className="access-actions">
              <Link className="cart-btn cart-btn--primary" to="/catalog">
                Ir al catálogo
              </Link>
              <button type="button" className="cart-btn cart-btn--outline" onClick={logout}>
                Cerrar sesión
              </button>
            </div>
          </section>
        </div>
      </main>
    )
  }

  return (
    <main className="access-page">
      <div className="container access-container">
        <section className="access-card">
          <ShieldLock className="access-card__icon" />
          <h1>Acceso de cliente</h1>
          <p>
            Ingresa el código que te asignó <strong>FILUMCOAT</strong>. No necesitas registrarte:
            con tu código puedes enviar solicitudes de pedido directamente.
          </p>

          <form className="access-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="client-code" className="access-label">
              Código de cliente
            </label>
            <input
              id="client-code"
              className={`access-input ${error && touched ? 'access-input--error' : ''}`}
              value={code}
              onChange={(e) => {
                // Solo letras/números, máximo 6, siempre en mayúsculas
                setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                setError('')
              }}
              onBlur={() => setTouched(true)}
              maxLength={6}
              placeholder="Ej: A1B2C3"
              autoComplete="off"
              autoFocus
            />
            <p className="access-hint">Entre 4 y 6 caracteres: letras y números.</p>

            {error && touched && (
              <p className="access-error" role="alert">
                {error}
              </p>
            )}

            <button type="submit" className="cart-btn cart-btn--primary access-submit">
              Ingresar
            </button>
          </form>

          <p className="access-footer">
            ¿Eres cliente nuevo?{' '}
            <Link to="/contact">Contáctanos</Link> y te asignamos tu código.
          </p>
        </section>
      </div>
    </main>
  )
}
