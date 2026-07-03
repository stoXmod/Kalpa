import { useState, useRef } from 'react'
import { ShoppingCart, ChevronRight } from 'lucide-react'
import { useKalpa, cartTotal } from '@/state/kalpa-store'
import { formatLKRShort } from '@/lib/format'

let savedPosition = { x: 0, y: 0 }

export function FloatingCartPill() {
  const cart = useKalpa((s) => s.cart)
  const setOpen = useKalpa((s) => s.setCartOpen)
  const open = useKalpa((s) => s.cartOpen)

  const pillRef = useRef<HTMLDivElement>(null)
  const isDragging = useRef(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const initialPos = useRef({ x: 0, y: 0 })
  const hasDragged = useRef(false)

  const count = cart.reduce((n, c) => n + c.qty, 0)

  // Hide pill when cart is open or empty, but use CSS to avoid unmounting
  // so the DOM node retains its exact inline styles and avoids layout shifts.
  const isVisible = count > 0 && !open

  const handlePointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    isDragging.current = true
    hasDragged.current = false
    dragStart.current = { x: e.clientX, y: e.clientY }
    initialPos.current = { ...savedPosition }
    e.currentTarget.setPointerCapture(e.pointerId)
    if (pillRef.current) pillRef.current.style.cursor = 'grabbing'
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return
    const dx = e.clientX - dragStart.current.x
    const dy = e.clientY - dragStart.current.y
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      hasDragged.current = true
    }
    const newPos = {
      x: initialPos.current.x + dx,
      y: initialPos.current.y + dy,
    }
    savedPosition = newPos
    if (pillRef.current) {
      pillRef.current.style.transform = `translate(${newPos.x}px, ${newPos.y}px)`
    }
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging.current) return
    isDragging.current = false
    e.currentTarget.releasePointerCapture(e.pointerId)
    if (pillRef.current) pillRef.current.style.cursor = 'grab'
  }

  const handleClick = (e: React.MouseEvent) => {
    if (hasDragged.current) {
      e.preventDefault()
      return
    }
    setOpen(true)
  }

  return (
    <div
      ref={pillRef}
      className={`fixed z-30 bottom-[96px] right-4 sm:right-6 touch-none select-none transition-opacity duration-200 ${
        isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      style={{
        transform: `translate(${savedPosition.x}px, ${savedPosition.y}px)`,
        cursor: 'grab',
      }}
    >
      <button
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        className="inline-flex items-center gap-2 px-4 h-12 rounded-full text-white kalpa-pop"
        style={{
          background: 'var(--color-kalpa-purple)',
          boxShadow: 'var(--shadow-kalpa-float)',
        }}
        aria-label="Open cart"
      >
        <ShoppingCart className="h-4 w-4 pointer-events-none" />
        <span className="font-semibold text-[13px] pointer-events-none">{count}</span>
        <span className="opacity-60 pointer-events-none">·</span>
        <span className="font-semibold text-[13px] pointer-events-none">
          {formatLKRShort(cartTotal())}
        </span>
        <ChevronRight className="h-4 w-4 opacity-80 pointer-events-none" />
      </button>
    </div>
  )
}
