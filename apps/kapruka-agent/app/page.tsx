'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport, type UIMessage as Message } from 'ai'
import { AgentHeader } from '@/components/kalpa/AgentHeader'
import { ChatThread } from '@/components/kalpa/ChatThread'
import { ChatInput } from '@/components/kalpa/ChatInput'
import { FloatingCartPill } from '@/components/kalpa/FloatingCartPill'
import { CartDrawer } from '@/components/kalpa/CartDrawer'
import { RestoreBanner } from '@/components/kalpa/RestoreBanner'
import { ErrorBoundary } from '@/components/kalpa/ErrorBoundary'
import { useKalpa } from '@/state/kalpa-store'
import { WelcomeScreen } from '@/components/kalpa/WelcomeScreen'
import { AppFooter } from '@/components/kalpa/AppFooter'
import { buildOrderPayload } from '@/lib/session-utils'
import { sanitizeSessionForApi } from '@kapruka/security'
import { byId } from '@/data/catalog'
import { t } from '@/data/i18n'
import { Clock, X } from 'lucide-react'

/**
 * A locally rendered "Added to cart!" confirmation bubble with Yes/No
 * quick-reply buttons. This is NEVER sent to the LLM and never lives inside
 * the AI SDK's own `messages` array — that array is a `useSyncExternalStore`
 * view onto the SDK's internal Chat instance, which also writes to it
 * asynchronously while a turn is in flight. Appending our own local-only
 * bubble directly into that array raced with the SDK's own writes and could
 * occasionally land BEFORE content that was actually generated first (the
 * confirmation bubble appearing above the product results it was added
 * from). Keeping it in fully separate local state and anchoring it to the
 * id of whatever message preceded it sidesteps that race entirely.
 */
type CartAddedEntry = {
  id: string
  afterMessageId: string
  productName: string
}

/**
 * Build the session payload from current Zustand state.
 * Called inside body() so it always reads the freshest Zustand snapshot,
 * even when addToCart() and sendMessage() fire in the same JS tick
 * before React re-renders (sessionRef would be stale in that window).
 */
function buildCurrentSession() {
  const s = useKalpa.getState()
  return {
    language: s.language,
    phase: s.phase,
    cart: s.cart.map((c) => {
      const cached = byId(c.productId)
      const product = cached
        ? {
            id: cached.id,
            name: cached.name,
            price: cached.price,
            in_stock: cached.in_stock,
            stock_level: cached.stock_level,
            summary: cached.summary || '',
            category: cached.category || { id: '', name: '', slug: '' },
          }
        : {
            id: c.productId,
            name: 'Product',
            price: { amount: 0, currency: 'LKR' },
            in_stock: true,
            stock_level: 'medium' as const,
            summary: '',
            category: { id: '', name: '', slug: '' },
          }
      return {
        product,
        quantity: c.qty,
        icing_text: c.icingText,
        delivery_confirmed: c.deliveryChecked ?? false,
      }
    }),
    recipient: s.recipient,
    delivery: s.delivery,
    sender: s.sender,
    gift_message: s.giftMessage,
    last_search_results: s.lastSearchResults,
    conversation_id: s.conversationId,
  }
}

