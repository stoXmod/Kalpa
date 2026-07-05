import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import type { Message } from '@/state/kalpa-store'
import type { Lang } from '@/data/i18n'
import { timeOf } from '@/lib/format'
import { isLeakedToolCallText } from '@/lib/utils'
import { ProductCarousel } from './ProductCarousel'
import { CompareCard } from './CompareCard'
import { CompareCardSkeleton } from './ProductSkeleton'
import { DeliveryStatus, type DeliveryInfo } from './DeliveryStatus'
import { PayNowButton } from './PayNowButton'
import { OrderTracker } from './OrderTracker'
import { CategoryGrid } from './CategoryGrid'
import { CitySearchResult } from './CitySearchResult'

import { BudgetBundleCard } from './BudgetBundleCard'
import { IcingTextInput } from './IcingTextInput'
import { byId, registerProducts, type Product } from '@/data/catalog'
import { UIMessage as AIMessage } from 'ai'
import { ToolResultRenderer } from './ToolResultRenderer'

interface MessageBubbleProps {
  message?: Message
  prev?: Message
  aiMessage?: AIMessage
  prevAi?: AIMessage
  lang?: Lang
  onSendMessage?: (text: string) => void
}

export function MessageBubble({
  message,
  prev,
  aiMessage,
  prevAi,

  onSendMessage,
}: MessageBubbleProps) {
  const isUser = (aiMessage?.role ?? message?.role) === 'user'
  const [ts] = useState(() => message?.ts ?? Date.now())
  const grouped =
    isUser && (aiMessage && prevAi ? prevAi.role === 'user' : prev && prev.role === 'user')

  const renderMarkdown = (text: string) => (
    <div
      className="text-[14px] leading-relaxed kalpa-markdown"
      style={{ color: 'var(--color-kalpa-ink)' }}
    >
      <ReactMarkdown
        components={{
          p: ({ children }) => <p className="mb-1 last:mb-0">{children}</p>,
          strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
          ul: ({ children }) => <ul className="list-disc pl-5 my-1">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-5 my-1">{children}</ol>,
          a: ({ children, href }) => (
            <a
              href={href}
              target="_blank"
              rel="noreferrer"
              style={{ color: 'var(--color-kalpa-purple)', textDecoration: 'underline' }}
            >
              {children}
            </a>
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  )

  const renderContent = (content: string) => {
    // Strip out the leaked Vercel AI SDK tool result instruction if the model echoed it
    const cleanContent = content
      .replace(
        /Use the results below to formulate an answer to the user question unless additional information is needed\.?/gi,
        '',
      )
      // Hide any leaked system meta-notes (like "(Note: ...)") from the UI
      .replace(/\s*\(\s*(Note|Tip|System):\s*[^)]+\)\s*/gi, ' ')
      .replace(/\s*\[\s*(Note|Tip|System):\s*[^\]]+\]\s*/gi, ' ')
      .replace(/\s*\[Products are displayed.*?\]\s*/gi, ' ')
      .trim()

    if (cleanContent.includes('BUNDLE_RESULT:')) {
      const parts = cleanContent.split('BUNDLE_RESULT:')
      const textPart = parts[0].trim()
      const jsonPart = parts[1].trim()

      try {
        const bundle = JSON.parse(jsonPart)
        return (
          <>
            {textPart && renderMarkdown(textPart)}
            <BudgetBundleCard
              productIds={bundle.productIds}
              itemsTotal={bundle.itemsTotal}
              label={bundle.label}
              budget={bundle.budget}
              onSendMessage={onSendMessage}
            />
          </>
        )
      } catch {
        // Silently swallow parse errors while streaming.
        // Return just the text part so the raw JSON isn't visible to the user.
        return <>{textPart && renderMarkdown(textPart)}</>
      }
    }
    return renderMarkdown(cleanContent)
  }

  if (isUser) {
    let text = ''
    if (aiMessage) {
      if (aiMessage.parts) {
        text = aiMessage.parts
          .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
          .map((p) => p.text)
          .join(' ')
      } else if ((aiMessage as unknown as Record<string, unknown>).content) {
        text = (aiMessage as unknown as Record<string, unknown>).content as string
      }
    } else if (message) {
      if (message.parts) {
        text = message.parts
          .filter((p) => p.kind === 'text')
          .map((p) => (p as Record<string, unknown>).text as string)
          .join(' ')
      }
    }

    return (
      <div className={`flex justify-end kalpa-msg-in ${grouped ? 'mt-1' : 'mt-2'}`}>
        <div className="flex flex-col items-end max-w-[75%] sm:max-w-[36%] gap-1">
          <div
            className="px-4 py-2.5 text-[14px] leading-snug"
            style={{
              background: 'var(--color-kalpa-purple)',
              color: '#fff',
              borderRadius: '18px 18px 4px 18px',
            }}
          >
            {text}
          </div>
          <span className="text-[11px]" style={{ color: '#888' }}>
            {timeOf(ts)}
          </span>
        </div>
      </div>
    )
  }

  // Agent
  const renderAiParts = () => {
    if (!aiMessage?.parts) return null

    const parts = aiMessage.parts
    const elements: React.ReactNode[] = []
    // Dedup text parts: multi-step turns can produce the same text in step 1
    // (pre-tool) and step 2 (post-tool). Skip any text part whose trimmed
    // content was already rendered in this message.
    const seenTexts = new Set<string>()
    // Also guard against the SAME duplicate spanning two separate adjacent
    // assistant messages (rather than two parts of one message) — pre-seed
    // with the previous assistant message's own text so an exact repeat is
    // silently dropped instead of printing the same paragraph twice.
    if (prevAi && prevAi.role !== 'user' && Array.isArray(prevAi.parts)) {
      for (const p of prevAi.parts as unknown[]) {
        const rp = p as Record<string, unknown>
        if (rp.type === 'text' && typeof rp.text === 'string') {
          const trimmedPrev = (rp.text as string).trim()
          if (trimmedPrev) seenTexts.add(trimmedPrev)
        }
      }
    }
    // Dedup tool calls: if the AI calls the same tool with the same input
    // twice across steps (multi-step search repetition), render only the first.
    const seenToolCalls = new Set<string>()
    // Track whether text and product cards were rendered — used after the loop
    // to inject a fallback intro when product cards appear without any text
    // (happens when the model generates response text in step 2, which
    // stepBudget=1 blocks, leaving orphaned product cards with no context).
    let hasRenderedText = false
    let hasProductCards = false

    // ── Pre-scan: detect comparison pair ───────────────────────────────────
    // Collect ALL completed kapruka_get_product parts upfront. This avoids the
    // fragile inline-lookahead approach which breaks when parts aren't adjacent
    // or state names differ. Also ensures registerProducts() is called so
    // CompareCard's byId() calls succeed (ToolResultRenderer is skipped for
    // compare parts, so it won't register them via its own useEffect).
    const invOf = (p: unknown) => (p as Record<string, unknown>)?.toolInvocation || p
    const nameOf = (p: unknown) =>
      ((invOf(p) as Record<string, unknown>)?.toolName as string) ||
      ((p as Record<string, unknown>)?.type as string)?.replace('tool-', '')
    const stateOf = (p: unknown) =>
      (invOf(p) as Record<string, unknown>)?.state as string | undefined
    const outputOf = (p: unknown) => {
      const inv = invOf(p) as Record<string, unknown>
      return (inv?.output || inv?.result) as Record<string, unknown> | undefined
    }
    const callIdOf = (p: unknown) => (invOf(p) as Record<string, unknown>)?.toolCallId as string

    const isDone = (p: unknown) => stateOf(p) === 'output-available' || stateOf(p) === 'result'

    const getProductParts = parts.filter(
      (p) => p.type?.startsWith('tool-') && nameOf(p) === 'kapruka_get_product',
    )

    // Dedupe by resolved product id (when the call has completed). Compare
    // detection used to require EXACTLY 2 raw 'kapruka_get_product' parts —
    // fragile, since the model occasionally makes an extra/duplicate call
    // for the SAME product within one message (retries, re-confirming,
    // minor rule slip). That extra call bumped the count to 3+, the strict
    // `=== 2` check failed silently, and comparison broke entirely — each
    // call rendered as its own separate product card instead of a compare
    // card. Deduping by product id first makes this robust to duplicates.
    const seenCompareProductIds = new Set<string>()
    const uniqueProductParts: typeof getProductParts = []
    for (const p of getProductParts) {
      const out = outputOf(p)
      const pid = out?.id as string | undefined
      if (pid) {
        if (seenCompareProductIds.has(pid)) continue
        seenCompareProductIds.add(pid)
      }
      uniqueProductParts.push(p)
    }

    // IDs of parts consumed by the compare card — skip in main loop
    const compareConsumedIds = new Set<string>()
    let compareCardNode: React.ReactNode = null
    let compareCardInserted = false

    if (uniqueProductParts.length >= 2) {
      const pA = uniqueProductParts[0]
      const pB = uniqueProductParts[1]
      const idA = callIdOf(pA)
      const idB = callIdOf(pB)

      if (idA) compareConsumedIds.add(idA)
      if (idB) compareConsumedIds.add(idB)

      if (isDone(pA) && isDone(pB)) {
        const outA = outputOf(pA)
        const outB = outputOf(pB)
        if (outA?.id && outB?.id) {
          // Register products so CompareCard's byId() can find them immediately
          registerProducts([outA, outB].filter(Boolean) as unknown as Product[])
          compareCardNode = (
            <CompareCard
              key="compare-card"
              ids={[outA.id as string, outB.id as string]}
              onSendMessage={onSendMessage}
            />
          )
        }
      } else {
        compareCardNode = <CompareCardSkeleton key="compare-card-skeleton" />
      }
    }
    // ── End pre-scan ────────────────────────────────────────────────────────

    // Track whether a visible product tool has already rendered.
    // Any text that appears AFTER a visible tool result is a post-tool
    // hallucination (violates Rule 24) and must be silently dropped.
    let hasRenderedVisibleTool = false

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]

      if (p.type === 'reasoning') {
        // Thinking tokens from Gemini 2.5 — never show in chat UI.
        // Suppressed at stream level via sendReasoning:false; this is belt-and-suspenders.
        continue
      } else if (p.type === 'text') {
        const trimmed = p.text.trim()
        if (!trimmed || seenTexts.has(trimmed)) continue

        // Some providers occasionally leak raw, unparsed tool-call syntax into
        // the text instead of it being a real function call (observed:
        // `<|DSML|tool_calls><|DSML|invoke name="kapruka_create_order">...`).
        // Never show that to the user — drop the whole part silently.
        if (isLeakedToolCallText(trimmed)) continue

        // Drop any text that arrives AFTER the product cards have already rendered.
        // The intro text belongs BEFORE the tool call (Step A of ONE MESSAGE RULE).
        // Text generated in the continuation step after the tool result is a
        // rule violation that causes the confusing "message replaced by different message" UX.
        if (hasRenderedVisibleTool) continue

        seenTexts.add(trimmed)
        hasRenderedText = true

        elements.push(<div key={`text-${i}`}>{renderContent(p.text)}</div>)
      } else if (p.type.startsWith('tool-')) {
        const toolInvocation = invOf(p) as Record<string, unknown>

        // Guard: toolInvocation can be undefined/null during rapid streaming
        if (!toolInvocation) continue

        // Double-guard: if toolName or input somehow can't be extracted, skip
        // (can happen during SDK message corruption from concurrent tool calls)
        const toolName = nameOf(p)
        if (!toolName) continue

        // Skip duplicate tool calls (same tool + same input across steps).
        const toolCallKey = `${toolName}:${JSON.stringify(toolInvocation.input ?? {})}`
        if (seenToolCalls.has(toolCallKey)) continue
        seenToolCalls.add(toolCallKey)

        // If this part is consumed by the compare card, inject the card once
        // at the position of the first consumed part, then skip both.
        const thisCallId = callIdOf(p)
        if (thisCallId && compareConsumedIds.has(thisCallId)) {
          if (!compareCardInserted && compareCardNode) {
            elements.push(compareCardNode)
            compareCardInserted = true
            hasProductCards = true
          }
          continue
        }

        if (toolName === 'kapruka_search_products' || toolName === 'kapruka_get_product') {
          hasProductCards = true
          hasRenderedVisibleTool = true
        }
        elements.push(
          <ToolResultRenderer
            key={(toolInvocation.toolCallId as string) || `tool-${i}`}
            toolName={toolName}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            toolInvocation={toolInvocation as any}
            onSendMessage={onSendMessage}
          />,
        )
      }
    }

    // Safety net: if product cards rendered but no intro text (AI generated text
    // in a blocked step 2), prepend a generic friendly intro so cards are never
    // shown without context. This handles the stepBudget=1 edge case where the
    // model calls the tool first then tries to write text in a second step.
    if (hasProductCards && !hasRenderedText) {
      elements.unshift(
        <div key="fallback-intro">
          {renderMarkdown('Here are some options for you! Which one catches your eye? 🎁')}
        </div>,
      )
    }

    return elements
  }

  const renderLegacyToolInvocations = () => {
    const msg = aiMessage as unknown as Record<string, unknown> | undefined
    if (!msg || !msg.toolInvocations) return null
    return (msg.toolInvocations as unknown[]).map((t: unknown, idx: number) => {
      const tool = t as Record<string, unknown>
      return (
        <ToolResultRenderer
          key={(tool.toolCallId as string) || `tool-legacy-${idx}`}
          toolName={tool.toolName as string}
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          toolInvocation={tool as any}
          onSendMessage={onSendMessage}
        />
      )
    })
  }

  return (
    <div className={`flex justify-start kalpa-msg-in ${grouped ? 'mt-1' : 'mt-2'}`}>
      <div className="max-w-full sm:max-w-[88%] flex flex-col gap-2.5 w-full">
        {aiMessage ? (
          <>
            {aiMessage.parts
              ? renderAiParts()
              : (aiMessage as unknown as Record<string, unknown>).content
                ? renderContent((aiMessage as unknown as Record<string, unknown>).content as string)
                : null}
            {(!aiMessage.parts ||
              !aiMessage.parts.some(
                (p: unknown) =>
                  typeof (p as Record<string, unknown>).type === 'string' &&
                  ((p as Record<string, unknown>).type as string).startsWith('tool-'),
              )) &&
              renderLegacyToolInvocations()}
          </>
        ) : message && message.parts ? (
          message.parts.map((p, i) => {
            if (p.kind === 'text') return <div key={i}>{renderContent(p.text)}</div>
            if (p.kind === 'products')
              return (
                <ProductCarousel
                  key={i}
                  ids={p.productIds}
                  onAddToCart={(name) =>
                    onSendMessage?.(`__cart__:I've added the ${name} to my cart.`)
                  }
                />
              )
            if (p.kind === 'compare')
              return <CompareCard key={i} ids={p.productIds as [string, string]} />
            if (p.kind === 'delivery')
              return <DeliveryStatus key={i} info={p as unknown as DeliveryInfo} />
            if (p.kind === 'order')
              return (
                <PayNowButton
                  key={i}
                  refNo={p.ref}
                  total={p.total}
                  items={p.items}
                  deliveryFee={p.deliveryFee}
                  expiresAt={p.expiresAt}
                />
              )
            if (p.kind === 'tracker')
              return (
                <OrderTracker
                  key={i}
                  refNo={p.ref}
                  step={p.step}
                  onReorder={() => onSendMessage?.(`I'd like to reorder items from order ${p.ref}`)}
                />
              )
            if (p.kind === 'categories') return <CategoryGrid key={i} />
            if (p.kind === 'cities') return <CitySearchResult key={i} />
            if (p.kind === 'bundle')
              return (
                <BudgetBundleCard
                  key={i}
                  productIds={p.productIds}
                  itemsTotal={p.itemsTotal}
                  label={p.label}
                  budget={p.budget}
                  onSendMessage={onSendMessage}
                />
              )
            if (p.kind === 'icing') {
              const prod = byId(p.productId)
              return (
                <IcingTextInput
                  key={i}
                  productId={p.productId}
                  productName={prod?.name ?? p.productName}
                />
              )
            }
            return null
          })
        ) : null}
        <span className="text-[11px]" style={{ color: '#888' }}>
          {timeOf(ts)}
        </span>
      </div>
    </div>
  )
}
