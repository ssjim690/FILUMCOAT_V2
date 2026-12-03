import { useCallback, useEffect, useState } from 'react'
import { obtenerToken } from '@/admin/auth/session'

const API_URL = 'http://localhost:3000/api/solicitudes/pendientes-count'

export function usePendingRequests({ intervaloMs = 30000 } = {}) {
  const [estado, setEstado] = useState({ pendientes: 0, sinLeer: 0, recientes: [] })

  const refrescar = useCallback(async () => {
    try {
      const respuesta = await fetch(API_URL, {
        headers: { Authorization: `Bearer ${obtenerToken()}` },
      })
      if (!respuesta.ok) return
      setEstado(await respuesta.json())
    } catch {
      // Sin conexión: se conserva el último estado y se reintenta en el próximo ciclo.
    }
  }, [])

  useEffect(() => {
    refrescar()
    const intervalo = setInterval(refrescar, intervaloMs)
    window.addEventListener('solicitudes:changed', refrescar)
    return () => {
      clearInterval(intervalo)
      window.removeEventListener('solicitudes:changed', refrescar)
    }
  }, [refrescar, intervaloMs])

  return { ...estado, refrescar }
}