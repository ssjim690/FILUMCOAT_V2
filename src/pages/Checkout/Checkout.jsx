import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle, Trash3, X } from 'react-bootstrap-icons'
import { useCart } from '@/context/CartContext'
import { useClient } from '@/context/ClientContext'
import { formatDozens, formatQty } from '@/utils/formatQty'
import { downloadOrderPdf } from '@/utils/orderPdf'
import './Checkout.css'

export default function Checkout() {
  const navigate = useNavigate()
  const { items, itemCount, totalUnits, removeItem, clearCart, openCart } = useCart()
  const { clientCode, clientToken, isClient, openAccess } = useClient()

  const [notes, setNotes] = useState('')
  const [sent, setSent] = useState(false)
  const [requestId, setRequestId] = useState(null)
  const [pdfLoading, setPdfLoading] = useState(false)
  // Modal de confirmación antes de enviar la solicitud.
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')

  const backToCart = () => {
    openCart()
    navigate('/catalog')
  }

  // Se ejecuta solo cuando el cliente confirma en el modal.
  const handleConfirmSend = async () => {
    if (!isClient || items.length === 0) return
    setSending(true)
    setSendError('')
    try {
      const respuesta = await fetch('http://localhost:3000/api/solicitudes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${clientToken}`,
        },
        body: JSON.stringify({
          notas: notes.trim() || null,
          items: items.map(({ sku, presentation, quantity }) => ({
            referencia: sku,
            presentacion: presentation,
            cantidad: quantity,
          })),
        }),
      })
      const datos = await respuesta.json().catch(() => ({}))
      if (!respuesta.ok) {
        throw new Error(datos.mensaje || 'No fue posible enviar la solicitud.')
      }
      clearCart()
      setRequestId(datos.id)
      setConfirmOpen(false)
      setSent(true)
    } catch (error) {
      setConfirmOpen(false)
      setSendError(error.message || 'No fue posible enviar la solicitud.')
    } finally {
      setSending(false)
    }
  }

  const handleWhatsapp = () => {
    const lines = [
      'Hola, quiero solicitar una cotización para este pedido:',
      '',
      ...items.map(
        (i) => `• ${i.name} (${i.sku}) - Presentación ${i.presentation}: ${i.quantity} unidades`,
      ),
      '',
      `Total: ${totalUnits} unidades (${formatDozens(totalUnits)} docenas)`,
      ...(notes.trim() ? ['', `Notas: ${notes.trim()}`] : []),
    ]
    const url = `https://wa.me/${573000000000}?text=${encodeURIComponent(lines.join('\n'))}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  const handlePdf = async () => {
    setPdfLoading(true)
    try {
      await downloadOrderPdf({ items, notes, clientCode, totalUnits })
    } finally {
      setPdfLoading(false)
    }
  }

  let content
  if (sent) {
    content = (
      <div className="checkout-state">
        <CheckCircle className="checkout-state__icon" />
        <h2>¡Solicitud enviada!</h2>
        <p>
          Tu solicitud de pedido {requestId ? <strong>#{requestId}</strong> : ''} quedó registrada.
          Te llegará un correo cuando sea aceptada o rechazada.
        </p>
        <button type="button" className="cart-btn cart-btn--primary" onClick={() => navigate('/catalog')}>
          Volver al catálogo
        </button>
      </div>
    )
  } else if (items.length === 0) {
    content = (
      <div className="checkout-state">
        <h2>Tu carrito está vacío</h2>
        <p>Agrega productos desde el catálogo para armar tu pedido.</p>
        <button type="button" className="cart-btn cart-btn--primary" onClick={() => navigate('/catalog')}>
          Ver catálogo
        </button>
      </div>
    )
  } else {
    content = (
      <div className="row g-4">
        <section className="col-lg-8">
          <h2 className="checkout-section-title">Productos seleccionados</h2>
          <div className="checkout-list">
            {items.map((item) => (
              <article className="checkout-card checkout-item" key={item.key}>
                <img src={item.image} alt={item.name} className="checkout-item__img" />
                <div className="checkout-item__info">
                  <h3 className="checkout-item__name">{item.name}</h3>
                  <p className="checkout-item__meta">
                    Código: {item.sku} · Presentación {item.presentation}
                  </p>
                  <p className="checkout-item__qty">Cantidad: {formatQty(item.quantity)}</p>
                </div>
                <button
                  type="button"
                  className="checkout-item__remove"
                  onClick={() => removeItem(item.key)}
                  aria-label={`Quitar ${item.name} del pedido`}
                >
                  <Trash3 />
                </button>
              </article>
            ))}
          </div>
        </section>

        <aside className="col-lg-4">
          <div className="checkout-sticky">
            <div className="checkout-card">
              <label htmlFor="checkout-notes" className="checkout-label">
                Notas adicionales
              </label>
              <textarea
                id="checkout-notes"
                className="checkout-notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <p className="checkout-hint">Ej: horario de entrega, instrucciones especiales, etc.</p>
            </div>

            <h2 className="checkout-section-title checkout-section-title--spaced">Resumen de pedido</h2>
            <div className="checkout-card">
              <div className="checkout-summary__row">
                <span>Total de productos:</span>
                <strong>{itemCount}</strong>
              </div>
              <div className="checkout-summary__row">
                <span>Unidades totales:</span>
                <strong>{totalUnits}</strong>
              </div>
              <div className="checkout-summary__row">
                <span>Docenas totales:</span>
                <strong>{formatDozens(totalUnits)}</strong>
              </div>

              <div className="checkout-actions">
                {sendError && (
                  <p className="checkout-hint checkout-hint--warning" role="alert">
                    {sendError}
                  </p>
                )}
                <button
                  type="button"
                  className="cart-btn cart-btn--primary"
                  onClick={() => setConfirmOpen(true)}
                  disabled={!isClient}
                >
                  Enviar solicitud
                </button>
                {!isClient && (
                  <p className="checkout-hint checkout-hint--warning">
                    Para enviar la solicitud debes{' '}
                    <a className="checkout-link" onClick={openAccess}>
                      ingresar con tu código de cliente
                    </a>
                    . Si eres cliente nuevo, solicita la cotización por WhatsApp y te asignamos uno.
                  </p>
                )}
                <button type="button" className="cart-btn cart-btn--outline" onClick={handleWhatsapp}>
                  Solicitar cotización por WhatsApp
                </button>
                <button
                  type="button"
                  className="cart-btn cart-btn--outline"
                  onClick={handlePdf}
                  disabled={pdfLoading}
                >
                  {pdfLoading ? 'Generando PDF...' : 'Descargar PDF'}
                </button>
                <hr className="checkout-divider" />
                <button type="button" className="cart-btn cart-btn--outline" onClick={clearCart}>
                  Vaciar carrito
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>
    )
  }

  return (
    <main className="checkout-page">
      <header className="checkout-header">
        <h1>Finalizar pedido</h1>
        <Link to="/catalog" className="checkout-header__close" aria-label="Cerrar y volver al catálogo">
          <X />
        </Link>
      </header>

      <nav className="checkout-breadcrumb" aria-label="Ruta de navegación">
        <Link to="/catalog">Catálogo</Link>
        <span>›</span>
        <button type="button" onClick={backToCart}>
          Carrito
        </button>
        <span>›</span>
        <span className="checkout-breadcrumb__current">Finalizar Pedido</span>
      </nav>

      <div className="container py-4">{content}</div>

      {/* Modal de confirmación: ¿enviar la solicitud? */}
      {confirmOpen && (
        <div className="confirm-modal is-open" role="dialog" aria-modal="true" aria-label="Confirmar envío de solicitud">
          <div className="confirm-modal__overlay" onClick={() => !sending && setConfirmOpen(false)} />
          <div className="confirm-modal__dialog">
            <h2 className="confirm-modal__title">¿Enviar solicitud de pedido?</h2>
            <p className="confirm-modal__text">
              Estás a punto de enviar una solicitud con <strong>{itemCount} producto(s)</strong> y{' '}
              <strong>{totalUnits} unidades</strong>. Una vez enviada, no podrás modificarla y el
              dueño la revisará para confirmarte precios.
            </p>
            <div className="confirm-modal__actions">
              <button
                type="button"
                className="cart-btn cart-btn--outline"
                onClick={() => setConfirmOpen(false)}
                disabled={sending}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="cart-btn cart-btn--primary"
                onClick={handleConfirmSend}
                disabled={sending}
              >
                {sending ? 'Enviando...' : 'Sí, enviar solicitud'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}