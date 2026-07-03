import { t } from '@/data/i18n'
import { useKalpa } from '@/state/kalpa-store'
import { formatLKR } from '@/lib/format'
import { RotateCcw } from 'lucide-react'

interface OrderTrackerProps {
  refNo: string
  step: number
  items?: Array<{
    product_id: string
    name: string
    quantity: number
    selling_price: number
  }>
  onReorder?: (items: Record<string, unknown>[]) => void
}

export function OrderTracker({ refNo, step, items = [], onReorder }: OrderTrackerProps) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const steps = ['Placed', 'Confirmed', 'Preparing', 'Out for delivery', 'Delivered']

  return (
    <div
      className="bg-white p-4 max-w-[420px] kalpa-msg-in"
      style={{ border: '1px solid var(--color-kalpa-line)', borderRadius: 10 }}
    >
      <div className="flex justify-between items-start mb-3">
        <div>
          <p
            className="text-[11px] font-bold uppercase tracking-wider"
            style={{ color: 'var(--color-kalpa-mute)' }}
          >
            Status Update
          </p>
          <p className="text-[14px] font-bold" style={{ color: 'var(--color-kalpa-ink)' }}>
            {tr.orderRef}: {refNo}
          </p>
        </div>
      </div>

      <ol className="flex flex-col gap-2.5">
        {steps.map((label, i) => {
          const done = i <= step
          const current = i === step
          return (
            <li key={label} className="flex items-center gap-3">
              <span
                className="inline-flex items-center justify-center text-[10px] font-bold rounded-full transition-colors"
                style={{
                  width: 20,
                  height: 20,
                  background: done ? 'var(--color-kalpa-purple)' : 'var(--color-kalpa-line)',
                  color: done ? '#fff' : 'var(--color-kalpa-mute)',
                }}
              >
                {done ? '✓' : i + 1}
              </span>
              <span
                className="text-[13px]"
                style={{
                  color: current
                    ? 'var(--color-kalpa-purple)'
                    : done
                      ? 'var(--color-kalpa-ink)'
                      : 'var(--color-kalpa-mute)',
                  fontWeight: current ? 600 : 400,
                }}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ol>

      {items.length > 0 && (
        <div className="mt-5 pt-4 border-t" style={{ borderColor: 'var(--color-kalpa-line)' }}>
          <p
            className="text-[11px] font-bold uppercase tracking-wider mb-2"
            style={{ color: 'var(--color-kalpa-mute)' }}
          >
            Order Items
          </p>
          <ul className="flex flex-col gap-2">
            {items.map((item, i) => (
              <li key={i} className="flex justify-between text-[12px]">
                <span style={{ color: 'var(--color-kalpa-ink)' }}>
                  {item.quantity}x {item.name}
                </span>
                <span className="font-semibold" style={{ color: 'var(--color-kalpa-mute)' }}>
                  {formatLKR(item.selling_price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <button
            onClick={() => onReorder?.(items)}
            className="mt-4 w-full h-10 inline-flex items-center justify-center gap-2 text-[13px] font-bold rounded-md transition-all active:scale-[0.98]"
            style={{
              background: 'var(--color-kalpa-surface)',
              color: 'var(--color-kalpa-purple)',
              border: '1.5px solid var(--color-kalpa-purple)',
            }}
          >
            <RotateCcw size={14} />
            Reorder these items
          </button>
        </div>
      )}
    </div>
  )
}
