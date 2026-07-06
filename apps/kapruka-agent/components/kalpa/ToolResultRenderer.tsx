import { useEffect, useRef, useState } from 'react'
import { type UIToolInvocation as ToolInvocation } from 'ai'
import { ErrorBoundary } from './ErrorBoundary'
import { ProductCarousel } from './ProductCarousel'
import { CategoryGrid } from './CategoryGrid'
import { CitySearchResult } from './CitySearchResult'
import { DeliveryStatus, type DeliveryInfo } from './DeliveryStatus'
import { PayNowButton } from './PayNowButton'
import { OrderTracker } from './OrderTracker'
import { ProductSkeleton, ProductCarouselSkeleton } from './ProductSkeleton'
import { useKalpa } from '@/state/kalpa-store'
import { registerProducts, byId, type Product } from '@/data/catalog'
import { Calendar } from '@/components/ui/calendar'
import { CheckoutSummaryCard } from './CheckoutSummaryCard'

/**
 * Resolves the real fields out of a 'kapruka_create_order' tool result,
 * trying every plausible field name the Kapruka API might use. Used both to
 * persist the authoritative order (store.setLastOrder) the instant it
 * succeeds, and to render the in-chat PayNowButton — so the chat card and
 * anything else reading from the store (e.g. CartDrawer) can never drift
 * apart or independently guess at a fallback.
 *
 * If ref or URL resolve to undefined, logs full response to console so we can
 * add missing field names to the guesses above.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
/**
 * Maps a 'kapruka_track_order' status string to one of the 5 DISPLAYED
 * tracker steps (Placed, Confirmed, Preparing, Out for delivery, Delivered).
 * The previous version matched against a 4-item enum
 * ['received','confirmed','shipped','delivered'] via .indexOf() — one
 * status short of the 5 displayed steps, so a status of 'delivered'
 * (.indexOf → 3) mapped to display index 3, "Out for delivery", instead of
 * index 4, "Delivered" — the order showed as still out for delivery even
 * after the model's own text confirmed it had arrived. Matching against
 * several plausible aliases per step (case/spacing-insensitive) is robust
 * to whatever the real API's exact status string turns out to be.
 */
const TRACK_STEP_ALIASES: string[][] = [
  ['received', 'placed', 'pending', 'order_placed', 'new', 'created'],
  ['confirmed', 'accepted', 'order_confirmed'],
  ['preparing', 'processing', 'in_preparation', 'packed', 'packing', 'in_progress'],
  ['shipped', 'out_for_delivery', 'dispatched', 'in_transit', 'on_the_way', 'out_for_shipping'],
  ['delivered', 'completed', 'done', 'delivered_successfully'],
]

function resolveTrackStepIndex(status: unknown): number {
  if (typeof status !== 'string' || !status) return -1
  const normalized = status
    .toLowerCase()
    .trim()
    .replace(/[\s-]+/g, '_')
  return TRACK_STEP_ALIASES.findIndex((aliases) => aliases.includes(normalized))
}

