import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'
import { ChatInput } from './ChatInput'
import Image from 'next/image'

interface WelcomeScreenProps {
  onSend?: (text: string) => void
  disabled?: boolean
}

export function WelcomeScreen({ onSend, disabled }: WelcomeScreenProps) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]
  const chips = [tr.chip1, tr.chip2, tr.chip3, tr.chip4]

  const handleSend = (text: string) => {
    onSend?.(text)
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 px-5 py-10 text-center max-w-2xl mx-auto">
      <div
        className="relative w-28 h-28 rounded-full overflow-hidden shrink-0"
        aria-hidden
        style={{ border: '2px solid var(--color-kalpa-purple)', background: '#f5efff' }}
      >
        <Image
          src="/kalpa_char.png"
          alt="Kalpa Character"
          fill
          className="object-cover object-top scale-[1.3] origin-top"
          priority
        />
      </div>
      <h1 className="text-[22px] font-bold" style={{ color: 'var(--color-kalpa-ink)' }}>
        {tr.welcomeTitle}
      </h1>
      <p
        className="text-[15px] max-w-[360px] leading-relaxed"
        style={{ color: 'var(--color-kalpa-mute)' }}
      >
        {tr.welcomeSubtitle}
      </p>

      <div className="flex flex-wrap justify-center gap-2 mt-4 w-full max-w-[480px]">
        {chips.map((chip) => (
          <button
            key={chip}
            onClick={() => handleSend(chip)}
            className="min-h-11 w-full sm:w-auto rounded-full px-5 py-2.5 text-[13px] font-medium transition-all active:scale-[0.97]"
            style={{
              background: 'var(--color-kalpa-yellow)',
              color: 'var(--color-kalpa-ink)',
              border: '1.5px solid var(--color-kalpa-yellow)',
              fontWeight: 500,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--color-kalpa-yellow-hover)'
              e.currentTarget.style.borderColor = 'var(--color-kalpa-yellow-hover)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'var(--color-kalpa-yellow)'
              e.currentTarget.style.borderColor = 'var(--color-kalpa-yellow)'
            }}
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="w-full mt-4">
        <ChatInput key={lang} onSend={handleSend} disabled={disabled} inline />
      </div>
    </div>
  )
}
