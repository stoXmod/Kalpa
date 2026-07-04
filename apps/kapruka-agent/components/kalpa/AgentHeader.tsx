import { useState, useEffect } from 'react'
import { ShoppingCart, RotateCcw } from 'lucide-react'
import { useKalpa } from '@/state/kalpa-store'
import { LanguageSelector } from './LanguageSelector'
import { t } from '@/data/i18n'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

export function AgentHeader({
  onReset,
  hasSession = true,
}: {
  onReset?: () => void
  hasSession?: boolean
}) {
  const [mounted, setMounted] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const lang = useKalpa((s) => s.language)
  const phase = useKalpa((s) => s.phase)
  const cart = useKalpa((s) => s.cart)
  const reset = useKalpa((s) => s.reset)
  const setCartOpen = useKalpa((s) => s.setCartOpen)
  const tr = t[lang]

  const count = cart.reduce((n, c) => n + c.qty, 0)

  const handleReset = () => {
    setShowResetConfirm(true)
  }

  const confirmReset = () => {
    if (onReset) onReset()
    else reset()
    setShowResetConfirm(false)
  }

  const phasePillText: Record<typeof phase, string> = {
    // ... rest of component
    browsing: tr.phaseBrowsing,
    cart: tr.phaseCart,
    delivery: tr.phaseDelivery,
    sender: tr.phaseCheckout,
    gift: tr.phaseCheckout,
    confirm: tr.phaseCheckout,
    ordered: tr.phaseOrdered,
  }

  return (
    <header
      className="kalpa-header relative z-30 flex items-center justify-between gap-2 px-3 sm:gap-3 sm:px-5"
      style={{ height: 56, background: 'var(--color-kalpa-purple)' }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <img
          src="https://www.kapruka.com/static/image/send-online-logo.png?v5"
          alt="Kapruka"
          draggable={false}
          className="h-5 sm:h-7 w-auto object-contain"
        />
        <span className="text-white font-semibold text-sm sm:text-base">Kalpa</span>
        {mounted && (
          <span
            className="ml-3 hidden sm:inline-flex items-center rounded-full px-2.5 py-[3px] text-[11px] text-white"
            style={{ background: 'rgba(255,255,255,0.15)' }}
          >
            {phasePillText[phase]}
          </span>
        )}
      </div>

      <div className="flex items-center gap-1 sm:gap-2">
        <LanguageSelector />
        {hasSession && (
          <button
            onClick={handleReset}
            className="ml-2 sm:ml-3 inline-flex items-center justify-center sm:gap-1.5 sm:px-3 h-8 w-8 sm:h-8 sm:w-auto sm:min-w-8 text-[11px] font-bold rounded-full transition-colors hover:opacity-90"
            style={{ background: 'var(--color-kalpa-yellow)', color: 'var(--color-kalpa-ink)' }}
            aria-label={tr.startOver}
            title={tr.startOver}
          >
            <RotateCcw className="h-4 w-4 sm:h-3.5 sm:w-3.5" />
            <span className="hidden sm:inline">{tr.startOver}</span>
          </button>
        )}
        <button
          onClick={() => setCartOpen(true)}
          className="relative inline-flex items-center justify-center h-11 w-11 text-white"
          aria-label="Open cart"
        >
          <ShoppingCart className="h-5 w-5" />
          {count > 0 && (
            <span
              className="absolute top-[6px] right-[6px] inline-flex items-center justify-center text-[10px] font-bold rounded-full kalpa-pop"
              style={{
                background: 'var(--color-kalpa-yellow)',
                color: 'var(--color-kalpa-ink)',
                width: 18,
                height: 18,
              }}
              key={count}
            >
              {count}
            </span>
          )}
        </button>
      </div>

      <Dialog open={showResetConfirm} onOpenChange={setShowResetConfirm}>
        <DialogContent className="max-w-[92vw] sm:max-w-md rounded-lg">
          <DialogHeader>
            <DialogTitle>{tr.resetConfirmTitle}</DialogTitle>
            <DialogDescription>{tr.resetConfirmBody}</DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0 mt-4 sm:mt-0">
            <Button variant="outline" onClick={() => setShowResetConfirm(false)}>
              {tr.cancel}
            </Button>
            <Button onClick={confirmReset}>{tr.startOver}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  )
}
