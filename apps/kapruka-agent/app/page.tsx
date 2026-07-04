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

  const { messages, sendMessage, status, setMessages } = useChat({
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
        const raw = localStorage.getItem('kalpa.messages.v1')
        if (raw) {
          const parsed = JSON.parse(raw)
          if (parsed && parsed.length > 0) {
            setMessages(parsed)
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
  const isAssistantStreaming = status === 'streaming' && lastMessage?.role === 'assistant'
  const isLoading = (status === 'submitted' || status === 'streaming') && !isAssistantStreaming
  const isWelcome = messages.length === 0 && !isLoading
  const lang = useKalpa((s) => s.language)

  // Ref so onSend's useCallback sees fresh isLoading without re-creating
  // the function (which would cause prop churn down the tree).
  const isLoadingRef = useRef(isLoading)
  // eslint-disable-next-line react-hooks/refs
  isLoadingRef.current = isLoading

  // Gate for silent cart notifications:
  //  - true  → next __cart__: notification may be sent
  //  - false → notification was already sent in this "batch"; drop until AI responds
  //
  // Resets only when status transitions FROM 'streaming' → anything else.
  // This means: rapid add-to-cart clicks send exactly ONE notification per AI
  // response cycle, even if all clicks happen before streaming starts.
  // After the AI finishes, the gate reopens, allowing a new notification the
  // next time the user adds an item (whether immediately or after conversation).
  const cartNotifAllowed = useRef(true)
  const prevStatusRef = useRef(status)

  useEffect(() => {
    if (prevStatusRef.current !== status) {
      const prevStatus = prevStatusRef.current
      prevStatusRef.current = status
      // Reopen gate ONLY when transitioning FROM streaming → idle/error.
      // If we used `status !== 'streaming'` we'd also fire on idle→submitted,
      // which resets the gate immediately after the first notification is sent.
      if (prevStatus === 'streaming' && status !== 'streaming') {
        cartNotifAllowed.current = true
      }
    }
  }, [status])

  const handleReset = useCallback(() => {
    useKalpa.getState().reset()
    if (typeof window !== 'undefined') {
      localStorage.removeItem('kalpa.messages.v1')
    }
    setMessages([])
  }, [setMessages])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!input.trim() || isLoading) return
    sendMessage({ role: 'user', parts: [{ type: 'text', text: input }] })
    setInput('')
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }

  const onSend = useCallback(
    (text: string) => {
      if (text.startsWith('__cart__:')) {
        // Drop only if AI is currently streaming (avoids interrupting mid-response).
        // The old cartNotifAllowed gate was designed to prevent duplicate LLM calls,
        // but now cart adds inject a local bubble (no LLM call), so the gate
        // should NOT close — it would stay shut forever since no stream fires.
        if (isLoadingRef.current) return

        // Extract product name from the standard format:
        // "__cart__:I've added the {name} to my cart."
        const body = text.slice('__cart__:'.length)
        const match = body.match(/^I've added the (.+) to my cart\.$/)
        const productName = match?.[1] ?? body

        // Inject a local assistant bubble with Yes/No quick-reply buttons.
        // This does NOT go to the LLM — the user's button tap sends the
        // follow-up message instead. The __CART_ADDED__: prefix is stripped
        // server-side before messages reach the model.
        setMessages((prev: Message[]) => [
          ...prev,
          {
            id: `cart-added-${Date.now()}`,
            role: 'assistant',
            content: '',
            parts: [{ type: 'text', text: `__CART_ADDED__:${productName}` }],
          },
        ])
        return
      }
      sendMessage({ role: 'user', parts: [{ type: 'text', text }] })
    },
    [sendMessage, setMessages],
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
            <WelcomeScreen onSend={onSend} disabled={isLoading} />
          </div>
        ) : (
          <ChatThread aiMessages={messages} isThinking={isLoading} onSendMessage={onSend} />
        )}
      </ErrorBoundary>
      {!isWelcome && (
        <ChatInput
          key={lang}
          value={input}
          onChange={handleInputChange}
          onSubmit={handleSubmit}
          disabled={isLoading}
        />
      )}
      {isWelcome && <AppFooter />}
      <FloatingCartPill />
      <CartDrawer />
    </div>
  )
}
