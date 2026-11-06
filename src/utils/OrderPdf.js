import { formatDozens } from '@/utils/formatQty'

// Paleta tomada de base.css
const COLORS = {
  dark: [0, 34, 51], // --bg-navigation
  primary: [0, 54, 74], // --brand-primary
  accent: [0, 230, 153], // --accent-highlight
  text: [0, 34, 51],
  muted: [103, 131, 146],
  zebra: [238, 246, 250],
  border: [195, 218, 229],
  white: [255, 255, 255],
}

const PAGE_W = 210
const PAGE_H = 297
const MARGIN = 15
const CONTENT_W = PAGE_W - MARGIN * 2
const ROW_H = 22
const IMG_SIZE = 16

// Convierte cualquier imagen (jpg, webp, avif) a JPEG cuadrado para jsPDF
async function loadImageAsJpeg(src) {
  try {
    const img = new Image()
    img.src = src
    await img.decode()

    const side = Math.min(img.naturalWidth, img.naturalHeight)
    const sx = (img.naturalWidth - side) / 2
    const sy = (img.naturalHeight - side) / 2

    const canvas = document.createElement('canvas')
    canvas.width = 240
    canvas.height = 240
    const ctx = canvas.getContext('2d')
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, 240, 240)
    ctx.drawImage(img, sx, sy, side, side, 0, 0, 240, 240)
    return canvas.toDataURL('image/jpeg', 0.85)
  } catch {
    return null // si una imagen falla, el PDF sale igual sin ella
  }
}

