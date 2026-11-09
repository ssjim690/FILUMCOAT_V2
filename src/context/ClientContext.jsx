import { createContext, useCallback, useContext, useState } from 'react'

const STORAGE_KEY = 'filumcoat_client_code'
const ClientContext = createContext(null)

export function ClientProvider({ children }) {
  const [clientCode, setClientCode] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEY)
    } catch {
      return null
    }
  })

  // Estado del modal de acceso (se abre desde Navbar, Checkout, etc.)
  const [isAccessOpen, setIsAccessOpen] = useState(false)
  const openAccess = useCallback(() => setIsAccessOpen(true), [])
  const closeAccess = useCallback(() => setIsAccessOpen(false), [])

  // Lo llama el modal (ClientAccessModal) después de validar el código.
  // NOTA: la validación contra los códigos del dueño vive en @/data/clientCodes.
  // Cuando exista el backend, la validación deberá hacerse ahí (POST /api/access)
  // y este método solo guardaría el código/token que responda el servidor.
  const login = useCallback((code) => {
    const clean = code.trim().toUpperCase()
    try {
      localStorage.setItem(STORAGE_KEY, clean)
    } catch {
      /* ignorar */
    }
    setClientCode(clean)
  }, [])

  const logout = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignorar */
    }
    setClientCode(null)
  }, [])

  return (
    <ClientContext.Provider
      value={{
        clientCode,
        isClient: Boolean(clientCode),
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
