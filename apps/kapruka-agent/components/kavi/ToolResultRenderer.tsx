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
import { Calendar } from '@/components/ui/calendar'
import { X } from 'lucide-react'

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
  console.log(`[DEBUG] ToolResultRenderer for ${toolName}:`, { state, toolInvocation })
  const setPhase = useKavi((s) => s.setPhase)
  const setLastSearchResults = useKavi((s) => s.setLastSearchResults)
  const store = useKavi.getState()

  const processedRef = useRef(false)

  useEffect(() => {
    if ((state === 'output-available' || state === 'result') && !processedRef.current) {
      processedRef.current = true
      const { output, input, result, args } = toolInvocation as any
      const toolOutput = output || result
      const toolInput = input || args

      if (toolName === 'kapruka_search_products' && toolOutput?.results) {
        setLastSearchResults(toolOutput.results)
        registerProducts(toolOutput.results)
      }

      if (toolName === 'kapruka_get_product' && toolOutput) {
        registerProducts([toolOutput])
      }

      if (toolName === 'update_session' && toolOutput?.status === 'success') {
        if (toolInput?.recipient) store.setRecipient({ ...store.recipient, ...toolInput.recipient })
        if (toolInput?.delivery) store.setDelivery({ ...store.delivery, ...toolInput.delivery })
        if (toolInput?.sender) store.setSender({ ...store.sender, ...toolInput.sender })
        if (toolInput?.gift_message !== undefined) store.setGiftMessage(toolInput.gift_message)
        if (toolInput?.phase) store.setPhase(toolInput.phase)
      }

      if (toolName === 'update_cart' && toolOutput?.status === 'success') {
        if (Array.isArray(toolInput?.items)) {
          toolInput.items.forEach((item: any) => {
            if (item.action === 'add') {
              store.addToCart(item.product_id, item.qty || 1)
            } else if (item.action === 'remove') {
              store.removeFromCart(item.product_id)
            } else if (item.action === 'set') {
              store.setQty(item.product_id, item.qty || 1)
            }
          })
        }
      }
    }
  }, [state, toolName, toolInvocation])

  if (
    state === 'input-available' ||
    state === 'input-streaming' ||
    state === 'call' ||
    state === 'partial-call'
  ) {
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

  if (state === 'output-available' || state === 'result') {
    const { output, result } = toolInvocation as any
    const toolOutput = output || result

    return (
      <ErrorBoundary>
        {(() => {
          switch (toolName) {
            case 'kapruka_search_products':
              return <ProductCarousel ids={toolOutput?.results?.map((p: any) => p.id) || []} />

            case 'kapruka_get_product':
              return <ProductCarousel ids={[toolOutput?.id]} singleProduct />

            case 'kapruka_list_categories':
              return <CategoryGrid onSendMessage={onSendMessage} />

            case 'kapruka_list_delivery_cities':
              return <CitySearchResult cities={toolOutput?.cities} onSendMessage={onSendMessage} />

            case 'kapruka_check_delivery':
              return <DeliveryStatus info={toolOutput} onSendMessage={onSendMessage} />

            case 'kapruka_create_order':
              return (
                <PayNowButton
                  refNo={toolOutput?.order_ref}
                  total={toolOutput?.summary?.grand_total}
                  items={toolOutput?.cart?.length || 1}
                  deliveryFee={toolOutput?.summary?.delivery_fee}
                  expiresAt={new Date(toolOutput?.expires_at).getTime()}
                  onMount={() => setPhase('ordered')}
                />
              )

            case 'kapruka_track_order':
              return (
                <OrderTracker
                  refNo={toolOutput?.order_number}
                  step={['received', 'confirmed', 'shipped', 'delivered'].indexOf(
                    toolOutput?.status,
                  )}
                  items={toolOutput?.items}
                  onReorder={() =>
                    onSendMessage?.(
                      `I'd like to reorder items from order ${toolOutput?.order_number}`,
                    )
                  }
                />
              )

            case 'ask_delivery_date':
              return (
                <div className="bg-white rounded-xl border p-2 w-fit">
                  <Calendar
                    mode="single"
                    selected={store.delivery?.date ? new Date(store.delivery.date) : undefined}
                    onSelect={(date) => {
                      if (date) {
                        // Offset timezone before formatting to YYYY-MM-DD
                        const offset = date.getTimezoneOffset()
                        const localDate = new Date(date.getTime() - offset * 60 * 1000)
                        const formatted = localDate.toISOString().split('T')[0]
                        onSendMessage?.(formatted)
                      }
                    }}
                    disabled={(date) => {
                      const today = new Date()
                      today.setHours(0, 0, 0, 0)
                      return date < today
                    }}
                  />
                </div>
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
