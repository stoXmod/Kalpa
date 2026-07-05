'use client'

import { useRef, useState } from 'react'
import { useKalpa } from '@/state/kalpa-store'
import { byId } from '@/data/catalog'
import { formatLKR } from '@/lib/format'

interface CheckoutSummaryCardProps {
  onSendMessage?: (text: string) => void
}

function formatDate(d: string | null | undefined): string {
  if (!d) return '—'
  const dt = new Date(d + 'T00:00:00')
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function CheckoutSummaryCard({ onSendMessage }: CheckoutSummaryCardProps) {
  // Fire-once guard — CRITICAL here specifically. Without this, a slow
  // response left "Confirm & Place Order" fully clickable, and a second
  // click (real duplicate, not a race) triggered a second genuine
  // 'kapruka_create_order' call — an actual duplicate order, not just a
  // duplicate chat message. React state alone is checked via a closure that
  // can be stale across two rapid, separate click dispatches before a
  // re-render lands — clickedRef is synchronous and closes that window.
  const [clicked, setClicked] = useState<'confirm' | 'edit' | null>(null)
  const clickedRef = useRef<'confirm' | 'edit' | null>(null)

  // FROZEN SNAPSHOT, not a live subscription. This card renders once per
  // 'show_order_summary' tool call and must keep showing exactly what was
  // being confirmed at that moment. If it read the store reactively, placing
  // the order (which resets cart/recipient/delivery/sender/giftMessage back
  // to initial state via clearCartAfterOrder()) would retroactively blank
  // out this already-shown card — the "Placing order…" button would sit
  // above a summary that suddenly shows LKR 0 / empty fields, right as the
  // user watches. The lazy useState initializer runs exactly once, on this
  // component's first mount, capturing the state as it was right then.
  const [snapshot] = useState(() => {
    const s = useKalpa.getState()
    return {
      cart: s.cart,
      recipient: s.recipient,
      delivery: s.delivery,
      sender: s.sender,
      giftMessage: s.giftMessage,
    }
  })
  const { cart, recipient, delivery, sender, giftMessage } = snapshot

  // Build line items from cart + dynamic catalog
  const lineItems = cart.map((c) => {
    const cached = byId(c.productId)
    const name = (c as Record<string, unknown>).product
      ? (((c as Record<string, unknown>).product as Record<string, unknown>).name as string)
      : (cached?.name ?? 'Product')
    const price = (c as Record<string, unknown>).product
      ? (((c as Record<string, unknown>).product as Record<string, unknown>).price as {
          amount: number
        })
      : cached?.price
    const unitPrice = price?.amount ?? 0
    return {
      name,
      qty: c.qty,
      unitPrice,
      subtotal: unitPrice * c.qty,
      icingText: c.icingText,
    }
  })

  const itemsTotal = lineItems.reduce((s, l) => s + l.subtotal, 0)
  const deliveryFee = delivery?.rate_lkr ?? 0
  const grandTotal = itemsTotal + deliveryFee

  return (
    <div
      className="w-full max-w-[400px] rounded-xl overflow-hidden"
      style={{ border: '1.5px solid var(--color-kalpa-purple)' }}
    >
      {/* Header */}
      <div
        className="px-4 py-3 flex items-center gap-2"
        style={{ background: 'var(--color-kalpa-purple)' }}
      >
        <span className="text-white text-[15px] font-semibold">🛍️ Order Summary</span>
      </div>

      <div className="bg-white px-4 py-3 flex flex-col gap-3">
        {/* Cart items */}
        <section>
          <p
            className="text-[11px] font-semibold uppercase tracking-wide mb-2"
            style={{ color: 'var(--color-kalpa-mute)' }}
          >
            Items
          </p>
          <div className="flex flex-col gap-1.5">
            {lineItems.map((l, i) => (
              <div key={i} className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p
                    className="text-[13px] font-medium leading-tight"
                    style={{ color: 'var(--color-kalpa-ink)' }}
                  >
                    {l.name}
                  </p>
                  {l.icingText && (
                    <p className="text-[11px] mt-0.5" style={{ color: 'var(--color-kalpa-mute)' }}>
                      Icing: &quot;{l.icingText}&quot;
                    </p>
                  )}
                  {l.qty > 1 && (
                    <p className="text-[11px]" style={{ color: 'var(--color-kalpa-mute)' }}>
                      {formatLKR(l.unitPrice)} × {l.qty}
                    </p>
                  )}
                </div>
                <span
                  className="text-[13px] font-semibold shrink-0"
                  style={{ color: 'var(--color-kalpa-ink)' }}
                >
                  {formatLKR(l.subtotal)}
                </span>
              </div>
            ))}
          </div>
        </section>

        <div style={{ borderTop: '1px solid var(--color-kalpa-border)' }} />

        {/* Pricing */}
        <section className="flex flex-col gap-1">
          <div className="flex justify-between text-[13px]">
            <span style={{ color: 'var(--color-kalpa-mute)' }}>Items subtotal</span>
            <span style={{ color: 'var(--color-kalpa-ink)' }}>{formatLKR(itemsTotal)}</span>
          </div>
          <div className="flex justify-between text-[13px]">
            <span style={{ color: 'var(--color-kalpa-mute)' }}>Delivery fee</span>
            <span style={{ color: 'var(--color-kalpa-ink)' }}>
              {deliveryFee > 0 ? formatLKR(deliveryFee) : '—'}
            </span>
          </div>
          <div className="flex justify-between text-[15px] font-bold mt-1">
            <span style={{ color: 'var(--color-kalpa-ink)' }}>Total</span>
            <span style={{ color: 'var(--color-kalpa-purple)' }}>{formatLKR(grandTotal)}</span>
          </div>
        </section>

        <div style={{ borderTop: '1px solid var(--color-kalpa-border)' }} />

        {/* Delivery details */}
        <section className="flex flex-col gap-1">
          <p
            className="text-[11px] font-semibold uppercase tracking-wide mb-1"
            style={{ color: 'var(--color-kalpa-mute)' }}
          >
            Delivery
          </p>
          <Row label="Date" value={formatDate(delivery?.date)} />
          <Row label="City" value={delivery?.city ?? '—'} />
          {delivery?.address && <Row label="Address" value={delivery.address} />}
          {delivery?.location_type && delivery.location_type !== 'house' && (
            <Row label="Type" value={delivery.location_type} />
          )}
          {delivery?.instructions && <Row label="Note" value={delivery.instructions} />}
        </section>

        <div style={{ borderTop: '1px solid var(--color-kalpa-border)' }} />

        {/* Recipient */}
        <section className="flex flex-col gap-1">
          <p
            className="text-[11px] font-semibold uppercase tracking-wide mb-1"
            style={{ color: 'var(--color-kalpa-mute)' }}
          >
            Recipient
          </p>
          <Row label="Name" value={recipient?.name ?? '—'} />
          {recipient?.phone && <Row label="Phone" value={recipient.phone} />}
        </section>

        {/* Sender */}
        {sender && (
          <>
            <div style={{ borderTop: '1px solid var(--color-kalpa-border)' }} />
            <section className="flex flex-col gap-1">
              <p
                className="text-[11px] font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--color-kalpa-mute)' }}
              >
                From
              </p>
              <Row label="Name" value={sender.anonymous ? 'Anonymous 🎭' : sender.name} />
              {sender.email && <Row label="Email" value={sender.email} />}
            </section>
          </>
        )}

        {/* Gift message */}
        {giftMessage && (
          <>
            <div style={{ borderTop: '1px solid var(--color-kalpa-border)' }} />
            <section>
              <p
                className="text-[11px] font-semibold uppercase tracking-wide mb-1"
                style={{ color: 'var(--color-kalpa-mute)' }}
              >
                Gift Message
              </p>
              <p
                className="text-[13px] italic leading-relaxed"
                style={{ color: 'var(--color-kalpa-ink)' }}
              >
                &quot;{giftMessage}&quot;
              </p>
            </section>
          </>
        )}

        <div style={{ borderTop: '1px solid var(--color-kalpa-border)' }} />

        {/* CTA */}
        <button
          onClick={() => {
            if (clickedRef.current) return
            clickedRef.current = 'confirm'
            setClicked('confirm')
            onSendMessage?.('Yes, confirm my order and place it.')
          }}
          disabled={!!clicked}
          className="w-full h-11 rounded-lg text-[15px] font-bold transition-opacity active:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
          style={{ background: 'var(--color-kalpa-yellow)', color: 'var(--color-kalpa-ink)' }}
        >
          {clicked === 'confirm' ? 'Placing order…' : '✅ Confirm & Place Order'}
        </button>
        <button
          onClick={() => {
            if (clickedRef.current) return
            clickedRef.current = 'edit'
            setClicked('edit')
            onSendMessage?.('I need to change something in my order.')
          }}
          disabled={!!clicked}
          className="w-full h-9 rounded-lg text-[13px] font-medium transition-opacity active:opacity-80 disabled:cursor-not-allowed disabled:opacity-60"
          style={{
            background: 'transparent',
            color: 'var(--color-kalpa-mute)',
            border: '1px solid var(--color-kalpa-border)',
          }}
        >
          Edit order
        </button>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-2 text-[13px]">
      <span className="w-16 shrink-0" style={{ color: 'var(--color-kalpa-mute)' }}>
        {label}
      </span>
      <span className="font-medium" style={{ color: 'var(--color-kalpa-ink)' }}>
        {value}
      </span>
    </div>
  )
}
