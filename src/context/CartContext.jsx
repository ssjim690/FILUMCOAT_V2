import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { products } from '@/data/products'

const STORAGE_KEY = 'filumcoat_cart'
const CartContext = createContext(null)

const getStock = (product, presentation) =>
  product.stockByPresentation?.[presentation] ?? product.stock

const lineKey = (productId, presentation) => `${productId}__${presentation}`

function loadStoredLines() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  // Cada línea: { productId, presentation, quantity }
  const [lines, setLines] = useState(loadStoredLines)
  const [isOpen, setIsOpen] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
      /* sin acceso a localStorage: el carrito vive solo en memoria */
    }
  }, [lines])

  // Se enriquece con los datos del catálogo (así nunca quedan fotos/nombres viejos)
  const items = useMemo(
    () =>
      lines.flatMap((line) => {
        const product = products.find((p) => p.id === line.productId)
        if (!product) return []
        return [
          {
            key: lineKey(line.productId, line.presentation),
            productId: product.id,
            sku: product.sku,
            name: product.name,
            image: product.image,
            presentation: line.presentation,
            quantity: line.quantity,
          },
        ]
      }),
    [lines],
  )

  const itemCount = items.length
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0)

  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => setIsOpen(false), [])

  const addItem = ({ productId, presentation, quantity }) => {
    const product = products.find((p) => p.id === productId)
    if (!product) return { ok: false, reason: 'not-found' }

    const stock = getStock(product, presentation)
    const existing = lines.find(
      (l) => l.productId === productId && l.presentation === presentation,
    )
    const alreadyInCart = existing?.quantity ?? 0

    if (alreadyInCart + quantity > stock) {
      return { ok: false, reason: 'stock', remaining: Math.max(stock - alreadyInCart, 0) }
    }

    setLines((prev) =>
      existing
        ? prev.map((l) =>
            l.productId === productId && l.presentation === presentation
              ? { ...l, quantity: l.quantity + quantity }
              : l,
          )
        : [...prev, { productId, presentation, quantity }],
    )
    return { ok: true }
  }

  const removeItem = useCallback((key) => {
    setLines((prev) => prev.filter((l) => lineKey(l.productId, l.presentation) !== key))
  }, [])

  const clearCart = useCallback(() => setLines([]), [])

  return (
    <CartContext.Provider
      value={{
        items,
        itemCount,
        totalUnits,
        isOpen,
        openCart,
        closeCart,
        addItem,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart debe usarse dentro de <CartProvider>')
  return context
}