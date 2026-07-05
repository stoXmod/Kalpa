'use client'

import { useRef, useState } from 'react'

interface CartAddedBubbleProps {
  productName: string
  onSendMessage?: (text: string) => void
}

import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'

export function CartAddedBubble({ productName, onSendMessage }: CartAddedBubbleProps) {
  const [answered, setAnswered] = useState(false)
  // `answered` (React state) only hides the buttons on the NEXT render — a
  // fast double-click (or clicking Yes then No before the re-render) could
  // fire onSendMessage twice, sending a genuine duplicate turn to the AI
  // (observed: two full round-trips for the same "No, proceed to checkout"
  // click). This ref is checked synchronously inside the handlers, closing
  // that window regardless of render timing.
  const answeredRef = useRef(false)
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const handleYes = () => {
    if (answeredRef.current) return
    answeredRef.current = true
    setAnswered(true)
    onSendMessage?.(tr.cartAddedYes)
  }

  const handleNo = () => {
    if (answeredRef.current) return
    answeredRef.current = true
    setAnswered(true)
    onSendMessage?.(tr.cartAddedNo)
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[14px] leading-relaxed" style={{ color: 'var(--color-kalpa-ink)' }}>
        ✅ <strong>{productName}</strong> {tr.cartAddedTitle} 🎁
        <br />
        {tr.cartAddedMore}
      </p>

      {!answered && (
        <div className="flex gap-2">
          <button
            onClick={handleYes}
            className="h-9 px-4 rounded-full text-[13px] font-semibold transition-opacity active:opacity-75"
            style={{
              background: 'var(--color-kalpa-purple)',
              color: '#fff',
            }}
          >
            {tr.cartAddedYes}
          </button>
          <button
            onClick={handleNo}
            className="h-9 px-4 rounded-full text-[13px] font-semibold transition-opacity active:opacity-75"
            style={{
              border: '1.5px solid var(--color-kalpa-purple)',
              color: 'var(--color-kalpa-purple)',
              background: 'transparent',
            }}
          >
            {tr.cartAddedNo}
          </button>
        </div>
      )}
    </div>
  )
}
