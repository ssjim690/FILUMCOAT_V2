import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash3, X } from 'react-bootstrap-icons'
import { useCart } from '@/context/CartContext'
import { useClient } from '@/context/ClientContext'
import { formatQty } from '@/utils/formatQty'
import './CartDrawer.css'

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, clearCart } = useCart()
  const { isClient } = useClient()
  const navigate = useNavigate()

  // Escape cierra el panel y se bloquea el scroll de la página mientras está abierto
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (e) => e.key === 'Escape' && closeCart()
    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, closeCart])

  const goToCheckout = () => {
    closeCart()
    // Sin código de cliente no se puede enviar solicitud:
    // se envía a la página de acceso y luego regresa al checkout
    navigate(isClient ? '/checkout' : '/acceso', { state: { from: '/checkout' } })
  }

  const goToCatalog = () => {
    closeCart()
    navigate('/catalog')
  }

  return (
    <div className={`cart-drawer ${isOpen ? 'is-open' : ''}`} inert={!isOpen}>
      <div className="cart-drawer__overlay" onClick={closeCart} />

      <aside
        className="cart-drawer__panel"
        role="dialog"
        aria-modal="true"
        aria-label="Carrito de pedidos"
      >
        <header className="cart-drawer__header">
          <h2 className="cart-drawer__title">Carrito de pedidos</h2>
          <button
            type="button"
            className="cart-drawer__close"
            onClick={closeCart}
            aria-label="Cerrar carrito"
          >
            <X />
          </button>
        </header>

        <div className="cart-drawer__body">
          {items.length === 0 ? (
            <div className="cart-drawer__empty">
              <p>Tu carrito está vacío.</p>
              <button type="button" className="cart-btn cart-btn--outline" onClick={goToCatalog}>
                Ver catálogo
              </button>
            </div>
          ) : (
            items.map((item) => (
              <article className="cart-item" key={item.key}>
                <img src={item.image} alt={item.name} className="cart-item__img" />
                <div className="cart-item__info">
                  <h3 className="cart-item__name">{item.name}</h3>
                  <p className="cart-item__meta">
                    Código: {item.sku} · Presentación {item.presentation}
                  </p>
                  <p className="cart-item__qty">Cantidad: {formatQty(item.quantity)}</p>
                </div>
                <button
                  type="button"
                  className="cart-item__remove"
                  onClick={() => removeItem(item.key)}
                  aria-label={`Quitar ${item.name} del carrito`}
                >
                  <Trash3 />
                </button>
              </article>
            ))
          )}
        </div>

        <footer className="cart-drawer__footer">
          <button
            type="button"
            className="cart-btn cart-btn--primary"
            onClick={goToCheckout}
            disabled={items.length === 0}
          >
            {isClient ? 'Realizar pedido' : 'Ingresa con tu código para pedir'}
          </button>
          <button
            type="button"
            className="cart-btn cart-btn--outline"
            onClick={clearCart}
            disabled={items.length === 0}
          >
            Vaciar carrito
          </button>
        </footer>
      </aside>
    </div>
  )
}
