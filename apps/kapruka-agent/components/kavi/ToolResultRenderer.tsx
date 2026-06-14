import { useEffect } from 'react'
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

  useEffect(() => {
    if (state === 'output-available') {
      const { output, input } = toolInvocation as any

      if (toolName === 'kapruka_search_products' && output?.results) {
        setLastSearchResults(output.results)
      }

      if (toolName === 'update_session' && output?.status === 'success') {
        if (input?.recipient) store.setRecipient({ ...store.recipient, ...input.recipient })
        if (input?.delivery) store.setDelivery({ ...store.delivery, ...input.delivery })
        if (input?.sender) store.setSender({ ...store.sender, ...input.sender })
        if (input?.gift_message !== undefined) store.setGiftMessage(input.gift_message)
        if (input?.phase) store.setPhase(input.phase)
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
    const { output } = toolInvocation as any

    return (
      <ErrorBoundary>
        {(() => {
          switch (toolName) {
            case 'kapruka_search_products':
              return <ProductCarousel ids={output?.results?.map((p: any) => p.id) || []} />

            case 'kapruka_get_product':
              return <ProductCarousel ids={[output?.id]} singleProduct />

            case 'kapruka_list_categories':
              return <CategoryGrid onSendMessage={onSendMessage} />

            case 'kapruka_list_delivery_cities':
              return <CitySearchResult cities={output?.cities} onSendMessage={onSendMessage} />

            case 'kapruka_check_delivery':
              return <DeliveryStatus info={output} onSendMessage={onSendMessage} />

            case 'kapruka_create_order':
              return (
                <PayNowButton
                  refNo={output?.order_ref}
                  total={output?.summary?.grand_total}
                  items={output?.cart?.length || 1}
                  deliveryFee={output?.summary?.delivery_fee}
                  expiresAt={new Date(output?.expires_at).getTime()}
                  onMount={() => setPhase('ordered')}
                />
              )

            case 'kapruka_track_order':
              return (
                <OrderTracker
                  refNo={output?.order_number}
                  step={['received', 'confirmed', 'shipped', 'delivered'].indexOf(output?.status)}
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