function resolveOrderFields(
  tOut: any,
  cart: { productId: string; qty: number }[],
  deliveryRate: number | undefined,
  now: number,
) {
  const parsedExpiresAt = new Date(tOut?.expires_at as string).getTime()
  const safeExpiresAt = isNaN(parsedExpiresAt) ? now + 60 * 60 * 1000 : parsedExpiresAt

  const safeDelivery = tOut?.summary?.delivery_fee || deliveryRate || 0
  let calculatedItemsTotal = 0
  cart.forEach((item) => {
    const product = byId(item.productId)
    if (product) {
      calculatedItemsTotal += product.price.amount * item.qty
    }
  })

  const safeTotal = tOut?.summary?.grand_total || tOut?.total || calculatedItemsTotal + safeDelivery

  // Try every plausible field name the Kapruka API might use for order ref
  const resolvedRef =
    tOut?.order_ref ||
    tOut?.order_number ||
    tOut?.order_id ||
    tOut?.orderRef ||
    tOut?.orderNumber ||
    tOut?.ref ||
    tOut?.id ||
    tOut?.reference ||
    tOut?.refNumber ||
    tOut?.invoice_id ||
    tOut?.invoice_number ||
    tOut?.transactionId ||
    tOut?.txnId ||
    tOut?.data?.order_ref ||
    tOut?.data?.order_number ||
    tOut?.data?.order_id ||
    tOut?.data?.ref ||
    tOut?.data?.invoice_id ||
    tOut?.result?.order_ref ||
    tOut?.result?.order_number ||
    tOut?.result?.ref ||
    tOut?.result?.invoice_id ||
    undefined

  // Try every plausible field name for the payment URL
  const resolvedUrl =
    tOut?.checkout_url ||
    tOut?.payment_url ||
    tOut?.pay_url ||
    tOut?.order_url ||
    tOut?.paymentUrl ||
    tOut?.checkoutUrl ||
    tOut?.url ||
    tOut?.link ||
    tOut?.payment_link ||
    tOut?.checkout_link ||
    tOut?.payLink ||
    tOut?.redirectUrl ||
    tOut?.redirect_url ||
    tOut?.continueUrl ||
    tOut?.continue_url ||
    tOut?.data?.checkout_url ||
    tOut?.data?.payment_url ||
    tOut?.data?.url ||
    tOut?.data?.payment_link ||
    tOut?.result?.checkout_url ||
    tOut?.result?.payment_url ||
    tOut?.result?.url ||
    tOut?.result?.payment_link ||
    undefined

  // Diagnostic only, NOT a thrown error — console.warn, never console.error
  // (which triggers Next.js's intrusive full-page dev error overlay for
  // what's just a log). Log if either field resolves to undefined — we need
  // the exact real field names from the API response to add them above.
  if (!resolvedRef || !resolvedUrl) {
    console.warn(
      '[kapruka_create_order] field resolution incomplete',
      JSON.stringify(
        {
          refResolved: !!resolvedRef,
          urlResolved: !!resolvedUrl,
          fullResponse: tOut,
          topLevelKeys: Object.keys(tOut || {}),
          dataKeys: tOut?.data ? Object.keys(tOut.data) : null,
          resultKeys: tOut?.result ? Object.keys(tOut.result) : null,
        },
        null,
        2,
      ),
    )
  }

  return {
    ref: resolvedRef as string | undefined,
    total: safeTotal as number,
    deliveryFee: safeDelivery as number,
    items: (tOut?.cart?.length || cart.length || 1) as number,
    expiresAt: safeExpiresAt,
    paymentUrl: resolvedUrl as string | undefined,
  }
}

interface ToolResultRendererProps {
  toolName: string
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toolInvocation: ToolInvocation<any>
  onSendMessage?: (text: string) => void
}

