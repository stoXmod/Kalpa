import { Check, X, AlertTriangle } from 'lucide-react'
import type { MessagePart } from '@/state/kavi-store'
import { t } from '@/data/i18n'
import { useKavi } from '@/state/kavi-store'
import { formatLKR } from '@/lib/format'

type DeliveryInfo = Extract<MessagePart, { kind: 'delivery' }>

export function DeliveryStatus({ info }: { info: DeliveryInfo }) {
  const lang = useKavi((s) => s.language)
  const tr = t[lang]

  if (info.status === 'ok') {
    return (
      <div
        className="rounded-lg px-4 py-3 max-w-[420px]"
        style={{ background: 'var(--color-kavi-green-bg)' }}
      >
        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11px] font-semibold text-white"
            style={{ background: 'var(--color-kavi-green)' }}
          >
            <Check className="h-3 w-3" /> {tr.deliveryConfirmed}
          </span>
        </div>
        <p className="text-[12px] mt-1.5" style={{ color: '#444' }}>
          {info.fee ? `${formatLKR(info.fee)} · ` : ''}
          {info.city} · {info.date}
        </p>
        {info.perishable && (
          <div
            className="mt-2 flex gap-2 text-[12px] px-2.5 py-2 rounded"
            style={{
              background: 'var(--color-kavi-amber-bg)',
              color: 'var(--color-kavi-amber-text)',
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
      className="rounded-lg px-4 py-3 max-w-[420px]"
      style={{
        background: 'var(--color-kavi-surface)',
        border: '1px solid var(--color-kavi-line)',
      }}
    >
      <span
        className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] text-[11px] font-semibold text-white"
        style={{ background: '#888888' }}
      >
        <X className="h-3 w-3" /> {tr.notAvailableOn} {info.date}
      </span>
      {info.nextAvailable && (
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-[12px]" style={{ color: 'var(--color-kavi-mute)' }}>
            Next slot: {info.nextAvailable}
          </span>
          <button
            className="text-[12px] font-semibold"
            style={{ color: 'var(--color-kavi-purple)' }}
          >
            {tr.useThisDate}
          </button>
        </div>
      )}
    </div>
  )
}
