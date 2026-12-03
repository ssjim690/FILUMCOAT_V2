import { useCallback, useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import { ArrowClockwise, ExclamationTriangle, Eye, Inbox, Search, X } from 'react-bootstrap-icons'
import { obtenerToken } from '@/admin/auth/session'
import './Requests.css'

const API_URL = 'http://localhost:3000/api/solicitudes'
const POR_PAGINA = 10
const POLLING_MS = 30000
const COLOR_PRINCIPAL = '#00364A'

// En BD el estado es "Aprobado"; en pantalla se muestra como "Aceptada".
const ESTADOS = {
  Pendiente: { label: 'Pendiente', clase: 'pendiente' },
  Aprobado: { label: 'Aceptada', clase: 'aceptada' },
  Rechazado: { label: 'Rechazada', clase: 'rechazada' },
  Cancelado: { label: 'Cancelada', clase: 'cancelada' },
}

const TABS = [
  { valor: 'Todos', label: 'Todas' },
  { valor: 'Pendiente', label: 'Pendientes' },
  { valor: 'Aprobado', label: 'Aceptadas' },
  { valor: 'Rechazado', label: 'Rechazadas' },
  { valor: 'Cancelado', label: 'Canceladas' },
]

const formatoMoneda = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})
const dinero = (v) => formatoMoneda.format(Number(v || 0))
const fecha = (v) =>
  v ? new Date(v).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—'

const toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 4000,
  timerProgressBar: true,
})

// Avisa a la campanita (useSolicitudesPendientes) que algo cambió.
const avisarCambio = () => window.dispatchEvent(new Event('solicitudes:changed'))

