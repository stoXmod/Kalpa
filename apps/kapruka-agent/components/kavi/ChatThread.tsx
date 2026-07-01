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

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [aiMessages, isThinking])

  return (
    <div
      ref={scrollerRef}
      className="flex-1 overflow-y-auto kavi-no-scrollbar"
      style={{ scrollBehavior: 'smooth' }}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-5 pt-4 pb-6 flex flex-col gap-3">
        {aiMessages
          .filter((m) => {
            // Hide silent cart-notification messages sent by the UI on behalf
            // of the user. They reach the AI but are invisible in the chat.
            if (m.role !== 'user') return true
            const text =
              m.parts
                ?.filter((p: any) => p.type === 'text')
                .map((p: any) => p.text ?? '')
                .join('') ?? ''
            return !text.startsWith('__cart__:')
          })
          .map((m, i, arr) => (
            <MessageBubble
              key={m.id}
              aiMessage={m}
              prevAi={arr[i - 1]}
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
