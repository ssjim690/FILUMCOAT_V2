import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Swal from 'sweetalert2'
import * as XLSX from 'xlsx'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { ArrowClockwise, Eye, Inbox, PencilSquare, PlusLg, Search, X, XCircle } from 'react-bootstrap-icons'
import { obtenerToken } from '@/admin/auth/session'
import '@/admin/modules/Requests/Requests.css' 
import './Orders.css'

const API_URL = 'http://localhost:3000/api/pedidos'
const POR_PAGINA = 5
const POLLING_MS = 30000
const COLOR_PRINCIPAL = '#00364A'

// ---- Valores del esquema (enums de la tabla pedido) ----
const ESTADO_PEDIDO = {
  Pendiente: { label: 'Pendiente', clase: 'gris' },
  En_proceso: { label: 'En proceso', clase: 'azul' },
  En_produccion: { label: 'En producción', clase: 'morado' },
  Listo: { label: 'Listo', clase: 'verde' },
  Cancelado: { label: 'Cancelado', clase: 'rojo' },
}
const ESTADO_PAGO = {
  Pendiente: { label: 'Pendiente', clase: 'gris' },
  Abonado: { label: 'Abonado', clase: 'ambar' },
  Pagado: { label: 'Pagado', clase: 'verde' },
}
const ESTADO_ENTREGA = {
  Pendiente: { label: 'Pendiente', clase: 'gris' },
  Entrega_parcial: { label: 'Entrega parcial', clase: 'ambar' },
  Entregado: { label: 'Entregado', clase: 'verde' },
}
const PRIORIDADES = ['Urgente', 'Alta', 'Media', 'Baja']
const ESTADOS_EDITABLES = ['Pendiente', 'En_proceso', 'En_produccion', 'Listo']

// "Entregado" no es un estado del pedido sino de la entrega (ped_estado_entrega).
const TABS = [
  { valor: 'Todos', label: 'Todos', coincide: () => true },
  { valor: 'Pendiente', label: 'Pendientes', coincide: (p) => p.ped_estado_pedido === 'Pendiente' },
  { valor: 'En_proceso', label: 'En proceso', coincide: (p) => p.ped_estado_pedido === 'En_proceso' },
  { valor: 'En_produccion', label: 'En producción', coincide: (p) => p.ped_estado_pedido === 'En_produccion' },
  { valor: 'Listo', label: 'Listo', coincide: (p) => p.ped_estado_pedido === 'Listo' },
  { valor: 'Entregado', label: 'Entregado', coincide: (p) => p.ped_estado_entrega === 'Entregado' },
  { valor: 'Cancelado', label: 'Cancelado', coincide: (p) => p.ped_estado_pedido === 'Cancelado' },
]

const formatoMoneda = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  maximumFractionDigits: 0,
})
const dinero = (v) => formatoMoneda.format(Number(v || 0))
const fecha = (v) => (v ? new Date(v).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '—')
const fechaCorta = (v) => (v ? new Date(v).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) : '—')
// Las fechas "solo día" llegan como YYYY-MM-DD; se arma a mano para evitar corrimientos de zona horaria.
const fechaDia = (texto) => {
  if (!texto) return '—'
  const [a, m, d] = texto.split('-').map(Number)
  return new Date(a, m - 1, d).toLocaleDateString('es-CO', { dateStyle: 'medium' })
}

const toast = Swal.mixin({
  toast: true,
  position: 'top-end',
  showConfirmButton: false,
  timer: 4000,
  timerProgressBar: true,
})
const alerta = (title, text) =>
  Swal.fire({ icon: 'warning', title, text, confirmButtonColor: COLOR_PRINCIPAL })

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

function Badge({ mapa, valor }) {
  const e = mapa[valor]
  if (!e) return <span className="ped-badge ped-badge--gris">—</span>
  return <span className={`ped-badge ped-badge--${e.clase}`}>{e.label}</span>
}

function Prioridad({ valor }) {
  return <span className={`ped-prio ped-prio--${String(valor).toLowerCase()}`}>{valor}</span>
}

// Pide el motivo y cancela. Devuelve true si el pedido quedó cancelado.
async function cancelarPedido(id) {
  const { isConfirmed, value } = await Swal.fire({
    icon: 'warning',
    title: `Cancelar el pedido #${id}`,
    html: 'El pedido <b>no se elimina</b>: queda como cancelado y no se puede reactivar. El stock disponible se devuelve.',
    input: 'textarea',
    inputLabel: 'Motivo de la cancelación',
    inputPlaceholder: 'Ej: el cliente ya no necesita el pedido',
    inputAttributes: { maxlength: '255' },
    showCancelButton: true,
    confirmButtonText: 'Cancelar pedido',
    cancelButtonText: 'Volver',
    confirmButtonColor: '#c0392b',
  })
  if (!isConfirmed) return false

  try {
    const r = await api(`/${id}/cancelar`, {
      method: 'POST',
      body: JSON.stringify({ motivo: value?.trim() || null }),
    })
    toast.fire({ icon: 'success', title: r.mensaje })
    return true
  } catch (e) {
    Swal.fire({ icon: 'error', title: 'No se pudo cancelar', text: e.message, confirmButtonColor: COLOR_PRINCIPAL })
    return false
  }
}

