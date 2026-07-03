import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'
import { X } from 'lucide-react'

export function RestoreBanner({ onReset }: { onReset?: () => void }) {
  const restored = useKalpa((s) => s.restored)
  const setRestored = useKalpa((s) => s.setRestored)
  const reset = useKalpa((s) => s.reset)
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  useEffect(() => {
    if (!restored) return
    const id = setTimeout(() => setRestored(false), 10000)
    return () => clearTimeout(id)
  }, [restored, setRestored])

  if (!restored) return null
  if (typeof document === 'undefined') return null

  return createPortal(
    <div
      role="status"
      className="fixed left-3 right-3 z-50 mx-auto flex items-center gap-2 px-3 py-2 text-white kalpa-slide-down sm:left-auto sm:right-[max(16px,env(safe-area-inset-right))] sm:mx-0"
      style={{
        top: 64,
        background: 'var(--color-kalpa-purple)',
        borderRadius: 8,
        boxShadow: 'var(--shadow-kalpa-banner)',
        width: 'min(340px, calc(100vw - 24px))',
      }}
    >
      <span className="text-[12px] leading-snug flex-1">{tr.restoreMsg}</span>
      <button
        onClick={() => {
          if (onReset) onReset()
          else reset()
        }}
        className="shrink-0 text-[11px] px-2 py-1 whitespace-nowrap"
        style={{
          background: 'rgba(255,255,255,0.2)',
          border: '1px solid rgba(255,255,255,0.4)',
          borderRadius: 4,
        }}
      >
        {tr.startFresh}
      </button>
      <button
        onClick={() => setRestored(false)}
        className="shrink-0 p-1 opacity-70 hover:opacity-100 transition-opacity"
        aria-label="Close"
      >
        <X size={14} />
      </button>
    </div>,
    document.body,
  )
}
