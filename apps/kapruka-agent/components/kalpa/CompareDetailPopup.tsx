import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { X, Star, ChevronLeft, ChevronRight } from 'lucide-react'
import { mainImage, type Product } from '@/data/catalog'
import { useKalpa } from '@/state/kalpa-store'
import { t, type Dict } from '@/data/i18n'
import { formatMoney } from '@/lib/format'
import { ImageLightbox } from './ImageLightbox'

function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[0, 1, 2, 3, 4].map((i) => (
        <Star
          key={i}
          size={12}
          fill={i < Math.round(rating) ? 'var(--color-kalpa-yellow)' : 'transparent'}
          color={i < Math.round(rating) ? 'var(--color-kalpa-yellow)' : 'var(--color-kalpa-line)'}
          strokeWidth={1}
        />
      ))}
      <span className="text-[11px]" style={{ color: 'var(--color-kalpa-mute)' }}>
        ({rating.toFixed(1)})
      </span>
    </div>
  )
}

const stockLabel = (p: Product, tr: Dict) =>
  !p.in_stock
    ? tr.soldOut
    : p.stock_level === 'high'
      ? tr.inStock
      : p.stock_level === 'medium'
        ? 'Medium'
        : tr.lowStock

function CompareColumn({
  p,
  tr,
  addToCart,
  onClose,
  setZoom,
  onSendMessage,
}: {
  p: Product
  tr: Dict
  addToCart: (id: string) => void
  onClose: () => void
  setZoom: (v: { p: Product; idx: number }) => void
  onSendMessage?: (text: string) => void
}) {
  const gallery = p.images.length > 0 ? p.images : [mainImage(p)]
  const [imgIdx, setImgIdx] = useState(0)

  return (
    <div
      className="flex h-full flex-col bg-white overflow-hidden"
      style={{ border: '1px solid var(--color-kalpa-line)', borderRadius: 8 }}
    >
      <div className="relative h-44 sm:h-56 bg-[var(--color-kalpa-surface)] overflow-hidden shrink-0 group">
        <img
          src={gallery[imgIdx]}
          alt={p.name}
          draggable={false}
          className="w-full h-full object-contain cursor-zoom-in"
          onClick={() => setZoom({ p, idx: imgIdx })}
        />
        <span
          className="absolute top-2 left-2 text-[10px] font-semibold px-1.5 py-[3px] rounded-full text-white pointer-events-none"
          style={{ background: 'rgba(0,0,0,0.6)' }}
        >
          {tr.clickToView}
        </span>
        {gallery.length > 1 && (
          <>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setImgIdx((i) => (i - 1 + gallery.length) % gallery.length)
              }}
              className="absolute left-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-white/90 inline-flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Previous"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation()
                setImgIdx((i) => (i + 1) % gallery.length)
              }}
              className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 rounded-full bg-white/90 inline-flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Next"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
              {gallery.map((_, i) => (
                <span
                  key={i}
                  className="block rounded-full"
                  style={{
                    width: 5,
                    height: 5,
                    background:
                      i === imgIdx ? 'var(--color-kalpa-purple)' : 'rgba(255,255,255,0.75)',
                  }}
                />
              ))}
            </div>
          </>
        )}
      </div>
      <div className="p-3 flex flex-1 flex-col gap-2">
        <h3
          className="text-[14px] font-bold leading-snug"
          style={{ color: 'var(--color-kalpa-ink)' }}
        >
          {p.name}
        </h3>
        <div className="flex items-baseline gap-2">
          <span className="text-[16px] font-bold" style={{ color: 'var(--color-kalpa-purple)' }}>
            {formatMoney(p.price)}
          </span>
          {p.compare_at_price && (
            <span className="text-[12px] line-through" style={{ color: 'var(--color-kalpa-mute)' }}>
              {formatMoney(p.compare_at_price)}
            </span>
          )}
        </div>
        {p.rating !== null && p.rating > 0 && <Stars rating={p.rating} />}
        {p.summary && (
          <p className="text-[12px]" style={{ color: 'var(--color-kalpa-mute)' }}>
            {p.summary}
          </p>
        )}
        <button
          onClick={() => {
            // Matches the carousel's add-to-cart behavior: add the item and
            // send the same cart-added notification so the inline
            // CartAddedBubble confirmation shows, consistent with every
            // other add-to-cart button in the app.
            addToCart(p.id)
            onSendMessage?.(`__cart__:I've added the ${p.name} to my cart.`)
            onClose()
          }}
          disabled={!p.in_stock}
          className="mt-auto w-full h-9 text-[12px] font-bold disabled:opacity-40"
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
}

