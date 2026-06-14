import { sendUserMessage } from './send'

type City = { id: string; label: string; aliases: string[] }

const DEFAULT_CITIES: City[] = [
  { id: 'col-01', label: 'Colombo 01', aliases: ['Fort', 'Pettah'] },
  { id: 'col-02', label: 'Colombo 02', aliases: ['Slave Island'] },
  { id: 'col-03', label: 'Colombo 03', aliases: ['Kollupitiya'] },
  { id: 'col-04', label: 'Colombo 04', aliases: ['Bambalapitiya'] },
  { id: 'col-05', label: 'Colombo 05', aliases: ['Havelock Town', 'Kirulapone'] },
]

export function CitySearchResult({
  cities = DEFAULT_CITIES,
  onCitySelect,
}: {
  cities?: City[]
  onCitySelect?: (id: string, label: string) => void
}) {
  const handle = (c: City) => {
    if (onCitySelect) onCitySelect(c.id, c.label)
    else sendUserMessage(`Deliver to ${c.label}`)
  }

  return (
    <div
      className="bg-white p-3 max-w-[420px]"
      style={{ border: '1px solid var(--color-kavi-line)', borderRadius: 10 }}
    >
      <p className="text-[12px] mb-2.5" style={{ color: 'var(--color-kavi-mute)' }}>
        Pick the closest area:
      </p>
      <div className="flex flex-wrap gap-2">
        {cities.map((c) => (
          <button
            key={c.id}
            onClick={() => handle(c)}
            className="flex flex-col items-start gap-0.5 px-3 py-2 transition-all active:scale-[0.97]"
            style={{
              background: '#FFFFFF',
              border: '1.5px solid #402970',
              borderRadius: 18,
              color: '#402970',
            }}
          >
            <span className="text-[13px] font-semibold leading-tight">{c.label}</span>
            <span className="text-[10px] leading-tight" style={{ color: 'var(--color-kavi-mute)' }}>
              {c.aliases.join(' · ')}
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
