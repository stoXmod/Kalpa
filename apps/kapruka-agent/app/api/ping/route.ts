/**
 * SECURITY: Ping endpoint exists for Railway keep-alive cron.
 * Falls back to silent 204 (no content leak) if secret is wrong or missing.
 */
export async function GET(req: Request) {
  const secret = req.headers.get('x-ping-secret')
  if (!process.env.PING_SECRET || secret !== process.env.PING_SECRET) {
    return new Response('', { status: 204 })
  }
  return new Response('ok', {
    status: 200,
    headers: { 'Content-Type': 'text/plain' },
  })
}
