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

  const prevMessagesLength = useRef(aiMessages.length)
  const [mountTime] = useState(() => Date.now())

  useEffect(() => {
    // If going from 0 to N messages, it's a hydration from localStorage. Snap instantly.
    const isHydration = prevMessagesLength.current === 0 && aiMessages.length > 0

    // If a new message was added (or thinking state changed), we should force scroll
    const isNewMessage = prevMessagesLength.current !== aiMessages.length

    prevMessagesLength.current = aiMessages.length

    // Always ensure we are at the bottom when a new message arrives
    if (isNewMessage || isHydration || isThinking) {
      endRef.current?.scrollIntoView({
        behavior: isHydration ? 'auto' : 'smooth',
        block: 'end',
      })
    }

    const scroller = scrollerRef.current
    const container = scroller?.firstElementChild
    if (!container || !scroller) return

    // Keep track of the scroll height *before* any layout expansion
    let lastScrollHeight = scroller.scrollHeight

    // Observe size changes in the message container (e.g. images loading, text streaming)
    // to keep it scrolled to the bottom.
    const observer = new ResizeObserver(() => {
      // Auto-scroll if the user was already near the bottom before the size changed
      const isNearBottom = lastScrollHeight - scroller.scrollTop - scroller.clientHeight < 150

      const isInitialPhase = Date.now() - mountTime < 1500

      if (isNearBottom || isThinking || isInitialPhase) {
        endRef.current?.scrollIntoView({ behavior: 'auto', block: 'end' })
      }

      // Update our tracked height for the next resize event
      requestAnimationFrame(() => {
        lastScrollHeight = scroller.scrollHeight
      })
    })

    observer.observe(container)
    return () => observer.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiMessages, isThinking])

  return (
    <div ref={scrollerRef} className="flex-1 overflow-y-auto kalpa-no-scrollbar">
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
              const hasText = m.parts.some(
                (p: unknown) =>
                  (p as Record<string, unknown>).type === 'text' &&
                  (p as Record<string, unknown>).text &&
                  typeof (p as Record<string, unknown>).text === 'string' &&
                  ((p as Record<string, unknown>).text as string).trim(),
              )
              const hasVisibleTool = m.parts.some((p: unknown) => {
                const rp = p as Record<string, unknown>
                if (typeof rp.type !== 'string' || !rp.type.startsWith('tool-')) return false
                const inv = (rp.toolInvocation as Record<string, unknown>) || rp
                const name = (inv.toolName as string) || (rp.type as string).replace('tool-', '')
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
                ?.filter((p: unknown) => (p as Record<string, unknown>).type === 'text')
                .map((p: unknown) => (p as Record<string, unknown>).text ?? '')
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
