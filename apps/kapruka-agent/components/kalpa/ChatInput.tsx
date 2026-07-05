import { useEffect, useRef, useState } from 'react'
import { Send } from 'lucide-react'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'

interface ChatInputProps {
  inline?: boolean
  value?: string
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void
  onSubmit?: (e: React.FormEvent) => void
  onSend?: (text: string) => void
  disabled?: boolean
}

export function ChatInput({
  inline = false,
  value: controlledValue,
  onChange: controlledOnChange,
  onSubmit: controlledOnSubmit,
  onSend,
  disabled: controlledDisabled,
}: ChatInputProps) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const [internalValue, setInternalValue] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : internalValue
  const disabled = controlledDisabled ?? false

  const placeholder = inline ? tr.inputPlaceholderBrowsing : tr.inputPlaceholderWrite

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  // Hard guard against double submission. `disabled` is a prop derived from
  // parent state (isLoading), which only updates on the NEXT render — a
  // rapid double-fire in the SAME tick (Enter key auto-repeat, or an Enter
  // keypress immediately followed by a Send button click) can call submit()
  // twice before `disabled` has a chance to become true, sending the exact
  // same message as two separate real requests (observed: two concurrent
  // `ask_delivery_date` calls, two calendars, and a corrupted shared chat
  // store causing a render crash). This ref closes that window regardless of
  // render timing, and only re-arms once the parent actually reports we're
  // free to submit again.
  const isSubmittingRef = useRef(false)
  useEffect(() => {
    if (!disabled) isSubmittingRef.current = false
  }, [disabled])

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

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    if (isControlled && controlledOnChange) {
      controlledOnChange(e)
    } else {
      setInternalValue(e.target.value)
    }
  }

  function submit() {
    if (!value?.trim() || disabled) return
    if (isSubmittingRef.current) return
    isSubmittingRef.current = true
    if (isControlled && controlledOnSubmit) {
      controlledOnSubmit({ preventDefault: () => {} } as React.FormEvent)
    } else if (onSend) {
      onSend(value)
      setInternalValue('')
    }
    // Re-arm on the very next frame — NOT via the `disabled`-changes effect
    // below alone. This input is no longer disabled during a turn (the
    // queue feature relies on staying interactive), so `disabled` can now
    // sit permanently at `false` and never fire that effect again after the
    // very first submit — which silently blocked every send after the
    // first. This guard only ever needed to survive one JS tick (blocking a
    // genuine same-tick double-fire); re-arming next frame still does that
    // while never permanently locking out future, legitimate sends.
    requestAnimationFrame(() => {
      isSubmittingRef.current = false
      inputRef.current?.focus()
    })
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    // e.repeat is true for OS-level key auto-repeat when Enter is held down —
    // ignore those outright rather than relying solely on the submission lock.
    if (e.key === 'Enter' && !e.shiftKey && !e.repeat) {
      e.preventDefault()
      submit()
    }
  }

  const canSubmit = !!value?.trim() && !disabled

  return (
    <div
      className={`shrink-0 bg-background px-3 sm:px-5 ${inline ? 'py-0' : 'border-t py-3'}`}
      style={{ borderColor: inline ? undefined : 'var(--color-kalpa-line)' }}
    >
      <div
        className="w-full max-w-3xl mx-auto flex items-center gap-2 relative"
        style={{ opacity: disabled ? 0.6 : 1 }}
      >
        <div className="flex-1 flex items-center gap-1 px-4 py-2.5 bg-white border border-[#e5e5e5] rounded-[24px]">
          <textarea
            ref={inputRef}
            value={value}
            onChange={handleChange}
            onKeyDown={onKey}
            placeholder={placeholder}
            rows={1}
            disabled={disabled}
            className="flex-1 resize-none bg-transparent border-0 outline-none focus:ring-0 placeholder:text-[var(--color-kalpa-mute)] placeholder:text-[14px]"
            style={{
              fontSize: 16,
              maxHeight: 120,
              minHeight: 24,
              lineHeight: '24px',
              color: 'var(--color-kalpa-ink)',
            }}
          />
        </div>

        <button
          onClick={submit}
          disabled={!canSubmit}
          className="h-11 w-11 rounded-full inline-flex items-center justify-center text-white transition-colors disabled:opacity-40"
          style={{ background: 'var(--color-kalpa-purple)' }}
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      {!inline && (
        <div className="text-center pt-2 text-[11px]" style={{ color: '#BBBBBB' }}>
          <a
            href="https://www.kapruka.com/shop/home-faq"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            FAQ
          </a>
          {' | '}
          <a
            href="https://www.kapruka.com/shop/returns-refunds-and-other-policies-of-kapruka/"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            Policies
          </a>
          {' | '}
          Kalpa v{process.env.NEXT_PUBLIC_APP_VERSION || '1.0.0'} · built for Kapruka · with 🌳 by{' '}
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
