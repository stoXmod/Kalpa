import { useEffect, useRef, useState } from 'react'
import { useKavi } from '@/state/kavi-store'
import { t } from '@/data/i18n'
import { MessageBubble } from './MessageBubble'
import { ToolThinking } from './ToolThinking'
import { UIMessage as AIMessage } from 'ai'

interface ChatThreadProps {
  aiMessages?: AIMessage[]
  isThinking?: boolean
  onSendMessage?: (text: string) => void
}

export function ChatThread({
  aiMessages = [],
  isThinking = false,
  onSendMessage,
}: ChatThreadProps) {
  const lang = useKavi((s) => s.language)
  const tr = t[lang]

  const endRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const [atBottom, setAtBottom] = useState(true)

  useEffect(() => {
    const last = aiMessages[aiMessages.length - 1]
    if (last?.role === 'user') {
      endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
      return
    }
    if (atBottom) endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [aiMessages, isThinking, atBottom])

  function onScroll() {
    const el = scrollerRef.current
    if (!el) return
    const dist = el.scrollHeight - el.scrollTop - el.clientHeight
    setAtBottom(dist < 80)
  }

  return (
    <div
      ref={scrollerRef}
      onScroll={onScroll}
      className="flex-1 overflow-y-auto kavi-no-scrollbar"
      style={{ scrollBehavior: 'smooth' }}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-5 pt-4 pb-6 flex flex-col gap-3">
        {aiMessages.map((m, i) => (
          <MessageBubble
            key={m.id}
            aiMessage={m}
            prevAi={aiMessages[i - 1]}
            lang={lang}
            onSendMessage={onSendMessage}
          />
        ))}
        {isThinking && <ToolThinking text={tr.thinkingSearch} />}
        <div ref={endRef} />
      </div>
    </div>
  )
}