export function CompareDetailPopup({
  products,
  onClose,
  onSendMessage,
}: {
  products: [Product, Product]
  onClose: () => void
  onSendMessage?: (text: string) => void
}) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const addToCart = useKalpa((s) => s.addToCart)
  const [zoom, setZoom] = useState<{ p: Product; idx: number } | null>(null)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  if (typeof document === 'undefined') return null

  const [a, b] = products

  const rows: Array<{ label: string; a: React.ReactNode; b: React.ReactNode }> = [
    { label: 'Price', a: formatMoney(a.price), b: formatMoney(b.price) },
    { label: tr.category, a: a.category.name, b: b.category.name },
    { label: 'Vendor', a: a.attributes.vendor, b: b.attributes.vendor },
    { label: 'Weight', a: a.attributes.weight || '—', b: b.attributes.weight || '—' },
    { label: 'Stock', a: stockLabel(a, tr), b: stockLabel(b, tr) },
    {
      label: 'Rating',
      a: a.rating ? a.rating.toFixed(1) : '—',
      b: b.rating ? b.rating.toFixed(1) : '—',
    },
    {
      label: 'Ships from',
      a: `${a.shipping.ships_from}${a.shipping.ships_internationally ? ' · Intl' : ' · Local'}`,
      b: `${b.shipping.ships_from}${b.shipping.ships_internationally ? ' · Intl' : ' · Local'}`,
    },
    {
      label: 'Variants',
      a: a.variants.length > 0 ? `${a.variants.length}` : '—',
      b: b.variants.length > 0 ? `${b.variants.length}` : '—',
    },
  ]

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-6 py-6">
      <div
        className="absolute inset-0 kalpa-scrim-in"
        style={{ background: 'rgba(0,0,0,0.55)' }}
        onClick={onClose}
      />
      <div
        className="relative bg-white max-w-[820px] w-full max-h-[88vh] flex flex-col overflow-hidden kalpa-modal-in"
        style={{ borderRadius: 12 }}
        role="dialog"
        aria-label="Compare products"
      >
        <header
          className="flex items-center justify-between px-4 h-12 border-b sticky top-0"
          style={{
            background: 'var(--color-kalpa-purple)',
            borderColor: 'var(--color-kalpa-purple)',
            color: 'white',
          }}
        >
          <span className="text-[14px] font-semibold">Compare</span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 inline-flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3 items-stretch">
            <CompareColumn
              p={a}
              tr={tr}
              addToCart={addToCart}
              onClose={onClose}
              setZoom={setZoom}
              onSendMessage={onSendMessage}
            />
            <CompareColumn
              p={b}
              tr={tr}
              addToCart={addToCart}
              onClose={onClose}
              setZoom={setZoom}
              onSendMessage={onSendMessage}
            />
          </div>

          <section>
            <h3
              className="text-[12px] font-semibold mb-2 uppercase tracking-wide"
              style={{ color: 'var(--color-kalpa-mute)' }}
            >
              {tr.details}
            </h3>
            <div
              className="overflow-hidden"
              style={{ border: '1px solid var(--color-kalpa-line)', borderRadius: 8 }}
            >
              {rows.map((r, i) => (
                <div
                  key={r.label}
                  className="grid grid-cols-[1fr_1fr_1fr] text-[12px]"
                  style={{
                    borderTop: i === 0 ? 'none' : '1px solid var(--color-kalpa-line)',
                    background: i % 2 === 0 ? 'var(--color-kalpa-surface)' : 'white',
                  }}
                >
                  <div
                    className="px-3 py-2 font-semibold"
                    style={{ color: 'var(--color-kalpa-mute)' }}
                  >
                    {r.label}
                  </div>
                  <div className="px-3 py-2" style={{ color: 'var(--color-kalpa-ink)' }}>
                    {r.a}
                  </div>
                  <div
                    className="px-3 py-2"
                    style={{
                      color: 'var(--color-kalpa-ink)',
                      borderLeft: '1px solid var(--color-kalpa-line)',
                    }}
                  >
                    {r.b}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[a, b].map((p) => (
              <div key={p.id}>
                <h4
                  className="text-[12px] font-semibold mb-1"
                  style={{ color: 'var(--color-kalpa-mute)' }}
                >
                  {p.name} — {tr.description}
                </h4>
                {p.description_format === 'html' ? (
                  <div
                    className="text-[12px] leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: p.description }}
                  />
                ) : (
                  <p className="text-[12px] leading-relaxed whitespace-pre-line">{p.description}</p>
                )}
              </div>
            ))}
          </section>
        </div>
      </div>
      {zoom && (
        <ImageLightbox
          images={zoom.p.images.length > 0 ? zoom.p.images : [mainImage(zoom.p)]}
          index={zoom.idx}
          alt={zoom.p.name}
          onClose={() => setZoom(null)}
          onIndexChange={(i) => setZoom({ p: zoom.p, idx: i })}
        />
      )}
    </div>,
    document.body,
  )
}
