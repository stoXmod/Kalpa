import { useEffect, useRef, useState } from 'react'
import { Send, Mic, Square } from 'lucide-react'
import { useKavi } from '@/state/kavi-store'
import { t } from '@/data/i18n'
import { isFirefox } from '@/lib/format'
import { sendUserMessage } from './send'

export function ChatInput({ inline = false }: { inline?: boolean } = {}) {
  const phase = useKavi((s) => s.phase)
  const lang = useKavi((s) => s.language)
  const thinking = useKavi((s) => s.thinking)
  const tr = t[lang]
  const [value, setValue] = useState('')
  const [listening, setListening] = useState(false)
  const [micError, setMicError] = useState<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const recRef = useRef<any>(null)

  const placeholders = {
    browsing: tr.inputPlaceholderBrowsing,
    cart: tr.inputPlaceholderBrowsing,
    delivery: tr.inputPlaceholderDelivery,
    sender: tr.inputPlaceholderSender,
    gift: tr.inputPlaceholderGift,
    confirm: tr.inputPlaceholderConfirm,
    ordered: tr.inputPlaceholderOrdered,
  } as const

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Auto-focus input when user starts typing anywhere on the page
  useEffect(() => {
    function onWindowKeyDown(e: KeyboardEvent) {
      const el = inputRef.current
      if (!el) return
      if (document.activeElement === el) return
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      if (target?.isContentEditable || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT')
        return
      if (e.ctrlKey || e.metaKey || e.altKey) return
      // Only redirect printable single-character keys
      if (e.key.length !== 1) return
      el.focus()
    }
    window.addEventListener('keydown', onWindowKeyDown)
    return () => window.removeEventListener('keydown', onWindowKeyDown)
  }, [])

  // auto-resize textarea to fit content
  useEffect(() => {
    const el = inputRef.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 120) + 'px'
  }, [value])

  function submit() {
    if (!value.trim() || thinking) return
    sendUserMessage(value)
    setValue('')
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  async function toggleMic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SR) {
      setMicError("Voice input isn't supported in this browser.")
      return
    }
    if (listening) {
      try {
        recRef.current?.stop()
      } catch {}
      setListening(false)
      return
    }

    // Prime the OS-level mic permission prompt before starting SpeechRecognition.
    // Some browsers (esp. Chromium) silently fail SR.start() without a granted mic.
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        // We only needed the permission — release the tracks immediately.
        stream.getTracks().forEach((t) => t.stop())
      }
    } catch (err: any) {
      const name = err?.name || ''
      if (name === 'NotAllowedError' || name === 'SecurityError') {
        setMicError('Microphone blocked. Allow mic access in your browser settings.')
      } else if (name === 'NotFoundError') {
        setMicError('No microphone found on this device.')
      } else if (name === 'NotReadableError') {
        setMicError('Microphone is in use by another app.')
      } else {
        setMicError("Couldn't access the microphone.")
      }
      return
    }

    const rec = new SR()
    rec.continuous = false
    rec.interimResults = false
    rec.lang = lang === 'si' ? 'si-LK' : lang === 'ta' ? 'ta-LK' : 'en-US'
    rec.onresult = (e: any) => {
      const txt = e.results[0]?.[0]?.transcript ?? ''
      setValue((v) => (v ? v + ' ' + txt : txt))
    }
    rec.onend = () => setListening(false)
    rec.onerror = (e: any) => {
      setListening(false)
      const code = e?.error || ''
      if (code === 'not-allowed' || code === 'service-not-allowed') {
        setMicError('Microphone blocked. Allow mic access in your browser settings.')
      } else if (code === 'no-speech') {
        setMicError("Didn't catch that — try speaking again.")
      } else if (code === 'audio-capture') {
        setMicError('No microphone detected.')
      } else if (code) {
        setMicError(`Voice input error: ${code}`)
      }
    }
    recRef.current = rec
    try {
      rec.start()
      setMicError(null)
      setListening(true)
    } catch (err: any) {
      setMicError("Couldn't start voice input. Please try again.")
    }
  }

  // auto-clear mic error after a few seconds
  useEffect(() => {
    if (!micError) return
    const id = window.setTimeout(() => setMicError(null), 4000)
    return () => window.clearTimeout(id)
  }, [micError])

  const ff = isFirefox()
  const disabled = !value.trim() || !!thinking

  return (
    <div
      className={`shrink-0 bg-white px-3 sm:px-5 ${inline ? 'py-0' : 'border-t py-3'}`}
      style={{ borderColor: inline ? undefined : 'var(--color-kavi-line)' }}
    >
      {micError && (
        <div
          role="status"
          className="max-w-3xl mx-auto mb-2 text-[12px] px-3 py-2 rounded-md"
          style={{
            background: 'var(--color-kavi-amber-light, #FFFDE7)',
            color: 'var(--color-kavi-amber, #F57F17)',
            border: '1px solid var(--color-kavi-amber, #F57F17)',
          }}
        >
          {micError}
        </div>
      )}
      <div className="max-w-3xl mx-auto flex items-center gap-2">
        <div
          className="flex-1 flex items-center gap-1 px-4 py-2.5 kavi-input-shell transition-shadow"
          style={{
            background: '#FFFFFF',
            border: '1px solid #EEEEEE',
            borderRadius: 24,
          }}
        >
          <textarea
            ref={inputRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKey}
            placeholder={placeholders[phase]}
            rows={1}
            className={`flex-1 resize-none bg-transparent border-0 outline-none focus:outline-none focus:ring-0 focus-visible:outline-none focus-visible:ring-0 placeholder:text-[var(--color-kavi-mute)] ${
              lang === 'si' ? 'font-sinhala placeholder:text-[13px]' : ''
            }`}
            style={{
              fontSize: 16,
              maxHeight: 120,
              minHeight: 28,
              lineHeight: 1.4,
              color: 'var(--color-kavi-ink)',
            }}
          />
        </div>

        {!ff && (
          <button
            onClick={toggleMic}
            aria-label={listening ? 'Stop recording' : 'Start voice input'}
            className={`h-11 w-11 rounded-full inline-flex items-center justify-center ${
              listening ? 'kavi-mic-pulse' : ''
            }`}
            style={{
              background: listening ? 'var(--color-kavi-purple)' : 'var(--color-kavi-surface)',
              border: listening ? '1px solid var(--color-kavi-purple)' : '1px solid transparent',
              color: listening ? '#fff' : 'var(--color-kavi-purple)',
            }}
          >
            {listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          </button>
        )}

        <button
          onClick={submit}
          aria-label={tr.send}
          disabled={disabled}
          className="h-11 w-11 rounded-full inline-flex items-center justify-center text-white transition-colors disabled:opacity-40"
          style={{ background: 'var(--color-kavi-purple)' }}
          onMouseEnter={(e) => {
            if (!disabled) e.currentTarget.style.background = 'var(--color-kavi-purple-dark)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'var(--color-kavi-purple)'
          }}
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      {!inline && (
        <div className="text-center pt-2 text-[11px]" style={{ color: '#BBBBBB' }}>
          Kavi v1.0.0 · built for Kapruka · with 🌳 by{' '}
          <a
            href="https://www.nishara.me"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            stoXmod
          </a>
        </div>
      )}
    </div>
  )
}
