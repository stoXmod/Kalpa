import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X, Star } from 'lucide-react'
import { mainImage, fixMojibakeText, type Product } from '@/data/catalog'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'
import { formatMoney } from '@/lib/format'
import { ImageLightbox } from './ImageLightbox'

export function ProductDetailPopup({
  product,
  onClose,
  onSendMessage,
}: {
  product: Product
  onClose: () => void
  onSendMessage?: (text: string) => void
}) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const addToCart = useKalpa((s) => s.addToCart)

  const [variant, setVariant] = useState(product.variants?.[0]?.id ?? '')
  const [imgIdx, setImgIdx] = useState(0)
  const [zoomOpen, setZoomOpen] = useState(false)
  const [activeTab, setActiveTab] = useState<'details' | 'qa'>('details')
  const [fullDetails, setFullDetails] = useState<Product | null>(null)
  const [isFetchingDetails, setIsFetchingDetails] = useState(true)

  const displayImages = fullDetails?.images?.length ? fullDetails.images : product.images
  const gallery = (displayImages?.length ?? 0) > 0 ? displayImages : [mainImage(product)]

  useEffect(() => {
    setIsFetchingDetails(true)
    fetch(`/api/product/${product.id}`)
      .then((res) => res.json())
      .then((data) => {
        // This full-details fetch bypasses registerProducts() entirely — it
        // goes straight to /api/product/[id], not through the catalog
        // registration path where mojibake gets cleaned up. Clean it here
        // too, or the expanded "View details" description/summary/Q&A text
        // would still show the raw upstream corruption.
        if (!data.error) {
          setFullDetails({
            ...data,
            name: fixMojibakeText(data.name),
            summary: fixMojibakeText(data.summary),
            description: fixMojibakeText(data.description),
            qa: fixMojibakeText(data.qa),
            category: data.category
              ? { ...data.category, name: fixMojibakeText(data.category.name) }
              : data.category,
            variants: Array.isArray(data.variants)
              ? data.variants.map((v: Product['variants'][number]) => ({
                  ...v,
                  name: fixMojibakeText(v.name),
                }))
              : data.variants,
            attributes: data.attributes
              ? { ...data.attributes, vendor: fixMojibakeText(data.attributes.vendor) }
              : data.attributes,
          })
        }
      })
      .catch(console.error)
      .finally(() => setIsFetchingDetails(false))
  }, [product.id])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') setImgIdx((i) => (i + 1) % gallery.length)
      if (e.key === 'ArrowLeft') setImgIdx((i) => (i - 1 + gallery.length) % gallery.length)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [gallery.length, onClose])

  const selectedVariant = product.variants?.find((v) => v.id === variant)
  const price = selectedVariant?.price ?? product.price
  const variantInStock = selectedVariant ? selectedVariant.in_stock : product.in_stock
  const showRating = product.rating !== null && product.rating > 0

  if (typeof document === 'undefined') return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center px-3 sm:px-6 py-6">
      <div
        className="absolute inset-0 kalpa-scrim-in"
        style={{ background: 'rgba(0,0,0,0.55)' }}
        onClick={onClose}
      />
      <div
        className="relative bg-white max-w-[560px] w-full max-h-[85vh] flex flex-col overflow-hidden kalpa-modal-in"
        style={{ borderRadius: 12 }}
        role="dialog"
        aria-label={product.name}
      >
        <header
          className="flex items-center justify-between px-4 h-12 border-b sticky top-0"
          style={{
            background: 'var(--color-kalpa-purple)',
            borderColor: 'var(--color-kalpa-purple)',
            color: 'white',
          }}
        >
          <span className="text-[14px] font-semibold truncate pr-2">{product.name}</span>
          <button
            onClick={onClose}
            aria-label="Close"
            className="h-9 w-9 inline-flex items-center justify-center"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto">
          <div className="relative bg-[var(--color-kalpa-surface)] h-64 sm:h-72 shrink-0 overflow-hidden">
            <img
              src={gallery[imgIdx]}
              alt={product.name}
              draggable={false}
              className="w-full h-full object-contain cursor-zoom-in"
              onClick={() => setZoomOpen(true)}
            />
            {gallery.length > 1 && (
              <>
                <button
                  onClick={() => setImgIdx((i) => (i - 1 + gallery.length) % gallery.length)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/90 inline-flex items-center justify-center shadow-md"
                  aria-label="Previous"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  onClick={() => setImgIdx((i) => (i + 1) % gallery.length)}
                  className="absolute right-2 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/90 inline-flex items-center justify-center shadow-md"
                  aria-label="Next"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5">
                  {gallery.map((_, i) => (
                    <span
                      key={i}
                      className="block rounded-full"
                      style={{
                        width: 7,
                        height: 7,
                        background:
                          i === imgIdx ? 'var(--color-kalpa-purple)' : 'rgba(255,255,255,0.75)',
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="p-4 flex flex-col gap-3">
            <h2 className="text-[18px] font-bold" style={{ color: 'var(--color-kalpa-ink)' }}>
              {product.name}
            </h2>
            <div className="flex items-baseline gap-2">
              <span
                className="text-[18px] font-bold"
                style={{ color: 'var(--color-kalpa-purple)' }}
              >
                {formatMoney(price)}
              </span>
              {product.compare_at_price && (
                <span
                  className="text-[13px] line-through"
                  style={{ color: 'var(--color-kalpa-mute)' }}
                >
                  {formatMoney(product.compare_at_price)}
                </span>
              )}
            </div>
            {showRating && (
              <div className="flex items-center gap-1">
                {[0, 1, 2, 3, 4].map((i) => (
                  <Star
                    key={i}
                    size={14}
                    fill={
                      i < Math.round(product.rating!) ? 'var(--color-kalpa-yellow)' : 'transparent'
                    }
                    color={
                      i < Math.round(product.rating!)
                        ? 'var(--color-kalpa-yellow)'
                        : 'var(--color-kalpa-line)'
                    }
                    strokeWidth={1}
                  />
                ))}
                <span className="text-[12px]" style={{ color: 'var(--color-kalpa-mute)' }}>
                  ({product.rating!.toFixed(1)})
                </span>
              </div>
            )}

            <div
              className="mt-2 border-b flex gap-6"
              style={{ borderColor: 'var(--color-kalpa-line)' }}
            >
              <button
                onClick={() => setActiveTab('details')}
                className={`pb-2 text-[14px] font-semibold transition-colors ${activeTab === 'details' ? 'border-b-2' : ''}`}
                style={{
                  borderColor:
                    activeTab === 'details' ? 'var(--color-kalpa-purple)' : 'transparent',
                  color:
                    activeTab === 'details' ? 'var(--color-kalpa-ink)' : 'var(--color-kalpa-mute)',
                }}
              >
                Details
              </button>
              <button
                onClick={() => setActiveTab('qa')}
                className={`pb-2 text-[14px] font-semibold transition-colors ${activeTab === 'qa' ? 'border-b-2' : ''}`}
                style={{
                  borderColor: activeTab === 'qa' ? 'var(--color-kalpa-purple)' : 'transparent',
                  color: activeTab === 'qa' ? 'var(--color-kalpa-ink)' : 'var(--color-kalpa-mute)',
                }}
              >
                Q&A
              </button>
            </div>

            <div className="py-2">
              {activeTab === 'details' && (
                <div className="text-[13px] leading-relaxed">
                  {isFetchingDetails ? (
                    <div className="animate-pulse flex flex-col gap-2 mb-4">
                      <div
                        className="h-3.5 bg-gray-200 rounded w-full kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                      <div
                        className="h-3.5 bg-gray-200 rounded w-5/6 kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                      <div
                        className="h-3.5 bg-gray-200 rounded w-4/6 kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                      <div
                        className="h-3.5 bg-gray-200 rounded w-full mt-2 kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                      <div
                        className="h-3.5 bg-gray-200 rounded w-3/4 kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                    </div>
                  ) : fullDetails?.description ||
                    product.description ||
                    fullDetails?.summary ||
                    product.summary ? (
                    <div className="mb-4 kalpa-markdown">
                      {fullDetails?.description || product.description ? (
                        (fullDetails?.description_format || product.description_format) ===
                        'html' ? (
                          <div
                            style={{ color: 'var(--color-kalpa-ink)' }}
                            dangerouslySetInnerHTML={{
                              __html: (fullDetails?.description || product.description)!,
                            }}
                          />
                        ) : (
                          <p
                            className="whitespace-pre-line"
                            style={{ color: 'var(--color-kalpa-ink)' }}
                          >
                            {fullDetails?.description || product.description}
                          </p>
                        )
                      ) : (
                        <p
                          className="whitespace-pre-line"
                          style={{ color: 'var(--color-kalpa-ink)' }}
                        >
                          {fullDetails?.summary || product.summary}
                        </p>
                      )}
                    </div>
                  ) : null}
                  <dl className="grid grid-cols-2 gap-y-1">
                    {product.attributes?.weight && (
                      <>
                        <dt style={{ color: 'var(--color-kalpa-mute)' }}>Weight</dt>
                        <dd>{product.attributes.weight}</dd>
                      </>
                    )}
                    {product.attributes?.vendor && (
                      <>
                        <dt style={{ color: 'var(--color-kalpa-mute)' }}>Vendor</dt>
                        <dd>{product.attributes.vendor}</dd>
                      </>
                    )}
                    {product.category?.name && (
                      <>
                        <dt style={{ color: 'var(--color-kalpa-mute)' }}>{tr.category}</dt>
                        <dd>{product.category.name}</dd>
                      </>
                    )}
                    {product.shipping?.ships_from && (
                      <>
                        <dt style={{ color: 'var(--color-kalpa-mute)' }}>Ships from</dt>
                        <dd>
                          {product.shipping.ships_from}
                          {product.shipping.ships_internationally
                            ? ' · International'
                            : ' · Local only'}
                        </dd>
                      </>
                    )}
                  </dl>
                </div>
              )}
              {activeTab === 'qa' && (
                <div className="text-[13px] leading-relaxed">
                  {isFetchingDetails ? (
                    <div className="animate-pulse flex flex-col gap-2">
                      <div
                        className="h-3.5 bg-gray-200 rounded w-full kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                      <div
                        className="h-3.5 bg-gray-200 rounded w-3/4 kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                      <div
                        className="h-3.5 bg-gray-200 rounded w-5/6 kalpa-bg-muted"
                        style={{ background: 'var(--color-kalpa-bg-muted, #e5e7eb)' }}
                      ></div>
                    </div>
                  ) : fullDetails?.qa || product.qa ? (
                    <div
                      className="kalpa-markdown"
                      style={{ color: 'var(--color-kalpa-ink)' }}
                      dangerouslySetInnerHTML={{ __html: (fullDetails?.qa || product.qa)! }}
                    />
                  ) : (
                    <p style={{ color: 'var(--color-kalpa-mute)' }}>
                      No Q&A available for this product.
                    </p>
                  )}
                </div>
              )}
            </div>

            {(product.variants?.length ?? 0) > 0 && (
              <section>
                <h3
                  className="text-[13px] font-semibold mb-1.5"
                  style={{ color: 'var(--color-kalpa-mute)' }}
                >
                  {tr.variants}
                </h3>
                <div className="flex flex-col gap-1.5">
                  {product.variants!.map((v) => (
                    <label
                      key={v.id}
                      className={`flex items-center gap-2 text-[13px] ${v.in_stock ? '' : 'opacity-50'}`}
                    >
                      <input
                        type="radio"
                        name="variant"
                        checked={variant === v.id}
                        disabled={!v.in_stock}
                        onChange={() => setVariant(v.id)}
                      />
                      <span>
                        {v.name} ({formatMoney(v.price)}){!v.in_stock && ` · ${tr.soldOut}`}
                      </span>
                    </label>
                  ))}
                </div>
              </section>
            )}
          </div>
        </div>

        <footer
          className="px-4 py-3 border-t bg-white flex flex-col gap-2"
          style={{ borderColor: 'var(--color-kalpa-line)' }}
        >
          <button
            onClick={() => {
              // Matches the carousel's add-to-cart behavior: add the item
              // and send the same cart-added notification so the inline
              // CartAddedBubble confirmation shows, consistent with every
              // other add-to-cart button in the app.
              addToCart(product.id)
              onSendMessage?.(`__cart__:I've added the ${product.name} to my cart.`)
              onClose()
            }}
            disabled={!variantInStock}
            className="w-full h-11 text-[14px] font-bold disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: 'var(--color-kalpa-yellow)',
              color: 'var(--color-kalpa-ink)',
              borderRadius: 8,
            }}
          >
            {variantInStock ? tr.addToCart : tr.soldOut}
          </button>
          <a
            href={product.url}
            target="_blank"
            rel="noreferrer"
            className="text-[12px] text-center"
            style={{ color: 'var(--color-kalpa-purple)' }}
          >
            {tr.viewOnKapruka}
          </a>
        </footer>
      </div>
      {zoomOpen && (
        <ImageLightbox
          images={gallery}
          index={imgIdx}
          alt={product.name}
          onClose={() => setZoomOpen(false)}
          onIndexChange={setImgIdx}
        />
      )}
    </div>,
    document.body,
  )
}
