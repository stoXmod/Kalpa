import { useRef, useState } from 'react'

const CATEGORIES = [
  { id: 'cakes', label: 'Cakes', icon: '🎂' },
  { id: 'flowers', label: 'Flowers', icon: '💐' },
  { id: 'chocolates', label: 'Chocolates', icon: '🍫' },
  { id: 'gift-sets', label: 'Gift Sets', icon: '🎁' },
  { id: 'grocery', label: 'Grocery', icon: '🛒' },
  { id: 'books', label: 'Books', icon: '📚' },
]

export function CategoryGrid({ onSendMessage }: { onSendMessage?: (text: string) => void }) {
  // Fire-once guard: without this, a slow response left the grid fully
  // clickable, and users re-clicked (same or different category) thinking
  // the first click hadn't registered, sending a genuine duplicate turn.
  const [clickedId, setClickedId] = useState<string | null>(null)
  // React state is checked via a closure that can be stale across two rapid,
  // separate click dispatches before a re-render lands — this ref is
  // synchronous and closes that window for real.
  const clickedRef = useRef<string | null>(null)

  const handle = (id: string, label: string) => {
    if (clickedRef.current) return
    clickedRef.current = id
    setClickedId(id)
    onSendMessage?.(`Show me ${label}`)
  }

  return (
    <div className="grid grid-cols-3 gap-2 max-w-[420px]">
      {CATEGORIES.map((c) => (
        <button
          key={c.id}
          onClick={() => handle(c.id, c.label)}
          disabled={!!clickedId}
          className="flex flex-col items-center justify-center gap-1.5 p-3 bg-white transition-all active:scale-[0.97] hover:shadow-[var(--shadow-kalpa-hover)] disabled:cursor-not-allowed"
          style={{
            border: '1px solid var(--color-kalpa-line)',
            borderRadius: 10,
            minHeight: 84,
            opacity: clickedId && clickedId !== c.id ? 0.4 : 1,
          }}
        >
          <span className="text-2xl" aria-hidden>
            {c.icon}
          </span>
          <span className="text-[12px] font-semibold" style={{ color: 'var(--color-kalpa-ink)' }}>
            {c.label}
          </span>
        </button>
      ))}
    </div>
  )
}
