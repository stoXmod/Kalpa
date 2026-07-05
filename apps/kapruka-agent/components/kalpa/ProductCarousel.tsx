import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react'
import { byId } from '@/data/catalog'
import { ProductCard } from './ProductCard'
import { ProductDetailPopup } from './ProductDetailPopup'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'

export function ProductCarousel({
  ids,
  singleProduct = false,
  onAddToCart,
  onSendMessage,
}: {
  ids: string[]
  singleProduct?: boolean
  onAddToCart?: (productName: string) => void
  onSendMessage?: (msg: string) => void
}) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const [openId, setOpenId] = useState<string | null>(null)
  const products = ids.map(byId).filter((p): p is NonNullable<typeof p> => !!p)
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const [canPrev, setCanPrev] = useState(false)
  const [canNext, setCanNext] = useState(false)

  const update = () => {
    const el = scrollerRef.current
    if (!el || singleProduct) return
    setCanPrev(el.scrollLeft > 4)
    setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }

  useEffect(() => {
    const el = scrollerRef.current
    if (!el || singleProduct) return
    update()
    el.addEventListener('scroll', update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener('scroll', update)
      ro.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids.length, singleProduct])

  // Mouse drag-to-swipe (touch swipe already works natively)
  useEffect(() => {
    if (singleProduct) return
    const el = scrollerRef.current
    if (!el) return
    let isDown = false
    let startX = 0
    let startScroll = 0
    let moved = false

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      isDown = true
      moved = false
      startX = e.clientX
      startScroll = el.scrollLeft
      el.style.cursor = 'grabbing'
    }
    const onMove = (e: PointerEvent) => {
      if (!isDown) return
      const dx = e.clientX - startX
      if (Math.abs(dx) > 4) moved = true
      el.scrollLeft = startScroll - dx
    }
    const onUp = () => {
      isDown = false
      el.style.cursor = ''
      if (moved) {
        const block = (ev: Event) => {
          ev.stopPropagation()
          ev.preventDefault()
          el.removeEventListener('click', block, true)
        }
        el.addEventListener('click', block, true)
      }
    }

    el.addEventListener('pointerdown', onDown)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [singleProduct])

  const scrollBy = (dir: 1 | -1) => {
    const el = scrollerRef.current
    if (!el) return
    const amount = Math.max(192, Math.floor(el.clientWidth * 0.8)) * dir
    el.scrollBy({ left: amount, behavior: 'smooth' })
    // Update button states after scroll completes. Smooth scroll takes ~300-400ms;
    // without this, clicking the button again immediately might show stale canNext/canPrev
    // state before the first scroll animation finishes. Using scrollend event (modern
    // browsers) with fallback to setTimeout for older ones.
    const onScrollEnd = () => {
      el.removeEventListener('scrollend', onScrollEnd)
      update()
    }
    if (el.addEventListener) {
      el.addEventListener('scrollend', onScrollEnd, { once: true })
      // Fallback for browsers without scrollend support
      setTimeout(() => update(), 400)
    }
  }

  // NOTE: arrows are always mounted and toggled via opacity/pointer-events (not
  // conditional rendering). Mounting/unmounting them here would add/remove DOM
  // nodes inside the chat thread, which trips ChatThread's MutationObserver and
  // force-scrolls the whole page to the bottom on every carousel click.
  const arrowBase =
    'absolute top-1/2 -translate-y-1/2 z-10 h-9 w-9 rounded-full bg-white shadow-[var(--shadow-kalpa-hover)] items-center justify-center transition-opacity hidden sm:flex'

  if (singleProduct && products[0]) {
    return (
      <>
        <div className="max-w-[200px]">
          <ProductCard
            product={products[0]}
            onOpen={() => setOpenId(products[0].id)}
            onAddToCart={onAddToCart}
          />
        </div>
        {openId && (
          <ProductDetailPopup
            product={byId(openId)!}
            onClose={() => setOpenId(null)}
            onSendMessage={onSendMessage}
          />
        )}
      </>
    )
  }

  return (
    <>
      <div className="relative">
        <button
          type="button"
          aria-label="Previous"
          aria-hidden={!canPrev}
          tabIndex={canPrev ? 0 : -1}
          disabled={!canPrev}
          onClick={() => scrollBy(-1)}
          className={`${arrowBase} left-1 ${canPrev ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
          style={{
            border: '1px solid var(--color-kalpa-line)',
            color: 'var(--color-kalpa-purple)',
          }}
        >
          <ChevronLeft size={18} />
        </button>
        <button
          type="button"
          aria-label="Next"
          aria-hidden={!canNext}
          tabIndex={canNext ? 0 : -1}
          disabled={!canNext}
          onClick={() => scrollBy(1)}
          className={`${arrowBase} right-1 ${canNext ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
          style={{
            border: '1px solid var(--color-kalpa-line)',
            color: 'var(--color-kalpa-purple)',
          }}
        >
          <ChevronRight size={18} />
        </button>
        <div
          ref={scrollerRef}
          className="kalpa-carousel kalpa-no-scrollbar flex items-stretch gap-3 overflow-x-auto -mx-1 px-1 pb-1 scroll-smooth touch-pan-x select-none cursor-grab"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              onOpen={() => setOpenId(p.id)}
              onAddToCart={onAddToCart}
            />
          ))}
          {!singleProduct && products.length > 0 && onSendMessage && (
            <div
              onClick={() => onSendMessage('Show me more options')}
              className="shrink-0 flex flex-col items-center justify-center gap-2 bg-white overflow-hidden transition-shadow hover:shadow-[var(--shadow-kalpa-hover)] cursor-pointer"
              style={{
                width: 180,
                border: '1px solid var(--color-kalpa-line)',
                borderRadius: 8,
              }}
            >
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center transition-transform hover:scale-110"
                style={{
                  background: 'var(--color-kalpa-surface)',
                  color: 'var(--color-kalpa-purple)',
                }}
              >
                <ArrowRight size={24} />
              </div>
              <span
                className="text-[14px] font-semibold"
                style={{ color: 'var(--color-kalpa-purple)' }}
              >
                {tr.showMore}
              </span>
            </div>
          )}
        </div>
      </div>
      {openId && (
        <ProductDetailPopup
          product={byId(openId)!}
          onClose={() => setOpenId(null)}
          onSendMessage={onSendMessage}
        />
      )}
    </>
  )
}
