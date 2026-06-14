export function ToolThinking({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2 kavi-msg-in" aria-live="polite">
      <div className="flex items-center gap-1">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="kavi-dot"
            style={{
              width: 8,
              height: 8,
              borderRadius: '50%',
              background: 'var(--color-kavi-purple)',
              display: 'inline-block',
            }}
          />
        ))}
      </div>
      <span className="text-[13px] italic" style={{ color: 'var(--color-kavi-mute)' }}>
        {text}
      </span>
    </div>
  )
}
