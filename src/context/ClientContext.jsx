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

  // La página de Acceso llamará a esto cuando el código sea válido
  // TODO: validar el código contra el backend/API cuando exista
  const saveClientCode = useCallback((code) => {
    const clean = code.trim()
    try {
      localStorage.setItem(STORAGE_KEY, clean)
    } catch {
      /* ignorar */
    }
    setClientCode(clean)
  }, [])

  const clearClientCode = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* ignorar */
    }
    setClientCode(null)
  }, [])

  return (
    <ClientContext.Provider
      value={{ clientCode, isClient: Boolean(clientCode), saveClientCode, clearClientCode }}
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