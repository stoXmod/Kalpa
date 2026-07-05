import { useEffect, useRef, useState } from 'react'
import { Check, X, AlertTriangle } from 'lucide-react'
import { t } from '@/data/i18n'
import { useKalpa } from '@/state/kalpa-store'
import { formatLKR } from '@/lib/format'

export type DeliveryInfo = {
  status: 'ok' | 'error'
  city: string
  date: string
  fee?: number
  reason?: string
  nextAvailable?: string
  perishable?: boolean
}

export function DeliveryStatus({
  info,
  onSendMessage,
}: {
  info: DeliveryInfo
  onSendMessage?: (text: string) => void
}) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const updateStore = useKalpa.getState()
  // Fire-once guard — without it a slow response left this button fully
  // clickable, and a re-click sent a genuine duplicate "use this date" turn.
  // React state is checked via a closure that can be stale across two rapid,
  // separate click dispatches before a re-render lands — acceptedRef is
  // synchronous and closes that window for real.
  const [accepted, setAccepted] = useState(false)
  const acceptedRef = useRef(false)

  useEffect(() => {
    if (info.status === 'ok') {
      // 1. Update delivery rate in session
      const currentDelivery = updateStore.delivery
      if (currentDelivery && currentDelivery.rate_lkr !== info.fee) {
        updateStore.setDelivery({
          ...currentDelivery,
          rate_lkr: info.fee,
        })
      }

      // 2. Mark all items as deliveryChecked
      const needsUpdate = updateStore.cart.some((item) => !item.deliveryChecked)
      if (needsUpdate) {
        // We don't have a bulk update for cart items yet, but we can use setQty(id, qty) or similar
        // Actually, let's just mark them via a manual set if needed,
        // but it's better to add a bulk marker to store.
        // For now, let's just update the store state directly if it's safe.
        const newCart = updateStore.cart.map((item) => ({ ...item, deliveryChecked: true }))
        useKalpa.setState({ cart: newCart })
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [info.status, info.fee, info.city, info.date])

  const onAcceptNextDate = () => {
    if (acceptedRef.current) return
    if (info.nextAvailable) {
      acceptedRef.current = true
      setAccepted(true)
      const currentDelivery = updateStore.delivery
      if (currentDelivery) {
        updateStore.setDelivery({
          ...currentDelivery,
          date: info.nextAvailable,
        })
      }
      onSendMessage?.(`Okay, please use ${info.nextAvailable} for delivery.`)
    }
  }

  if (info.status === 'ok') {
    return (
      <div
        className="rounded-lg px-4 py-3 max-w-[420px] kalpa-msg-in"
        style={{ background: 'var(--color-kalpa-green-bg)' }}
      >
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11px] font-semibold text-white"
            style={{ background: 'var(--color-kalpa-green)' }}
          >
            <Check className="h-3 w-3" /> {tr.deliveryConfirmed}
          </span>
        </div>
        <p className="text-[12px] mt-1.5" style={{ color: '#444' }}>
          {info.fee ? `${formatLKR(info.fee)} · ` : ''}
          {info.city} · {info.date}
        </p>
        {Boolean((info as Record<string, unknown>).perishable) && (
          <div
            className="mt-2 flex gap-2 text-[12px] px-2.5 py-2 rounded"
            style={{
              background: 'var(--color-kalpa-amber-bg)',
              color: 'var(--color-kalpa-amber-text)',
            }}
          >
            <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0" />
            <span>{tr.perishableWarning}</span>
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className="rounded-lg px-4 py-3 max-w-[420px] kalpa-msg-in"
      style={{
        background: 'var(--color-kalpa-surface)',
        border: '1px solid var(--color-kalpa-line)',
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11px] font-semibold text-white"
          style={{ background: '#888888' }}
        >
          <X className="h-3 w-3" /> {tr.notAvailableOn} {info.date}
        </span>
      </div>
      <p className="text-[12px] mt-1.5" style={{ color: 'var(--color-kalpa-mute)' }}>
        {info.reason || "We can't deliver to this city on the selected date."}
      </p>
      {info.nextAvailable && (
        <div
          className="mt-3 flex items-center justify-between gap-2 border-t pt-2"
          style={{ borderColor: 'var(--color-kalpa-line)' }}
        >
          <span className="text-[12px] font-medium" style={{ color: 'var(--color-kalpa-ink)' }}>
            Next available: {info.nextAvailable}
          </span>
          <button
            onClick={onAcceptNextDate}
            disabled={accepted}
            className="text-[12px] font-bold px-3 py-1.5 rounded disabled:cursor-not-allowed disabled:opacity-50"
            style={{
              background: 'var(--color-kalpa-purple)',
              color: '#fff',
            }}
          >
            {tr.useThisDate}
          </button>
        </div>
      )}
    </div>
  )
}
