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

  const isThinkingRef = useRef(isThinking)
  isThinkingRef.current = isThinking

  // Timestamp until which observers must scroll unconditionally (new message window).
  const forceScrollUntil = useRef(0)

  const scrollToBottom = (smooth = false) => {
    endRef.current?.scrollIntoView({
      behavior: smooth ? 'smooth' : 'auto',
      block: 'end',
    })
  }

  // 1. Handle new messages and hydration (only runs when message count changes or thinking starts)
  useEffect(() => {
    const isHydration = prevMessagesLength.current === 0 && aiMessages.length > 0
    const isNewMessage = prevMessagesLength.current !== aiMessages.length
    prevMessagesLength.current = aiMessages.length

    if (isNewMessage || isHydration || isThinking) {
      // Force observers to scroll for 2s to handle async content (images, product cards)
      // that renders AFTER the first scrollIntoView call.
      if (isNewMessage || isThinking) {
        forceScrollUntil.current = Date.now() + 2000
      }
      scrollToBottom(!isHydration)
    }
  }, [aiMessages.length, isThinking])

  // 2. ResizeObserver: catches streaming text growth
  useEffect(() => {
    const scroller = scrollerRef.current
    const container = scroller?.firstElementChild
    if (!container || !scroller) return

    const resizeObserver = new ResizeObserver(() => {
      const isNearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 200
      const isInitialPhase = Date.now() - mountTime < 1500
      const isForced = Date.now() < forceScrollUntil.current

      if (isNearBottom || isThinkingRef.current || isInitialPhase || isForced) {
        scrollToBottom()
      }
    })

    resizeObserver.observe(container)
    return () => resizeObserver.disconnect()
  }, [mountTime])

  // 3. MutationObserver: catches any new DOM node inserted (calendar, product cards, etc.)
  //    that may not trigger a resize on the outer container.
  useEffect(() => {
    const scroller = scrollerRef.current
    const container = scroller?.firstElementChild
    if (!container || !scroller) return

    const mutationObserver = new MutationObserver(() => {
      const isNearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 300
      const isForced = Date.now() < forceScrollUntil.current

      if (isNearBottom || isThinkingRef.current || isForced) {
        // Small rAF delay ensures the newly inserted element has painted and
        // the scroll container has updated its scrollHeight.
        requestAnimationFrame(() => scrollToBottom())
      }
    })

    mutationObserver.observe(container, { childList: true, subtree: true })
    return () => mutationObserver.disconnect()
  }, [mountTime])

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
              // Also keep messages that have an in-flight tool call (state=
              // "call"). During the transition from streaming text → tool call,
              // the message briefly has no text and no completed tool result,
              // which causes it to flash out of the list. Keeping it visible
              // until the tool result arrives eliminates the flicker.
              const hasPendingTool = m.parts.some((p: unknown) => {
                const rp = p as Record<string, unknown>
                if (typeof rp.type !== 'string' || !rp.type.startsWith('tool-')) return false
                const inv = (rp.toolInvocation as Record<string, unknown>) || rp
                return (
                  (inv?.state as string) === 'call' || (inv?.state as string) === 'partial-call'
                )
              })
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
              return hasText || hasVisibleTool || hasPendingTool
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