// Bloquea el scroll y cierra con Escape mientras hay un modal abierto.
function useModal(onClose, bloqueado) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !bloqueado && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose, bloqueado])
}

/* ============================================================
   Selector para agregar un producto (variante) al pedido
   ============================================================ */
function SelectorItem({ variantes, excluidos, onAgregar }) {
  const [idVariante, setIdVariante] = useState('')
  const [cantidad, setCantidad] = useState('1')
  const disponibles = variantes.filter((v) => !excluidos.has(v.varp_id_variante))

  const agregar = () => {
    const v = variantes.find((x) => String(x.varp_id_variante) === idVariante)
    const cant = Number(cantidad)
    if (!v) return alerta('Selecciona un producto', 'Elige la variante que quieres agregar.')
    if (!Number.isInteger(cant) || cant <= 0) return alerta('Cantidad no válida', 'Debe ser un entero mayor que 0.')
    if (cant > Number(v.varp_stock_disponible)) {
      return alerta('Stock insuficiente', `Solo hay ${v.varp_stock_disponible} unidad(es) disponibles.`)
    }
    onAgregar(v, cant)
    setIdVariante('')
    setCantidad('1')
  }

  return (
    <div className="ped-add">
      <select
        className="sol-input"
        value={idVariante}
        onChange={(e) => setIdVariante(e.target.value)}
        aria-label="Producto a agregar"
      >
        <option value="">Agregar producto...</option>
        {disponibles.map((v) => (
          <option key={v.varp_id_variante} value={v.varp_id_variante}>
            {v.pro_nombre} · {v.varp_referencia || v.varp_modelo} (disp. {v.varp_stock_disponible})
          </option>
        ))}
      </select>
      <input
        type="number"
        min="1"
        step="1"
        className="sol-input sol-input--num"
        value={cantidad}
        onChange={(e) => setCantidad(e.target.value)}
        aria-label="Cantidad a agregar"
      />
      <button type="button" className="sol-btn sol-btn--sm sol-btn--outline" onClick={agregar}>
        <PlusLg /> Agregar
      </button>
    </div>
  )
}

/* ============================================================
   Modal: ver / editar un pedido
   ============================================================ */
