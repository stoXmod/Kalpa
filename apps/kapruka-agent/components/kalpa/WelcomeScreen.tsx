import { useState, useEffect } from 'react'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'
import { ChatInput } from './ChatInput'
import Image from 'next/image'

const TIPS = [
  'Tip: Kalpa is working well with Singlish (ex: Mage gf ta present ekak oni)',
  'Tip: Kalpa also understands Tanglish! (ex: En friend ku oru cake venum)',
  'Tip: Ask Kalpa for gift recommendations within a specific budget.',
  'Tip: You can ask Kalpa to compare products side-by-side.',
  'Tip: Try searching for a specific brand or type of cake.',
  'Tip: You can ask about delivery fees to your specific city.',
]

function RotatingTips() {
  const [tipIdx, setTipIdx] = useState(0)

  useEffect(() => {
    const timer = setInterval(() => {
      setTipIdx((i) => (i + 1) % TIPS.length)
    }, 4000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="relative mt-3 h-5 w-full max-w-[480px] mx-auto overflow-hidden">
      {TIPS.map((tip, i) => (
        <div
          key={i}
          className="absolute inset-0 w-full text-center text-[11.5px] italic transition-opacity duration-1000 ease-in-out"
          style={{
            color: '#A0A0A0',
            opacity: i === tipIdx ? 1 : 0,
            pointerEvents: i === tipIdx ? 'auto' : 'none',
          }}
        >
          {tip}
        </div>
      ))}
    </div>
  )
}

interface WelcomeScreenProps {
  onSend?: (text: string) => void
  disabled?: boolean
}

export function WelcomeScreen({ onSend, disabled }: WelcomeScreenProps) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const chips = [tr.chip2, tr.chip3, tr.chip4, tr.chip5, tr.chip6, tr.chip1]

  const handleSend = (text: string) => {
    onSend?.(text)
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 px-5 py-10 text-center max-w-2xl mx-auto">
      <div
        className="relative w-[320px] h-[260px] shrink-0 overflow-hidden -mb-4 -mt-6 kalpa-slide-up-large"
        aria-hidden
      >
        <Image
          src="/kalpa_character_v2.png"
          alt="Kalpa Character"
          fill
          sizes="(max-width: 768px) 100vw, 320px"
          className="object-cover object-top scale-[1.9] origin-[50%_15%]"
          priority
          draggable={false}
        />
      </div>
      <h1 className="text-[22px] font-bold mt-2" style={{ color: 'var(--color-kalpa-ink)' }}>
        {tr.welcomeTitle}
      </h1>
      <p
        className="text-[15px] max-w-[360px] leading-relaxed"
        style={{ color: 'var(--color-kalpa-mute)' }}
      >
        {tr.welcomeSubtitle}
      </p>

      <div className="flex flex-wrap justify-center gap-1.5 mt-4 w-full max-w-[480px]">
        {chips.map((chip) => (
          <button
            key={chip}
            onClick={() => handleSend(chip)}
            className="flex items-center justify-center text-center min-h-[40px] w-auto rounded-full px-4 py-1.5 text-[12.5px] leading-snug font-medium transition-all active:scale-[0.97]"
            style={{
              background: 'var(--color-kalpa-purple)',
              color: '#FFFFFF',
              border: '1.5px solid var(--color-kalpa-purple)',
              fontWeight: 500,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--color-kalpa-purple-dark)'
              e.currentTarget.style.borderColor = 'var(--color-kalpa-purple-dark)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--color-kalpa-purple)'
              e.currentTarget.style.borderColor = 'var(--color-kalpa-purple)'
            }}
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="w-full mt-4">
        <ChatInput key={lang} onSend={handleSend} disabled={disabled} inline />
        <RotatingTips />
      </div>
    </div>
  )
}
