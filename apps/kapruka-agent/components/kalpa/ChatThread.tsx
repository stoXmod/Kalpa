import { useEffect, useRef, useState } from 'react'
import { messageHasVisibleContent } from '@/lib/utils'
import { useKalpa } from '@/state/kalpa-store'
import { t } from '@/data/i18n'
import { MessageBubble } from './MessageBubble'
import { ToolThinking } from './ToolThinking'
import { CartAddedBubble } from './CartAddedBubble'
import { UIMessage as AIMessage } from 'ai'

interface CartAddedEntry {
  id: string
  afterMessageId: string
  productName: string
}

interface ChatThreadProps {
  aiMessages?: AIMessage[]
  cartBubbles?: CartAddedEntry[]
  isThinking?: boolean
  onSendMessage?: (text: string) => void
  hasQueuedMessages?: boolean
}

export function ChatThread({
  aiMessages = [],
  cartBubbles = [],
  isThinking = false,
  onSendMessage,
  hasQueuedMessages = false,
}: ChatThreadProps) {
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  const endRef = useRef<HTMLDivElement>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)

  const prevMessagesLength = useRef(aiMessages.length)
  const [mountTime] = useState(() => Date.now())

  // This must be resynced on EVERY render, not just captured once at mount —
  // ChatThread mounts exactly once per conversation (when leaving the
  // welcome screen), so a bare `useRef(isThinking)` freezes at whatever
  // `isThinking` happened to be at that ONE moment and never updates again.
  // Every scroll-observer callback below relies on this being live to force
  // a scroll while a response is actively generating, regardless of
  // scroll position — without the resync, that bypass silently never
  // fires again after the very first render, leaving auto-scroll dependent
  // ONLY on the imprecise `isNearBottom` proximity check, which can easily
  // miss (long messages, viewport size, etc.) — exactly the "sometimes
  // doesn't scroll to bottom while a message is being written" symptom.
  const isThinkingRef = useRef(isThinking)
  // eslint-disable-next-line react-hooks/refs
  isThinkingRef.current = isThinking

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
      scrollToBottom(!isHydration)
    }
  }, [aiMessages.length, isThinking])

  // 2. ResizeObserver: catches streaming text growth
  useEffect(() => {
    const scroller = scrollerRef.current
    const container = scroller?.firstElementChild
    if (!container || !scroller) return

    let lastScrollHeight = scroller.scrollHeight

    const resizeObserver = new ResizeObserver(() => {
      const isNearBottom = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 200
      const isInitialPhase = Date.now() - mountTime < 1500

      if (isNearBottom || isThinkingRef.current || isInitialPhase) {
        scrollToBottom()
      }

      requestAnimationFrame(() => {
        lastScrollHeight = scroller.scrollHeight
      })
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
      if (isNearBottom || isThinkingRef.current) {
        // Small rAF delay ensures the newly inserted element has painted and
        // the scroll container has updated its scrollHeight.
        requestAnimationFrame(() => scrollToBottom())
      }
    })

    // characterData catches React updating an existing text node's content
    // IN PLACE (common during streaming) — childList alone only catches
    // whole nodes being added/removed, missing that case entirely.
    mutationObserver.observe(container, {
      childList: true,
      subtree: true,
      characterData: true,
    })
    return () => mutationObserver.disconnect()
  }, [mountTime])

  // Once the in-progress reply already has visible TEXT streaming in, the
  // standalone "..." indicator is redundant and reads as stuck sitting below
  // already-visible words — hide it. Deliberately checks TEXT only, not any
  // visible content (see VISIBLE_TOOL_NAMES / messageHasVisibleContent) —
  // hiding on a tool-only card would reopen the exact silent-gap bug
  // `isThinking` was simplified to avoid (e.g. search results render, then a
  // later step generates text with nothing on screen for several seconds).
  // Exception: if messages are queued (see page.tsx), the indicator is
  // forced back on even over visible text — otherwise a user watching the
  // reply finish, with the dots already gone, sends another message and it
  // silently queues (still mid-turn under the hood) with no visible cue why.
  const lastAiMessage = aiMessages[aiMessages.length - 1]
  const lastMessageHasVisibleText =
    lastAiMessage?.role === 'assistant' &&
    (lastAiMessage.parts ?? []).some((p: unknown) => {
      const part = p as Record<string, unknown>
      return (
        part.type === 'text' &&
        typeof part.text === 'string' &&
        (part.text as string).trim().length > 0
      )
    })

  return (
    <div ref={scrollerRef} className="flex-1 overflow-y-auto kalpa-no-scrollbar">
      <div className="max-w-3xl mx-auto px-4 sm:px-5 pt-4 pb-6 flex flex-col gap-3">
        {(() => {
          const visibleMessages = aiMessages
            // Deduplicate by ID — AI SDK can produce duplicate IDs on stream
            // reconnect or when setMessages merges local + server messages.
            // Keep last occurrence so the most up-to-date state wins.
            .filter((m, i, arr) => arr.findLastIndex((x) => x.id === m.id) === i)
            .filter((m) => {
              // Hide silent cart-notification messages sent by the UI on behalf
              // of the user. They reach the AI but are invisible in the chat.
              if (m.role !== 'user') {
                // Also hide agent messages that have no renderable content yet
                // (e.g. pure tool-call steps with no visible output like
                // update_session). These would otherwise produce empty bubbles
                // with only a timestamp, which is confusing UX. Shared with the
                // typing-indicator logic in page.tsx so the two can never drift.
                return messageHasVisibleContent(
                  m as unknown as { parts?: Array<Record<string, unknown>> },
                )
              }
              const text =
                m.parts
                  ?.filter((p: unknown) => (p as Record<string, unknown>).type === 'text')
                  .map((p: unknown) => (p as Record<string, unknown>).text ?? '')
                  .join('') ?? ''
              return !text.startsWith('__cart__:')
            })

          const visibleIds = new Set(visibleMessages.map((m) => m.id))
          // Bubbles anchored to a message id that ended up filtered out or no
          // longer exists (e.g. added before the very first message) render
          // at the very end instead of silently vanishing.
          const orphanedBubbles = cartBubbles.filter((b) => !visibleIds.has(b.afterMessageId))
          // Only the LAST cart-added bubble (chronologically, since they're
          // appended in order) should still offer Yes/No buttons — earlier
          // ones are superseded the moment another item gets added.
          const lastCartBubbleId = cartBubbles[cartBubbles.length - 1]?.id

          return (
            <>
              {visibleMessages.map((m, i, arr) => (
                <div key={m.id} className="contents">
                  <MessageBubble
                    aiMessage={m}
                    prevAi={arr[i - 1]}
                    lang={lang}
                    onSendMessage={onSendMessage}
                  />
                  {cartBubbles
                    .filter((b) => b.afterMessageId === m.id)
                    .map((b) => (
                      <div key={b.id} className="flex justify-start kalpa-msg-in mt-2">
                        <div className="max-w-full sm:max-w-[88%] flex flex-col gap-2.5 w-full">
                          <CartAddedBubble
                            productName={b.productName}
                            onSendMessage={onSendMessage}
                            isLatest={b.id === lastCartBubbleId}
                          />
                        </div>
                      </div>
                    ))}
                </div>
              ))}
              {orphanedBubbles.map((b) => (
                <div key={b.id} className="flex justify-start kalpa-msg-in mt-2">
                  <div className="max-w-full sm:max-w-[88%] flex flex-col gap-2.5 w-full">
                    <CartAddedBubble
                      productName={b.productName}
                      onSendMessage={onSendMessage}
                      isLatest={b.id === lastCartBubbleId}
                    />
                  </div>
                </div>
              ))}
            </>
          )
        })()}
        {isThinking && (!lastMessageHasVisibleText || hasQueuedMessages) && (
          <ToolThinking texts={tr.thinkingMessages} />
        )}
        <div ref={endRef} />
      </div>
    </div>
  )
}
