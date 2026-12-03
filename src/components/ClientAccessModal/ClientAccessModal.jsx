import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ShieldLock, X } from 'react-bootstrap-icons'
import { useClient } from '@/context/ClientContext'
import './ClientAccessModal.css'


async function validarCodigoEnServidor(codigo) {
  const respuesta = await fetch("http://localhost:3000/api/accesses/validar", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ codigo }),
  });
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) throw new Error(datos.mensaje || "Código no válido.");
  // El backend devuelve { token, cliente }: guardamos ambos.
  return { cliente: datos.cliente, token: datos.token };
}

export default function ClientAccessModal() {
  const { isAccessOpen, closeAccess, login } = useClient()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [touched, setTouched] = useState(false)
  const inputRef = useRef(null)

  // Al abrir: limpiar, enfocar el input, Escape/cierra y bloquear scroll de la página
  useEffect(() => {
    if (!isAccessOpen) return
    setCode('')
    setError('')
    setTouched(false)
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 250)
    const onKeyDown = (e) => e.key === 'Escape' && closeAccess()
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      clearTimeout(focusTimer)
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [isAccessOpen, closeAccess])

  const handleSubmit = async (e) => {
  e.preventDefault()
  setTouched(true)
  const clean = code.trim().toUpperCase()

  if (!/^[A-Z0-9]{4,6}$/.test(clean)) {
    setError('El código debe tener entre 4 y 6 caracteres (solo letras y números).')
    return
  }

  try {
    const { cliente, token } = await validarCodigoEnServidor(clean)
    login(cliente, token)
    closeAccess()
  } catch (e) {
    setError(e.message)
  }
}

  return (
    <div className={`access-modal ${isAccessOpen ? 'is-open' : ''}`} inert={!isAccessOpen}>
      <div className="access-modal__overlay" onClick={closeAccess} />

      <div
        className="access-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-label="Acceso de cliente"
      >
        <header className="access-modal__header">
          <h2 className="access-modal__title">Acceso de cliente</h2>
          <button
            type="button"
            className="access-modal__close"
            onClick={closeAccess}
            aria-label="Cerrar acceso de cliente"
          >
            <X />
          </button>
        </header>

        <div className="access-modal__body">
          <ShieldLock className="access-modal__icon" />
          <p className="access-modal__text">
            Ingresa el código que te asignó <strong>FILUMCOAT</strong>. No necesitas registrarte:
            con tu código puedes enviar solicitudes de pedido directamente.
          </p>

          <form className="access-form" onSubmit={handleSubmit} noValidate>
            <label htmlFor="client-code" className="access-label">
              Código de cliente
            </label>
            <input
              id="client-code"
              ref={inputRef}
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
            <Link to="/contact" onClick={closeAccess}>
              Contáctanos
            </Link>{' '}
            y te asignamos tu código.
          </p>
        </div>
      </div>
    </div>
  )
}