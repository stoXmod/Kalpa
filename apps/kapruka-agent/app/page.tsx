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
      cart: cart.map((c) => ({
        product: byId(c.productId) || {
          id: c.productId,
          name: 'Product',
          price: { amount: 0, currency: 'LKR' },
          in_stock: true,
          stock_level: 'medium',
          summary: '',
          category: { id: '', name: '', slug: '' },
        },
        quantity: c.qty,
        icing_text: c.icingText,
        delivery_confirmed: c.deliveryChecked ?? false,
      })),
      recipient,
      delivery,
      sender,
      gift_message: giftMessage,
      last_search_results: lastSearchResults,
    }),
    [phase, cart, recipient, delivery, sender, giftMessage, lastSearchResults],
  )

  // useChat only constructs its Chat instance once on mount, so the transport below
  // is frozen with whatever closure it captures at that point. Route the latest
  // session through a ref instead of a closed-over variable so every request -
  // even ones sent long after mount, after the cart has changed - picks up current state.
  const sessionRef = useRef(session)
  sessionRef.current = session

  const { messages, sendMessage, status, setMessages } = useChat({
    transport: new DefaultChatTransport({
      api: '/api/chat',
      prepareSendMessagesRequest: ({ messages: msgs }) => ({
        body: {
          messages: sanitizeMessagesForApi(msgs),
          session: sanitizeSessionForApi(sessionRef.current),
        },
      }),
    }),
  })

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

  const handleReset = useCallback(() => {
    useKavi.getState().reset()
    setMessages([])
  }, [setMessages])

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!input.trim() || isLoading) return
    sendMessage({ role: 'user', content: input })
    setInput('')
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value)
  }

  const onSend = useCallback(
    (text: string) => {
      sendMessage({ role: 'user', content: text })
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
