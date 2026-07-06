import { t } from '@/data/i18n'
import { useKalpa } from '@/state/kalpa-store'
import { formatLKR } from '@/lib/format'
import { RotateCcw } from 'lucide-react'

// A single real event from the order's full activity log, e.g.
// "Kapruka Flower Shop, Flower Arrangement is preparing" at a specific
// timestamp. The real Kapruka backend returns MANY of these — spanning
// multiple vendors/warehouses for a multi-item order — not just 5 generic
// milestones. Confirmed by inspecting a comparable tracking UI built on the
// same backend: it shows a full chronological timeline, not a fixed
// Placed/Confirmed/Preparing/Out-for-delivery/Delivered strip.
export type OrderEvent = {
  label: string
  timestamp?: string
}

interface OrderTrackerProps {
  refNo: string
  status?: string
  step: number
  items?: Array<{
    product_id: string
    name: string
    quantity: number
    selling_price: number
  }>
  // One entry per displayed step (Placed/Confirmed/Preparing/Out for
  // delivery/Delivered), only when the API actually provides a per-step
  // timeline — shown next to a completed step's label when present. Used
  // ONLY as a fallback when `events` (the real, full activity log) isn't
  // available.
  stepDates?: (string | undefined)[]
  // The full, real event log when the API provides one — shows EVERY
  // event with its own label and timestamp, not just 5 collapsed
  // milestones. Takes priority over the fixed 5-step view when present.
  events?: OrderEvent[]
  onReorder?: (items: Record<string, unknown>[]) => void
}

// Same day-shift bug this app already guards against elsewhere (see
// CheckoutSummaryCard's formatDate): a date-only string like "2026-05-21"
// gets parsed by `new Date(...)` as UTC MIDNIGHT, and a full timestamp near
// a day boundary can shift to the NEXT calendar day once displayed in
// whatever timezone the VIEWER's browser happens to be in — not
// necessarily Sri Lanka's, which is what the model (reading the raw date
// components directly, no conversion) is actually reasoning in. Both
// produce a date that visibly disagrees with the model's own text.
function formatStepDate(raw: string): string {
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw)

  if (dateOnly) {
    // No time component in the source at all — parse as LOCAL (not UTC, no
    // day-shift risk) and never show a fabricated "12:00 AM".
    const d = new Date(raw + 'T00:00:00')
    if (isNaN(d.getTime())) return raw
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  }

  const d = new Date(raw)
  if (isNaN(d.getTime())) return raw

  // Some fields come through as a full ISO string padded with a fake
  // "T00:00:00" (or similar) even though there's no real time behind it —
  // e.g. "2026-06-24T00:00:00Z" for a field that's actually just a date.
  // No genuine delivery/status event realistically lands on the exact
  // second of midnight, so treat an exact 00:00:00 (checked in Sri Lanka
  // time, the timezone that matters here) as "no real time" and fall back
  // to a date-only display instead of showing a fabricated "12:00 AM".
  const colomboParts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Colombo',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).formatToParts(d)
  const hh = colomboParts.find((p) => p.type === 'hour')?.value
  const mm = colomboParts.find((p) => p.type === 'minute')?.value
  const ss = colomboParts.find((p) => p.type === 'second')?.value
  const isExactMidnight = (hh === '00' || hh === '24') && mm === '00' && ss === '00'

  if (isExactMidnight) {
    return d.toLocaleDateString('en-US', {
      timeZone: 'Asia/Colombo',
      month: 'short',
      day: 'numeric',
    })
  }

  // Render in Sri Lanka's timezone specifically, not the viewer's browser
  // timezone — the business (and the model) operate in Asia/Colombo, so
  // that's the calendar day that must match, regardless of who's looking.
  return d.toLocaleString('en-US', {
    timeZone: 'Asia/Colombo',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function OrderTracker({
  refNo,
  status,
  step,
  items = [],
  stepDates,
  events,
  onReorder,
}: OrderTrackerProps) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const steps = ['Placed', 'Confirmed', 'Preparing', 'Out for delivery', 'Delivered']
  const hasFullTimeline = Array.isArray(events) && events.length > 0

  return (
    <div
      className="bg-white p-4 max-w-[420px] kalpa-msg-in"
      style={{ border: '1px solid var(--color-kalpa-line)', borderRadius: 10 }}
    >
      <div className="flex justify-between items-start mb-3 gap-2">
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
        {status && (
          <span
            className="shrink-0 text-[10px] font-bold uppercase tracking-wide px-2 py-1 rounded-full"
            style={{ background: 'var(--color-kalpa-surface)', color: 'var(--color-kalpa-ink)' }}
          >
            {status}
          </span>
        )}
      </div>

      {hasFullTimeline ? (
        // The REAL, full activity log — every event the API actually
        // returned, not collapsed into 5 generic milestones. A multi-item
        // order naturally has several vendors/warehouses each reporting
        // their own events (e.g. "Kapruka Flower Shop, Flower Arrangement
        // is preparing" alongside "Kapruka Warehouse, Order Prepared") —
        // showing all of them, in order, is the whole point.
        <>
          <p
            className="text-[11px] font-bold uppercase tracking-wider mb-2"
            style={{ color: 'var(--color-kalpa-mute)' }}
          >
            Timeline
          </p>
          <ol className="flex flex-col gap-3">
            {events!.map((ev, i) => (
              <li key={i} className="flex items-start gap-3">
                <span
                  className="inline-flex items-center justify-center rounded-full shrink-0 mt-0.5"
                  style={{ width: 8, height: 8, background: 'var(--color-kalpa-purple)' }}
                />
                <span className="flex flex-col">
                  <span
                    className="text-[13px] font-semibold"
                    style={{ color: 'var(--color-kalpa-ink)' }}
                  >
                    {ev.label}
                  </span>
                  {ev.timestamp && (
                    <span className="text-[11px]" style={{ color: 'var(--color-kalpa-mute)' }}>
                      {formatStepDate(ev.timestamp)}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <ol className="flex flex-col gap-2.5">
          {steps.map((label, i) => {
            const done = i <= step
            const current = i === step
            return (
              <li key={label} className="flex items-center gap-3">
                <span
                  className="inline-flex items-center justify-center text-[10px] font-bold rounded-full transition-colors shrink-0"
                  style={{
                    width: 20,
                    height: 20,
                    background: done ? 'var(--color-kalpa-purple)' : 'var(--color-kalpa-line)',
                    color: done ? '#fff' : 'var(--color-kalpa-mute)',
                  }}
                >
                  {done ? '✓' : i + 1}
                </span>
                <span className="flex flex-col">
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
                  {done && stepDates?.[i] && (
                    <span className="text-[11px]" style={{ color: 'var(--color-kalpa-mute)' }}>
                      {formatStepDate(stepDates[i]!)}
                    </span>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
      )}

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
