export function ToolThinking({ text }: { text: string }) {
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
