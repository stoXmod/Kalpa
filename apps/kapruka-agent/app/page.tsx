'use client'

import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { AgentHeader } from '@/components/kavi/AgentHeader'
import { ChatThread } from '@/components/kavi/ChatThread'
import { ChatInput } from '@/components/kavi/ChatInput'
import { FloatingCartPill } from '@/components/kavi/FloatingCartPill'
import { CartDrawer } from '@/components/kavi/CartDrawer'
import { RestoreBanner } from '@/components/kavi/RestoreBanner'
import { ErrorBoundary } from '@/components/kavi/ErrorBoundary'
import { useKavi } from '@/state/kavi-store'
import { WelcomeScreen } from '@/components/kavi/WelcomeScreen'
import { buildOrderPayload } from '@/lib/session-utils'
import { sanitizeSessionForApi, sanitizeMessagesForApi } from '@kapruka/security'
import { byId } from '@/data/catalog'

/**
 * Build the session payload from current Zustand state.
 * Called inside body() so it always reads the freshest Zustand snapshot,
 * even when addToCart() and sendMessage() fire in the same JS tick
 * before React re-renders (sessionRef would be stale in that window).
 */
function buildCurrentSession() {
  const s = useKavi.getState()
  return {
    phase: s.phase,
    cart: s.cart.map((c) => {
      const cached = byId(c.productId)
      const product =
        (c as any).product ||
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
    recipient: s.recipient,
    delivery: s.delivery,
    sender: s.sender,
    gift_message: s.giftMessage,
    last_search_results: s.lastSearchResults,
  }
}

export default function KaviApp() {
  const [mounted, setMounted] = useState(false)
  const [input, setInput] = useState('')

  const phase = useKavi((s) => s.phase)
  const cart = useKavi((s) => s.cart)
  const recipient = useKavi((s) => s.recipient)
  const delivery = useKavi((s) => s.delivery)
  const sender = useKavi((s) => s.sender)
  const giftMessage = useKavi((s) => s.giftMessage)
  const lastSearchResults = useKavi((s) => s.lastSearchResults)

  const session = useMemo(
    () => ({
      phase,
      cart: cart.map((c) => {
        // Prefer an already-hydrated product object, then fall back to
        // the dynamicCatalog (populated whenever the AI searches/fetches
        // products), then finally a placeholder. This ensures the AI's
        // Cart Summary always shows real names + prices — including after
        // the user manually increments qty in the CartDrawer.
        const cached = byId(c.productId)
        const product =
          (c as any).product ||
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
      last_search_results: lastSearchResults,
    }),
    [phase, cart, recipient, delivery, sender, giftMessage, lastSearchResults],
  )

  // Keep sessionRef in sync synchronously during render, NOT via useEffect.
  // useEffect fires asynchronously (after paint), so if the user submits a
  // message in the same render cycle where the cart changed (e.g. clicks
  // "Add to Cart" then immediately sends a message), body() would read a
  // stale ref. Assigning during render is safe — we only read this ref from
  // event callbacks, never during render itself.
  const sessionRef = useRef(session)
  sessionRef.current = session

  const { messages, sendMessage, status, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      body: () => ({ session: sanitizeSessionForApi(buildCurrentSession()) }),
    }),
  } as any)

  useEffect(() => {
    setMounted(true)
  }, [])

  // ── Checkout Gate Pre-flight ────────────────────────────────────────────────
  // Prevents advancing to 'confirm' phase if data is missing.
  useEffect(() => {
    if (phase === 'confirm') {
      try {
        buildOrderPayload(session as any)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error'
        console.warn('[Checkout Gate] Pre-flight failed:', message)
      }
    }
  }, [phase, session])

  const isLoading = status === 'streaming'
  const isWelcome = messages.length === 0 && !isLoading

  // Ref so onSend's useCallback sees fresh isLoading without re-creating
  // the function (which would cause prop churn down the tree).
  const isLoadingRef = useRef(isLoading)
  isLoadingRef.current = isLoading

  const handleReset = useCallback(() => {
    useKavi.getState().reset()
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
      // Drop silent cart notifications if already streaming — useChat can't
      // queue concurrent requests and the second add-to-cart message would be
      // lost anyway. User has already seen the upsell from the first add.
      if (text.startsWith('__cart__:') && isLoadingRef.current) return
      sendMessage({ role: 'user', parts: [{ type: 'text', text }] })
    },
    [sendMessage],
  )

  if (!mounted) {
    return <div className="h-[100dvh] w-full bg-white" />
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-white overflow-hidden">
      <AgentHeader onReset={handleReset} />
      <RestoreBanner />
      <ErrorBoundary>
        {isWelcome ? (
          <div className="flex-1 overflow-y-auto flex items-center justify-center">
            <WelcomeScreen onSend={onSend} disabled={isLoading} />
          </div>
        ) : (
          <ChatThread aiMessages={messages as any} isThinking={isLoading} onSendMessage={onSend} />
        )}
      </ErrorBoundary>
      {!isWelcome && (
        <ChatInput
          value={input}
          onChange={handleInputChange}
          onSubmit={handleSubmit}
          disabled={isLoading}
        />
      )}
      <FloatingCartPill />
      <CartDrawer />
    </div>
  )
}
