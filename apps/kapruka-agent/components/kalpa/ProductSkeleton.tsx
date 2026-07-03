export function ProductSkeleton({ fluid }: { fluid?: boolean } = {}) {
  return (
    <div
      className="shrink-0 h-full flex flex-col bg-white overflow-hidden"
      style={{
        width: fluid ? '100%' : 180,
        border: '1px solid var(--color-kalpa-line)',
        borderRadius: 8,
      }}
    >
      {/* Image shimmer */}
      <div className="aspect-square w-full kalpa-shimmer" />

      <div className="flex flex-1 flex-col gap-1.5 p-3">
        {/* Badge shimmer */}
        <div className="w-12 h-4 rounded kalpa-shimmer" />

        {/* Title shimmer */}
        <div className="w-full h-8 rounded kalpa-shimmer mt-1" />

        {/* Price shimmer */}
        <div className="w-20 h-6 rounded kalpa-shimmer mt-1" />

        {/* Button shimmer */}
        <div className="mt-auto flex flex-col gap-1.5">
          <div className="w-full h-[44px] rounded kalpa-shimmer" />
          <div className="w-full h-[44px] rounded kalpa-shimmer" />
        </div>
      </div>
    </div>
  )
}

export function ProductCarouselSkeleton() {
  return (
    <div className="flex gap-3 px-5 py-2 overflow-hidden">
      {[1, 2, 3].map((i) => (
        <ProductSkeleton key={i} />
      ))}
    </div>
  )
}

export function CompareCardSkeleton() {
  return (
    <div className="flex flex-col gap-2 max-w-[420px]">
      <div className="grid grid-cols-2 gap-2 sm:gap-3 items-stretch">
        <ProductSkeleton fluid />
        <ProductSkeleton fluid />
      </div>
      <div
        className="h-9 w-full rounded kalpa-shimmer"
        style={{ border: '1px solid var(--color-kalpa-line)' }}
      />
    </div>
  )
}