async function api(ruta = '', opciones = {}) {
  const respuesta = await fetch(`${API_URL}${ruta}`, {
    ...opciones,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${obtenerToken()}`,
      ...opciones.headers,
    },
  })
  const datos = await respuesta.json().catch(() => ({}))
  if (!respuesta.ok) throw new Error(datos.mensaje || 'Ocurrió un error inesperado.')
  return datos
}

function Estado({ valor }) {
  const e = ESTADOS[valor] || { label: valor, clase: 'cancelada' }
  return <span className={`sol-badge sol-badge--${e.clase}`}>{e.label}</span>
}

/* ============================================================
   Modal de detalle: ver + aceptar (con precios) + rechazar
   ============================================================ */
function DetalleSolicitud({ id, onClose, onChanged }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [items, setItems] = useState([])
  const [descuento, setDescuento] = useState('0')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    let activo = true
    ;(async () => {
      try {
        const d = await api(`/${id}`)
        if (!activo) return
        setData(d)
        setItems(
          d.items.map((i) => ({
            dets_id: i.dets_id_detalle_solicitud,
            producto: i.pro_nombre,
            referencia: i.varp_referencia,
            modelo: i.varp_modelo,
            stock: Number(i.varp_stock_disponible),
            cantidad: String(i.dets_cantidad),
            // Precio sugerido = precio de venta de la variante; el dueño lo puede cambiar.
            // Si ya fue atendida, se muestra el precio final guardado.
            precio:
              d.solp_estado === 'Pendiente'
                ? Number(i.varp_precio_venta) > 0
                  ? String(Number(i.varp_precio_venta))
                  : ''
                : String(Number(i.dets_precio_final)),
          })),
        )
        setDescuento(String(d.solp_descuento ?? 0))

        // Al abrir una pendiente sin leer, se marca como leída (baja el punto de la campanita).
        if (d.solp_estado === 'Pendiente' && !d.solp_notificacion_leida) {
          api(`/${id}/marcar-leida`, { method: 'POST' })
            .then(() => {
              onChanged()
              avisarCambio()
            })
            .catch(() => {})
        }
      } catch (e) {
        if (activo) setError(e.message)
      }
    })()
    return () => {
      activo = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !enviando && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose, enviando])

  const esPendiente = data?.solp_estado === 'Pendiente'
  const pct = Number(descuento) || 0
  const subtotal = items.reduce((a, i) => a + (Number(i.cantidad) || 0) * (Number(i.precio) || 0), 0)
  const total = subtotal - (subtotal * pct) / 100
  const conFaltante = items.filter((i) => Number(i.cantidad) > i.stock)

  const cambiarItem = (idx, campo, valor) =>
    setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, [campo]: valor } : it)))

  const validar = () => {
    for (const i of items) {
      const cant = Number(i.cantidad)
      if (!Number.isInteger(cant) || cant <= 0) return `La cantidad de ${i.producto} debe ser un entero mayor que 0.`
      if (!(Number(i.precio) > 0)) return `Define el precio de ${i.producto} (${i.referencia}).`
    }
    if (!Number.isInteger(pct) || pct < 0 || pct > 100) return 'El descuento debe ser un entero entre 0 y 100.'
    if (conFaltante.length > 0) return 'Hay productos con cantidad mayor al stock disponible. Ajusta la cantidad.'
    return ''
  }

  const aceptar = async () => {
    const problema = validar()
    if (problema) {
      Swal.fire({ icon: 'warning', title: 'Revisa los datos', text: problema, confirmButtonColor: COLOR_PRINCIPAL })
      return
    }

    const { isConfirmed } = await Swal.fire({
      icon: 'question',
      title: `¿Aceptar la solicitud #${id}?`,
      html: `Se creará el pedido por <b>${dinero(total)}</b>, se descontará el stock disponible y se enviará un correo al cliente.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, aceptar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: COLOR_PRINCIPAL,
    })
    if (!isConfirmed) return

    setEnviando(true)
    try {
      const r = await api(`/${id}/aceptar`, {
        method: 'POST',
        body: JSON.stringify({
          descuento: pct,
          items: items.map((i) => ({
            dets_id: i.dets_id,
            cantidad: Number(i.cantidad),
            precio: Number(i.precio),
          })),
        }),
      })
      toast.fire({ icon: 'success', title: r.mensaje })
      onChanged()
      avisarCambio()
      onClose()
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'No se pudo aceptar', text: e.message, confirmButtonColor: COLOR_PRINCIPAL })
    } finally {
      setEnviando(false)
    }
  }

  const rechazar = async () => {
    const { isConfirmed, value } = await Swal.fire({
      title: `Rechazar solicitud #${id}`,
      input: 'textarea',
      inputLabel: 'Motivo (opcional, se envía al cliente por correo)',
      inputPlaceholder: 'Ej: por ahora no tenemos disponibilidad de estos productos',
      inputAttributes: { maxlength: '250' },
      showCancelButton: true,
      confirmButtonText: 'Rechazar solicitud',
      cancelButtonText: 'Volver',
      confirmButtonColor: '#c0392b',
    })
    if (!isConfirmed) return

    setEnviando(true)
    try {
      const r = await api(`/${id}/rechazar`, {
        method: 'POST',
        body: JSON.stringify({ motivo: value?.trim() || null }),
      })
      toast.fire({ icon: 'success', title: r.mensaje })
      onChanged()
      avisarCambio()
      onClose()
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'No se pudo rechazar', text: e.message, confirmButtonColor: COLOR_PRINCIPAL })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="sol-modal" role="dialog" aria-modal="true" aria-label={`Solicitud ${id}`}>
      <div className="sol-modal__overlay" onClick={() => !enviando && onClose()} />
      <div className="sol-modal__dialog">
        <header className="sol-modal__header">
          <div>
            <h2 className="sol-modal__title">Solicitud #{id}</h2>
            {data && <Estado valor={data.solp_estado} />}
          </div>
          <button type="button" className="sol-icon-btn" onClick={onClose} disabled={enviando} aria-label="Cerrar">
            <X size={22} />
          </button>
        </header>

        <div className="sol-modal__body">
          {error && <p className="sol-alert sol-alert--error">{error}</p>}
          {!data && !error && <p className="sol-muted">Cargando solicitud...</p>}

          {data && (
            <>
              <section className="sol-info">
                <div>
                  <span className="sol-info__label">Cliente</span>
                  <strong>{data.cli_nombre}</strong>
                  <span className="sol-muted">{data.cli_tipo}</span>
                </div>
                <div>
                  <span className="sol-info__label">Contacto</span>
                  <span>{data.cli_correo}</span>
                  <span className="sol-muted">{data.cli_telefono || 'Sin teléfono'}</span>
                </div>
                <div>
                  <span className="sol-info__label">Enviada</span>
                  <span>{fecha(data.solp_fecha_registro)}</span>
                  <span className="sol-muted">{data.cli_ciudad || ''}</span>
                </div>
              </section>

              <section>
                <h3 className="sol-section-title">Notas del cliente</h3>
                <p className={data.solp_notas ? 'sol-notes' : 'sol-muted'}>
                  {data.solp_notas || 'El cliente no dejó notas.'}
                </p>
              </section>

              <section>
                <h3 className="sol-section-title">Productos solicitados</h3>
                {esPendiente && (
                  <p className="sol-muted sol-hint">
                    Los productos no tienen precio en el catálogo: define el precio de cada uno antes de aceptar.
                  </p>
                )}
                <div className="sol-table-wrap">
                  <table className="sol-table sol-table--items">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th className="text-end">Stock disp.</th>
                        <th className="text-end">Cantidad</th>
                        <th className="text-end">Precio unit.</th>
                        <th className="text-end">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((i, idx) => {
                        const falta = Number(i.cantidad) > i.stock
                        return (
                          <tr key={i.dets_id} className={esPendiente && falta ? 'sol-row--alerta' : ''}>
                            <td>
                              <strong>{i.producto}</strong>
                              <span className="sol-muted d-block">
                                {i.referencia}
                                {i.modelo ? ` · ${i.modelo}` : ''}
                              </span>
                            </td>
                            <td className="text-end">
                              {i.stock}
                              {esPendiente && falta && (
                                <ExclamationTriangle className="sol-warn-icon" title="Cantidad mayor al stock" />
                              )}
                            </td>
                            <td className="text-end">
                              {esPendiente ? (
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  className="sol-input sol-input--num"
                                  value={i.cantidad}
                                  onChange={(e) => cambiarItem(idx, 'cantidad', e.target.value)}
                                  aria-label={`Cantidad de ${i.producto}`}
                                />
                              ) : (
                                i.cantidad
                              )}
                            </td>
                            <td className="text-end">
                              {esPendiente ? (
                                <input
                                  type="number"
                                  min="0"
                                  step="50"
                                  className="sol-input sol-input--price"
                                  value={i.precio}
                                  placeholder="0"
                                  onChange={(e) => cambiarItem(idx, 'precio', e.target.value)}
                                  aria-label={`Precio de ${i.producto}`}
                                />
                              ) : (
                                dinero(i.precio)
                              )}
                            </td>
                            <td className="text-end">
                              {dinero((Number(i.cantidad) || 0) * (Number(i.precio) || 0))}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="sol-totals">
                <div className="sol-totals__row">
                  <span>Subtotal</span>
                  <strong>{dinero(esPendiente ? subtotal : data.solp_subtotal)}</strong>
                </div>
                <div className="sol-totals__row">
                  <span>Descuento (%)</span>
                  {esPendiente ? (
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      className="sol-input sol-input--num"
                      value={descuento}
                      onChange={(e) => setDescuento(e.target.value)}
                      aria-label="Descuento en porcentaje"
                    />
                  ) : (
                    <strong>{Number(data.solp_descuento || 0)}%</strong>
                  )}
                </div>
                <div className="sol-totals__row sol-totals__row--total">
                  <span>Total</span>
                  <strong>{dinero(esPendiente ? total : data.solp_total)}</strong>
                </div>
              </section>

              {data.solp_estado === 'Rechazado' && (
                <p className="sol-alert sol-alert--error">
                  <strong>Motivo del rechazo:</strong> {data.solp_motivo_rechazo || 'No se indicó un motivo.'}
                </p>
              )}

              {!esPendiente && (
                <p className="sol-muted">
                  Atendida por <strong>{data.atendida_por || '—'}</strong> el {fecha(data.solp_fecha_respuesta)}.
                </p>
              )}
            </>
          )}
        </div>

        {esPendiente && (
          <footer className="sol-modal__footer">
            <button type="button" className="sol-btn sol-btn--danger" onClick={rechazar} disabled={enviando}>
              Rechazar
            </button>
            <button type="button" className="sol-btn sol-btn--primary" onClick={aceptar} disabled={enviando}>
              {enviando ? 'Procesando...' : 'Aceptar solicitud'}
            </button>
          </footer>
        )}
      </div>
    </div>
  )
}

/* ============================================================
   Página: listado de solicitudes
   ============================================================ */
export default function Requests() {
  const [solicitudes, setSolicitudes] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('Todos')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [seleccionada, setSeleccionada] = useState(null)

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true)
    try {
      setSolicitudes(await api())
      setError('')
    } catch (e) {
      if (!silencioso) setError(e.message)
    } finally {
      if (!silencioso) setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
    // Sin websockets: la lista se refresca sola cada 30 s y cuando la campanita avisa un cambio.
    const intervalo = setInterval(() => cargar(true), POLLING_MS)
    const alCambiar = () => cargar(true)
    window.addEventListener('solicitudes:changed', alCambiar)
    return () => {
      clearInterval(intervalo)
      window.removeEventListener('solicitudes:changed', alCambiar)
    }
  }, [cargar])

  const conteos = useMemo(() => {
    const c = { Todos: solicitudes.length }
    for (const s of solicitudes) c[s.solp_estado] = (c[s.solp_estado] || 0) + 1
    return c
  }, [solicitudes])

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return solicitudes.filter((s) => {
      if (tab !== 'Todos' && s.solp_estado !== tab) return false
      if (!q) return true
      return (
        String(s.solp_id_solicitud).includes(q) ||
        s.cli_nombre?.toLowerCase().includes(q) ||
        s.cli_correo?.toLowerCase().includes(q)
      )
    })
  }, [solicitudes, tab, busqueda])

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = filtradas.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA)

  return (
    <div className="sol-page">
      <header className="sol-header">
        <button type="button" className="sol-btn sol-btn--outline" onClick={() => cargar()} disabled={cargando}>
          <ArrowClockwise /> Actualizar
        </button>
      </header>

      <div className="sol-card">
        <div className="sol-toolbar">
          <div className="sol-tabs" role="tablist" aria-label="Filtrar por estado">
            {TABS.map((t) => (
              <button
                key={t.valor}
                type="button"
                role="tab"
                aria-selected={tab === t.valor}
                className={`sol-tab ${tab === t.valor ? 'is-active' : ''}`}
                onClick={() => {
                  setTab(t.valor)
                  setPagina(1)
                }}
              >
                {t.label} <span className="sol-tab__count">{conteos[t.valor] || 0}</span>
              </button>
            ))}
          </div>

          <label className="sol-search">
            <Search aria-hidden="true" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => {
                setBusqueda(e.target.value)
                setPagina(1)
              }}
              placeholder="Buscar por # o cliente"
              aria-label="Buscar solicitudes"
            />
          </label>
        </div>

        {error && <p className="sol-alert sol-alert--error">{error}</p>}

        <div className="sol-table-wrap">
          <table className="sol-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th className="text-end">Productos</th>
                <th>Estado</th>
                <th className="text-end">Total</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan="7" className="sol-empty">Cargando solicitudes...</td>
                </tr>
              )}

              {!cargando && visibles.length === 0 && (
                <tr>
                  <td colSpan="7" className="sol-empty">
                    <Inbox size={28} />
                    <p>
                      {solicitudes.length === 0
                        ? 'Aún no hay solicitudes. Cuando un cliente envíe una, aparecerá aquí.'
                        : 'Ninguna solicitud coincide con el filtro.'}
                    </p>
                  </td>
                </tr>
              )}

              {!cargando &&
                visibles.map((s) => {
                  const nueva = s.solp_estado === 'Pendiente' && !s.solp_notificacion_leida
                  return (
                    <tr key={s.solp_id_solicitud} className={nueva ? 'sol-row--nueva' : ''}>
                      <td>
                        {nueva && <span className="sol-dot" title="Sin leer" />}
                        <strong>#{s.solp_id_solicitud}</strong>
                      </td>
                      <td>
                        <strong>{s.cli_nombre}</strong>
                        <span className="sol-muted d-block">{s.cli_correo}</span>
                      </td>
                      <td>{fecha(s.solp_fecha_registro)}</td>
                      <td className="text-end">{s.cantidad_items}</td>
                      <td><Estado valor={s.solp_estado} /></td>
                      <td className="text-end">{s.solp_estado === 'Aprobado' ? dinero(s.solp_total) : '—'}</td>
                      <td className="text-end">
                        <button
                          type="button"
                          className="sol-btn sol-btn--sm sol-btn--outline"
                          onClick={() => setSeleccionada(s.solp_id_solicitud)}
                        >
                          <Eye /> {s.solp_estado === 'Pendiente' ? 'Revisar' : 'Ver'}
                        </button>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        {filtradas.length > POR_PAGINA && (
          <nav className="sol-pager" aria-label="Paginación">
            <span className="sol-muted">
              Página {paginaActual} de {totalPaginas} · {filtradas.length} solicitudes
            </span>
            <div>
              <button
                type="button"
                className="sol-btn sol-btn--sm sol-btn--outline"
                onClick={() => setPagina(paginaActual - 1)}
                disabled={paginaActual === 1}
              >
                Anterior
              </button>
              <button
                type="button"
                className="sol-btn sol-btn--sm sol-btn--outline"
                onClick={() => setPagina(paginaActual + 1)}
                disabled={paginaActual === totalPaginas}
              >
                Siguiente
              </button>
            </div>
          </nav>
        )}
      </div>

      {seleccionada && (
        <DetalleSolicitud
          key={seleccionada}
          id={seleccionada}
          onClose={() => setSeleccionada(null)}
          onChanged={() => cargar(true)}
        />
      )}
    </div>
  )
}