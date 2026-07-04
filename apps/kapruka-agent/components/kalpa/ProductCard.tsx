import { Star } from 'lucide-react'
import { mainImage, type Product } from '@/data/catalog'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'
import { formatMoney } from '@/lib/format'
import { CopyButton } from './CopyButton'

export function ProductCard({
  product,
  onOpen,
  onAddToCart,
}: {
  product: Product
  onOpen?: () => void
  onAddToCart?: (productName: string) => void
}) {
  const addToCart = useKalpa((s) => s.addToCart)
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const badge = !product.in_stock
    ? { text: tr.soldOut, bg: '#888888' }
    : product.stock_level === 'low'
      ? { text: tr.lowStock, bg: 'var(--color-kalpa-purple)' }
      : { text: tr.inStock, bg: 'var(--color-kalpa-green)' }

  const rating = product.rating
  const showRating = rating !== null && rating > 0
  const filled = showRating ? Math.round(rating!) : 0

  return (
    <div
      className="shrink-0 flex flex-col bg-white overflow-hidden transition-shadow hover:shadow-[var(--shadow-kalpa-hover)]"
      style={{
        width: 180,
        border: '1px solid var(--color-kalpa-line)',
        borderRadius: 8,
      }}
    >
      <button
        type="button"
        onClick={onOpen}
        className="relative block aspect-square w-full overflow-hidden bg-[var(--color-kalpa-surface)]"
      >
        <img
          src={mainImage(product)}
          alt={product.name}
          loading="lazy"
          draggable={false}
          className="h-full w-full object-cover transition-transform hover:scale-105"
        />
        <span
          className="absolute top-1.5 left-1.5 text-[9px] font-semibold px-1.5 py-[2px] rounded-full text-white"
          style={{ background: 'rgba(0,0,0,0.6)' }}
        >
          {tr.clickToView}
        </span>
      </button>
      <div className="flex flex-1 flex-col justify-between p-3">
        <div className="flex flex-col">
          <div className="flex items-start justify-between">
            <span
              className="inline-flex items-center text-[10px] font-semibold text-white px-1.5 py-[2px]"
              style={{ background: badge.bg, borderRadius: 4 }}
            >
              {badge.text}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mb-1 mt-1 w-full">
            <div
              className="text-left text-[13px] font-semibold leading-snug truncate cursor-pointer flex-1"
              style={{ color: 'var(--color-kalpa-ink)' }}
              onClick={onOpen}
              title={product.name}
            >
              {product.name}
            </div>
            <div className="shrink-0">
              <CopyButton text={product.name} tooltip="Copy Title" size={16} />
            </div>
          </div>
          <div className="flex items-baseline gap-1.5 mt-1">
            <span className="text-[15px] font-bold" style={{ color: 'var(--color-kalpa-purple)' }}>
              {formatMoney(product.price)}
            </span>
            {product.compare_at_price && (
              <span
                className="text-[12px] line-through"
                style={{ color: 'var(--color-kalpa-mute)' }}
              >
                {formatMoney(product.compare_at_price)}
              </span>
            )}
          </div>
          {showRating && (
            <div className="flex items-center gap-1 h-[18px] mt-0.5">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star
                  key={i}
                  fill={i < filled ? 'var(--color-kalpa-yellow)' : 'transparent'}
                  strokeWidth={i < filled ? 0 : 1}
                  color={i < filled ? 'var(--color-kalpa-yellow)' : 'var(--color-kalpa-line)'}
                  size={12}
                />
              ))}
              <span className="text-[11px]" style={{ color: 'var(--color-kalpa-mute)' }}>
                ({rating!.toFixed(1)})
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5 pt-2">
          <button
            onClick={onOpen}
            className="w-full text-[12px] font-semibold"
            style={{
              background: 'transparent',
              color: 'var(--color-kalpa-purple)',
              border: '1px solid var(--color-kalpa-purple)',
              borderRadius: 6,
              minHeight: 44,
              padding: '10px 12px',
            }}
          >
            {tr.viewDetails}
          </button>
          <button
            onClick={() => {
              addToCart(product.id)
              onAddToCart?.(product.name)
            }}
            disabled={!product.in_stock}
            className="w-full text-[13px] font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: 'var(--color-kalpa-yellow)',
              color: 'var(--color-kalpa-ink)',
              borderRadius: 6,
              minHeight: 44,
              padding: '10px 12px',
            }}
            onMouseEnter={(e) => {
              if (product.in_stock)
                e.currentTarget.style.background = 'var(--color-kalpa-yellow-hover)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--color-kalpa-yellow)'
            }}
          >
            {tr.addToCart}
          </button>
        </div>
      </div>
    </div>
  )
}
