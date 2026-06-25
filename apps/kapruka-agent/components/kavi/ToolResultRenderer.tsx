import { useEffect, useRef } from 'react'
import { type UIToolInvocation as ToolInvocation } from 'ai'
import { ErrorBoundary } from './ErrorBoundary'
import { ProductCarousel } from './ProductCarousel'
import { CategoryGrid } from './CategoryGrid'
import { CitySearchResult } from './CitySearchResult'
import { DeliveryStatus } from './DeliveryStatus'
import { PayNowButton } from './PayNowButton'
import { OrderTracker } from './OrderTracker'
import { CompareCard } from './CompareCard'
import { ProductSkeleton } from './ProductSkeleton'
import { useKavi } from '@/state/kavi-store'
import { registerProducts } from '@/data/catalog'
import { toProduct } from '@/lib/product-adapter'

// Backstop for the recurring "flowers" <-> "cake" search-relevance confusion: the
// backend sometimes ranks a decoratively flower-themed cake into a flower search (or
// vice versa). The model is instructed to retry until the result set is clean, but
// that's not 100% reliable, and there's no way for it to drop a single bad card after
// the fact - the whole results array renders unconditionally. So filter deterministically
// here as a second line of defense, scoped narrowly to this one known confusion pair.
const FLOWER_WORDS = ['flower', 'flowers', 'bouquet', 'rose', 'roses', 'orchid', 'floral']
const CAKE_WORDS = ['cake', 'cakes', 'gateau', 'gateaux', 'cupcake', 'pastry']

function filterCategoryMismatch<T extends { name?: string }>(query: string, results: T[]): T[] {
  const q = (query || '').toLowerCase()
  const askedFlowers = FLOWER_WORDS.some((w) => q.includes(w))
  const askedCakes = CAKE_WORDS.some((w) => q.includes(w))
  if (askedFlowers && !askedCakes) {
    return results.filter((r) => !CAKE_WORDS.some((w) => (r.name || '').toLowerCase().includes(w)))
  }
  if (askedCakes && !askedFlowers) {
    return results.filter(
      (r) => !FLOWER_WORDS.some((w) => (r.name || '').toLowerCase().includes(w)),
    )
  }
  return results
}

interface ToolResultRendererProps {
  toolName: string
  toolInvocation: ToolInvocation<any>
  onSendMessage?: (text: string) => void
}

export function ToolResultRenderer({
  toolName,
  toolInvocation,
  onSendMessage,
}: ToolResultRendererProps) {
  const { toolCallId, state } = toolInvocation
  const setPhase = useKavi((s) => s.setPhase)
  const setLastSearchResults = useKavi((s) => s.setLastSearchResults)
  const store = useKavi.getState()
  // ToolResultRenderer is keyed by toolCallId (stable per call), but this effect can
  // still re-fire on every streaming re-render since `toolInvocation` is a new object
  // each chunk. update_session's mutations are overwrite-style (safe to repeat), but
  // update_cart's "add" is additive - re-firing would silently multiply the quantity.
  const cartAppliedRef = useRef(false)

  useEffect(() => {
    if (state === 'output-available') {
      const { output, input } = toolInvocation as any

      if (toolName === 'kapruka_search_products' && output?.results) {
        setLastSearchResults(filterCategoryMismatch(input?.q, output.results))
      }

      if (toolName === 'update_session' && output?.status === 'success') {
        if (input?.recipient) store.setRecipient({ ...store.recipient, ...input.recipient })
        if (input?.delivery) store.setDelivery({ ...store.delivery, ...input.delivery })
        if (input?.sender) store.setSender({ ...store.sender, ...input.sender })
        if (input?.gift_message !== undefined) store.setGiftMessage(input.gift_message)
        if (input?.phase) store.setPhase(input.phase)
      }

      if (
        toolName === 'update_cart' &&
        output?.status === 'success' &&
        input?.product_id &&
        !cartAppliedRef.current
      ) {
        cartAppliedRef.current = true
        if (input.action === 'add') {
          const count = Math.max(1, input.quantity || 1)
          for (let i = 0; i < count; i++) store.addToCart(input.product_id)
        } else if (input.action === 'set_quantity' && input.quantity != null) {
          store.setQty(input.product_id, input.quantity)
        } else if (input.action === 'remove') {
          store.removeFromCart(input.product_id)
        }
      }

      if (toolName === 'kapruka_create_order' && output?.checkout_url) {
        store.setCheckoutUrl(output.checkout_url)
      }
    }
  }, [state, toolName, toolInvocation])

  if (state === 'input-available' || state === 'input-streaming') {
    // Show skeleton while tool is executing
    if (toolName === 'kapruka_search_products' || toolName === 'kapruka_get_product') {
      return <ProductSkeleton />
    }
    return (
      <div className="p-4 bg-slate-50 rounded animate-pulse text-[13px] italic text-[var(--color-kavi-mute)]">
        Kavi is checking {toolName.replace('kapruka_', '').replace('_', ' ')}...
      </div>
    )
  }

  if (state === 'output-available') {
    const { output, input } = toolInvocation as any

    if (toolName === 'kapruka_search_products' && output?.results) {
      registerProducts(output.results.map(toProduct))
    }
    if (toolName === 'kapruka_get_product' && output?.id) {
      registerProducts([toProduct(output)])
    }

    return (
      <ErrorBoundary>
        {(() => {
          switch (toolName) {
            case 'kapruka_search_products': {
              const clean = filterCategoryMismatch(input?.q, output?.results || [])
              return <ProductCarousel ids={clean.map((p: any) => p.id)} />
            }

            case 'kapruka_get_product':
              return <ProductCarousel ids={[output?.id]} singleProduct />

            case 'kapruka_list_categories':
              return <CategoryGrid onSendMessage={onSendMessage} />

            case 'kapruka_list_delivery_cities':
              return <CitySearchResult cities={output?.cities} onSendMessage={onSendMessage} />

            case 'kapruka_check_delivery':
              return (
                <DeliveryStatus
                  info={{
                    status: output?.available ? 'ok' : 'error',
                    city: output?.city,
                    date: output?.checked_date,
                    fee: output?.rate,
                    reason: output?.reason,
                    nextAvailable: output?.next_available_date,
                    perishable: output?.perishable_warning,
                  }}
                  onSendMessage={onSendMessage}
                />
              )

            case 'kapruka_create_order':
              return (
                <PayNowButton
                  refNo={output?.order_ref}
                  total={output?.summary?.grand_total}
                  items={input?.cart?.length || 1}
                  deliveryFee={output?.summary?.delivery_fee}
                  expiresAt={new Date(output?.expires_at).getTime()}
                  checkoutUrl={output?.checkout_url}
                  onMount={() => setPhase('ordered')}
                />
              )

            case 'kapruka_track_order':
              return (
                <OrderTracker
                  refNo={output?.order_number}
                  step={STATUS_STEP[output?.status] ?? 0}
                  items={output?.items}
                  onReorder={() =>
                    onSendMessage?.(`I'd like to reorder items from order ${output?.order_number}`)
                  }
                />
              )

            default:
              return null
          }
        })()}
      </ErrorBoundary>
    )
  }

  return null
}

const STATUS_STEP: Record<string, number> = {
  received: 0,
  confirmed: 1,
  shipped: 3,
  delivered: 4,
}
