export function formatLKR(n: number): string {
  return `LKR ${n.toLocaleString('en-US')}`
}

export function formatMoney(m: { amount: number; currency: string }): string {
  return `${m.currency} ${m.amount.toLocaleString('en-US')}`
}

export function formatLKRShort(n: number): string {
  if (n >= 1000) return `LKR ${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`
  return `LKR ${n}`
}

export function timeOf(ts: number): string {
  const d = new Date(ts)
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
}

export function isFirefox(): boolean {
  if (typeof navigator === 'undefined') return false
  return /firefox/i.test(navigator.userAgent)
}
