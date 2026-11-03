import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { Cart3, Whatsapp } from 'react-bootstrap-icons'
import { products } from '@/data/products'
import { useCart } from '@/context/CartContext'
import './ProductDetail.css'

export default function ProductDetail() {
  const { productId } = useParams()
  const product = products.find((p) => p.id === productId)

  const [activeImage, setActiveImage] = useState(product?.image)
  const [activePresentation, setActivePresentation] = useState(
    product?.presentations[0]
  )
  const [activePack, setActivePack] = useState(product?.wholesalePacks[0])
  const [customQty, setCustomQty] = useState('')
  const { addItem } = useCart()
  const [toast, setToast] = useState(null)

  if (!product) {
    return <Navigate to="/catalog" replace />
  }

  // La galería reutiliza la misma imagen hasta tener fotos reales por ángulo
  const gallery = [product.image, product.image, product.image]

  // ---- Disponibilidad según la presentación activa ----
  const currentStock =
    product.stockByPresentation?.[activePresentation] ?? product.stock
  const currentStockInDozens = (currentStock / 12).toFixed(1)

  // Solo se muestran empaques que alcance con el stock de esa presentación
  const availablePacks = product.wholesalePacks.filter(
    (pack) => pack.units <= currentStock
  )

  // Si el empaque activo ya no existe en la presentación, se usa el primero disponible
  const effectivePack =
    availablePacks.find((pack) => pack.units === activePack?.units) ??
    availablePacks[0] ??
    null

  const handlePresentationChange = (presentation) => {
    setActivePresentation(presentation)
    setCustomQty('')
  }

  const selectedQty = customQty !== '' ? Number(customQty) : effectivePack?.units
  const exceedsStock = selectedQty != null && selectedQty > currentStock

  const canAdd =
    selectedQty != null &&
    Number.isInteger(selectedQty) &&
    selectedQty >= product.minUnits &&
    !exceedsStock

  const showToast = (text) => {
    setToast(text)
    setTimeout(() => setToast(null), 2500)
  }

  const handleAddToCart = () => {
    if (!canAdd) return

    const result = addItem({
      productId: product.id,
      presentation: activePresentation,
      quantity: selectedQty,
    })

    if (result.ok) {
      showToast(`✓ ${product.name} (${activePresentation}) añadido al carrito`)
      setCustomQty('')
    } else if (result.reason === 'stock') {
      showToast(
        result.remaining > 0
          ? `⚠ Solo puedes agregar ${result.remaining} unidades más de esta presentación`
          : '⚠ Ya tienes en el carrito todo el stock de esta presentación'
      )
    }
  }
  const whatsappMessage = encodeURIComponent(
    `Hola, me interesa el producto ${product.name} (${product.sku})` +
      ` en presentación ${activePresentation}. ¿Me pueden dar más información?`
  )

  return (
    <main className="product-detail">
      <div className="container py-4">
        {/* Breadcrumb */}
        <nav className="detail-breadcrumb">
          <Link to="/catalog" className="detail-breadcrumb__link">
            Catálogo
          </Link>
          <span className="detail-breadcrumb__sep">›</span>
          <span>{product.category}</span>
          <span className="detail-breadcrumb__sep">›</span>
          <span className="detail-breadcrumb__current">{product.type}</span>
        </nav>

        <div className="row g-5">
          {/* Galería */}
          <div className="col-lg-6">
            <div className="detail-gallery">
              <img
                src={activeImage}
                alt={product.name}
                className="detail-gallery__main"
              />
              <div className="detail-gallery__thumbs">
                {gallery.map((src, index) => (
                  <button
                    key={index}
                    className={`detail-thumb ${
                      activeImage === src ? 'is-active' : ''
                    }`}
                    onClick={() => setActiveImage(src)}
                  >
                    <img src={src} alt={`${product.name} vista ${index + 1}`} />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Información */}
          <div className="col-lg-6">
            <div className="detail-info">
              <h1 className="detail-info__name">{product.name}</h1>

              <div className="detail-info__meta">
                <p>
                  <span className="detail-info__label">CATEGORÍA:</span>{' '}
                  {product.category}
                </p>
                <span className="detail-info__sku">{product.sku}</span>
              </div>

              <p className="detail-info__desc">{product.description}</p>

              {/* Presentaciones */}
              <div className="detail-block">
                <h2 className="detail-block__title">
                  PRESENTACIONES DISPONIBLES:
                </h2>
                <div className="detail-pills">
                  {product.presentations.map((presentation) => (
                    <button
                      key={presentation}
                      className={`detail-pill ${
                        activePresentation === presentation ? 'is-active' : ''
                      }`}
                      onClick={() => handlePresentationChange(presentation)}
                    >
                      {presentation}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cantidad por empaque (filtrada por stock de la presentación) */}
              <div className="detail-block">
                <h2 className="detail-block__title">
                  CANTIDAD (EMPAQUE MAYORISTA):
                </h2>
                <div className="detail-pills detail-pills--wrap">
                  {availablePacks.map((pack) => (
                    <button
                      key={pack.units}
                      className={`detail-pill ${
                        effectivePack?.units === pack.units && customQty === ''
                          ? 'is-active'
                          : ''
                      }`}
                      onClick={() => {
                        setActivePack(pack)
                        setCustomQty('')
                      }}
                    >
                      {pack.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cantidad personalizada */}
              <div className="detail-block">
                <h2 className="detail-block__title">
                  CANTIDAD PERSONALIZADA (OPCIONAL):
                </h2>
                <input
                  type="number"
                  min={product.minUnits}
                  className={`detail-qty-input ${exceedsStock ? 'is-invalid' : ''}`}
                  placeholder="Ej: 30"
                  value={customQty}
                  onChange={(e) => {
                    setCustomQty(e.target.value)
                    if (e.target.value !== '') setActivePack(null)
                  }}
                />
                <p
                  className={`detail-hint ${exceedsStock ? 'detail-hint--warning' : ''}`}
                >
                  {exceedsStock
                    ? `Supera el stock de la presentación ${activePresentation}: solo hay ${currentStock} unidades.`
                    : `Mínimo ${product.minUnits} unidades (1 docena). Disponible: ${currentStock} unidades.`}
                </p>
              </div>

              {/* Disponibilidad: cambia según la presentación activa */}
              <p className="detail-stock">
                Disponibilidad Actual ({activePresentation}):{' '}
                <span
                  className={`detail-stock__badge ${exceedsStock ? 'detail-stock__badge--warning' : ''}`}
                >
                  {currentStock} unidades ({currentStockInDozens} Doc.)
                </span>
              </p>

              {/* Botones */}
              <div className="detail-actions">
                <button
                  className="detail-actions__cart"
                  onClick={handleAddToCart}
                  disabled={!canAdd}
                >
                  <Cart3 className="me-2" />
                  Añadir al Carrito
                </button>
                <a
                  className="detail-actions__whatsapp"
                  href={`https://wa.me/+573000000000?text=${whatsappMessage}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Whatsapp className="me-2" />
                  Consultar Precio por WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

        {toast && <div className="cart-toast">{toast}</div>}
  
    </main>
  )
}