export function ToolResultRenderer({
  toolName,
  toolInvocation,
  onSendMessage,
}: ToolResultRendererProps) {
  const [now] = useState(() => Date.now())
  // Safe extraction — toolInvocation can be undefined during rapid streaming.
  // Must happen before hooks to avoid Rules-of-Hooks violation (no early return before hooks).
  const inv = toolInvocation as Record<string, unknown> | undefined | null
  // CRITICAL: Guard against malformed tool parts (can happen during concurrent
  // double-submit or SDK message store corruption). If inv is completely absent,
  // still need to call hooks, but skip all rendering/logic.
  const state = inv?.state
  const setLastSearchResults = useKalpa((s) => s.setLastSearchResults)
  const store = useKalpa.getState()

  // Frozen at mount, used ONLY as the resolveOrderFields() fallback inputs
  // for THIS component's 'kapruka_create_order' render below. `store` above
  // is re-fetched fresh on every render — fine for the one-time side-effect
  // in the useEffect, but the order card's own fallback total calculation
  // must NOT recompute against a cart that clearCartAfterOrder() already
  // emptied by the time of a later re-render (same class of bug as
  // CheckoutSummaryCard going blank after the order was placed).
  const [orderFallbackSnapshot] = useState(() => {
    const s = useKalpa.getState()
    return { cart: s.cart, deliveryRate: s.delivery?.rate_lkr }
  })

  const processedRef = useRef(false)

  useEffect(() => {
    if (!inv) return
    if ((state === 'output-available' || (state as string) === 'result') && !processedRef.current) {
      processedRef.current = true
      const toolOutput = (inv.output || inv.result) as Record<string, unknown>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const toolInput = (inv.input || inv.args) as Record<string, any>

      if (toolName === 'kapruka_search_products' && toolOutput?.results) {
        setLastSearchResults(toolOutput.results as Product[])
        registerProducts(toolOutput.results as Product[])
      }

      if (toolName === 'kapruka_get_product' && toolOutput) {
        registerProducts([toolOutput as unknown as Product])
      }

      if (toolName === 'update_session' && toolOutput?.status === 'success') {
        if (toolInput?.recipient) store.setRecipient({ ...store.recipient, ...toolInput.recipient })
        if (toolInput?.delivery) {
          // If the city or date actually changed, any prior delivery confirmation
          // (set by DeliveryStatus when 'kapruka_check_delivery' returned Available)
          // is now stale — the AI's "Delivery confirmed" flag must go back to No
          // until a fresh check succeeds for the new city/date.
          const cityChanged =
            toolInput.delivery.city !== undefined &&
            toolInput.delivery.city !== store.delivery?.city
          const dateChanged =
            toolInput.delivery.date !== undefined &&
            toolInput.delivery.date !== store.delivery?.date
          if (cityChanged || dateChanged) {
            useKalpa.setState({
              cart: store.cart.map((item) => ({ ...item, deliveryChecked: false })),
            })
          }
          store.setDelivery({ ...store.delivery, ...toolInput.delivery })
        }
        if (toolInput?.sender) store.setSender({ ...store.sender, ...toolInput.sender })
        if (toolInput?.gift_message !== undefined) store.setGiftMessage(toolInput.gift_message)
        if (toolInput?.special_note !== undefined) store.setSpecialNote(toolInput.special_note)
        if (toolInput?.phase) store.setPhase(toolInput.phase)
      }

      if (toolName === 'update_cart' && toolOutput?.status === 'success') {
        if (Array.isArray((toolInput as Record<string, unknown>)?.items)) {
          ;((toolInput as Record<string, unknown>).items as Record<string, unknown>[]).forEach(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (item: any) => {
              if (item.action === 'add') {
                store.addToCart(item.product_id, item.qty || 1)
              } else if (item.action === 'remove') {
                store.removeFromCart(item.product_id)
              } else if (item.action === 'set') {
                store.setQty(item.product_id, item.qty || 1)
              }
            },
          )
        }
      }

      if (toolName === 'kapruka_create_order' && toolOutput) {
        // The order is placed and the in-chat PayNowButton card (rendered
        // below, straight from this same tool result) already shows the real
        // total and payment link — that card is independent of the store.
        // Everything in the store reverts to true initial state immediately:
        // cart, phase, recipient, delivery, sender, gift message, special
        // note, and lastOrder. There is no reason to stage lastOrder into
        // the store first — clearCartAfterOrder() nulls it in this same
        // synchronous effect, so the CartDrawer/FloatingCartPill never
        // observe anything but the fresh, empty state.
        store.clearCartAfterOrder()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, toolName, toolInvocation])

  const [showSkeleton, setShowSkeleton] = useState(false)

  useEffect(() => {
    // Only delay showing the skeleton. If it's still loading after 300ms, show it.
    // This prevents a single product skeleton from flashing before the second tool
    // call in a comparison pair begins streaming from the LLM.
    const timer = setTimeout(() => setShowSkeleton(true), 300)
    return () => clearTimeout(timer)
  }, [])

  // Guard after all hooks — safe to return early here
  if (!inv || !state) return null

  if (
    state === 'input-available' ||
    state === 'input-streaming' ||
    (state as string) === 'call' ||
    (state as string) === 'partial-call'
  ) {
    if (!showSkeleton) return null // Hide briefly to wait for potential parallel tool calls

    // Show skeleton while tool is executing
    if (toolName === 'kapruka_search_products') {
      return <ProductCarouselSkeleton />
    }
    if (toolName === 'kapruka_get_product') {
      return <ProductSkeleton />
    }
    return (
      <div className="p-4 bg-slate-50 rounded animate-pulse text-[13px] italic text-[var(--color-kalpa-mute)]">
        Kalpa is checking {toolName.replace('kapruka_', '').replace('_', ' ')}...
      </div>
    )
  }

  if (state === 'output-available' || (state as string) === 'result') {
    const toolOutput = ((inv?.output || inv?.result) ?? {}) as Record<string, unknown>

    return (
      <ErrorBoundary>
        {(() => {
          switch (toolName) {
            case 'kapruka_search_products':
              return (
                <ProductCarousel
                  ids={
                    (toolOutput?.results as Record<string, unknown>[])?.map(
                      (p) => p.id as string,
                    ) || []
                  }
                  onAddToCart={(name) =>
                    onSendMessage?.(`__cart__:I've added the ${name} to my cart.`)
                  }
                  onSendMessage={onSendMessage}
                />
              )

            case 'kapruka_get_product':
              return (
                <ProductCarousel
                  ids={[toolOutput?.id as string]}
                  singleProduct
                  onAddToCart={(name) =>
                    onSendMessage?.(`__cart__:I've added the ${name} to my cart.`)
                  }
                />
              )

            case 'kapruka_list_categories':
              return <CategoryGrid onSendMessage={onSendMessage} />

            case 'kapruka_list_delivery_cities':
              return (
                <CitySearchResult
                  cities={toolOutput?.cities as { id: string; name: string; aliases: string[] }[]}
                  onSendMessage={onSendMessage}
                />
              )

            case 'kapruka_check_delivery': {
              // The tool's OWN input arguments are the most reliable source
              // for "what city/date was actually checked" — that's exactly
              // what the model asked for, regardless of whether (or how) the
              // API echoes it back in the output.
              const checkInput = (inv?.input || inv?.args) as Record<string, unknown> | undefined

              // The real API sometimes returns a PLAIN ERROR STRING instead
              // of an object — e.g. `"Error (city_not_found): Unknown city
              // 'Malabe'"` — when the model calls this with an invalid/
              // unrecognized city name (observed: the model looked up and
              // confirmed "Malambe" via kapruka_list_delivery_cities, then
              // still called this with the old misspelling "Malabe" right
              // after — a model consistency issue, not a client bug). There
              // is nothing to field-guess out of a string; treat it directly
              // as the error/reason and skip resolution entirely — trying to
              // resolve fields out of an error string isn't a "bug" worth
              // alerting on, it's the tool correctly reporting failure.
              if (typeof toolOutput === 'string') {
                const mappedInfo = {
                  status: 'error' as const,
                  city: (checkInput?.city as string) || 'Selected City',
                  date: (checkInput?.date as string) || (checkInput?.delivery_date as string),
                  reason: toolOutput,
                }
                return (
                  <DeliveryStatus
                    info={mappedInfo as unknown as DeliveryInfo}
                    onSendMessage={onSendMessage}
                  />
                )
              }

              const resolvedCity =
                toolOutput?.city ||
                toolOutput?.city_name ||
                toolOutput?.location ||
                toolOutput?.destination ||
                checkInput?.city

              const resolvedDate =
                toolOutput?.checked_date ||
                toolOutput?.date ||
                toolOutput?.delivery_date ||
                checkInput?.date

              const resolvedFee =
                toolOutput?.rate ||
                toolOutput?.fee ||
                toolOutput?.delivery_fee ||
                toolOutput?.rate_lkr ||
                toolOutput?.cost ||
                toolOutput?.price ||
                toolOutput?.amount ||
                toolOutput?.shipping_fee ||
                toolOutput?.shipping_cost ||
                toolOutput?.courier_fee ||
                toolOutput?.delivery_cost

              // Diagnostic only — NOT a thrown error, so console.log/warn,
              // never console.error (which triggers Next.js's intrusive
              // full-page dev error overlay for what's just a log). Only
              // fires when the call actually SUCCEEDED (toolOutput.available)
              // but a field still couldn't be resolved — a genuine call
              // failure (handled above, as a string) is not a resolution bug.
              if (toolOutput?.available && (!resolvedCity || resolvedFee === undefined)) {
                console.warn(
                  '[kapruka_check_delivery] field resolution incomplete',
                  JSON.stringify(
                    {
                      cityResolved: !!resolvedCity,
                      feeResolved: resolvedFee !== undefined,
                      fullResponse: toolOutput,
                      input: checkInput,
                      topLevelKeys: Object.keys(toolOutput || {}),
                    },
                    null,
                    2,
                  ),
                )
              }

              const mappedInfo = {
                status: toolOutput?.available ? ('ok' as const) : ('error' as const),
                city: resolvedCity || 'Selected City',
                date: resolvedDate,
                fee: resolvedFee,
                perishable: !!toolOutput?.perishable_warning,
                reason: toolOutput?.reason || toolOutput?.perishable_warning,
                nextAvailable: toolOutput?.next_available_date,
              }
              return (
                <DeliveryStatus
                  info={mappedInfo as unknown as DeliveryInfo}
                  onSendMessage={onSendMessage}
                />
              )
            }

            case 'kapruka_create_order': {
              // DEBUG: log the raw response so we can see the actual field names
              console.log(
                '[kapruka_create_order] raw response:',
                JSON.stringify(toolOutput, null, 2),
              )

              const resolved = resolveOrderFields(
                toolOutput,
                orderFallbackSnapshot.cart,
                orderFallbackSnapshot.deliveryRate,
                now,
              )

              // NOTE: no onMount->setPhase('ordered') here anymore. The
              // 'kapruka_create_order' useEffect above already reverts phase
              // (and the whole cart/recipient/delivery/sender state) back to
              // 'browsing' via clearCartAfterOrder() the instant the order
              // succeeds. Setting phase to 'ordered' here would race against
              // that reset depending on effect ordering and could leave the
              // session stuck in a locked 'ordered' state instead of the
              // fresh one the user asked for.
              return (
                <PayNowButton
                  refNo={resolved.ref || 'Unknown'}
                  total={resolved.total}
                  items={resolved.items}
                  deliveryFee={resolved.deliveryFee}
                  expiresAt={resolved.expiresAt}
                  paymentUrl={resolved.paymentUrl}
                />
              )
            }

            case 'kapruka_track_order': {
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              const tOut = toolOutput as any

              // ALWAYS log the raw response — helps confirm the exact
              // status string values and whether a per-step timeline field
              // exists at all, without waiting for another visible bug.
              console.log('[kapruka_track_order] raw response:', JSON.stringify(tOut, null, 2))

              // For an invalid/unrecognized order number the real API can
              // return a plain error string (same pattern seen from
              // 'kapruka_check_delivery', e.g. "Error (order_not_found):
              // ..."), an `{ error: ... }` object, or simply omit
              // `order_number`/`status` entirely. Any of those used to still
              // render the OrderTracker card with `refNo: undefined` and
              // `step: -1` — a blank "STATUS UPDATE" card with no real data.
              // Skip rendering entirely for a failed lookup; the model's own
              // text response explains what went wrong.
              const trackFailed =
                typeof tOut === 'string' || !!tOut?.error || !tOut?.order_number || !tOut?.status

              if (trackFailed) {
                console.warn(
                  '[kapruka_track_order] lookup failed or unrecognized shape, skipping card:',
                  JSON.stringify(tOut, null, 2),
                )
                return null
              }

              // A comparable tracking UI built on the SAME Kapruka backend
              // confirms the real API returns a rich, full activity log — many
              // more than 5 events, each with its own free-text label (e.g.
              // "Kapruka Flower Shop, Flower Arrangement is preparing") and
              // timestamp, spanning multiple vendors/warehouses for a
              // multi-item order. Try every plausible array field name and
              // per-entry field name; if a usable list of labeled events is
              // found, show ALL of them — not collapsed into 5 generic
              // milestones.
              const rawEventsArray: Record<string, unknown>[] | undefined =
                tOut.timeline ||
                tOut.history ||
                tOut.status_history ||
                tOut.tracking_history ||
                tOut.tracking_events ||
                tOut.activity_log ||
                tOut.activities ||
                tOut.order_events ||
                tOut.logs ||
                tOut.events ||
                tOut.progress

              let events: { label: string; timestamp?: string }[] | undefined
              if (Array.isArray(rawEventsArray)) {
                const mapped = rawEventsArray.map((entry) => {
                  const label = (entry?.label ??
                    entry?.title ??
                    entry?.description ??
                    entry?.message ??
                    entry?.text ??
                    entry?.event ??
                    entry?.status_text ??
                    entry?.note ??
                    entry?.activity ??
                    entry?.status ??
                    entry?.step) as string | undefined
                  const timestamp = (entry?.timestamp ??
                    entry?.date ??
                    entry?.time ??
                    entry?.datetime ??
                    entry?.created_at ??
                    entry?.occurred_at ??
                    entry?.at) as string | undefined
                  return label ? { label, timestamp } : undefined
                })
                events = mapped.filter(Boolean) as { label: string; timestamp?: string }[]
                if (events.length === 0) events = undefined
              }

              // Fallback (no rich event array found): map each entry's status
              // to one of the 5 fixed steps, or guess flat per-step date
              // fields directly on the order object.
              let stepDates: (string | undefined)[] | undefined
              if (!events) {
                if (Array.isArray(rawEventsArray)) {
                  stepDates = [undefined, undefined, undefined, undefined, undefined]
                  for (const entry of rawEventsArray) {
                    const entryStatus = entry?.status ?? entry?.state ?? entry?.stage
                    const entryDate = (entry?.timestamp ??
                      entry?.date ??
                      entry?.time ??
                      entry?.occurred_at ??
                      entry?.at) as string | undefined
                    const idx = resolveTrackStepIndex(entryStatus)
                    if (idx >= 0 && entryDate) stepDates[idx] = entryDate
                  }
                } else {
                  const FLAT_DATE_FIELDS: string[][] = [
                    ['placed_at', 'placed_date', 'order_date', 'ordered_at', 'created_at'],
                    ['confirmed_at', 'confirmed_date', 'confirmation_date'],
                    ['preparing_at', 'processing_at', 'packed_at', 'prepared_at'],
                    [
                      'shipped_at',
                      'shipped_date',
                      'dispatched_at',
                      'out_for_delivery_at',
                      'out_for_delivery_date',
                    ],
                    ['delivered_at', 'delivered_date', 'delivery_date', 'completed_at'],
                  ]
                  const flatDates = FLAT_DATE_FIELDS.map(
                    (names) => names.map((n) => tOut[n]).find((v) => v) as string | undefined,
                  )
                  if (flatDates.some(Boolean)) stepDates = flatDates
                }
              }

              return (
                <OrderTracker
                  refNo={tOut.order_number}
                  status={typeof tOut.status === 'string' ? tOut.status : undefined}
                  step={resolveTrackStepIndex(tOut.status)}
                  items={tOut?.items}
                  stepDates={stepDates}
                  events={events}
                  onReorder={() =>
                    onSendMessage?.(`I'd like to reorder items from order ${tOut.order_number}`)
                  }
                />
              )
            }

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

            case 'show_order_summary':
              return <CheckoutSummaryCard onSendMessage={onSendMessage} />

            default:
              return null
          }
        })()}
      </ErrorBoundary>
    )
  }

  return null
}
