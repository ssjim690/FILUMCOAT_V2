import { formatDozens, formatQty } from '@/utils/formatQty'

// jsPDF se carga solo cuando se pide el PDF (no pesa en el bundle inicial)
export async function downloadOrderPdf({ items, notes, clientCode, totalUnits }) {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF()
  const margin = 15
  let y = 20

  const ensureSpace = (needed = 8) => {
    if (y + needed > 280) {
      doc.addPage()
      y = 20
    }
  }

  doc.setFontSize(18)
  doc.text('FILUMCOAT - Resumen de pedido', margin, y)
  y += 9

  doc.setFontSize(10)
  doc.text(`Fecha: ${new Date().toLocaleString('es-CO')}`, margin, y)
  y += 6
  if (clientCode) {
    doc.text(`Código de cliente: ${clientCode}`, margin, y)
    y += 6
  }
  y += 6

  doc.setFontSize(12)
  doc.text('Productos', margin, y)
  y += 8

  doc.setFontSize(10)
  items.forEach((item, index) => {
    ensureSpace(14)
    doc.text(
      `${index + 1}. ${item.name} (${item.sku}) - Presentación ${item.presentation}`,
      margin,
      y,
    )
    y += 5
    doc.text(`Cantidad: ${formatQty(item.quantity)}`, margin + 5, y)
    y += 8
  })

  if (notes?.trim()) {
    ensureSpace(14)
    doc.setFontSize(12)
    doc.text('Notas adicionales', margin, y)
    y += 7
    doc.setFontSize(10)
    doc.splitTextToSize(notes.trim(), 180).forEach((line) => {
      ensureSpace()
      doc.text(line, margin, y)
      y += 5
    })
    y += 4
  }

  ensureSpace(24)
  y += 4
  doc.setFontSize(12)
  doc.text('Resumen', margin, y)
  y += 7
  doc.setFontSize(10)
  doc.text(`Total de productos: ${items.length}`, margin, y)
  y += 5
  doc.text(`Unidades totales: ${totalUnits}`, margin, y)
  y += 5
  doc.text(`Docenas totales: ${formatDozens(totalUnits)}`, margin, y)

  doc.save(`pedido-filumcoat-${new Date().toISOString().slice(0, 10)}.pdf`)
}