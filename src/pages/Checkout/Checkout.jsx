import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle, Trash3, X } from 'react-bootstrap-icons'
import { useCart } from '@/context/CartContext'
import { useClient } from '@/context/ClientContext'
import { formatDozens, formatQty } from '@/utils/formatQty'
import { downloadOrderPdf } from '@/utils/orderPdf'
import './Checkout.css'

// TODO: poner el número real (en ProductDetail también es un placeholder)
const WHATSAPP_NUMBER = '5215500000000'
const REQUESTS_KEY = 'filumcoat_solicitudes'

export default function Checkout() {
  const navigate = useNavigate()
  const { items, itemCount, totalUnits, removeItem, clearCart, openCart } = useCart()
  const { clientCode, isClient, openAccess } = useClient()

  const [notes, setNotes] = useState('')
  const [sent, setSent] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)

  const backToCart = () => {
    openCart()
    navigate('/catalog')
  }

  const handleSend = () => {
    if (!isClient || items.length === 0) return

    const request = {
      clientCode,
      notes: notes.trim(),
      createdAt: new Date().toISOString(),
      items: items.map(({ productId, sku, presentation, quantity }) => ({
        productId,
        sku,
        presentation,
        quantity,
      })),
    }

    // TODO: reemplazar por el POST al CRUD de solicitudes del panel.
    // Mientras tanto se guarda en localStorage para poder probar el flujo.
    try {
      const previous = JSON.parse(localStorage.getItem(REQUESTS_KEY) ?? '[]')
      localStorage.setItem(REQUESTS_KEY, JSON.stringify([...previous, request]))
    } catch {
      /* ignorar */
    }

    clearCart()
    setSent(true)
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
    const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join('\n'))}`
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
        <p>Tu solicitud de pedido quedó registrada. Pronto nos pondremos en contacto contigo.</p>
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
                <button
                  type="button"
                  className="cart-btn cart-btn--primary"
                  onClick={handleSend}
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
    </main>
  )
}