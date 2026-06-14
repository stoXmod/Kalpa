import { useKavi } from '@/state/kavi-store'
import { t } from '@/data/i18n'
import { ChatInput } from './ChatInput'

interface WelcomeScreenProps {
  onSend?: (text: string) => void
  disabled?: boolean
}

export function WelcomeScreen({ onSend, disabled }: WelcomeScreenProps) {
  const lang = useKavi((s) => s.language)
  const tr = t[lang]
  const chips = [tr.chip1, tr.chip2, tr.chip3, tr.chip4]

  const handleSend = (text: string) => {
    onSend?.(text)
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 px-5 py-10 text-center max-w-2xl mx-auto">
      <div className="text-5xl" aria-hidden>
        🌳
      </div>
      <h1
        className={`text-[22px] font-bold ${lang === 'si' ? 'font-sinhala' : ''}`}
        style={{ color: 'var(--color-kavi-ink)' }}
      >
        {tr.welcomeTitle}
      </h1>
      <p
        className={`text-[15px] max-w-[360px] leading-relaxed ${
          lang === 'si' ? 'font-sinhala' : ''
        }`}
        style={{ color: 'var(--color-kavi-mute)' }}
      >
        {tr.welcomeSubtitle}
      </p>

      <div className="flex flex-wrap justify-center gap-2 mt-4 w-full max-w-[480px]">
        {chips.map((chip) => (
          <button
            key={chip}
            onClick={() => handleSend(chip)}
            className={`min-h-11 w-full sm:w-auto rounded-full px-5 py-2.5 text-[13px] font-medium transition-all active:scale-[0.97] ${
              lang === 'si' ? 'font-sinhala' : ''
            }`}
            style={{
              background: '#FFFFFF',
              color: '#402970',
              border: '1.5px solid #402970',
              fontWeight: 500,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f0ebff'
              e.currentTarget.style.borderColor = '#2E1D52'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#FFFFFF'
              e.currentTarget.style.borderColor = '#402970'
            }}
          >
            {chip}
          </button>
        ))}
      </div>

      <div className="w-full max-w-[640px] mt-6">
        <ChatInput onSend={handleSend} disabled={disabled} inline />
      </div>
    </div>
  )
}