// jsPDF se carga solo cuando se pide el PDF (no pesa en el bundle inicial)
export async function downloadOrderPdf({ items, notes, clientCode, totalUnits }) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })

  const images = await Promise.all(items.map((item) => loadImageAsJpeg(item.image)))

  const fill = (color) => doc.setFillColor(...color)
  const ink = (color) => doc.setTextColor(...color)
  const stroke = (color) => doc.setDrawColor(...color)

  let y = 0

  // ---------- Encabezado ----------
  fill(COLORS.dark)
  doc.rect(0, 0, PAGE_W, 40, 'F')
  fill(COLORS.accent)
  doc.rect(0, 40, PAGE_W, 1.5, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  ink(COLORS.white)
  doc.text('FILUM', MARGIN, 22)
  const filumWidth = doc.getTextWidth('FILUM')
  ink(COLORS.accent)
  doc.text('COAT', MARGIN + filumWidth, 22)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  ink([123, 154, 172])
  doc.text('Inventario, pedidos y servicios', MARGIN, 29)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  ink(COLORS.white)
  doc.text('RESUMEN DE PEDIDO', PAGE_W - MARGIN, 20, { align: 'right' })

  const now = new Date()
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  ink([123, 154, 172])
  doc.text(
    now.toLocaleDateString('es-CO', { day: '2-digit', month: 'long', year: 'numeric' }),
    PAGE_W - MARGIN,
    27,
    { align: 'right' },
  )
  doc.text(
    now.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
    PAGE_W - MARGIN,
    32,
    { align: 'right' },
  )

  y = 52

  // ---------- Datos del cliente ----------
  fill(COLORS.zebra)
  stroke(COLORS.border)
  doc.roundedRect(MARGIN, y, CONTENT_W, 14, 2, 2, 'FD')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(8)
  ink(COLORS.muted)
  doc.text('CÓDIGO DE CLIENTE', MARGIN + 5, y + 5.5)
  doc.setFontSize(11)
  ink(COLORS.text)
  doc.text(clientCode || 'Sin código (solicitud de cotización)', MARGIN + 5, y + 11)

  y += 24

  // ---------- Tabla de productos ----------
  const COL = { prod: MARGIN + 4, pres: 118, units: 143, dozens: 170 }

  const drawTableHeader = () => {
    fill(COLORS.primary)
    doc.roundedRect(MARGIN, y, CONTENT_W, 9, 1.5, 1.5, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    ink(COLORS.white)
    doc.text('PRODUCTO', COL.prod, y + 6)
    doc.text('PRESENT.', COL.pres, y + 6, { align: 'center' })
    doc.text('UNIDADES', COL.units, y + 6, { align: 'center' })
    doc.text('DOCENAS', COL.dozens, y + 6, { align: 'center' })
    y += 12
  }

  const ensureSpace = (needed, redrawHeader = false) => {
    if (y + needed > PAGE_H - 22) {
      doc.addPage()
      y = 20
      if (redrawHeader) drawTableHeader()
    }
  }

  drawTableHeader()

  items.forEach((item, index) => {
    ensureSpace(ROW_H, true)

    if (index % 2 === 0) {
      fill(COLORS.zebra)
      doc.rect(MARGIN, y - 2, CONTENT_W, ROW_H, 'F')
    }

    const imgY = y + (ROW_H - 4 - IMG_SIZE) / 2
    if (images[index]) {
      doc.addImage(images[index], 'JPEG', COL.prod, imgY, IMG_SIZE, IMG_SIZE)
      stroke(COLORS.border)
      doc.rect(COL.prod, imgY, IMG_SIZE, IMG_SIZE)
    }

    const textX = COL.prod + IMG_SIZE + 5
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(10)
    ink(COLORS.text)
    doc.text(item.name, textX, y + 7)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    ink(COLORS.muted)
    doc.text(`Código: ${item.sku}`, textX, y + 12)

    doc.setFontSize(10)
    ink(COLORS.text)
    doc.text(String(item.presentation), COL.pres, y + 9, { align: 'center' })
    doc.setFont('helvetica', 'bold')
    doc.text(String(item.quantity), COL.units, y + 9, { align: 'center' })
    doc.setFont('helvetica', 'normal')
    doc.text(formatDozens(item.quantity), COL.dozens, y + 9, { align: 'center' })

    y += ROW_H
  })

  stroke(COLORS.border)
  doc.line(MARGIN, y - 2, MARGIN + CONTENT_W, y - 2)
  y += 8

  // ---------- Notas ----------
  if (notes?.trim()) {
    const noteLines = doc.splitTextToSize(notes.trim(), CONTENT_W - 10)
    const boxH = 12 + noteLines.length * 5
    ensureSpace(boxH + 6)

    stroke(COLORS.border)
    fill(COLORS.white)
    doc.roundedRect(MARGIN, y, CONTENT_W, boxH, 2, 2, 'FD')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(8)
    ink(COLORS.muted)
    doc.text('NOTAS ADICIONALES', MARGIN + 5, y + 6)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    ink(COLORS.text)
    doc.text(noteLines, MARGIN + 5, y + 12)

    y += boxH + 8
  }

  // ---------- Totales ----------
  ensureSpace(30)
  const stats = [
    { label: 'TOTAL DE PRODUCTOS', value: String(items.length) },
    { label: 'UNIDADES TOTALES', value: String(totalUnits) },
    { label: 'DOCENAS TOTALES', value: formatDozens(totalUnits) },
  ]
  const boxW = (CONTENT_W - 12) / 3

  stats.forEach((stat, i) => {
    const x = MARGIN + i * (boxW + 6)
    fill(COLORS.dark)
    doc.roundedRect(x, y, boxW, 22, 2, 2, 'F')

    doc.setFont('helvetica', 'bold')
    doc.setFontSize(7.5)
    ink([123, 154, 172])
    doc.text(stat.label, x + boxW / 2, y + 7, { align: 'center' })

    doc.setFontSize(18)
    ink(COLORS.accent)
    doc.text(stat.value, x + boxW / 2, y + 17, { align: 'center' })
  })

  // ---------- Pie de página en todas las hojas ----------
  const totalPages = doc.getNumberOfPages()
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page)
    stroke(COLORS.border)
    doc.line(MARGIN, PAGE_H - 16, PAGE_W - MARGIN, PAGE_H - 16)

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    ink(COLORS.muted)
    doc.text(
      'Resumen informativo. Los precios se confirman en la cotización.',
      MARGIN,
      PAGE_H - 10,
    )
    doc.text(`Página ${page} de ${totalPages}`, PAGE_W - MARGIN, PAGE_H - 10, {
      align: 'right',
    })
  }

  doc.save(`pedido-filumcoat-${now.toISOString().slice(0, 10)}.pdf`)
}