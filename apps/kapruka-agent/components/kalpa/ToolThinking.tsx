import { useState, useEffect } from 'react'

export function ToolThinking({ texts }: { texts: string[] }) {
  const [index, setIndex] = useState(0)

  useEffect(() => {
    if (!texts || texts.length <= 1) return
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % texts.length)
    }, 2500)
    return () => clearInterval(interval)
  }, [texts])

  const text = texts && texts.length > 0 ? texts[index] : '...'

  return (
    <div className="flex items-center gap-2 kalpa-msg-in" aria-live="polite">
      <div className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="kalpa-dot"
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--color-kalpa-purple)',
              display: 'inline-block',
            }}
          />
        ))}
      </div>
      <span className="text-[13px] italic" style={{ color: 'var(--color-kalpa-mute)' }}>
        {text}
      </span>
    </div>
  )
}
