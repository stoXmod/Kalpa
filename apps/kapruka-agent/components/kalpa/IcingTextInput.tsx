import { useState } from 'react'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'

export function IcingTextInput({
  productId,
  productName,
}: {
  productId: string
  productName: string
}) {
  const lang = useKalpa((s) => s.language)
  const setIcing = useKalpa((s) => s.setIcing)
  const tr = t[lang]
  const [text, setText] = useState('')

  const len = text.length
  let counterColor = '#888'
  if (len >= 115) counterColor = 'var(--color-kalpa-red)'
  else if (len >= 100) counterColor = 'var(--color-kalpa-amber)'

  return (
    <div
      className="p-3.5 flex flex-col gap-2"
      style={{
        background: 'var(--color-kalpa-amber-bg)',
        border: '1px solid var(--color-kalpa-yellow)',
        borderRadius: 8,
      }}
    >
      <p className="text-[13px]" style={{ color: 'var(--color-kalpa-ink)' }}>
        🎂 {tr.icingPrompt} <strong>&quot;{productName}&quot;</strong>?
      </p>
      <input
        type="text"
        value={text}
        maxLength={120}
        onChange={(e) => setText(e.target.value)}
        className="w-full px-3 py-2 text-[14px] outline-none"
        style={{
          border: '1px solid var(--color-kalpa-line)',
          borderRadius: 6,
          background: '#fff',
        }}
      />
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-2">
          <button
            disabled={text.trim().length === 0}
            onClick={() => setIcing(productId, text.trim())}
            className="h-10 px-4 text-[13px] font-bold disabled:opacity-40 disabled:pointer-events-none"
            style={{
              background: 'var(--color-kalpa-yellow)',
              color: 'var(--color-kalpa-ink)',
              borderRadius: 6,
            }}
          >
            {tr.icingAdd}
          </button>

          <button
            onClick={() => setIcing(productId, undefined, true)}
            className="h-10 px-4 text-[13px]"
            style={{ color: 'var(--color-kalpa-mute)' }}
          >
            {tr.icingSkip}
          </button>
        </div>
        <span className="text-[11px]" style={{ color: counterColor }}>
          {len}/120
        </span>
      </div>
    </div>
  )
}
