// Catálogo leído desde la API (reemplaza a '@/data/products').
// Una sola carga compartida por Catalog, ProductDetail y el carrito.

import { useEffect, useSyncExternalStore } from 'react'

export const FILTER_ALL = 'all'
export const MIN_UNITS = 12

// El catálogo vende por empaques mayoristas fijos (la BD no los guarda).
export const wholesalePacks = [
  { label: '12 ud. (1 Doc.)', units: 12 },
  { label: '24 ud. (2 Doc.)', units: 24 },
  { label: '36 ud. (3 Doc.)', units: 36 },
  { label: '48 ud. (4 Doc.)', units: 48 },
  { label: '60 ud. (5 Doc.)', units: 60 },
]

const API_ORIGIN = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export const PLACEHOLDER_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">
       <rect width="600" height="600" fill="#eef6fa"/>
       <text x="300" y="310" font-family="sans-serif" font-size="28" fill="#678392" text-anchor="middle">Sin imagen</text>
     </svg>`,
  )

// Imágenes del proyecto: Vite las empaqueta desde src/assets/img/product.
// La BD solo guarda el nombre del archivo (imagen_producto.imap_ruta_imagen),
// por ejemplo 'locero-2.jpg' o 'productos/locero-2.jpg'; se busca por nombre.
const assetImages = import.meta.glob('/src/assets/img/product/*.{jpg,jpeg,png,webp,avif,svg}', {
  eager: true,
  import: 'default',
})

const assetByName = new Map(
  Object.entries(assetImages).map(([path, url]) => [path.split('/').pop().toLowerCase(), url]),
)

function imageUrl(ruta) {
  if (!ruta) return PLACEHOLDER_IMAGE
  if (/^(https?:|data:)/i.test(ruta)) return ruta

  const fileName = String(ruta).split('/').pop().toLowerCase()
  const local = assetByName.get(fileName)
  if (local) return local

  // Si no está en assets, se intenta en el servidor (carpeta uploads del backend).
  return `${API_ORIGIN}/uploads/${String(ruta).replace(/^\/+/, '')}`
}

function shorten(text, max = 85) {
  const clean = String(text ?? '').trim()
  return clean.length > max ? `${clean.slice(0, max).trimEnd()}...` : clean
}

function normalize(raw) {
  const variants = raw.variantes.map((v) => ({
    referencia: v.referencia,
    presentation: v.modelo,
    detail: v.detalle,
    stock: Number(v.stock) || 0,
    images: (v.imagenes ?? []).map(imageUrl),
  }))

  return {
    id: String(raw.id),
    name: raw.nombre,
    description: raw.detalle,
    shortDescription: shorten(raw.detalle),
    category: raw.categoria,
    type: raw.tipo,
    image: variants.find((v) => v.images.length)?.images[0] ?? PLACEHOLDER_IMAGE,
    variants,
    wholesalePacks,
    minUnits: MIN_UNITS,
  }
}

// ---- Estado compartido (sin necesidad de un Provider nuevo) ----
let state = { products: [], loading: true, error: '' }
let inflight = null
const listeners = new Set()

function setState(patch) {
  state = { ...state, ...patch }
  listeners.forEach((listener) => listener())
}

export function loadCatalog() {
  if (inflight) return inflight
  setState({ loading: true, error: '' })

  inflight = fetch(`${API_ORIGIN}/api/catalogo`)
    .then(async (response) => {
      if (!response.ok) throw new Error('HTTP ' + response.status)
      const data = await response.json()
      setState({ products: data.map(normalize), loading: false })
    })
    .catch(() => {
      setState({ loading: false, error: 'No fue posible cargar el catálogo.' })
    })
    .finally(() => {
      inflight = null
    })

  return inflight
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
const getSnapshot = () => state

// refresh: vuelve a pedir los datos al montar (stock al día).
export function useCatalog({ refresh = false } = {}) {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot)

  useEffect(() => {
    if (refresh || snapshot.products.length === 0) loadCatalog()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh])

  return {
    products: snapshot.products,
    // "cargando" solo si todavía no hay nada que mostrar
    loading: snapshot.loading && snapshot.products.length === 0,
    error: snapshot.error,
  }
}