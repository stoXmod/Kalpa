import { useState } from 'react'
import { byId, mainImage } from '@/data/catalog'
import { useKalpa } from '@/state/kalpa-store'
import { formatLKR } from '@/lib/format'
import { ProductDetailPopup } from './ProductDetailPopup'

export function BudgetBundleCard({
  productIds,
  itemsTotal,
  deliveryFee,
  total,
  label = 'Budget pick',
  budget,
}: {
  productIds: string[]
  itemsTotal: number
  deliveryFee: number
  total: number
  label?: string
  budget?: number
}) {
  const [openId, setOpenId] = useState<string | null>(null)
  const addToCart = useKalpa((s) => s.addToCart)
  const setCartOpen = useKalpa((s) => s.setCartOpen)
  const products = productIds.map(byId).filter((p): p is NonNullable<typeof p> => !!p)

  const addAll = () => {
    products.forEach((p) => addToCart(p.id))
  }

  return (
    <div
      className="bg-white p-3.5 max-w-[360px] flex flex-col gap-3"
      style={{ border: '1.5px solid var(--color-kalpa-purple)', borderRadius: 10 }}
    >
      <div className="flex items-center justify-between">
        <span
          className="inline-flex items-center text-[10px] font-bold text-white px-2 py-[3px]"
          style={{ background: 'var(--color-kalpa-purple)', borderRadius: 4 }}
        >
          {label.toUpperCase()}
        </span>
        <span className="text-[11px]" style={{ color: 'var(--color-kalpa-mute)' }}>
          {products.length} item{products.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="flex flex-col gap-2">
        {products.map((p) => (
          <div key={p.id} className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setOpenId(p.id)}
              className="relative shrink-0 overflow-hidden group"
              style={{ borderRadius: 6, border: '1px solid var(--color-kalpa-line)' }}
            >
              <img
                src={mainImage(p)}
                alt={p.name}
                draggable={false}
                className="h-12 w-12 object-cover transition-transform group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <span className="text-[8px] font-bold text-white uppercase tracking-wider">
                  View
                </span>
              </div>
            </button>
            <span
              className="text-[13px] font-medium line-clamp-2 flex-1"
              style={{ color: 'var(--color-kalpa-ink)' }}
            >
              {p.name}
            </span>
            <span
              className="text-[13px] font-semibold shrink-0"
              style={{ color: 'var(--color-kalpa-ink)' }}
            >
              {formatLKR(p.price.amount)}
            </span>
          </div>
        ))}
      </div>

      <div
        className="pt-2.5 flex flex-col gap-1 text-[12px]"
        style={{ borderTop: '1px dashed var(--color-kalpa-line)' }}
      >
        <div
          className="flex justify-between text-[14px] font-bold mt-1"
          style={{ color: 'var(--color-kalpa-purple)' }}
        >
          <span>Total</span>
          <span>{formatLKR(itemsTotal)}</span>
        </div>
        {budget !== undefined && itemsTotal > budget && (
          <div
            className="mt-1 text-[12px]"
            style={{
              color: '#854F0B',
              background: '#FFFDE7',
              borderRadius: 4,
              padding: '4px 10px',
            }}
          >
            ⚠ {formatLKR(itemsTotal - budget)} over budget
          </div>
        )}
      </div>

      <button
        onClick={addAll}
        className="w-full text-[13px] font-bold transition-colors"
        style={{
          background: 'var(--color-kalpa-yellow)',
          color: 'var(--color-kalpa-ink)',
          borderRadius: 6,
          minHeight: 44,
        }}
      >
        Add all to cart
      </button>

      {openId && (
        <ProductDetailPopup
          product={products.find((p) => p.id === openId)!}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  )
}
