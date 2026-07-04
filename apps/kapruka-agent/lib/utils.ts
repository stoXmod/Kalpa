import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Tools that render a visible UI card in the chat (as opposed to silent
 *  state-transition tools like `update_session` / `update_cart`, which
 *  produce no on-screen output of their own). Kept in one place so the
 *  "does this message have anything visible yet" check can never drift
 *  between the message-list filter and the typing-indicator logic. */
const VISIBLE_TOOL_NAMES = new Set([
  'kapruka_search_products',
  'kapruka_get_product',
  'kapruka_list_categories',
  'kapruka_list_delivery_cities',
  'kapruka_check_delivery',
  'kapruka_create_order',
  'kapruka_track_order',
  'ask_delivery_date',
  'show_order_summary',
])

export type MessageLike = {
  parts?: Array<Record<string, unknown>>
}

/**
 * True once a message actually has something rendered on screen, either
 * non-empty text or a tool part for one of the tools above. False for a
 * message that technically exists (e.g. the AI SDK already created the
 * assistant message object for this turn) but is still mid silent tool
 * call, like `update_session`, with nothing visible yet.
 *
 * Used both to filter empty bubbles out of the message list and to decide
 * when the typing indicator should stop showing — it must stay visible for
 * as long as this returns false, otherwise multi-step tool-calling turns
 * (search, then a delivery check, then text) show a blank gap the instant
 * the assistant message is created but before anything is actually on
 * screen for the user.
 */

/**
 * Some providers occasionally fail to parse a model's tool call into the
 * standard function-calling protocol and the raw invocation scaffolding
 * leaks into the message as plain text instead — e.g. a block like
 * `<|DSML|tool_calls><|DSML|invoke name="kapruka_create_order">...`. This is
 * a provider/model-level malformation, not something prompt instructions can
 * reliably prevent (it happens below the text-generation layer), so it's
 * filtered here as a rendering safety net: never show raw tool-call syntax
 * to the user, regardless of why it ended up in the text.
 */
const LEAKED_TOOL_CALL_PATTERN =
  /\bDSML\b|<\|?\s*tool_calls?\s*\|?>|invoke\s+name\s*=\s*"|parameter\s+name\s*=\s*"[^"]*"\s+string\s*=\s*"(true|false)"/i

export function isLeakedToolCallText(text: string): boolean {
  return LEAKED_TOOL_CALL_PATTERN.test(text)
}

export function messageHasVisibleContent(message: MessageLike | undefined | null): boolean {
  if (!message?.parts || message.parts.length === 0) return false

  const hasText = message.parts.some((p) => {
    if (p.type !== 'text' || typeof p.text !== 'string') return false
    const trimmed = (p.text as string).trim()
    // Leaked raw tool-call syntax (see isLeakedToolCallText) is filtered out
    // of rendering entirely — it must not count as "visible" either, or a
    // message consisting only of that garbage would hide the typing
    // indicator while showing nothing on screen.
    return trimmed.length > 0 && !isLeakedToolCallText(trimmed)
  })
  if (hasText) return true

  return message.parts.some((p) => {
    if (typeof p.type !== 'string' || !p.type.startsWith('tool-')) return false
    const name = (p.toolName as string) || p.type.replace('tool-', '')
    return VISIBLE_TOOL_NAMES.has(name)
  })
}
