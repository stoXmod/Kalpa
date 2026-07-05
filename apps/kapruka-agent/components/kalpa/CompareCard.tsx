import { useState } from 'react'
import { Star } from 'lucide-react'
import { byId, mainImage, type Product } from '@/data/catalog'
import { useKalpa } from '@/state/kalpa-store'
import { formatMoney } from '@/lib/format'
import { t } from '@/data/i18n'
import { CompareDetailPopup } from './CompareDetailPopup'
import { CopyButton } from './CopyButton'

export function CompareCard({
  ids,
  onSendMessage,
}: {
  ids: [string, string]
  onSendMessage?: (text: string) => void
}) {
  const a = byId(ids[0])
  const b = byId(ids[1])
  const lang = useKalpa((s) => s.language)
  const addToCart = useKalpa((s) => s.addToCart)
  const tr = t[lang]
  const [open, setOpen] = useState(false)
  if (!a || !b) return null

  const stockLabel = (p: Product) =>
    !p.in_stock
      ? 'Out'
      : p.stock_level === 'high'
        ? 'High'
        : p.stock_level === 'medium'
          ? 'Medium'
          : 'Low'

  const cell = (p: Product) => (
    <div
      className="flex h-full flex-col bg-white overflow-hidden"
      style={{ border: '1px solid var(--color-kalpa-line)', borderRadius: 8 }}
    >
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="relative h-44 bg-[var(--color-kalpa-surface)] shrink-0 overflow-hidden cursor-pointer"
        aria-label={`Compare ${p.name}`}
      >
        <img
          src={mainImage(p)}
          alt={p.name}
          draggable={false}
          className="w-full h-full object-cover"
        />
        <span
          className="absolute top-1.5 left-1.5 text-[9px] font-semibold px-1.5 py-[2px] rounded-full text-white"
          style={{ background: 'rgba(0,0,0,0.6)' }}
        >
          {tr.clickToView}
        </span>
      </button>

      <div className="p-2.5 flex flex-1 flex-col gap-1.5">
        <div
          className="text-left text-[12px] font-semibold line-clamp-2 hover:underline cursor-pointer mb-1 mt-2"
          style={{ color: 'var(--color-kalpa-ink)' }}
          onClick={() => setOpen(true)}
        >
          {p.name}
          <span className="inline-flex items-center ml-1.5 align-text-bottom translate-y-[2px]">
            <CopyButton text={p.name} tooltip="Copy Title" size={18} />
          </span>
        </div>
        <p className="text-[14px] font-bold" style={{ color: 'var(--color-kalpa-purple)' }}>
          {formatMoney(p.price)}
        </p>
        <dl className="text-[11px] grid gap-0.5">
          {p.attributes.weight && (
            <div className="flex justify-between gap-2">
              <dt style={{ color: 'var(--color-kalpa-mute)' }}>Weight</dt>
              <dd style={{ color: 'var(--color-kalpa-ink)' }}>{p.attributes.weight}</dd>
            </div>
          )}
          <div className="flex justify-between gap-2">
            <dt style={{ color: 'var(--color-kalpa-mute)' }}>Vendor</dt>
            <dd style={{ color: 'var(--color-kalpa-ink)' }}>{p.attributes.vendor}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt style={{ color: 'var(--color-kalpa-mute)' }}>Stock</dt>
            <dd style={{ color: 'var(--color-kalpa-ink)' }}>{stockLabel(p)}</dd>
          </div>
        </dl>
        {p.rating !== null && p.rating > 0 && (
          <div className="flex items-center gap-0.5">
            {[0, 1, 2, 3, 4].map((i) => (
              <Star
                key={i}
                size={11}
                fill={i < Math.round(p.rating!) ? 'var(--color-kalpa-yellow)' : 'transparent'}
                color={
                  i < Math.round(p.rating!)
                    ? 'var(--color-kalpa-yellow)'
                    : 'var(--color-kalpa-line)'
                }
                strokeWidth={1}
              />
            ))}
          </div>
        )}
        <button
          onClick={() => {
            // Matches the carousel's add-to-cart behavior exactly: add the
            // item and let the inline CartAddedBubble confirmation handle
            // the "added!" feedback — do NOT also force-open the cart
            // drawer, which was inconsistent with every other add-to-cart
            // button in the app.
            addToCart(p.id)
            onSendMessage?.(`__cart__:I've added the ${p.name} to my cart.`)
          }}
          disabled={!p.in_stock}
          className="mt-auto h-9 text-[12px] font-bold disabled:opacity-40"
          style={{
            background: 'var(--color-kalpa-yellow)',
            color: 'var(--color-kalpa-ink)',
            borderRadius: 6,
          }}
        >
          {p.in_stock ? tr.addToCart : tr.soldOut}
        </button>
      </div>
    </div>
  )

  return (
    <>
      <div className="flex flex-col gap-2 max-w-[420px]">
        <div className="grid grid-cols-2 gap-2 sm:gap-3 items-stretch">
          {cell(a)}
          {cell(b)}
        </div>
        <button
          onClick={() => setOpen(true)}
          className="h-9 text-[12px] font-semibold"
          style={{
            background: 'transparent',
            color: 'var(--color-kalpa-purple)',
            border: '1px solid var(--color-kalpa-purple)',
            borderRadius: 6,
          }}
        >
          {tr.compareSideBySide}
        </button>
      </div>
      {open && (
        <CompareDetailPopup
          products={[a, b]}
          onClose={() => setOpen(false)}
          onSendMessage={onSendMessage}
        />
      )}
    </>
  )
}
