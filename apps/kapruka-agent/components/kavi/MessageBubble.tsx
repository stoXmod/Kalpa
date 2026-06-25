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
import { byId, registerProducts } from '@/data/catalog'
import { toProduct } from '@/lib/product-adapter'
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
        console.error('Failed to parse bundle JSON', e)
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

    // When the model self-corrects with multiple kapruka_search_products calls in one turn
    // (e.g. retrying a mismatched query), only one call's results should render. Prefer the
    // last call that actually returned products — a later call that came back empty/failed
    // shouldn't blank out good results from an earlier call the model's text is describing.
    let lastSearchIdx = -1
    let lastGoodSearchIdx = -1
    parts.forEach((pt, idx) => {
      const name = (pt as any).toolName || pt.type.replace('tool-', '')
      if (name !== 'kapruka_search_products') return
      lastSearchIdx = idx
      const out = (pt as any).output
      if (out && typeof out === 'object' && Array.isArray(out.results) && out.results.length > 0) {
        lastGoodSearchIdx = idx
      }
    })
    const targetSearchIdx = lastGoodSearchIdx !== -1 ? lastGoodSearchIdx : lastSearchIdx

    // Same self-correction pattern can happen with kapruka_check_delivery (e.g. an
    // unrecognized city errors first, then a corrected city succeeds in the same turn).
    // The error call's output is a plain string; a real result (available true or false)
    // is always an object - prefer the last call that actually resolved to one of those.
    let lastCheckIdx = -1
    let lastGoodCheckIdx = -1
    parts.forEach((pt, idx) => {
      const name = (pt as any).toolName || pt.type.replace('tool-', '')
      if (name !== 'kapruka_check_delivery') return
      lastCheckIdx = idx
      const out = (pt as any).output
      if (out && typeof out === 'object' && typeof out.available === 'boolean') {
        lastGoodCheckIdx = idx
      }
    })
    const targetCheckIdx = lastGoodCheckIdx !== -1 ? lastGoodCheckIdx : lastCheckIdx

    // If a city-not-found disambiguation card was shown but the model went ahead and
    // resolved + confirmed delivery in this same turn anyway (rule 4e says it shouldn't),
    // that picker is now stale and confusing sitting next to a "Delivery confirmed" card.
    let suppressCityPicker = false
    if (lastGoodCheckIdx !== -1) {
      parts.forEach((pt, idx) => {
        const name = (pt as any).toolName || pt.type.replace('tool-', '')
        if (name === 'kapruka_list_delivery_cities' && idx < lastGoodCheckIdx) {
          suppressCityPicker = true
        }
      })
    }

    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]

      if (p.type === 'text') {
        elements.push(<div key={`text-${i}`}>{renderContent(p.text)}</div>)
      } else if (p.type.startsWith('tool-')) {
        const toolInvocation = p as any

        // Consecutive get_product detection for CompareCard
        if (
          toolInvocation.toolName === 'kapruka_get_product' &&
          toolInvocation.state === 'output-available' &&
          i + 1 < parts.length &&
          parts[i + 1].type.startsWith('tool-') &&
          (parts[i + 1] as any).toolName === 'kapruka_get_product' &&
          (parts[i + 1] as any).state === 'output-available'
        ) {
          const nextTool = parts[i + 1] as any
          if (toolInvocation.output) registerProducts([toProduct(toolInvocation.output)])
          if (nextTool.output) registerProducts([toProduct(nextTool.output)])
          elements.push(
            <CompareCard
              key={`${toolInvocation.toolCallId}-compare`}
              ids={[toolInvocation.output?.id, nextTool.output?.id]}
            />,
          )
          i++ // Skip next
        } else {
          const toolName = toolInvocation.toolName || p.type.replace('tool-', '')
          if (toolName === 'kapruka_search_products' && i !== targetSearchIdx) {
            // Superseded by a later, more refined search in this same turn.
          } else if (toolName === 'kapruka_check_delivery' && i !== targetCheckIdx) {
            // Superseded by a later, resolved delivery check in this same turn.
          } else if (toolName === 'kapruka_list_delivery_cities' && suppressCityPicker) {
            // The model bypassed its own disambiguation prompt and resolved the city itself.
          } else {
            elements.push(
              <ToolResultRenderer
                key={toolInvocation.toolCallId}
                toolName={toolName}
                toolInvocation={toolInvocation}
                onSendMessage={onSendMessage}
              />,
            )
          }
        }
      }
    }

    return elements
  }

  return (
    <div className={`flex justify-start kavi-msg-in ${grouped ? 'mt-1' : 'mt-2'}`}>
      <div className="max-w-full sm:max-w-[88%] flex flex-col gap-2.5 w-full">
        {aiMessage
          ? aiMessage.parts
            ? renderAiParts()
            : (aiMessage as any).content
              ? renderContent((aiMessage as any).content)
              : null
          : message && message.parts
            ? message.parts.map((p, i) => {
                if (p.kind === 'text') return <div key={i}>{renderContent(p.text)}</div>
                if (p.kind === 'products') return <ProductCarousel key={i} ids={p.productIds} />
                if (p.kind === 'compare') return <CompareCard key={i} ids={p.productIds} />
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
                      onReorder={() =>
                        onSendMessage?.(`I'd like to reorder items from order ${p.ref}`)
                      }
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
            : null}
        <span className="text-[11px]" style={{ color: '#888' }}>
          {timeOf(ts)}
        </span>
      </div>
    </div>
  )
}
