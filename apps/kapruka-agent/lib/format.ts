export function formatLKR(n: number | undefined | null): string {
  if (n == null || isNaN(n)) return ''
  return `LKR ${n.toLocaleString('en-US')}`
}

export function formatMoney(m: { amount: number; currency: string } | undefined | null): string {
  if (!m || m.amount == null || isNaN(m.amount)) return ''
  return `${m.currency} ${m.amount.toLocaleString('en-US')}`
}

export function formatLKRShort(n: number): string {
  if (n >= 1000) return `LKR ${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`
  return `LKR ${n}`
}

export function timeOf(ts: number): string {
  const d = new Date(ts)
  const now = new Date()

  const dDate = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  const diffTime = nowDate.getTime() - dDate.getTime()
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))

  const timeString = d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })

  if (diffDays === 0) {
    return timeString
  } else if (diffDays === 1) {
    return `Yesterday ${timeString}`
  } else if (diffDays < 7) {
    const dayOfWeek = d.toLocaleDateString('en-US', { weekday: 'long' })
    return `${dayOfWeek} ${timeString}`
  } else {
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${yyyy}/${mm}/${dd} ${timeString}`
  }
}

export function isFirefox(): boolean {
  if (typeof navigator === 'undefined') return false
  return /firefox/i.test(navigator.userAgent)
}
