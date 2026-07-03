import { useEffect, useRef, useState } from 'react'
import { useKalpa } from '@/state/kalpa-store'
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
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const endRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [aiMessages, isThinking])

  return (
    <div
      ref={scrollerRef}
      className="flex-1 overflow-y-auto kalpa-no-scrollbar"
      style={{ scrollBehavior: 'smooth' }}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-5 pt-4 pb-6 flex flex-col gap-3">
        {aiMessages
          // Deduplicate by ID — AI SDK can produce duplicate IDs on stream
          // reconnect or when setMessages merges local + server messages.
          // Keep last occurrence so the most up-to-date state wins.
          .filter((m, i, arr) => arr.findLastIndex((x) => x.id === m.id) === i)
          .filter((m) => {
            // Hide silent cart-notification messages sent by the UI on behalf
            // of the user. They reach the AI but are invisible in the chat.
            if (m.role !== 'user') {
              // Also hide agent messages that have no renderable content
              // (e.g. pure tool-call steps with no visible output like
              // update_session). These produce empty bubbles with only a
              // timestamp, which is confusing UX.
              if (!m.parts || m.parts.length === 0) return false
              const hasText = m.parts.some((p: any) => p.type === 'text' && p.text?.trim())
              const hasVisibleTool = m.parts.some((p: any) => {
                if (!p.type?.startsWith('tool-')) return false
                const inv = (p as any).toolInvocation || p
                const name = inv?.toolName || p.type?.replace('tool-', '')
                // These tools render visible UI cards
                const VISIBLE_TOOLS = new Set([
                  'kapruka_search_products',
                  'kapruka_get_product',
                  'kapruka_list_categories',
                  'kapruka_list_delivery_cities',
                  'kapruka_check_delivery',
                  'kapruka_create_order',
                  'kapruka_track_order',
                  'ask_delivery_date',
                  'show_order_summary',
                ])
                return VISIBLE_TOOLS.has(name)
              })
              return hasText || hasVisibleTool
            }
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
        {isThinking && <ToolThinking texts={tr.thinkingMessages} />}
        <div ref={endRef} />
      </div>
    </div>
  )
}
