/** A 股：红涨绿跌 */
export function pctClass(pct) {
  const n = Number(pct)
  if (Number.isNaN(n) || n === 0) return ''
  return n > 0 ? 'text-up' : 'text-down'
}

export function formatPct(pct) {
  const n = Number(pct)
  if (Number.isNaN(n)) return '-'
  const sign = n > 0 ? '+' : ''
  return `${sign}${n.toFixed(2)}%`
}

export function formatPrice(price) {
  const n = Number(price)
  if (Number.isNaN(n)) return '-'
  return n.toFixed(2)
}

export function formatDateTime(iso) {
  if (!iso) return '-'
  try {
    return new Date(iso).toLocaleString('zh-CN')
  } catch {
    return iso
  }
}
