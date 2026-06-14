import { ShoppingCart, ChevronRight } from 'lucide-react'
import { useKavi, cartTotal } from '@/state/kavi-store'
import { formatLKRShort } from '@/lib/format'

export function FloatingCartPill() {
  const cart = useKavi((s) => s.cart)
  const setOpen = useKavi((s) => s.setCartOpen)
  const open = useKavi((s) => s.cartOpen)

  const count = cart.reduce((n, c) => n + c.qty, 0)
  if (count === 0 || open) return null

  return (
    <button
      onClick={() => setOpen(true)}
      className="fixed z-30 bottom-[96px] right-4 sm:right-6 inline-flex items-center gap-2 px-4 h-12 rounded-full text-white kavi-pop"
      style={{
        background: 'var(--color-kavi-purple)',
        boxShadow: 'var(--shadow-kavi-float)',
      }}
      key={count}
      aria-label="Open cart"
    >
      <ShoppingCart className="h-4 w-4" />
      <span className="font-semibold text-[13px]">{count}</span>
      <span className="opacity-60">·</span>
      <span className="font-semibold text-[13px]">{formatLKRShort(cartTotal())}</span>
      <ChevronRight className="h-4 w-4 opacity-80" />
    </button>
  )
}
