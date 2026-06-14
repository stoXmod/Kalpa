export function OrderTracker({ refNo, step }: { refNo: string; step: number }) {
  const steps = ['Placed', 'Confirmed', 'Preparing', 'Out for delivery', 'Delivered']
  return (
    <div
      className="bg-white p-4 max-w-[420px]"
      style={{ border: '1px solid var(--color-kavi-line)', borderRadius: 10 }}
    >
      <p className="text-[12px]" style={{ color: 'var(--color-kavi-mute)' }}>
        Order ref: {refNo}
      </p>
      <ol className="mt-3 flex flex-col gap-2">
        {steps.map((label, i) => {
          const done = i <= step
          const current = i === step
          return (
            <li key={label} className="flex items-center gap-3">
              <span
                className="inline-flex items-center justify-center text-[10px] font-bold rounded-full"
                style={{
                  width: 20,
                  height: 20,
                  background: done ? 'var(--color-kavi-purple)' : 'var(--color-kavi-line)',
                  color: done ? '#fff' : 'var(--color-kavi-mute)',
                }}
              >
                {done ? '✓' : i + 1}
              </span>
              <span
                className="text-[13px]"
                style={{
                  color: current
                    ? 'var(--color-kavi-purple)'
                    : done
                      ? 'var(--color-kavi-ink)'
                      : 'var(--color-kavi-mute)',
                  fontWeight: current ? 600 : 400,
                }}
              >
                {label}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
