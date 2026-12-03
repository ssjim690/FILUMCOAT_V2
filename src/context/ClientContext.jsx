import { createContext, useCallback, useContext, useState } from 'react'

const STORAGE_KEY = 'filumcoat_client'
const TOKEN_KEY = 'filumcoat_client_token'
const ClientContext = createContext(null)

export function ClientProvider({ children }) {
  // Ahora guardamos el objeto cliente que responde el backend: { id, nombre, correo, tipo }
  const [client, setClient] = useState(() => {
    try {
      const guardado = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
      return guardado && typeof guardado === 'object' ? guardado : null
    } catch {
      return null
    }
  })

  // JWT del cliente emitido por POST /api/accesses/validar. Lo usa el Checkout
  const [clientToken, setClientToken] = useState(() => {
    try {
      return localStorage.getItem(TOKEN_KEY) || null
    } catch {
      return null
    }
  })

  // Estado del modal de acceso (se abre desde Navbar, Checkout, etc.)
  const [isAccessOpen, setIsAccessOpen] = useState(false)
  const openAccess = useCallback(() => setIsAccessOpen(true), [])
  const closeAccess = useCallback(() => setIsAccessOpen(false), [])

  // Lo llama ClientAccessModal después de que el backend valida el código.
  const login = useCallback((cliente, token = null) => {
    if (!cliente || typeof cliente !== 'object') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cliente))
      if (token) localStorage.setItem(TOKEN_KEY, token)
    } catch {
    }
    setClient(cliente)
    if (token) setClientToken(token)
  }, [])

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
      localStorage.removeItem(TOKEN_KEY)
    } catch {
      /* ignorar */
    }
    setClient(null)
    setClientToken(null)
  }, [])

  return (
    <ClientContext.Provider
      value={{
        client,
        clientCode: client ? String(client.id) : null,
        clientToken,
        isClient: Boolean(client) && Boolean(clientToken),
        login,
        logout,
        isAccessOpen,
        openAccess,
        closeAccess,
      }}
    >
      {children}
    </ClientContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useClient() {
  const context = useContext(ClientContext)
  if (!context) throw new Error('useClient debe usarse dentro de <ClientProvider>')
  return context
}