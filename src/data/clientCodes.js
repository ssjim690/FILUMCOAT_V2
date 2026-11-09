// Códigos de cliente válidos.
// TODO (cuando exista el panel administrador): reemplazar todo este archivo por un
// fetch a la API (GET /api/client-codes o similar) generada por el CRUD del dueño.
// Mientras tanto se guardan en localStorage para poder probar el flujo completo.

const STORAGE_KEY = 'filumcoat_client_codes'

// Códigos de prueba — en producción los crea el dueño desde el panel administrador.
const seedCodes = ['DEMO26', 'ABC123']

export function getValidCodes() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (Array.isArray(stored)) return stored
  } catch {
    /* ignorar */
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedCodes))
  } catch {
    /* sin acceso a localStorage */
  }
  return seedCodes
}

// Agregar/quitar códigos manualmente mientras no existe el CRUD.
// (El panel administrador hará esto contra la base de datos.)
export function addClientCode(code) {
  const clean = code.trim().toUpperCase()
  if (!/^[A-Z0-9]{4,6}$/.test(clean)) return { ok: false, reason: 'formato' }
  const codes = getValidCodes()
  if (codes.includes(clean)) return { ok: false, reason: 'duplicado' }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...codes, clean]))
  } catch {
    /* ignorar */
  }
  return { ok: true }
}

export function removeClientCode(code) {
  const codes = getValidCodes().filter((c) => c !== code.toUpperCase())
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(codes))
  } catch {
    /* ignorar */
  }
}

export function isValidClientCode(code) {
  const clean = code.trim().toUpperCase()
  if (!/^[A-Z0-9]{4,6}$/.test(clean)) return false
  return getValidCodes().includes(clean)
}
