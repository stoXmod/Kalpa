import ReactMarkdown from 'react-markdown'
import type { Message, MessagePart } from '@/state/kavi-store'
import type { Lang } from '@/data/i18n'
import { timeOf } from '@/lib/format'
import { ProductCarousel } from './ProductCarousel'
import { CompareCard } from './CompareCard'
import { DeliveryStatus } from './DeliveryStatus'
import { PayNowButton } from './PayNowButton'
import { OrderTracker } from './OrderTracker'
import { CategoryGrid } from './CategoryGrid'
import { CitySearchResult } from './CitySearchResult'
import { BudgetBundleCard } from './BudgetBundleCard'
import { IcingTextInput } from './IcingTextInput'
import { byId } from '@/data/catalog'
import { UIMessage as AIMessage, UIToolInvocation as ToolInvocation } from 'ai'
import { ToolResultRenderer } from './ToolResultRenderer'

interface MessageBubbleProps {
  message?: Message
  prev?: Message
  aiMessage?: AIMessage
  prevAi?: AIMessage
  lang: Lang
  onSendMessage?: (text: string) => void
}

export function MessageBubble({
  message,
  prev,
  aiMessage,
  prevAi,
  lang,
  onSendMessage,
}: MessageBubbleProps) {
  const isUser = (aiMessage?.role ?? message?.role) === 'user'
  const ts = message?.ts ?? Date.now()
  const grouped =
    isUser && (aiMessage && prevAi ? prevAi.role === 'user' : prev && prev.role === 'user')

  const renderMarkdown = (text: string) => (
    <div
      className={`text-[14px] leading-relaxed kavi-markdown ${lang === 'si' ? 'font-sinhala' : ''}`}
      style={{ color: 'var(--color-kavi-ink)' }}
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
              style={{ color: 'var(--color-kavi-purple)', textDecoration: 'underline' }}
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
    if (content.includes('BUNDLE_RESULT:')) {
      const parts = content.split('BUNDLE_RESULT:')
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
              deliveryFee={bundle.deliveryFee}
              total={bundle.total}
              label={bundle.label}
              budget={bundle.budget}
            />
          </>
        )
      } catch (e) {
        // Silently swallow parse errors while streaming.
        // Return just the text part so the raw JSON isn't visible to the user.
        return <>{textPart && renderMarkdown(textPart)}</>
      }
    }
    return renderMarkdown(content)
  }

  if (isUser) {
    let text = ''
    if (aiMessage) {
      if (aiMessage.parts) {
        text = aiMessage.parts
          .filter((p): p is { type: 'text'; text: string } => p.type === 'text')
          .map((p) => p.text)
          .join(' ')
      } else if ((aiMessage as any).content) {
        text = (aiMessage as any).content
      }
    } else if (message) {
      if (message.parts) {
        text = message.parts
          .filter((p) => p.kind === 'text')
          .map((p) => (p as any).text)
          .join(' ')
      }
    }

    return (
      <div className={`flex justify-end kavi-msg-in ${grouped ? 'mt-1' : 'mt-2'}`}>
        <div className="flex flex-col items-end max-w-[75%] sm:max-w-[36%] gap-1">
          <div
            className={`px-4 py-2.5 text-[14px] leading-snug ${
              lang === 'si' ? 'font-sinhala' : ''
            }`}
            style={{
              background: 'var(--color-kavi-purple)',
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
    // Dedup tool calls: if the AI calls the same tool with the same input
    // twice across steps (multi-step search repetition), render only the first.
    const seenToolCalls = new Set<string>()
    // Track whether text and product cards were rendered — used after the loop
    // to inject a fallback intro when product cards appear without any text
    // (happens when the model generates response text in step 2, which
    // stepBudget=1 blocks, leaving orphaned product cards with no context).
    let hasRenderedText = false
    let hasProductCards = false

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]

      if (p.type === 'reasoning') {
        // Thinking tokens from Gemini 2.5 — never show in chat UI.
        // Suppressed at stream level via sendReasoning:false; this is belt-and-suspenders.
        continue
      } else if (p.type === 'text') {
        const trimmed = p.text.trim()
        if (!trimmed || seenTexts.has(trimmed)) continue
        seenTexts.add(trimmed)
        hasRenderedText = true
        elements.push(<div key={`text-${i}`}>{renderContent(p.text)}</div>)
      } else if (p.type.startsWith('tool-')) {
        const toolInvocation = (p as any).toolInvocation || (p as any)

        // Guard: toolInvocation can be undefined/null during rapid streaming
        if (!toolInvocation) continue

        // Skip duplicate tool calls (same tool + same input across steps).
        const toolCallKey = `${toolInvocation.toolName}:${JSON.stringify(toolInvocation.input ?? {})}`
        if (seenToolCalls.has(toolCallKey)) continue
        seenToolCalls.add(toolCallKey)

        // Consecutive get_product detection for CompareCard
        // Use safe extraction for the lookahead — parts[i+1] may be undefined
        // or have a different structure during streaming.
        const nextPart = i + 1 < parts.length ? parts[i + 1] : null
        const nextTool = nextPart ? (nextPart as any).toolInvocation || (nextPart as any) : null

        // AI SDK uses 'output-available' in v6 streaming parts but falls back to
        // legacy 'result' shape when parts are reconstructed from history.
        const isDone = (inv: any) =>
          inv?.state === 'output-available' || (inv?.state as string) === 'result'
        const outputOf = (inv: any) => (inv?.output || inv?.result) as any

        if (
          nextTool &&
          toolInvocation.toolName === 'kapruka_get_product' &&
          isDone(toolInvocation) &&
          nextPart?.type?.startsWith('tool-') &&
          nextTool.toolName === 'kapruka_get_product' &&
          isDone(nextTool) &&
          outputOf(toolInvocation)?.id &&
          outputOf(nextTool)?.id
        ) {
          elements.push(
            <CompareCard
              key={`${toolInvocation.toolCallId}-compare`}
              ids={[outputOf(toolInvocation).id, outputOf(nextTool).id]}
            />,
          )
          i++ // Skip next part — already consumed
        } else {
          const toolName = toolInvocation.toolName || p.type.replace('tool-', '')
          console.log('[DEBUG] MessageBubble tool rendering:', { p, toolInvocation, toolName })
          if (toolName === 'kapruka_search_products' || toolName === 'kapruka_get_product') {
            hasProductCards = true
          }
          elements.push(
            <ToolResultRenderer
              key={toolInvocation.toolCallId || Math.random().toString()}
              toolName={toolName}
              toolInvocation={toolInvocation}
              onSendMessage={onSendMessage}
            />,
          )
        }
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
    if (!aiMessage || !(aiMessage as any).toolInvocations) return null
    return (aiMessage as any).toolInvocations.map((t: any) => (
      <ToolResultRenderer
        key={t.toolCallId || Math.random().toString()}
        toolName={t.toolName}
        toolInvocation={t}
        onSendMessage={onSendMessage}
      />
    ))
  }

  return (
    <div className={`flex justify-start kavi-msg-in ${grouped ? 'mt-1' : 'mt-2'}`}>
      <div className="max-w-full sm:max-w-[88%] flex flex-col gap-2.5 w-full">
        {aiMessage ? (
          <>
            {aiMessage.parts
              ? renderAiParts()
              : (aiMessage as any).content
                ? renderContent((aiMessage as any).content)
                : null}
            {(!aiMessage.parts || !aiMessage.parts.some((p: any) => p.type.startsWith('tool-'))) &&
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
            if (p.kind === 'delivery') return <DeliveryStatus key={i} info={p as any} />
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
                  deliveryFee={p.deliveryFee}
                  total={p.total}
                  label={p.label}
                  budget={p.budget}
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
