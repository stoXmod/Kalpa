import { useEffect, useRef, useState } from 'react'
import { useKavi } from '@/state/kavi-store'
import { t } from '@/data/i18n'
import { MessageBubble } from './MessageBubble'
import { ToolThinking } from './ToolThinking'
import { WelcomeScreen } from './WelcomeScreen'

export function ChatThread() {
  const messages = useKavi((s) => s.messages)
  const thinking = useKavi((s) => s.thinking)
  const lang = useKavi((s) => s.language)

  const tr = t[lang]

  const endRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [atBottom, setAtBottom] = useState(true)

  useEffect(() => {
    const last = messages[messages.length - 1]
    if (last?.role === 'user') {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
      return
    }
    if (atBottom) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [messages, thinking, atBottom])

  function onScroll() {
    const el = scrollerRef.current
    if (!el) return
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight
    setAtBottom(dist < 80)
  }

  if (messages.length === 0 && !thinking) {
    return (
      <div className="flex-1 overflow-y-auto flex items-center justify-center" ref={scrollerRef}>
        <WelcomeScreen />
      </div>
    )
  }

  return (
    <div
      ref={scrollerRef}
      onScroll={onScroll}
      className="flex-1 overflow-y-auto kavi-no-scrollbar"
      style={{ scrollBehavior: 'smooth' }}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-5 pt-4 pb-6 flex flex-col gap-3">
        {messages.map((m, i) => (
          <MessageBubble key={m.id} message={m} prev={messages[i - 1]} lang={lang} />
        ))}
        {thinking && <ToolThinking text={thinking.text || tr.thinkingSearch} />}
        <div ref={endRef} />
      </div>
    </div>
  )
}
