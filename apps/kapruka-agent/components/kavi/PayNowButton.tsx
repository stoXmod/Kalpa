import { useEffect, useState } from 'react'
import { t } from '@/data/i18n'
import { useKavi } from '@/state/kavi-store'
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
  const lang = useKavi((s) => s.language)
  const tr = t[lang]
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    onMount?.()
  }, [])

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
        border: '1.5px solid var(--color-kavi-purple)',
        borderRadius: 10,
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px]" style={{ color: 'var(--color-kavi-mute)' }}>
          {tr.orderRef}: {refNo}
        </span>
        <span className="text-[18px] font-bold" style={{ color: 'var(--color-kavi-purple)' }}>
          {formatLKR(total)}
        </span>
      </div>
      <p className="text-[12px] mt-2" style={{ color: 'var(--color-kavi-mute)' }}>
        Items: {formatLKR(itemsTotal)} · Delivery: {formatLKR(deliveryFee)} · {items} item
        {items === 1 ? '' : 's'}
      </p>
      {!expired && (
        <p
          className="text-[12px] mt-2"
          style={{ color: warning ? 'var(--color-kavi-red)' : 'var(--color-kavi-amber-text)' }}
        >
          ⏱ {tr.priceLocked} {mins}:{secs.toString().padStart(2, '0')}
        </p>
      )}
      {expired ? (
        <p className="mt-3 text-[13px]" style={{ color: 'var(--color-kavi-red)' }}>
          This payment link has expired. Start a new order.
        </p>
      ) : (
        <a
          href={paymentUrl || 'https://www.kapruka.com/'}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex w-full items-center justify-center h-11 text-[15px] font-bold"
          style={{
            background: 'var(--color-kavi-yellow)',
            color: 'var(--color-kavi-ink)',
            borderRadius: 8,
          }}
        >
          {tr.payNow}
        </a>
      )}
    </div>
  )
}
