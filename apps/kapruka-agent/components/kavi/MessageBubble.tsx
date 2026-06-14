import ReactMarkdown from 'react-markdown'
import type { Message } from '@/state/kavi-store'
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

export function MessageBubble({
  message,
  prev,
  lang,
}: {
  message: Message
  prev?: Message
  lang: Lang
}) {
  const isUser = message.role === 'user'
  const grouped = prev && prev.role === message.role && message.ts - prev.ts < 60_000

  if (isUser) {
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
            {message.parts.map((p, i) =>
              p.kind === 'text' ? <span key={i}>{p.text}</span> : null,
            )}
          </div>
          <span className="text-[11px]" style={{ color: '#888' }}>
            {timeOf(message.ts)}
          </span>
        </div>
      </div>
    )
  }

  // Agent — no bubble, left aligned, supports rich parts
  return (
    <div className={`flex justify-start kavi-msg-in ${grouped ? 'mt-1' : 'mt-2'}`}>
      <div className="max-w-full sm:max-w-[88%] flex flex-col gap-2.5">
        {message.parts.map((p, i) => {
          if (p.kind === 'text')
            return (
              <div
                key={i}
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
                  {p.text}
                </ReactMarkdown>
              </div>
            )

          if (p.kind === 'products') return <ProductCarousel key={i} ids={p.productIds} />
          if (p.kind === 'compare') return <CompareCard key={i} ids={p.productIds} />
          if (p.kind === 'delivery') return <DeliveryStatus key={i} info={p} />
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
          if (p.kind === 'tracker') return <OrderTracker key={i} refNo={p.ref} step={p.step} />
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
        })}
        <span className="text-[11px]" style={{ color: '#888' }}>
          {timeOf(message.ts)}
        </span>
      </div>
    </div>
  )
}
