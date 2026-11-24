import { createContext, useCallback, useContext, useState } from 'react'

const STORAGE_KEY = 'filumcoat_client'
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

  // Estado del modal de acceso (se abre desde Navbar, Checkout, etc.)
  const [isAccessOpen, setIsAccessOpen] = useState(false)
  const openAccess = useCallback(() => setIsAccessOpen(true), [])
  const closeAccess = useCallback(() => setIsAccessOpen(false), [])

  // Lo llama ClientAccessModal después de que el backend valida el código.
  const login = useCallback((cliente) => {
    if (!cliente || typeof cliente !== 'object') return
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cliente))
    } catch {
    }
    setClient(cliente)
  }, [])

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignorar */
    }
    setClient(null)
  }, [])

  return (
    <ClientContext.Provider
      value={{
        client,
        clientCode: client ? String(client.id) : null,
        isClient: Boolean(client),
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