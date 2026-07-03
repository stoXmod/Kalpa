import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'

// MCP returns { name, aliases } — component also accepts legacy { label, aliases } shape
type City = {
  id?: string
  // MCP canonical field
  name?: string
  // legacy / fallback field
  label?: string
  aliases?: string[]
}

const DEFAULT_CITIES: City[] = [
  { id: 'col-01', name: 'Colombo 01', aliases: ['Fort', 'Pettah'] },
  { id: 'col-02', name: 'Colombo 02', aliases: ['Slave Island'] },
  { id: 'col-03', name: 'Colombo 03', aliases: ['Kollupitiya'] },
  { id: 'col-04', name: 'Colombo 04', aliases: ['Bambalapitiya'] },
  { id: 'col-05', name: 'Colombo 05', aliases: ['Havelock Town', 'Kirulapone'] },
]

export function CitySearchResult({
  cities = DEFAULT_CITIES,
  onSendMessage,
}: {
  cities?: City[]
  onSendMessage?: (text: string) => void
}) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const displayName = (c: City) => c.name ?? c.label ?? ''

  const handle = (c: City) => {
    const city = displayName(c)
    if (city) onSendMessage?.(`Deliver to ${city}`)
  }

  return (
    <div
      className="bg-white p-3 max-w-[420px]"
      style={{ border: '1px solid var(--color-kalpa-line)', borderRadius: 10 }}
    >
      <p className="text-[12px] mb-2.5" style={{ color: 'var(--color-kalpa-mute)' }}>
        {tr.pickClosestArea}
      </p>
      <div className="flex flex-wrap gap-2">
        {cities.map((c, i) => (
          <button
            key={c.id ?? i}
            onClick={() => handle(c)}
            className="flex flex-col items-start gap-0.5 px-3 py-2 transition-all active:scale-[0.97]"
            style={{
              background: '#FFFFFF',
              border: '1.5px solid #402970',
              borderRadius: 18,
              color: '#402970',
            }}
          >
            <span className="text-[13px] font-semibold leading-tight">{displayName(c)}</span>
            {c.aliases && c.aliases.length > 0 && (
              <span
                className="text-[10px] leading-tight"
                style={{ color: 'var(--color-kalpa-mute)' }}
              >
                {c.aliases.join(' · ')}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
