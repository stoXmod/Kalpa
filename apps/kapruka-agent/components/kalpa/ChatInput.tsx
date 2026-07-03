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
  const phase = useKalpa((s) => s.phase)
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const [internalValue, setInternalValue] = useState('')
  const inputRef = useRef<HTMLTextAreaElement>(null)

  const isControlled = controlledValue !== undefined
  const value = isControlled ? controlledValue : internalValue
  const disabled = controlledDisabled ?? false

  const delivery = useKalpa((s) => s.delivery)

  let dynamicDeliveryPlaceholder = tr.inputPlaceholderDelivery
  if (phase === 'delivery') {
    if (delivery?.city && delivery?.date) {
      if (!delivery.address) {
        dynamicDeliveryPlaceholder = tr.inputPlaceholderAddress
      } else if (
        delivery.instructions === undefined ||
        delivery.instructions === null ||
        delivery.instructions === ''
      ) {
        dynamicDeliveryPlaceholder = tr.inputPlaceholderInstructions
      }
    }
  }

  const placeholders = {
    browsing: tr.inputPlaceholderBrowsing,
    cart: tr.inputPlaceholderBrowsing,
    delivery: dynamicDeliveryPlaceholder,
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
    if (isControlled && controlledOnSubmit) {
      controlledOnSubmit({ preventDefault: () => {} } as React.FormEvent)
    } else if (onSend) {
      onSend(value)
      setInternalValue('')
    }
    requestAnimationFrame(() => inputRef.current?.focus())
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  const canSubmit = !!value?.trim() && !disabled

  return (
    <div
      className={`shrink-0 bg-white px-3 sm:px-5 ${inline ? 'py-0' : 'border-t py-3'}`}
      style={{ borderColor: inline ? undefined : 'var(--color-kalpa-line)' }}
    >
      <div className="max-w-3xl mx-auto flex items-center gap-2">
        <div className="flex-1 flex items-center gap-1 px-4 py-2.5 bg-white border border-[#EEEEEE] rounded-[24px]">
          <textarea
            ref={inputRef}
            value={value}
            onChange={handleChange}
            onKeyDown={onKey}
            placeholder={placeholders[phase]}
            rows={1}
            disabled={disabled}
            className="flex-1 resize-none bg-transparent border-0 outline-none focus:ring-0 placeholder:text-[var(--color-kalpa-mute)]"
            style={{
              fontSize: 16,
              maxHeight: 120,
              minHeight: 28,
              lineHeight: 1.4,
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
          Kalpa v1.0.0 · built for Kapruka · with 🌳 by{' '}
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
