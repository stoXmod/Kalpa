'use client'

import { useState } from 'react'

interface CartAddedBubbleProps {
  productName: string
  onSendMessage?: (text: string) => void
}

export function CartAddedBubble({ productName, onSendMessage }: CartAddedBubbleProps) {
  const [answered, setAnswered] = useState(false)

  const handleYes = () => {
    setAnswered(true)
    onSendMessage?.("Yes, I'm looking for something else to add.")
  }

  const handleNo = () => {
    setAnswered(true)
    onSendMessage?.("No thanks, let's go to checkout.")
  }

  return (
    <div className="flex flex-col gap-2.5">
      <p className="text-[14px] leading-relaxed" style={{ color: 'var(--color-kalpa-ink)' }}>
        ✅ <strong>{productName}</strong> added to your cart! 🎁
        <br />
        Would you like to add anything else?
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
            Yes, show me more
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
            No, checkout →
          </button>
        </div>
      )}
    </div>
  )
}
