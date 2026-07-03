'use client'

import { useState } from 'react'

interface CartAddedBubbleProps {
  productName: string
  onSendMessage?: (text: string) => void
}

import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'

export function CartAddedBubble({ productName, onSendMessage }: CartAddedBubbleProps) {
  const [answered, setAnswered] = useState(false)
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const handleYes = () => {
    setAnswered(true)
    onSendMessage?.(tr.cartAddedYes)
  }

  const handleNo = () => {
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
