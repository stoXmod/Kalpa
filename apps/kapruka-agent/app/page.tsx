'use client'

import { useState, useEffect } from 'react'
import { AgentHeader } from '@/components/kavi/AgentHeader'
import { ChatThread } from '@/components/kavi/ChatThread'
import { ChatInput } from '@/components/kavi/ChatInput'
import { FloatingCartPill } from '@/components/kavi/FloatingCartPill'
import { CartDrawer } from '@/components/kavi/CartDrawer'
import { RestoreBanner } from '@/components/kavi/RestoreBanner'
import { ErrorBoundary } from '@/components/kavi/ErrorBoundary'
import { useKavi } from '@/state/kavi-store'

export default function KaviApp() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])

  const isWelcome = useKavi((s) => s.messages.length === 0 && !s.thinking)

  if (!mounted) {
    return <div className="h-[100dvh] w-full bg-white" />
  }

  return (
    <div className="flex flex-col h-[100dvh] w-full bg-white overflow-hidden">
      <AgentHeader />
      <RestoreBanner />
      <ErrorBoundary>
        <ChatThread />
      </ErrorBoundary>
      {!isWelcome && <ChatInput />}
      {isWelcome && (
        <div className="shrink-0 text-center pb-3 text-[11px]" style={{ color: '#BBBBBB' }}>
          Kavi v1.0.0 · built for Kapruka · with 🌳 by{' '}
          <a
            href="https://www.nishara.me"
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-foreground"
          >
            stoXmod
          </a>
        </div>
      )}
      <FloatingCartPill />
      <CartDrawer />
    </div>
  )
}
