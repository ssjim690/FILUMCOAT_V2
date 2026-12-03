import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useCatalog } from '@/data/catalogApi'

// v2: las líneas ahora guardan la referencia real de la variante.
const STORAGE_KEY = 'filumcoat_cart_v2'
const CartContext = createContext(null)

function loadStoredLines() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed)
      ? parsed.filter((l) => l && typeof l.referencia === 'string' && l.quantity > 0)
      : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  // Cada línea: { referencia, quantity }  (referencia = varp_referencia, única)
  const [lines, setLines] = useState(loadStoredLines)
  const [isOpen, setIsOpen] = useState(false)
  const { products } = useCatalog()

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines))
    } catch {
      /* sin acceso a localStorage: el carrito vive solo en memoria */
    }
  }, [lines])

  // referencia -> { product, variant }
  const variantIndex = useMemo(() => {
    const index = new Map()
    products.forEach((product) =>
      product.variants.forEach((variant) => index.set(variant.referencia, { product, variant })),
    )
    return index
  }, [products])

  // Si una variante ya no existe en el catálogo (inactiva, borrada), se quita del carrito.
  useEffect(() => {
    if (variantIndex.size === 0) return
    setLines((prev) => {
      const next = prev.filter((l) => variantIndex.has(l.referencia))
      return next.length === prev.length ? prev : next
    })
  }, [variantIndex])

  // Se enriquece con los datos del catálogo (así nunca quedan fotos/nombres viejos)
  const items = useMemo(
    () =>
      lines.flatMap((line) => {
        const found = variantIndex.get(line.referencia)
        if (!found) return []
        const { product, variant } = found
        return [
          {
            key: line.referencia,
            productId: product.id,
            sku: variant.referencia,
            name: product.name,
            image: variant.images[0] ?? product.image,
            presentation: variant.presentation,
            quantity: line.quantity,
          },
        ]
      }),
    [lines, variantIndex],
  )

  const itemCount = items.length
  const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0)

  const openCart = useCallback(() => setIsOpen(true), [])
  const closeCart = useCallback(() => setIsOpen(false), [])

  const addItem = ({ referencia, quantity }) => {
    const found = variantIndex.get(referencia)
    if (!found) return { ok: false, reason: 'not-found' }

    const stock = found.variant.stock
    const existing = lines.find((l) => l.referencia === referencia)
    const alreadyInCart = existing?.quantity ?? 0

    if (alreadyInCart + quantity > stock) {
      return { ok: false, reason: 'stock', remaining: Math.max(stock - alreadyInCart, 0) }
    }

    setLines((prev) =>
      existing
        ? prev.map((l) => (l.referencia === referencia ? { ...l, quantity: l.quantity + quantity } : l))
        : [...prev, { referencia, quantity }],
    )
    return { ok: true }
  }

  const removeItem = useCallback((key) => {
    setLines((prev) => prev.filter((l) => l.referencia !== key))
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