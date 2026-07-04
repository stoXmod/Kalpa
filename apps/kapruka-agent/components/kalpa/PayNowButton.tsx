import { useEffect, useState } from 'react'
import { t } from '@/data/i18n'
import { useKalpa } from '@/state/kalpa-store'
import { formatLKR } from '@/lib/format'

export function PayNowButton({
  refNo,
  total,
  items,
  deliveryFee,
  expiresAt,
  paymentUrl,
  onMount,
}: {
  refNo: string
  total: number
  items: number
  deliveryFee: number
  expiresAt: number
  paymentUrl?: string
  onMount?: () => void
}) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    onMount?.()
  }, [onMount])

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const remainingMs = Math.max(0, expiresAt - now)
  const mins = Math.floor(remainingMs / 60000)
  const secs = Math.floor((remainingMs % 60000) / 1000)
  const expired = remainingMs === 0
  const warning = remainingMs < 5 * 60 * 1000
  const safeTotal = total || 0
  const safeDelivery = deliveryFee || 0
  const itemsTotal = Math.max(0, safeTotal - safeDelivery)

  return (
    <div
      className="bg-white p-4 max-w-[360px]"
      style={{
        border: '1.5px solid var(--color-kalpa-purple)',
        borderRadius: 10,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px]" style={{ color: 'var(--color-kalpa-mute)' }}>
          {tr.orderRef}: {refNo}
        </span>
        <span className="text-[18px] font-bold" style={{ color: 'var(--color-kalpa-purple)' }}>
          {formatLKR(total)}
        </span>
      </div>
      <p className="text-[12px] mt-2" style={{ color: 'var(--color-kalpa-mute)' }}>
        Items: {formatLKR(itemsTotal)} · Delivery: {formatLKR(deliveryFee)} · {items} item
        {items === 1 ? '' : 's'}
      </p>
      {!expired && (
        <p
          className="text-[12px] mt-2"
          style={{ color: warning ? 'var(--color-kalpa-red)' : 'var(--color-kalpa-amber-text)' }}
        >
          ⏱ {tr.priceLocked} {mins}:{secs.toString().padStart(2, '0')}
        </p>
      )}
      {expired ? (
        <p className="mt-3 text-[13px]" style={{ color: 'var(--color-kalpa-red)' }}>
          This payment link has expired. Start a new order.
        </p>
      ) : paymentUrl ? (
        <a
          href={paymentUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex w-full items-center justify-center h-11 text-[15px] font-bold"
          style={{
            background: 'var(--color-kalpa-yellow)',
            color: 'var(--color-kalpa-ink)',
            borderRadius: 8,
          }}
        >
          {tr.payNow}
        </a>
      ) : (
        // NEVER fall back to a generic/guessed URL (e.g. the site homepage).
        // A "Pay now" button that silently opens the wrong page is worse than
        // no button at all — it looks like it worked while sending the user
        // nowhere near actual checkout. Surface the failure instead.
        <p className="mt-3 text-[13px]" style={{ color: 'var(--color-kalpa-red)' }}>
          Checkout link unavailable right now — ask Kalpa to resend it or say &quot;retry
          checkout&quot;.
        </p>
      )}
    </div>
  )
}
