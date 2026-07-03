import { useKalpa } from '@/state/kalpa-store'
import { t, type Lang } from '@/data/i18n'

const labels: Record<Lang, string> = { en: 'EN', si: 'සිං', ta: 'தமி' }
const order: Lang[] = ['en', 'si', 'ta']

export function LanguageSelector() {
  const lang = useKalpa((s) => s.language)
  const setLang = useKalpa((s) => s.setLanguage)

  return (
    <div
      role="radiogroup"
      aria-label="Language"
      className="flex items-center rounded-full border border-white/30 p-0.5 text-[11px]"
    >
      {order.map((l) => {
        const active = l === lang
        return (
          <button
            key={l}
            role="radio"
            aria-checked={active}
            onClick={() => setLang(l)}
            className={`min-w-[36px] h-7 px-2 rounded-full transition-colors ${
              active ? 'bg-white/25 text-white font-semibold' : 'text-white/60 hover:text-white/80'
            }`}
          >
            {labels[l]}
          </button>
        )
      })}
    </div>
  )
}

export { t }
