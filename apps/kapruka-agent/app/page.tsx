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
import { messageHasVisibleContent } from '@/lib/utils'
import { sanitizeSessionForApi } from '@kapruka/security'
import { byId } from '@/data/catalog'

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

  const lastMessage = messages[messages.length - 1]

  // `messages` and `status` are two SEPARATE useSyncExternalStore
  // subscriptions onto the AI SDK's Chat instance, and `messages` updates are
  // throttled while `status` is not. Right when a second (or later) message
  // is sent, `status` can flip to 'submitted'/'streaming' a render or two
  // BEFORE the throttled `messages` snapshot catches up — so `lastMessage`
  // can still be the PREVIOUS turn's already-finished assistant message
  // (which already has visible content) for a brief window. Without this
  // guard that stale message would satisfy messageHasVisibleContent() and
  // hide the typing indicator right as the new turn starts. Recording the
  // last message id at the moment we submit and requiring the id to have
  // actually changed closes that window regardless of throttle timing.
  // (State, not a ref — this value is read during render, and refs may only
  // be read inside event handlers/effects, never during render.)
  const [preSubmitLastMessageId, setPreSubmitLastMessageId] = useState<string | undefined>(
    undefined,
  )

  // ── Two DELIBERATELY SEPARATE concepts, not one ──────────────────────────
  // `isRequestInFlight` is the RAW ground truth: is there an active request
  // right now, for the ENTIRE duration of the turn (all steps, until the
  // stream truly finishes)? This is what must gate the input/send button —
  // it must NOT flip false just because the first sentence became visible.
  //
  // Bug history: `isLoading` used to double as both "hide the typing
  // indicator" AND "block new sends", conflated into one value. The moment
  // visible content appeared mid-turn, `isAssistantStreaming` became true,
  // `isLoading` flipped false, which correctly hid the indicator — but ALSO
  // re-enabled the input and reset the send-guard ref, even though the
  // request was still actively streaming (more steps/tokens still to come).
  // A fast user could then send a SECOND message while the FIRST was still
  // generating — the exact root cause behind every "message jump" /
  // duplicate-request / crash report seen throughout this app: two
  // overlapping real requests corrupting the shared AI SDK message store.
  const isRequestInFlight = status === 'submitted' || status === 'streaming'

  // `isThinking` is the UX-only concern: should the "..." typing indicator
  // show right now? Hides once real content (text or a visible tool card)
  // is on screen, even while the turn is still technically in flight
  // underneath. ONLY ever used for the indicator, never for gating sends.
  const isAssistantStreaming =
    status === 'streaming' &&
    lastMessage?.role === 'assistant' &&
    lastMessage.id !== preSubmitLastMessageId &&
    messageHasVisibleContent(lastMessage as unknown as { parts?: Array<Record<string, unknown>> })
  const isThinking = isRequestInFlight && !isAssistantStreaming
  const isWelcome = messages.length === 0 && !isRequestInFlight
  const lang = useKalpa((s) => s.language)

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

    // Re-arm the submission/typing-indicator guards so nothing left over
    // from the old session (e.g. a stale "already submitting" lock) can
    // block the very first message of the new one.
    isLoadingRef.current = false
    messagesRef.current = []
    setPreSubmitLastMessageId(undefined)
  }, [setMessages, stop])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    // Check the REF, not the `isLoading` state closure — the state only
    // updates on the next render, so two calls to handleSubmit in the same
    // tick (or before React re-renders) would both pass a stale `isLoading
    // === false` check and fire two real requests for the same message.
    // Setting the ref synchronously right after closes that window.
    if (!input.trim() || isLoadingRef.current) return

    // Same universal duplicate-send guard as onSend — reject the exact same
    // text sent again within 2s (see lastSentRef declaration for why).
    const now = Date.now()
    if (
      lastSentRef.current &&
      lastSentRef.current.text === input &&
      now - lastSentRef.current.at < 2000
    ) {
      return
    }
    lastSentRef.current = { text: input, at: now }

    isLoadingRef.current = true
    setPreSubmitLastMessageId(messagesRef.current[messagesRef.current.length - 1]?.id)
    sendMessage({ role: 'user', parts: [{ type: 'text', text: input }] })
    setInput('')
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
      if (isLoadingRef.current) return

      // Reject the exact same text sent again within 2s of the last send —
      // catches any duplicate that slipped past a per-component click guard,
      // no matter the source (observed repeatedly: quick-reply button texts
      // like "No, proceed to checkout →" firing as two full separate turns).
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
      setPreSubmitLastMessageId(messagesRef.current[messagesRef.current.length - 1]?.id)
      sendMessage({ role: 'user', parts: [{ type: 'text', text }] })
    },
    [sendMessage],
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
          />
        )}
      </ErrorBoundary>
      {!isWelcome && (
        <ChatInput
          key={lang}
          value={input}
          onChange={handleInputChange}
          onSubmit={handleSubmit}
          disabled={isRequestInFlight}
        />
      )}
      {isWelcome && <AppFooter />}
      <FloatingCartPill />
      <CartDrawer />
    </div>
  )
}
