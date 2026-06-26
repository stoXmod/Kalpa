import { useEffect, useState } from 'react'
import { X, Minus, Plus, Trash2, Check, AlertTriangle } from 'lucide-react'
import { useKavi, cartTotal } from '@/state/kavi-store'
import { byId, isCake, mainImage } from '@/data/catalog'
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
  const open = useKavi((s) => s.cartOpen)
  const setOpen = useKavi((s) => s.setCartOpen)
  const cart = useKavi((s) => s.cart)
  const lang = useKavi((s) => s.language)
  const phase = useKavi((s) => s.phase)
  const setQty = useKavi((s) => s.setQty)
  const removeFromCart = useKavi((s) => s.removeFromCart)
  const checkoutUrl = useKavi((s) => s.checkoutUrl)
  const tr = t[lang]
  const [isMobile, setIsMobile] = useState(false)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)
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

  const total = cartTotal()
  const count = cart.reduce((n, c) => n + c.qty, 0)

  const hint: Record<typeof phase, string> = {
    browsing: tr.hintCart,
    cart: tr.hintCart,
    delivery: tr.hintDelivery,
    sender: tr.hintSender,
    gift: tr.hintGift,
    confirm: tr.hintConfirm,
    ordered: '',
  }

  return (
    <div className="fixed inset-0 z-40">
      <div className="absolute inset-0 bg-black/40 kavi-scrim-in" onClick={() => setOpen(false)} />
      <aside
        className={`absolute bg-white flex flex-col ${
          isMobile
            ? 'kavi-drawer-bottom left-0 right-0 bottom-0'
            : 'kavi-drawer-right right-0 top-0 bottom-0'
        }`}
        style={
          isMobile
            ? {
                maxHeight: '70vh',
                borderRadius: '16px 16px 0 0',
                boxShadow: 'var(--shadow-kavi-drawer)',
              }
            : {
                width: 360,
                boxShadow: 'var(--shadow-kavi-drawer)',
              }
        }
        role="dialog"
        aria-label="Cart"
      >
        {isMobile && (
          <div className="flex justify-center pt-2">
            <span className="block w-10 h-1 rounded-full bg-[var(--color-kavi-line)]" />
          </div>
        )}
        <header
          className="flex items-center justify-between px-4 pt-4 pb-3 border-b"
          style={{ borderColor: 'var(--color-kavi-line)' }}
        >
          <h2 className="text-[14px] font-bold" style={{ color: 'var(--color-kavi-ink)' }}>
            {tr.yourCart} ({count})
          </h2>
          <button
            onClick={() => setOpen(false)}
            className="h-9 w-9 inline-flex items-center justify-center text-[var(--color-kavi-mute)]"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-3">
          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center gap-2 py-12">
              <span className="text-3xl" aria-hidden>
                🛒
              </span>
              <p className="text-[14px]" style={{ color: 'var(--color-kavi-mute)' }}>
                {tr.cartEmpty}
              </p>
              <p className="text-[12px]" style={{ color: 'var(--color-kavi-mute)' }}>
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
                <div key={item.productId} className="flex flex-col gap-2 kavi-msg-in">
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
                        style={{ color: 'var(--color-kavi-ink)' }}
                      >
                        {product.name}
                      </p>
                      <p
                        className="text-[12px] font-bold"
                        style={{ color: 'var(--color-kavi-purple)' }}
                      >
                        {formatLKR(product.price.amount * item.qty)}
                      </p>
                      <div className="mt-1 flex items-center gap-2">
                        <span
                          className="inline-flex items-center gap-1 text-[10px] font-semibold rounded-full px-2 py-[2px]"
                          style={
                            item.deliveryChecked
                              ? {
                                  background: 'var(--color-kavi-green-bg)',
                                  color: 'var(--color-kavi-green)',
                                }
                              : {
                                  background: 'var(--color-kavi-amber-bg)',
                                  color: 'var(--color-kavi-amber-text)',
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
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setQty(item.productId, item.qty - 1)}
                          className="h-6 w-6 inline-flex items-center justify-center bg-[var(--color-kavi-surface)] rounded"
                          style={{ border: '1px solid var(--color-kavi-line)' }}
                          aria-label="Decrease"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="text-[12px] font-bold w-5 text-center">{item.qty}</span>
                        <button
                          onClick={() => setQty(item.productId, item.qty + 1)}
                          className="h-6 w-6 inline-flex items-center justify-center bg-[var(--color-kavi-surface)] rounded"
                          style={{ border: '1px solid var(--color-kavi-line)' }}
                          aria-label="Increase"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => setConfirmRemoveId(item.productId)}
                        aria-label="Remove"
                        className="h-6 w-6 inline-flex items-center justify-center text-[var(--color-kavi-mute)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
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
          style={{ borderColor: 'var(--color-kavi-line)' }}
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px]" style={{ color: 'var(--color-kavi-mute)' }}>
              {tr.total}
            </span>
            <span className="text-[16px] font-bold" style={{ color: 'var(--color-kavi-purple)' }}>
              {formatLKR(total)}
            </span>
          </div>
          {hint[phase] && (
            <p className="text-[12px]" style={{ color: 'var(--color-kavi-mute)' }}>
              {hint[phase]}
            </p>
          )}
          {phase === 'ordered' && (
            <a
              href={checkoutUrl ?? 'https://www.kapruka.com/'}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center h-11 text-[14px] font-bold rounded-md"
              style={{
                background: 'var(--color-kavi-yellow)',
                color: 'var(--color-kavi-ink)',
                borderRadius: 6,
              }}
            >
              {tr.payNow}
            </a>
          )}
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
    </div>
  )
}
