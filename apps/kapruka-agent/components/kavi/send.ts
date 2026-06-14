import { useKavi } from '@/state/kavi-store'
import { scriptReply } from '@/data/scripted-agent'

export function sendUserMessage(text: string) {
  const trimmed = text.trim()
  if (!trimmed) return
  const s = useKavi.getState()
  s.pushMessage({ role: 'user', parts: [{ kind: 'text', text: trimmed }] })

  const reply = scriptReply(trimmed)
  s.setThinking({ text: reply.thinking ?? '' })
  const delay = 600 + Math.random() * 400
  setTimeout(() => {
    useKavi.getState().setThinking(null)
    useKavi.getState().pushMessage({ role: 'agent', parts: reply.parts })
    if (reply.phaseAfter) useKavi.getState().setPhase(reply.phaseAfter)
  }, delay)
}