function DetallePedido({ id, inicialEditar, onClose, onChanged }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [editando, setEditando] = useState(inicialEditar)
  const [form, setForm] = useState(null)
  const [items, setItems] = useState([])
  const [variantes, setVariantes] = useState([])
  const [enviando, setEnviando] = useState(false)

  useModal(onClose, enviando)

  useEffect(() => {
    let activo = true
    ;(async () => {
      try {
        const d = await api(`/${id}`)
        if (!activo) return
        setData(d)
        setForm({
          prioridad: d.ped_prioridad,
          estado: ESTADOS_EDITABLES.includes(d.ped_estado_pedido) ? d.ped_estado_pedido : 'Pendiente',
          fecha: d.fecha_estimada || '',
          notas: d.ped_notas || '',
          descuento: String(d.ped_descuento ?? 0),
        })
        setItems(
          d.items.map((i) => ({
            key: `d${i.detp_id_detalle_pedido}`,
            detp_id: i.detp_id_detalle_pedido,
            id_variante: i.detp_id_variante,
            producto: i.pro_nombre,
            referencia: i.varp_referencia,
            modelo: i.varp_modelo,
            cantidad: String(i.detp_cantidad),
            precio: Number(i.detp_precio_unitario),
            // Lo máximo que se puede pedir = lo disponible + lo que este pedido ya tiene reservado.
            maxStock: Number(i.varp_stock_disponible) + Number(i.detp_cantidad),
          })),
        )
      } catch (e) {
        if (activo) setError(e.message)
      }
    })()
    return () => {
      activo = false
    }
  }, [id])

  // Las variantes solo se necesitan para agregar productos al editar.
  useEffect(() => {
    if (!editando || variantes.length > 0) return
    api('/opciones')
      .then((o) => setVariantes(o.variantes))
      .catch(() => {})
  }, [editando, variantes.length])

  const cancelado = data?.ped_estado_pedido === 'Cancelado'
  const puedeEditar = !!data && !cancelado
  const itemsEditables = puedeEditar && data.ped_estado_entrega === 'Pendiente'
  const puedeCancelar = itemsEditables
  const enEdicion = editando && puedeEditar

  const pct = Number(form?.descuento) || 0
  const subtotalEdit = items.reduce((a, i) => a + (Number(i.cantidad) || 0) * i.precio, 0)
  const totalEdit = subtotalEdit - (subtotalEdit * pct) / 100

  const cambiarForm = (campo, valor) => setForm((f) => ({ ...f, [campo]: valor }))
  const cambiarCantidad = (key, valor) =>
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, cantidad: valor } : i)))
  const quitar = (key) => setItems((prev) => prev.filter((i) => i.key !== key))
  const agregar = (v, cantidad) =>
    setItems((prev) => [
      ...prev,
      {
        key: `n${v.varp_id_variante}`,
        detp_id: null,
        id_variante: v.varp_id_variante,
        producto: v.pro_nombre,
        referencia: v.varp_referencia,
        modelo: v.varp_modelo,
        cantidad: String(cantidad),
        precio: Number(v.varp_precio_venta),
        maxStock: Number(v.varp_stock_disponible),
      },
    ])

  const validar = () => {
    if (!Number.isInteger(pct) || pct < 0 || pct > 100) return 'El descuento debe ser un entero entre 0 y 100.'
    if (form.notas.length > 500) return 'Las notas no pueden superar los 500 caracteres.'
    if (itemsEditables) {
      if (items.length === 0) return 'El pedido debe conservar al menos un producto.'
      for (const i of items) {
        const cant = Number(i.cantidad)
        if (!Number.isInteger(cant) || cant <= 0) return `La cantidad de ${i.producto} debe ser un entero mayor que 0.`
        if (cant > i.maxStock) return `${i.producto}: solo puedes pedir hasta ${i.maxStock} unidad(es).`
      }
    }
    return ''
  }

  const guardar = async () => {
    const problema = validar()
    if (problema) return alerta('Revisa los datos', problema)

    const payload = {
      prioridad: form.prioridad,
      estado_pedido: form.estado,
      fecha_estimada_entrega: form.fecha || null,
      notas: form.notas.trim() || null,
      descuento: pct,
    }
    if (itemsEditables) {
      payload.items = items.map((i) =>
        i.detp_id
          ? { detp_id: i.detp_id, cantidad: Number(i.cantidad) }
          : { id_variante: i.id_variante, cantidad: Number(i.cantidad) },
      )
    }

    setEnviando(true)
    try {
      const r = await api(`/${id}`, { method: 'PUT', body: JSON.stringify(payload) })
      toast.fire({ icon: 'success', title: r.mensaje })
      onChanged()
      onClose()
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'No se pudo guardar', text: e.message, confirmButtonColor: COLOR_PRINCIPAL })
    } finally {
      setEnviando(false)
    }
  }

  const cancelar = async () => {
    setEnviando(true)
    const ok = await cancelarPedido(id)
    setEnviando(false)
    if (ok) {
      onChanged()
      onClose()
    }
  }

  return (
    <div className="sol-modal" role="dialog" aria-modal="true" aria-label={`Pedido ${id}`}>
      <div className="sol-modal__overlay" onClick={() => !enviando && onClose()} />
      <div className="sol-modal__dialog">
        <header className="sol-modal__header">
          <div>
            <h2 className="sol-modal__title">
              {enEdicion ? 'Editar pedido' : 'Pedido'} #{id}
            </h2>
            {data && <Badge mapa={ESTADO_PEDIDO} valor={data.ped_estado_pedido} />}
          </div>
          <button type="button" className="sol-icon-btn" onClick={onClose} disabled={enviando} aria-label="Cerrar">
            <X size={22} />
          </button>
        </header>

        <div className="sol-modal__body">
          {error && <p className="sol-alert sol-alert--error">{error}</p>}
          {!data && !error && <p className="sol-muted">Cargando pedido...</p>}

          {data && form && (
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
                  <span className="sol-info__label">Registrado</span>
                  <span>{fecha(data.ped_fecha_registro)}</span>
                  <span className="sol-muted">
                    {data.ped_id_solicitud ? `Solicitud #${data.ped_id_solicitud}` : 'Pedido manual'}
                  </span>
                </div>
                <div>
                  <span className="sol-info__label">Pago</span>
                  <span>
                    <Badge mapa={ESTADO_PAGO} valor={data.ped_estado_pago} />
                  </span>
                  <span className="sol-muted">Pagado: {dinero(data.total_pagado)}</span>
                </div>
                <div>
                  <span className="sol-info__label">Entrega</span>
                  <span>
                    <Badge mapa={ESTADO_ENTREGA} valor={data.ped_estado_entrega} />
                  </span>
                  <span className="sol-muted">
                    {data.ped_fecha_entrega ? fecha(data.ped_fecha_entrega) : 'Sin entregar'}
                  </span>
                </div>
              </section>

              {cancelado && (
                <p className="sol-alert sol-alert--error">
                  <strong>Pedido cancelado</strong> el {fecha(data.ped_fecha_cancelacion)}.{' '}
                  <strong>Motivo:</strong> {data.ped_motivo_cancelacion || 'No se indicó un motivo.'}
                </p>
              )}

              {enEdicion ? (
                <section className="ped-form">
                  <label className="ped-field">
                    Prioridad
                    <select
                      className="sol-input"
                      value={form.prioridad}
                      onChange={(e) => cambiarForm('prioridad', e.target.value)}
                    >
                      {PRIORIDADES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="ped-field">
                    Estado del pedido
                    <select
                      className="sol-input"
                      value={form.estado}
                      onChange={(e) => cambiarForm('estado', e.target.value)}
                    >
                      {ESTADOS_EDITABLES.map((e) => (
                        <option key={e} value={e}>
                          {ESTADO_PEDIDO[e].label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="ped-field">
                    Fecha estimada de entrega
                    <input
                      type="date"
                      className="sol-input"
                      value={form.fecha}
                      onChange={(e) => cambiarForm('fecha', e.target.value)}
                    />
                  </label>
                  <label className="ped-field ped-field--full">
                    Notas
                    <textarea
                      className="sol-input"
                      maxLength={500}
                      value={form.notas}
                      onChange={(e) => cambiarForm('notas', e.target.value)}
                    />
                  </label>
                </section>
              ) : (
                <>
                  <section className="sol-info">
                    <div>
                      <span className="sol-info__label">Prioridad</span>
                      <Prioridad valor={data.ped_prioridad} />
                    </div>
                    <div>
                      <span className="sol-info__label">Entrega estimada</span>
                      <span>{fechaDia(data.fecha_estimada)}</span>
                    </div>
                    <div>
                      <span className="sol-info__label">Registrado por</span>
                      <span>{data.atendido_por || '—'}</span>
                    </div>
                  </section>
                  <section>
                    <h3 className="sol-section-title">Notas</h3>
                    <p className={data.ped_notas ? 'sol-notes' : 'sol-muted'}>{data.ped_notas || 'Sin notas.'}</p>
                  </section>
                </>
              )}

              <section>
                <h3 className="sol-section-title">Productos</h3>
                {enEdicion && !itemsEditables && (
                  <p className="ped-note">
                    El pedido ya tiene entregas registradas: los productos y cantidades ya no se pueden cambiar.
                  </p>
                )}
                <div className="sol-table-wrap">
                  <table className="sol-table sol-table--items">
                    <thead>
                      <tr>
                        <th>Producto</th>
                        <th className="text-end">Cantidad</th>
                        <th className="text-end">Precio unit.</th>
                        <th className="text-end">Subtotal</th>
                        {enEdicion && itemsEditables && <th />}
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((i) => (
                        <tr key={i.key}>
                          <td>
                            <strong>{i.producto}</strong>
                            <span className="sol-muted d-block">
                              {i.referencia}
                              {i.modelo ? ` · ${i.modelo}` : ''}
                            </span>
                          </td>
                          <td className="text-end">
                            {enEdicion && itemsEditables ? (
                              <input
                                type="number"
                                min="1"
                                step="1"
                                className="sol-input sol-input--num"
                                value={i.cantidad}
                                onChange={(e) => cambiarCantidad(i.key, e.target.value)}
                                aria-label={`Cantidad de ${i.producto}`}
                              />
                            ) : (
                              i.cantidad
                            )}
                          </td>
                          <td className="text-end">{dinero(i.precio)}</td>
                          <td className="text-end">{dinero((Number(i.cantidad) || 0) * i.precio)}</td>
                          {enEdicion && itemsEditables && (
                            <td className="text-end">
                              <button
                                type="button"
                                className="sol-icon-btn"
                                onClick={() => quitar(i.key)}
                                disabled={items.length === 1}
                                title="Quitar del pedido"
                                aria-label={`Quitar ${i.producto}`}
                              >
                                <X size={20} />
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {enEdicion && itemsEditables && (
                  <SelectorItem
                    variantes={variantes}
                    excluidos={new Set(items.map((i) => i.id_variante))}
                    onAgregar={agregar}
                  />
                )}
              </section>

              <section className="sol-totals">
                <div className="sol-totals__row">
                  <span>Subtotal</span>
                  <strong>{dinero(enEdicion ? subtotalEdit : data.ped_subtotal)}</strong>
                </div>
                <div className="sol-totals__row">
                  <span>Descuento (%)</span>
                  {enEdicion ? (
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      className="sol-input sol-input--num"
                      value={form.descuento}
                      onChange={(e) => cambiarForm('descuento', e.target.value)}
                      aria-label="Descuento en porcentaje"
                    />
                  ) : (
                    <strong>{Number(data.ped_descuento || 0)}%</strong>
                  )}
                </div>
                <div className="sol-totals__row sol-totals__row--total">
                  <span>Total</span>
                  <strong>{dinero(enEdicion ? totalEdit : data.ped_total)}</strong>
                </div>
              </section>
            </>
          )}
        </div>

        {data && (
          <footer className="sol-modal__footer">
            {enEdicion ? (
              <>
                <button type="button" className="sol-btn sol-btn--outline" onClick={onClose} disabled={enviando}>
                  Descartar
                </button>
                <button type="button" className="sol-btn sol-btn--primary" onClick={guardar} disabled={enviando}>
                  {enviando ? 'Guardando...' : 'Guardar cambios'}
                </button>
              </>
            ) : (
              <>
                {puedeCancelar && (
                  <button type="button" className="sol-btn sol-btn--danger" onClick={cancelar} disabled={enviando}>
                    Cancelar pedido
                  </button>
                )}
                {puedeEditar && (
                  <button type="button" className="sol-btn sol-btn--primary" onClick={() => setEditando(true)}>
                    <PencilSquare /> Editar
                  </button>
                )}
              </>
            )}
          </footer>
        )}
      </div>
    </div>
  )
}

/* ============================================================
   Modal: nuevo pedido manual (sin solicitud)
   ============================================================ */
function NuevoPedido({ onClose, onChanged }) {
  const [opciones, setOpciones] = useState({ clientes: [], variantes: [] })
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [cliente, setCliente] = useState('')
  const [prioridad, setPrioridad] = useState('Media')
  const [fechaEstimada, setFechaEstimada] = useState('')
  const [notas, setNotas] = useState('')
  const [descuento, setDescuento] = useState('0')
  const [items, setItems] = useState([])
  const [enviando, setEnviando] = useState(false)

  useModal(onClose, enviando)

  useEffect(() => {
    api('/opciones')
      .then(setOpciones)
      .catch((e) => setError(e.message))
      .finally(() => setCargando(false))
  }, [])

  const pct = Number(descuento) || 0
  const subtotal = items.reduce((a, i) => a + (Number(i.cantidad) || 0) * (Number(i.precio) || 0), 0)
  const total = subtotal - (subtotal * pct) / 100

  const agregar = (v, cantidad) =>
    setItems((prev) => [
      ...prev,
      {
        id_variante: v.varp_id_variante,
        producto: v.pro_nombre,
        referencia: v.varp_referencia,
        modelo: v.varp_modelo,
        stock: Number(v.varp_stock_disponible),
        cantidad: String(cantidad),
        // Precio sugerido desde la BD; se puede ajustar antes de crear, igual que al aceptar una solicitud.
        precio: Number(v.varp_precio_venta) > 0 ? String(Number(v.varp_precio_venta)) : '',
      },
    ])
  const cambiarItem = (idVariante, campo, valor) =>
    setItems((prev) => prev.map((i) => (i.id_variante === idVariante ? { ...i, [campo]: valor } : i)))
  const quitar = (idVariante) => setItems((prev) => prev.filter((i) => i.id_variante !== idVariante))

  const validar = () => {
    if (!cliente) return 'Selecciona el cliente.'
    if (items.length === 0) return 'Agrega al menos un producto.'
    for (const i of items) {
      const cant = Number(i.cantidad)
      if (!Number.isInteger(cant) || cant <= 0) return `La cantidad de ${i.producto} debe ser un entero mayor que 0.`
      if (cant > i.stock) return `${i.producto}: solo hay ${i.stock} unidad(es) disponibles.`
      if (!(Number(i.precio) > 0)) return `Define el precio de ${i.producto} (${i.referencia}).`
    }
    if (!Number.isInteger(pct) || pct < 0 || pct > 100) return 'El descuento debe ser un entero entre 0 y 100.'
    return ''
  }

  const crear = async () => {
    const problema = validar()
    if (problema) return alerta('Revisa los datos', problema)

    const { isConfirmed } = await Swal.fire({
      icon: 'question',
      title: '¿Crear el pedido?',
      html: `Se creará un pedido por <b>${dinero(total)}</b> y se descontará el stock disponible.`,
      showCancelButton: true,
      confirmButtonText: 'Sí, crear',
      cancelButtonText: 'Volver',
      confirmButtonColor: COLOR_PRINCIPAL,
    })
    if (!isConfirmed) return

    setEnviando(true)
    try {
      const r = await api('', {
        method: 'POST',
        body: JSON.stringify({
          id_cliente: Number(cliente),
          prioridad,
          fecha_estimada_entrega: fechaEstimada || null,
          notas: notas.trim() || null,
          descuento: pct,
          items: items.map((i) => ({
            id_variante: i.id_variante,
            cantidad: Number(i.cantidad),
            precio: Number(i.precio),
          })),
        }),
      })
      toast.fire({ icon: 'success', title: r.mensaje })
      onChanged()
      onClose()
    } catch (e) {
      Swal.fire({ icon: 'error', title: 'No se pudo crear', text: e.message, confirmButtonColor: COLOR_PRINCIPAL })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="sol-modal" role="dialog" aria-modal="true" aria-label="Nuevo pedido">
      <div className="sol-modal__overlay" onClick={() => !enviando && onClose()} />
      <div className="sol-modal__dialog">
        <header className="sol-modal__header">
          <h2 className="sol-modal__title">Nuevo pedido</h2>
          <button type="button" className="sol-icon-btn" onClick={onClose} disabled={enviando} aria-label="Cerrar">
            <X size={22} />
          </button>
        </header>

        <div className="sol-modal__body">
          {error && <p className="sol-alert sol-alert--error">{error}</p>}
          {cargando && <p className="sol-muted">Cargando clientes y productos...</p>}

          {!cargando && !error && (
            <>
              <section className="ped-form">
                <label className="ped-field ped-field--full">
                  Cliente
                  <select className="sol-input" value={cliente} onChange={(e) => setCliente(e.target.value)}>
                    <option value="">Selecciona un cliente...</option>
                    {opciones.clientes.map((c) => (
                      <option key={c.cli_id_cliente} value={c.cli_id_cliente}>
                        {c.cli_nombre}
                        {c.cli_tipo ? ` · ${c.cli_tipo}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ped-field">
                  Prioridad
                  <select className="sol-input" value={prioridad} onChange={(e) => setPrioridad(e.target.value)}>
                    {PRIORIDADES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="ped-field">
                  Fecha estimada de entrega
                  <input
                    type="date"
                    className="sol-input"
                    value={fechaEstimada}
                    onChange={(e) => setFechaEstimada(e.target.value)}
                  />
                </label>
                <label className="ped-field ped-field--full">
                  Notas
                  <textarea
                    className="sol-input"
                    maxLength={500}
                    value={notas}
                    onChange={(e) => setNotas(e.target.value)}
                  />
                </label>
              </section>

              <section>
                <h3 className="sol-section-title">Productos</h3>
                {items.length > 0 && (
                  <div className="sol-table-wrap">
                    <table className="sol-table sol-table--items">
                      <thead>
                        <tr>
                          <th>Producto</th>
                          <th className="text-end">Stock disp.</th>
                          <th className="text-end">Cantidad</th>
                          <th className="text-end">Precio unit.</th>
                          <th className="text-end">Subtotal</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {items.map((i) => (
                          <tr key={i.id_variante}>
                            <td>
                              <strong>{i.producto}</strong>
                              <span className="sol-muted d-block">
                                {i.referencia}
                                {i.modelo ? ` · ${i.modelo}` : ''}
                              </span>
                            </td>
                            <td className="text-end">{i.stock}</td>
                            <td className="text-end">
                              <input
                                type="number"
                                min="1"
                                step="1"
                                className="sol-input sol-input--num"
                                value={i.cantidad}
                                onChange={(e) => cambiarItem(i.id_variante, 'cantidad', e.target.value)}
                                aria-label={`Cantidad de ${i.producto}`}
                              />
                            </td>
                            <td className="text-end">
                              <input
                                type="number"
                                min="0"
                                step="50"
                                className="sol-input sol-input--price"
                                value={i.precio}
                                onChange={(e) => cambiarItem(i.id_variante, 'precio', e.target.value)}
                                aria-label={`Precio de ${i.producto}`}
                              />
                            </td>
                            <td className="text-end">
                              {dinero((Number(i.cantidad) || 0) * (Number(i.precio) || 0))}
                            </td>
                            <td className="text-end">
                              <button
                                type="button"
                                className="sol-icon-btn"
                                onClick={() => quitar(i.id_variante)}
                                aria-label={`Quitar ${i.producto}`}
                              >
                                <X size={20} />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                <SelectorItem
                  variantes={opciones.variantes}
                  excluidos={new Set(items.map((i) => i.id_variante))}
                  onAgregar={agregar}
                />
              </section>

              <section className="sol-totals">
                <div className="sol-totals__row">
                  <span>Subtotal</span>
                  <strong>{dinero(subtotal)}</strong>
                </div>
                <div className="sol-totals__row">
                  <span>Descuento (%)</span>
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
                </div>
                <div className="sol-totals__row sol-totals__row--total">
                  <span>Total</span>
                  <strong>{dinero(total)}</strong>
                </div>
              </section>
            </>
          )}
        </div>

        <footer className="sol-modal__footer">
          <button type="button" className="sol-btn sol-btn--outline" onClick={onClose} disabled={enviando}>
            Cancelar
          </button>
          <button
            type="button"
            className="sol-btn sol-btn--primary"
            onClick={crear}
            disabled={enviando || cargando || !!error}
          >
            {enviando ? 'Creando...' : 'Crear pedido'}
          </button>
        </footer>
      </div>
    </div>
  )
}

/* ============================================================
   Página: listado de pedidos
   Props (las pasa AdminDashboard, igual que Clientes y Productos):
     modalNuevoAbierto, cerrarModalNuevo, onExportarExcel, onExportarPDF
   ============================================================ */
export default function Orders({ modalNuevoAbierto, cerrarModalNuevo, onExportarExcel, onExportarPDF }) {
  const [pedidos, setPedidos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [tab, setTab] = useState('Todos')
  const [busqueda, setBusqueda] = useState('')
  const [pagina, setPagina] = useState(1)
  const [modal, setModal] = useState(null) // { id, editar }

  const cargar = useCallback(async (silencioso = false) => {
    if (!silencioso) setCargando(true)
    try {
      setPedidos(await api())
      setError('')
    } catch (e) {
      if (!silencioso) setError(e.message)
    } finally {
      if (!silencioso) setCargando(false)
    }
  }, [])

  useEffect(() => {
    cargar()
    // Sin websockets: la lista se refresca sola cada 30 s.
    const intervalo = setInterval(() => cargar(true), POLLING_MS)
    return () => clearInterval(intervalo)
  }, [cargar])

  const resumen = useMemo(() => {
    const hoy = new Date().toDateString()
    return {
      total: pedidos.length,
      nuevosHoy: pedidos.filter((p) => new Date(p.ped_fecha_registro).toDateString() === hoy).length,
      pendientes: pedidos.filter((p) => p.ped_estado_pedido === 'Pendiente').length,
      cancelados: pedidos.filter((p) => p.ped_estado_pedido === 'Cancelado').length,
      completados: pedidos.filter((p) => p.ped_estado_entrega === 'Entregado').length,
    }
  }, [pedidos])

  const conteos = useMemo(() => {
    const c = {}
    for (const t of TABS) c[t.valor] = pedidos.filter(t.coincide).length
    return c
  }, [pedidos])

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    const coincideTab = TABS.find((t) => t.valor === tab).coincide
    return pedidos.filter((p) => {
      if (!coincideTab(p)) return false
      if (!q) return true
      return (
        String(p.ped_id_pedido).includes(q) ||
        p.cli_nombre?.toLowerCase().includes(q) ||
        p.cli_correo?.toLowerCase().includes(q) ||
        p.productos?.toLowerCase().includes(q)
      )
    })
  }, [pedidos, tab, busqueda])

  const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const paginaActual = Math.min(pagina, totalPaginas)
  const visibles = filtrados.slice((paginaActual - 1) * POR_PAGINA, paginaActual * POR_PAGINA)

  // ---- Exportar (lo que se ve con el filtro actual) ----
  const filtradosRef = useRef([])
  filtradosRef.current = filtrados

  const exportarExcel = useCallback(() => {
    const filas = filtradosRef.current
    if (filas.length === 0) return alerta('Sin datos', 'No hay pedidos para exportar con el filtro actual.')
    const hoja = XLSX.utils.json_to_sheet(
      filas.map((p) => ({
        '#': p.ped_id_pedido,
        Cliente: p.cli_nombre,
        Productos: p.productos,
        'Estado pedido': ESTADO_PEDIDO[p.ped_estado_pedido]?.label ?? '',
        'Estado pago': ESTADO_PAGO[p.ped_estado_pago]?.label ?? '',
        'Estado entrega': ESTADO_ENTREGA[p.ped_estado_entrega]?.label ?? '',
        Prioridad: p.ped_prioridad,
        'Descuento (%)': Number(p.ped_descuento),
        Total: Number(p.ped_total),
        'Fecha de registro': fecha(p.ped_fecha_registro),
        'Entrega estimada': fechaDia(p.fecha_estimada),
      })),
    )
    const libro = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(libro, hoja, 'Pedidos')
    XLSX.writeFile(libro, `pedidos_${new Date().toISOString().slice(0, 10)}.xlsx`)
  }, [])

  const exportarPDF = useCallback(() => {
    const filas = filtradosRef.current
    if (filas.length === 0) return alerta('Sin datos', 'No hay pedidos para exportar con el filtro actual.')
    const doc = new jsPDF({ orientation: 'landscape' })
    doc.setFontSize(14)
    doc.text('Pedidos - Filumcoat', 14, 14)
    doc.setFontSize(9)
    doc.text(`Generado: ${new Date().toLocaleString('es-CO')}`, 14, 20)
    autoTable(doc, {
      startY: 25,
      head: [['#', 'Cliente', 'Productos', 'Pedido', 'Pago', 'Entrega', 'Prioridad', 'Total', 'Registro']],
      body: filas.map((p) => [
        p.ped_id_pedido,
        p.cli_nombre,
        p.productos || '',
        ESTADO_PEDIDO[p.ped_estado_pedido]?.label ?? '',
        ESTADO_PAGO[p.ped_estado_pago]?.label ?? '',
        ESTADO_ENTREGA[p.ped_estado_entrega]?.label ?? '',
        p.ped_prioridad,
        dinero(p.ped_total),
        fechaCorta(p.ped_fecha_registro),
      ]),
      styles: { fontSize: 8 },
      headStyles: { fillColor: [0, 54, 74] },
    })
    doc.save(`pedidos_${new Date().toISOString().slice(0, 10)}.pdf`)
  }, [])

  // Registra las funciones en AdminDashboard para los botones de "Exportar".
  useEffect(() => {
    onExportarExcel?.(() => exportarExcel)
    onExportarPDF?.(() => exportarPDF)
  }, [onExportarExcel, onExportarPDF, exportarExcel, exportarPDF])

  const cancelarDesdeLista = async (id) => {
    if (await cancelarPedido(id)) cargar(true)
  }

  return (
    <div className="sol-page">
      <section className="ped-stats" aria-label="Resumen de pedidos">
        <article className="ped-stat">
          <p className="ped-stat__label">Total pedidos</p>
          <p className="ped-stat__value">{resumen.total}</p>
          <span className="sol-muted">+{resumen.nuevosHoy} nuevos hoy</span>
        </article>
        <article className="ped-stat ped-stat--pendiente">
          <p className="ped-stat__label">Pendientes</p>
          <p className="ped-stat__value">{resumen.pendientes}</p>
          <span className="sol-muted">Por confirmar</span>
        </article>
        <article className="ped-stat ped-stat--cancelado">
          <p className="ped-stat__label">Cancelados</p>
          <p className="ped-stat__value">{resumen.cancelados}</p>
          <span className="sol-muted">Anulados</span>
        </article>
        <article className="ped-stat ped-stat--completado">
          <p className="ped-stat__label">Completados</p>
          <p className="ped-stat__value">{resumen.completados}</p>
          <span className="sol-muted">Entregados</span>
        </article>
      </section>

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

          <div className="d-flex align-items-center gap-2">
            <label className="sol-search">
              <Search aria-hidden="true" />
              <input
                type="search"
                value={busqueda}
                onChange={(e) => {
                  setBusqueda(e.target.value)
                  setPagina(1)
                }}
                placeholder="Buscar pedido o cliente..."
                aria-label="Buscar pedidos"
              />
            </label>
            <button
              type="button"
              className="sol-btn sol-btn--outline"
              onClick={() => cargar()}
              disabled={cargando}
              title="Actualizar"
              aria-label="Actualizar"
            >
              <ArrowClockwise />
            </button>
          </div>
        </div>

        {error && <p className="sol-alert sol-alert--error">{error}</p>}

        <div className="sol-table-wrap">
          <table className="sol-table">
            <thead>
              <tr>
                <th># Pedido</th>
                <th>Cliente</th>
                <th>Productos</th>
                <th>Estado pedido</th>
                <th>Estado pago</th>
                <th>Estado entrega</th>
                <th>Prioridad</th>
                <th>Registro</th>
                <th className="text-end">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr>
                  <td colSpan="9" className="sol-empty">
                    Cargando pedidos...
                  </td>
                </tr>
              )}

              {!cargando && visibles.length === 0 && (
                <tr>
                  <td colSpan="9" className="sol-empty">
                    <Inbox size={28} />
                    <p>
                      {pedidos.length === 0
                        ? 'Aún no hay pedidos. Aparecerán aquí al aceptar una solicitud o crear uno nuevo.'
                        : 'Ningún pedido coincide con el filtro.'}
                    </p>
                  </td>
                </tr>
              )}

              {!cargando &&
                visibles.map((p) => {
                  const cancelado = p.ped_estado_pedido === 'Cancelado'
                  const puedeCancelar = !cancelado && p.ped_estado_entrega === 'Pendiente'
                  return (
                    <tr key={p.ped_id_pedido}>
                      <td>
                        <strong>#{p.ped_id_pedido}</strong>
                      </td>
                      <td>
                        <strong>{p.cli_nombre}</strong>
                        <span className="sol-muted d-block">{dinero(p.ped_total)}</span>
                      </td>
                      <td>
                        <div className="ped-productos" title={p.productos || ''}>
                          {p.productos || '—'}
                        </div>
                      </td>
                      <td>
                        <Badge mapa={ESTADO_PEDIDO} valor={p.ped_estado_pedido} />
                      </td>
                      <td>
                        <Badge mapa={ESTADO_PAGO} valor={p.ped_estado_pago} />
                      </td>
                      <td>
                        <Badge mapa={ESTADO_ENTREGA} valor={p.ped_estado_entrega} />
                      </td>
                      <td>
                        <Prioridad valor={p.ped_prioridad} />
                      </td>
                      <td>{fechaCorta(p.ped_fecha_registro)}</td>
                      <td className="text-end">
                        <div className="ped-actions">
                          <button
                            type="button"
                            className="ped-action"
                            title="Ver pedido"
                            aria-label={`Ver pedido ${p.ped_id_pedido}`}
                            onClick={() => setModal({ id: p.ped_id_pedido, editar: false })}
                          >
                            <Eye />
                          </button>
                          <button
                            type="button"
                            className="ped-action"
                            title={cancelado ? 'Un pedido cancelado no se puede editar' : 'Editar pedido'}
                            aria-label={`Editar pedido ${p.ped_id_pedido}`}
                            disabled={cancelado}
                            onClick={() => setModal({ id: p.ped_id_pedido, editar: true })}
                          >
                            <PencilSquare />
                          </button>
                          <button
                            type="button"
                            className="ped-action ped-action--danger"
                            title={
                              cancelado
                                ? 'El pedido ya está cancelado'
                                : puedeCancelar
                                  ? 'Cancelar pedido'
                                  : 'Ya tiene entregas: no se puede cancelar'
                            }
                            aria-label={`Cancelar pedido ${p.ped_id_pedido}`}
                            disabled={!puedeCancelar}
                            onClick={() => cancelarDesdeLista(p.ped_id_pedido)}
                          >
                            <XCircle />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>

        {filtrados.length > POR_PAGINA && (
          <nav className="sol-pager" aria-label="Paginación">
            <span className="sol-muted">
              Página {paginaActual} de {totalPaginas} · {filtrados.length} pedidos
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

      {modal && (
        <DetallePedido
          key={`${modal.id}-${modal.editar}`}
          id={modal.id}
          inicialEditar={modal.editar}
          onClose={() => setModal(null)}
          onChanged={() => cargar(true)}
        />
      )}

      {modalNuevoAbierto && <NuevoPedido onClose={cerrarModalNuevo} onChanged={() => cargar(true)} />}
    </div>
  )
}