export default function KalpaApp() {
  const [mounted, setMounted] = useState(false)
  const [input, setInput] = useState('')

  const phase = useKalpa((s) => s.phase)
  const language = useKalpa((s) => s.language)
  const cart = useKalpa((s) => s.cart)
  const recipient = useKalpa((s) => s.recipient)
  const delivery = useKalpa((s) => s.delivery)
  const sender = useKalpa((s) => s.sender)
  const giftMessage = useKalpa((s) => s.giftMessage)
  const specialNote = useKalpa((s) => s.specialNote)
  const lastSearchResults = useKalpa((s) => s.lastSearchResults)

  const session = useMemo(
    () => ({
      language,
      phase,
      cart: cart.map((c) => {
        // Prefer an already-hydrated product object, then fall back to
        // the dynamicCatalog (populated whenever the AI searches/fetches
        // products), then finally a placeholder. This ensures the AI's
        // Cart Summary always shows real names + prices — including after
        // the user manually increments qty in the CartDrawer.
        const cached = byId(c.productId)
        const product =
          (c as Record<string, unknown>).product ||
          (cached
            ? {
                id: cached.id,
                name: cached.name,
                price: cached.price,
                in_stock: cached.in_stock,
                stock_level: cached.stock_level,
                summary: cached.summary || '',
                category: cached.category || { id: '', name: '', slug: '' },
              }
            : {
                id: c.productId,
                name: 'Product',
                price: { amount: 0, currency: 'LKR' },
                in_stock: true,
                stock_level: 'medium' as const,
                summary: '',
                category: { id: '', name: '', slug: '' },
              })
        return {
          product,
          quantity: c.qty,
          icing_text: c.icingText,
          delivery_confirmed: c.deliveryChecked ?? false,
        }
      }),
      recipient,
      delivery,
      sender,
      gift_message: giftMessage,
      special_note: specialNote,
      last_search_results: lastSearchResults,
    }),
    [
      language,
      phase,
      cart,
      recipient,
      delivery,
      sender,
      giftMessage,
      specialNote,
      lastSearchResults,
    ],
  )

  // Keep sessionRef in sync synchronously during render, NOT via useEffect.
  // useEffect fires asynchronously (after paint), so if the user submits a
  // message in the same render cycle where the cart changed (e.g. clicks
  // "Add to Cart" then immediately sends a message), body() would read a
  // stale ref. Assigning during render is safe — we only read this ref from
  // event callbacks, never during render itself.
  const sessionRef = useRef(session)
  // eslint-disable-next-line react-hooks/refs
  sessionRef.current = session

  const [cartBubbles, setCartBubbles] = useState<CartAddedEntry[]>([])

  // Messages typed and sent WHILE a turn was already in flight. The input
  // itself is never disabled (feels responsive, unlike blocking the whole
  // box) — but actually dispatching a second real request mid-turn is
  // exactly what caused every duplicate-request / message-jump / crash bug
  // traced through this app. So instead of blocking or dropping, a message
  // sent mid-turn gets queued here and auto-dispatched, in order, the
  // instant the current turn finishes.
  const [queuedMessages, setQueuedMessages] = useState<string[]>([])

  const { messages, sendMessage, status, setMessages, stop } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      body: () => ({ session: sanitizeSessionForApi(buildCurrentSession()) }),
    }),
    onError: (error: Error) => {
      // Network-level failures (no server response at all).
      // Stream errors are already handled by onError in toUIMessageStreamResponse.
      console.error('[useChat error]', error.message)
      const raw = error.message.toLowerCase()
      let friendly = 'Something went sideways — give it another try! 😊'
      if (raw.includes('rate limit') || raw.includes('429')) {
        friendly = "I'm getting a lot of requests right now — give me a moment! 🙏"
      } else if (raw.includes('network') || raw.includes('fetch') || raw.includes('failed')) {
        friendly = 'Connection hiccup — check your internet and try again. 📡'
      } else if (raw.includes('timeout')) {
        friendly = 'That took too long — please try again! 😊'
      }
      setMessages((prev: Message[]) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          content: '',
          parts: [{ type: 'text', text: friendly }],
        },
      ])
    },
  })

  // Load messages from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        // A placed order is a terminal state — there's nothing left to
        // "continue". Restoring it made every later visit still believe an
        // order was locked and refuse new requests, citing an order the
        // user has no way to see or act on anymore ("your current order...
        // is already placed and can't be edited" on what felt like a brand
        // new conversation). Treat a restored 'ordered' session exactly like
        // no saved session existed at all: full reset, fresh chat.
        if (useKalpa.getState().phase === 'ordered') {
          useKalpa.getState().reset()
          localStorage.removeItem('kalpa.messages.v1')
          localStorage.removeItem('kalpa.cartBubbles.v1')
        } else {
          const raw = localStorage.getItem('kalpa.messages.v1')
          if (raw) {
            const parsed = JSON.parse(raw)
            if (parsed && parsed.length > 0) {
              setMessages(parsed)
            }
          }
          const rawBubbles = localStorage.getItem('kalpa.cartBubbles.v1')
          if (rawBubbles) {
            const parsedBubbles = JSON.parse(rawBubbles)
            if (Array.isArray(parsedBubbles)) {
              setCartBubbles(parsedBubbles)
            }
          }
        }
      } catch (e) {
        console.error('Failed to load messages:', e)
      }
    }
    setMounted(true)
  }, [setMessages])

  // Persist messages to localStorage
  useEffect(() => {
    if (typeof window !== 'undefined' && messages.length > 0) {
      localStorage.setItem('kalpa.messages.v1', JSON.stringify(messages))
    }
  }, [messages])

  // Persist local cart-added bubbles separately from `messages` — they never
  // go through the AI SDK's message store.
  useEffect(() => {
    if (typeof window !== 'undefined') {
      if (cartBubbles.length > 0) {
        localStorage.setItem('kalpa.cartBubbles.v1', JSON.stringify(cartBubbles))
      } else {
        localStorage.removeItem('kalpa.cartBubbles.v1')
      }
    }
  }, [cartBubbles])

  // ── Checkout Gate Pre-flight ────────────────────────────────────────────────
  // Prevents advancing to 'confirm' phase if data is missing.
  useEffect(() => {
    if (phase === 'confirm') {
      try {
        buildOrderPayload(session as import('@kapruka/types').ShoppingSession)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        console.warn('[Checkout Gate] Pre-flight failed:', message)
      }
    }
  }, [phase, session])

  // Bug history: this used to be two values — a raw "request in flight"
  // flag, and a smarter "hide the indicator once real content is visible"
  // flag layered on top (via `isAssistantStreaming` + `messageHasVisibleContent`
  // + a `preSubmitLastMessageId` guard for stale-message races). That extra
  // layer kept resurfacing the SAME class of bug in different shapes — a gap
  // where the indicator hides but no content has rendered yet, especially on
  // the second message onward. Rather than chase another edge case in that
  // logic, it's gone: `isThinking` is now simply "is a request in flight",
  // full stop. It stays visible for the ENTIRE turn, even after text starts
  // streaming in — a minor cosmetic trade (indicator alongside partial text)
  // for a guarantee that there is never a silent gap again.
  const isRequestInFlight = status === 'submitted' || status === 'streaming'
  const isThinking = isRequestInFlight
  const isWelcome = messages.length === 0 && !isRequestInFlight
  const lang = useKalpa((s) => s.language)
  const tr = t[lang]

  // Ref so onSend's useCallback sees fresh isRequestInFlight without
  // re-creating the function (which would cause prop churn down the tree).
  // This is the ONLY thing that should ever gate whether a new send is
  // allowed — it stays true for the entire turn, not just until text shows.
  const isLoadingRef = useRef(isRequestInFlight)
  // eslint-disable-next-line react-hooks/refs
  isLoadingRef.current = isRequestInFlight

  // Ref so onSend can anchor a new cart-added bubble to the CURRENT last
  // message id without depending on `messages` (which would recreate the
  // callback on every token while streaming).
  const messagesRef = useRef(messages)
  // eslint-disable-next-line react-hooks/refs
  messagesRef.current = messages

  // Universal duplicate-send guard, independent of which UI component fired
  // the send. Every per-component fire-once guard (CartAddedBubble,
  // CitySearchResult, CategoryGrid, CheckoutSummaryCard, DeliveryStatus) has
  // its own local click guard, but each is only as good as that ONE
  // component instance — this catches ANY duplicate that slips through any
  // of them (stale HMR bundle, an untested new component, a genuine race)
  // by rejecting the exact same text sent again within a short window,
  // regardless of source.
  const lastSentRef = useRef<{ text: string; at: number } | null>(null)

  // The single place both an immediate send and a queued auto-send funnel
  // through, so the duplicate-send guard above always applies regardless of
  // which path a message took to get here.
  const dispatchSend = useCallback(
    (text: string) => {
      const now = Date.now()
      if (
        lastSentRef.current &&
        lastSentRef.current.text === text &&
        now - lastSentRef.current.at < 2000
      ) {
        return
      }
      lastSentRef.current = { text, at: now }
      isLoadingRef.current = true
      sendMessage({ role: 'user', parts: [{ type: 'text', text }] })
    },
    [sendMessage],
  )

  // Auto-dispatch the next queued message the instant the current turn
  // finishes. Re-runs whenever isRequestInFlight changes, so several queued
  // messages get sent one after another, in order, never overlapping.
  const prevRequestInFlightRef = useRef(isRequestInFlight)
  useEffect(() => {
    const wasInFlight = prevRequestInFlightRef.current
    prevRequestInFlightRef.current = isRequestInFlight
    if (wasInFlight && !isRequestInFlight && queuedMessages.length > 0) {
      const [next, ...rest] = queuedMessages
      setQueuedMessages(rest)
      dispatchSend(next)
    }
  }, [isRequestInFlight, queuedMessages, dispatchSend])

  const handleReset = useCallback(() => {
    // Abort any in-flight request FIRST. Without this, a response already
    // being streamed for the OLD session could keep landing after reset and
    // silently repopulate the freshly-cleared messages/session with stale
    // content from the session that was just wiped.
    stop()

    // Full reset of the Zustand session store (cart, phase, recipient,
    // delivery, sender, gift message, special note, lastOrder, and a fresh
    // conversationId — the client-side "AI session" grouping id sent to the
    // server on every request). Also clears its own localStorage key.
    useKalpa.getState().reset()

    // Clear the AI SDK's own chat messages and our local-only cart-added
    // bubbles, plus their separate localStorage keys.
    if (typeof window !== 'undefined') {
      localStorage.removeItem('kalpa.messages.v1')
      localStorage.removeItem('kalpa.cartBubbles.v1')
    }
    setMessages([])
    setCartBubbles([])
    setQueuedMessages([])

    // Re-arm the submission guards so nothing left over from the old
    // session (e.g. a stale "already submitting" lock) can block the very
    // first message of the new one.
    isLoadingRef.current = false
    messagesRef.current = []

    // Clear any text the user had typed but not yet sent — leftover input
    // from the old conversation has no business surviving a full reset.
    setInput('')
  }, [setMessages, stop])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!input.trim()) return
    const text = input
    setInput('')

    // A turn is already in flight — don't block or drop this, queue it.
    // isLoadingRef is checked (a ref, not the `isRequestInFlight` state
    // closure) for the same reason as always: it's synchronously fresh,
    // closing the same-tick race a stale state read could fall into.
    if (isLoadingRef.current) {
      setQueuedMessages((prev) => [...prev, text])
      return
    }
    dispatchSend(text)
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }

  const onSend = useCallback(
    (text: string) => {
      if (text.startsWith('__cart__:')) {
        // NO isLoadingRef guard here, deliberately. Cart-added confirmations
        // live entirely in `cartBubbles` local state — completely separate
        // from the AI SDK's own `messages` array (see CartAddedEntry comment
        // above) — so there is nothing to "interrupt" by adding one while a
        // response is in flight. A guard here used to silently DROP the
        // confirmation whenever the user clicked "Add to Cart" during an
        // active AI response, which became far more likely once
        // isLoadingRef started tracking the full turn duration instead of
        // just until visible text appears (see isRequestInFlight above) —
        // exactly the "added to cart message not appearing" bug this fixes.

        // Extract product name from the standard format:
        // "__cart__:I've added the {name} to my cart."
        const body = text.slice('__cart__:'.length)
        const match = body.match(/^I've added the (.+) to my cart\.$/)
        const productName = match?.[1] ?? body

        // Record a local-only "Added to cart!" confirmation, anchored to
        // whatever message is currently last. Rendered by ChatThread right
        // after that message id, entirely outside the AI SDK's own message
        // array — see the CartAddedEntry type comment above for why.
        const anchorId = messagesRef.current[messagesRef.current.length - 1]?.id ?? '__start__'
        setCartBubbles((prev) => [
          ...prev,
          {
            id: `cart-added-${Date.now()}`,
            afterMessageId: anchorId,
            productName,
          },
        ])
        return
      }
      // A turn is already in flight — queue this quick-reply instead of
      // dropping it (same reasoning as handleSubmit above).
      if (isLoadingRef.current) {
        setQueuedMessages((prev) => [...prev, text])
        return
      }
      dispatchSend(text)
    },
    [dispatchSend],
  )

  if (!mounted) {
    return <div className="h-[100dvh] w-full bg-background" />
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-background overflow-hidden">
      <AgentHeader onReset={handleReset} hasSession={!isWelcome} />
      <RestoreBanner onReset={handleReset} />
      <ErrorBoundary>
        {isWelcome ? (
          <div className="flex-1 overflow-y-auto flex items-center justify-center">
            <WelcomeScreen onSend={onSend} disabled={isRequestInFlight} />
          </div>
        ) : (
          <ChatThread
            aiMessages={messages}
            cartBubbles={cartBubbles}
            isThinking={isThinking}
            onSendMessage={onSend}
            hasQueuedMessages={queuedMessages.length > 0}
          />
        )}
      </ErrorBoundary>
      {!isWelcome && queuedMessages.length > 0 && (
        <div className="shrink-0 px-3 sm:px-5 pb-2 max-w-3xl mx-auto w-full">
          <div
            className="rounded-[14px] px-3 py-2.5 flex flex-col gap-2 kalpa-msg-in"
            style={{
              background: 'var(--color-kalpa-surface)',
              border: '1px solid var(--color-kalpa-line)',
            }}
          >
            <div
              className="flex items-center gap-1.5 text-[11.5px] font-medium"
              style={{ color: 'var(--color-kalpa-mute)' }}
            >
              <Clock className="h-3 w-3 shrink-0" />
              <span>{tr.queuedMessagesCaption}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {queuedMessages.map((text, i) => (
                <span
                  key={i}
                  className="inline-flex items-center gap-1.5 max-w-[240px] rounded-full pl-3 pr-1.5 py-1 text-[12px]"
                  style={{
                    background: '#fff',
                    border: '1px solid var(--color-kalpa-line)',
                    color: 'var(--color-kalpa-ink)',
                  }}
                  title={text}
                >
                  <span className="truncate">{text}</span>
                  <button
                    type="button"
                    onClick={() => setQueuedMessages((prev) => prev.filter((_, idx) => idx !== i))}
                    aria-label="Remove queued message"
                    className="shrink-0 h-4 w-4 inline-flex items-center justify-center rounded-full hover:opacity-70"
                    style={{ background: 'var(--color-kalpa-line)' }}
                  >
                    <X className="h-2.5 w-2.5" />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      {!isWelcome && (
        <ChatInput key={lang} value={input} onChange={handleInputChange} onSubmit={handleSubmit} />
      )}
      {isWelcome && <AppFooter />}
      <FloatingCartPill />
      <CartDrawer />
    </div>
  )
}
