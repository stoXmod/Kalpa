import { useState } from 'react'
import { useKavi } from '@/state/kavi-store'
import { t } from '@/data/i18n'

export function IcingTextInput({
  productId,
  productName,
}: {
  productId: string
  productName: string
}) {
  const lang = useKavi((s) => s.language)
  const setIcing = useKavi((s) => s.setIcing)
  const tr = t[lang]
  const [text, setText] = useState('')

  const len = text.length
  let counterColor = '#888'
  if (len >= 115) counterColor = 'var(--color-kavi-red)'
  else if (len >= 100) counterColor = 'var(--color-kavi-amber)'

  return (
    <div
      className="p-3.5 flex flex-col gap-2"
      style={{
        background: 'var(--color-kavi-amber-bg)',
        border: '1px solid var(--color-kavi-yellow)',
        borderRadius: 8,
      }}
    >
      <p className="text-[13px]" style={{ color: 'var(--color-kavi-ink)' }}>
        🎂 {tr.icingPrompt} <strong>"{productName}"</strong>?
      </p>
      <input
        type="text"
        value={text}
        maxLength={120}
        onChange={(e) => setText(e.target.value)}
        className="w-full px-3 py-2 text-[14px] outline-none"
        style={{
          border: '1px solid var(--color-kavi-line)',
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
              background: 'var(--color-kavi-yellow)',
              color: 'var(--color-kavi-ink)',
              borderRadius: 6,
            }}
          >
            {tr.icingAdd}
          </button>

          <button
            onClick={() => setIcing(productId, undefined, true)}
            className="h-10 px-4 text-[13px]"
            style={{ color: 'var(--color-kavi-mute)' }}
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
