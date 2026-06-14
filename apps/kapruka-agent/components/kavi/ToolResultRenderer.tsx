import { type ToolInvocation } from 'ai'
import { ErrorBoundary } from './ErrorBoundary'
import { ProductCarousel } from './ProductCarousel'
import { CategoryGrid } from './CategoryGrid'
import { CitySearchResult } from './CitySearchResult'
import { DeliveryStatus } from './DeliveryStatus'
import { PayNowButton } from './PayNowButton'
import { OrderTracker } from './OrderTracker'
import { CompareCard } from './CompareCard'
import { ProductSkeleton } from './ProductSkeleton'

interface ToolResultRendererProps {
  toolInvocation: ToolInvocation
}

export function ToolResultRenderer({ toolInvocation }: ToolResultRendererProps) {
  const { toolName, toolCallId, state } = toolInvocation

  if (state === 'call') {
    // Show skeleton while tool is executing
    if (toolName === 'kapruka_search_products' || toolName === 'kapruka_get_product') {
      return <ProductSkeleton />
    }
    return (
      <div className="p-4 bg-slate-50 rounded animate-pulse">
        Kavi is checking {toolName.replace('kapruka_', '').replace('_', ' ')}...
      </div>
    )
  }

  if (state === 'result') {
    const { result } = toolInvocation

    return (
      <ErrorBoundary>
        {(() => {
          switch (toolName) {
            case 'kapruka_search_products':
              return <ProductCarousel ids={result.results?.map((p: any) => p.id) || []} />

            case 'kapruka_get_product':
              return <ProductCarousel ids={[result.id]} singleProduct />

            case 'kapruka_list_categories':
              return <CategoryGrid />

            case 'kapruka_list_delivery_cities':
              return <CitySearchResult />

            case 'kapruka_check_delivery':
              return <DeliveryStatus info={result} />

            case 'kapruka_create_order':
              return (
                <PayNowButton
                  refNo={result.order_ref}
                  total={result.summary.grand_total}
                  items={result.summary.items_total}
                  deliveryFee={result.summary.delivery_fee}
                  expiresAt={new Date(result.expires_at).getTime()}
                />
              )

            case 'kapruka_track_order':
              return (
                <OrderTracker refNo={result.order_number} step={result.progress?.length || 0} />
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
