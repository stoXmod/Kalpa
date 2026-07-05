import { useEffect, useState } from 'react'
import { X, Minus, Plus, Trash2, Check, AlertTriangle } from 'lucide-react'
import { useKalpa, cartTotalWithDelivery } from '@/state/kalpa-store'
import { byId, isCake, mainImage, priceAmount } from '@/data/catalog'
import { t } from '@/data/i18n'
import { formatLKR } from '@/lib/format'
import { IcingTextInput } from './IcingTextInput'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

export function CartDrawer() {
  const open = useKalpa((s) => s.cartOpen)
  const setOpen = useKalpa((s) => s.setCartOpen)
  const cart = useKalpa((s) => s.cart)
  const lang = useKalpa((s) => s.language)
  const phase = useKalpa((s) => s.phase)
  const setQty = useKalpa((s) => s.setQty)
  const removeFromCart = useKalpa((s) => s.removeFromCart)
  const clearCart = useKalpa((s) => s.clearCart)
  const lastOrder = useKalpa((s) => s.lastOrder)
  const tr = t[lang]
  const [isMobile, setIsMobile] = useState(false)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)
  const [showClearConfirm, setShowClearConfirm] = useState(false)
  const confirmProduct = confirmRemoveId ? byId(confirmRemoveId) : null

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 640px)')
    const upd = () => setIsMobile(mq.matches)
    upd()
    mq.addEventListener('change', upd)
    return () => mq.removeEventListener('change', upd)
  }, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    if (open) window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, setOpen])

  if (!open) return null

  // Once a real order exists (phase === 'ordered'), lastOrder is the ONLY
  // authoritative total/link — it's the actual 'kapruka_create_order' result,
  // not a re-derived guess. Before that, fall back to items + delivery fee
  // (still real numbers, just not order-confirmed yet).
  const total = phase === 'ordered' && lastOrder ? lastOrder.total : cartTotalWithDelivery()
  const count = cart.reduce((n, c) => n + c.qty, 0)

  // One distinct hint per shopping-flow phase — shown in the drawer footer
  // so the user always knows exactly what step they're on and what to do
  // next, without needing to scroll back through the chat.
  const hint: Record<typeof phase, string> = {
    browsing: tr.hintBrowsing,
    cart: tr.hintCart,
    delivery: tr.hintDelivery,
    sender: tr.hintSender,
    gift: tr.hintGift,
    confirm: tr.hintConfirm,
    ordered: '',
  }

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/40 kalpa-scrim-in" onClick={() => setOpen(false)} />
      <aside
        className={`absolute bg-white flex flex-col ${
          isMobile
            ? 'kalpa-drawer-bottom left-0 right-0 bottom-0'
            : 'kalpa-drawer-right right-0 top-0 bottom-0'
        }`}
        style={
          isMobile
            ? {
                maxHeight: '70vh',
                borderRadius: '16px 16px 0 0',
                boxShadow: 'var(--shadow-kalpa-drawer)',
              }
            : {
                width: 360,
                boxShadow: 'var(--shadow-kalpa-drawer)',
              }
        }
        role="dialog"
        aria-label="Cart"
      >
        {isMobile && (
          <div
            className="flex justify-center pt-2 pb-1"
            style={{ background: 'var(--color-kalpa-purple)', borderRadius: '16px 16px 0 0' }}
          >
            <span className="block w-10 h-1 rounded-full bg-white/40" />
          </div>
        )}
        <header
          className="flex items-center justify-between px-4 pt-4 pb-3"
          style={{ background: 'var(--color-kalpa-purple)' }}
        >
          <h2 className="text-[14px] font-bold" style={{ color: '#FFFFFF' }}>
            {tr.yourCart} ({count})
          </h2>
          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="text-[12px] font-medium px-2 py-1 rounded text-white/80 hover:text-white hover:bg-white/10 transition-colors"
              >
                {tr.clearCart}
              </button>
            )}
            <button
              onClick={() => setOpen(false)}
              className="h-9 w-9 inline-flex items-center justify-center text-white/80 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center gap-2 py-12">
              <span className="text-3xl" aria-hidden>
                🛒
              </span>
              <p className="text-[14px]" style={{ color: 'var(--color-kalpa-mute)' }}>
                {tr.cartEmpty}
              </p>
              <p className="text-[12px]" style={{ color: 'var(--color-kalpa-mute)' }}>
                {tr.cartEmptyHint}
              </p>
            </div>
          ) : (
            cart.map((item) => {
              const product = byId(item.productId)
              if (!product) return null
              const cake = isCake(product)
              const needsIcing = cake && item.icingText == null && !item.icingSkipped
              return (
                <div key={item.productId} className="flex flex-col gap-2 kalpa-msg-in">
                  <div className="flex gap-3">
                    <img
                      src={mainImage(product)}
                      alt={product.name}
                      draggable={false}
                      className="object-cover shrink-0"
                      style={{ width: 52, height: 52, borderRadius: 6 }}
                    />
                    <div className="flex-1 min-w-0">
                      <p
                        className="text-[12px] font-bold truncate"
                        style={{ color: 'var(--color-kalpa-ink)' }}
                      >
                        {product.name}
                      </p>
                      <p
                        className="text-[12px] font-bold"
                        style={{ color: 'var(--color-kalpa-purple)' }}
                      >
                        {formatLKR(priceAmount(product) * item.qty)}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-semibold rounded-full px-2 py-[2px]"
                          style={
                            item.deliveryChecked
                              ? {
                                  background: 'var(--color-kalpa-green-bg)',
                                  color: 'var(--color-kalpa-green)',
                                }
                              : {
                                  background: 'var(--color-kalpa-amber-bg)',
                                  color: 'var(--color-kalpa-amber-text)',
                                }
                          }
                        >
                          {item.deliveryChecked ? (
                            <>
                              <Check className="h-3 w-3" /> {tr.deliveryConfirmed}
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-3 w-3" /> Delivery not checked
                            </>
                          )}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setQty(item.productId, item.qty - 1)}
                          className="h-8 w-8 inline-flex items-center justify-center bg-[var(--color-kalpa-surface)] rounded-md transition-colors active:bg-gray-100"
                          style={{ border: '1px solid var(--color-kalpa-line)' }}
                          aria-label="Decrease"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="text-[14px] font-bold w-6 text-center">{item.qty}</span>
                        <button
                          onClick={() => setQty(item.productId, item.qty + 1)}
                          className="h-8 w-8 inline-flex items-center justify-center bg-[var(--color-kalpa-surface)] rounded-md transition-colors active:bg-gray-100"
                          style={{ border: '1px solid var(--color-kalpa-line)' }}
                          aria-label="Increase"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>
                      <button
                        onClick={() => setConfirmRemoveId(item.productId)}
                        aria-label="Remove"
                        className="h-8 w-8 inline-flex items-center justify-center text-[var(--color-kalpa-mute)] transition-colors active:text-red-500 mt-1"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                  {needsIcing && (
                    <IcingTextInput productId={item.productId} productName={product.name} />
                  )}
                </div>
              )
            })
          )}
        </div>

        <footer
          className="px-4 py-3 border-t flex flex-col gap-2"
          style={{ borderColor: 'var(--color-kalpa-line)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px]" style={{ color: 'var(--color-kalpa-mute)' }}>
              {tr.total}
            </span>
            <span className="text-[16px] font-bold" style={{ color: 'var(--color-kalpa-purple)' }}>
              {formatLKR(total)}
            </span>
          </div>
          {hint[phase] && (
            <p className="text-[12px]" style={{ color: 'var(--color-kalpa-mute)' }}>
              {hint[phase]}
            </p>
          )}
          {phase === 'ordered' &&
            (lastOrder?.paymentUrl ? (
              <a
                href={lastOrder.paymentUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center h-11 text-[14px] font-bold rounded-md"
                style={{
                  background: 'var(--color-kalpa-yellow)',
                  color: 'var(--color-kalpa-ink)',
                  borderRadius: 6,
                }}
              >
                {tr.payNow}
              </a>
            ) : (
              // NEVER fall back to a generic link (e.g. the site homepage) —
              // that silently sends the user to the wrong place while
              // looking like a working payment button. Surface the failure
              // instead; the in-chat PayNowButton card is the same real
              // link once it resolves.
              <p className="text-[12px] text-center" style={{ color: 'var(--color-kalpa-red)' }}>
                Checkout link unavailable — use the Pay now button in the chat.
              </p>
            ))}
        </footer>
      </aside>

      <AlertDialog open={!!confirmRemoveId} onOpenChange={(o) => !o && setConfirmRemoveId(null)}>
        <AlertDialogContent className="max-w-[92vw] sm:max-w-md rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove item?</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmProduct
                ? `Remove "${confirmProduct.name}" from your cart?`
                : 'Remove this item from your cart?'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmRemoveId) removeFromCart(confirmRemoveId)
                setConfirmRemoveId(null)
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={showClearConfirm} onOpenChange={setShowClearConfirm}>
        <AlertDialogContent className="max-w-[92vw] sm:max-w-md rounded-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>{tr.clearCartConfirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>{tr.clearCartConfirmBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tr.cancel}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                clearCart()
                setShowClearConfirm(false)
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {tr.clearCart}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
