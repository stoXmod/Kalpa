const CATEGORIES = [
  { id: 'cakes', label: 'Cakes', icon: '🎂' },
  { id: 'flowers', label: 'Flowers', icon: '💐' },
  { id: 'chocolates', label: 'Chocolates', icon: '🍫' },
  { id: 'gift-sets', label: 'Gift Sets', icon: '🎁' },
  { id: 'grocery', label: 'Grocery', icon: '🛒' },
  { id: 'books', label: 'Books', icon: '📚' },
]

export function CategoryGrid({ onSendMessage }: { onSendMessage?: (text: string) => void }) {
  const handle = (_id: string, label: string) => {
    onSendMessage?.(`Show me ${label}`)
  }

  return (
    <div className="grid grid-cols-3 gap-2 max-w-[420px]">
      {CATEGORIES.map((c) => (
        <button
          key={c.id}
          onClick={() => handle(c.id, c.label)}
          className="flex flex-col items-center justify-center gap-1.5 p-3 bg-white transition-all active:scale-[0.97] hover:shadow-[var(--shadow-kalpa-hover)]"
          style={{
            border: '1px solid var(--color-kalpa-line)',
            borderRadius: 10,
            minHeight: 84,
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
