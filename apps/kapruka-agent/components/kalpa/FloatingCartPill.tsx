import { useState, useRef } from 'react'
import { ShoppingCart, ChevronRight } from 'lucide-react'
import { useKalpa, cartTotal } from '@/state/kalpa-store'
import { formatLKRShort } from '@/lib/format'

export function FloatingCartPill() {
  const cart = useKalpa((s) => s.cart)
  const setOpen = useKalpa((s) => s.setCartOpen)
  const open = useKalpa((s) => s.cartOpen)

  const [position, setPosition] = useState({ x: 0, y: 0 })
  const isDragging = useRef(false)
  const dragStart = useRef({ x: 0, y: 0 })
  const initialPos = useRef({ x: 0, y: 0 })
  const hasDragged = useRef(false)

  const count = cart.reduce((n, c) => n + c.qty, 0)
  if (count === 0 || open) {
    // Reset position when closed
    if (position.x !== 0 || position.y !== 0) setPosition({ x: 0, y: 0 })
    return null
  }

  const handlePointerDown = (e: React.PointerEvent) => {
    isDragging.current = true
    hasDragged.current = false
    dragStart.current = { x: e.clientX, y: e.clientY }
    initialPos.current = { ...position }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging.current) return
    const dx = e.clientX - dragStart.current.x
    const dy = e.clientY - dragStart.current.y
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      hasDragged.current = true
    }
    setPosition({
      x: initialPos.current.x + dx,
      y: initialPos.current.y + dy,
    })
  }

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging.current) return
    isDragging.current = false
    e.currentTarget.releasePointerCapture(e.pointerId)

    if (!hasDragged.current) {
      setOpen(true)
    }
  }

  return (
    <button
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className="fixed z-30 bottom-[96px] right-4 sm:right-6 inline-flex items-center gap-2 px-4 h-12 rounded-full text-white kalpa-pop touch-none select-none"
      style={{
        background: 'var(--color-kalpa-purple)',
        boxShadow: 'var(--shadow-kalpa-float)',
        transform: `translate(${position.x}px, ${position.y}px)`,
        cursor: isDragging.current ? 'grabbing' : 'grab',
      }}
      key={count}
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
  )
}
