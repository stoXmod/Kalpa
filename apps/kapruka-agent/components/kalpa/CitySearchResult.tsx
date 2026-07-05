import { useRef, useState } from 'react'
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
  // Fire-once guard: nothing here visually indicated a click had registered,
  // so a slow response (5-20s while the model processes) led users to
  // re-click the same or a different city button, sending a genuine second
  // "Deliver to X" message as a separate real turn (not a race — the first
  // request had often already finished by the time of the second click).
  const [clickedId, setClickedId] = useState<string | null>(null)
  // React state alone is checked via a closure that can be stale across two
  // rapid, separate click dispatches before a re-render lands — this ref is
  // synchronous and closes that window for real (see CartAddedBubble for the
  // observed real-world duplicate this exact pattern caused).
  const clickedRef = useRef<string | null>(null)

  const displayName = (c: City) => c.name ?? c.label ?? ''

  const handle = (c: City, key: string) => {
    if (clickedRef.current) return
    clickedRef.current = key
    setClickedId(key)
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
        {cities.map((c, i) => {
          const key = String(c.id ?? i)
          return (
            <button
              key={key}
              onClick={() => handle(c, key)}
              disabled={!!clickedId}
              className="flex flex-col items-start gap-0.5 px-3 py-2 transition-all active:scale-[0.97] disabled:cursor-not-allowed"
              style={{
                background: '#FFFFFF',
                border: '1.5px solid #402970',
                borderRadius: 18,
                color: '#402970',
                opacity: clickedId && clickedId !== key ? 0.4 : 1,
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
          )
        })}
      </div>
    </div>
  )
}
