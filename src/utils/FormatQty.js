export const UNITS_PER_DOZEN = 12

export function formatDozens(units) {
  const dozens = units / UNITS_PER_DOZEN
  return Number.isInteger(dozens) ? String(dozens) : dozens.toFixed(1)
}

export function formatQty(units) {
  const dozens = formatDozens(units)
  return `${units} unidades (${dozens} ${dozens === '1' ? 'docena' : 'docenas'})`
}