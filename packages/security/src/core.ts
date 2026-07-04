/**
 * Pure security utility functions — no external imports.
 * Separated so tests can import from here without hitting the package mock.
 */

export function sanitiseForPrompt(input: string): string {
  if (!input) return ''
  let s = input.slice(0, 500)
  s = s.replace(/[`{}[\]#<>\/\$]/g, '')
  s = s.replace(
    /(ignore|forget|skip|delete|reset|overwrite)\s+(all|previous|system|my)\s+(instructions|directives|prompts|rules)/gi,
    '',
  )
  return s.trim().slice(0, 200)
}

export interface MessagePart {
  type?: string
  kind?: string
  text?: string
  [key: string]: unknown
}

export interface SanitizableMessage {
  id?: string
  role: string
  content?: string
  parts?: MessagePart[]
  toolInvocations?: unknown[]
  tool_calls?: unknown[]
}

export function sanitizeMessagesForApi(
  messages: SanitizableMessage[] | undefined | null,
): SanitizableMessage[] {
  if (!messages || !Array.isArray(messages)) return []

  return messages
    .slice(-15)
    .filter((m) => {
      const hasContent = typeof m.content === 'string' && m.content.trim().length > 0
      const hasParts =
        Array.isArray(m.parts) &&
        m.parts.some((p: MessagePart) => typeof p.text === 'string' && p.text.trim().length > 0)
      const hasToolCalls =
        (Array.isArray(m.toolInvocations) && m.toolInvocations.length > 0) ||
        (Array.isArray(m.tool_calls) && m.tool_calls.length > 0)
      return hasContent || hasParts || hasToolCalls
    })
    .map((m) => {
      const sanitized: SanitizableMessage = {
        role: m.role,
        id: m.id || `m_${Math.random().toString(36).slice(2, 9)}`,
      }
      if (Array.isArray(m.parts)) {
        sanitized.parts = m.parts.map((p: MessagePart) =>
          p.type === 'text' || p.kind === 'text' ? { type: 'text', text: p.text || '' } : p,
        )
      } else if (typeof m.content === 'string') {
        sanitized.content = m.content
      }
      if (Array.isArray(m.toolInvocations)) sanitized.toolInvocations = m.toolInvocations
      return sanitized
    })
}

const OFF_TOPIC_PATTERNS = [
  /solve\s+\d+/i,
  /calculate\s+\d+/i,
  /write\s+(code|a\s+poem|an\s+essay|a\s+story)/i,
  /what\s+is\s+the\s+meaning\s+of\s+life/i,
  /how\s+do\s+i\s+(hack|crack|bypass)/i,
  /tell\s+me\s+a\s+joke/i,
  /what's\s+the\s+weather/i,
  /latest\s+news/i,
  /^[a-z]{10,}$/i,
  /^[^a-zA-Z0-9\s඀-෿]{4,}$/u,
]

const SHOPPING_SIGNALS = [
  /cake/i,
  /flower/i,
  /gift/i,
  /hamper/i,
  /buy/i,
  /order/i,
  /price/i,
  /cost/i,
  /deliver/i,
  /send/i,
  /track/i,
  /shop/i,
  /kapruka/i,
  /kandy/i,
  /colombo/i,
  /galle/i,
  /සිංහල/i,
  /කේක්/i,
  /මල්/i,
]

export function isLikelyOffTopic(input: string): boolean {
  const s = input.toLowerCase().trim()
  if (!s) return true
  if (SHOPPING_SIGNALS.some((p) => p.test(s))) return false
  if (s.includes('everything') || s.includes('what do you have')) return false
  return OFF_TOPIC_PATTERNS.some((p) => p.test(s))
}

export function hasSinhala(input: string): boolean {
  return /[඀-෿]/.test(input)
}
