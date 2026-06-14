import { useKavi } from '@/state/kavi-store'
import { t } from '@/data/i18n'
import { sendUserMessage } from './send'
import { ChatInput } from './ChatInput'

export function WelcomeScreen() {
  const lang = useKavi((s) => s.language)
  const pushMessage = useKavi((s) => s.pushMessage)
  const tr = t[lang]
  const chips = [tr.chip1, tr.chip2, tr.chip3, tr.chip4]

  const demoAllFormats = () => {
    pushMessage({
      role: 'user',
      parts: [{ kind: 'text', text: 'Show me all message formats' }],
    })
    pushMessage({
      role: 'agent',
      parts: [
        {
          kind: 'text',
          text: "Here's a demo of **every message format** we support:\n\n1. Rich text with *markdown*\n2. Product carousels\n3. Side-by-side compare\n4. Delivery status\n5. Order summary\n6. Order tracker",
        },
        {
          kind: 'products',
          productIds: [
            'cake-blueberry-bento',
            'cake-chocolate-truffle',
            'cake-vanilla-ribbon',
            'gift-tea-hamper',
          ],
        },
        { kind: 'compare', productIds: ['cake-chocolate-truffle', 'cake-vanilla-ribbon'] },
        { kind: 'delivery', status: 'ok', city: 'Colombo', date: 'Tomorrow', fee: 350 },
        {
          kind: 'order',
          ref: 'ORD-DEMO-0001',
          total: 6750,
          items: 3,
          deliveryFee: 350,
          expiresAt: Date.now() + 15 * 60 * 1000,
        },
        { kind: 'tracker', ref: 'ORD-DEMO-0001', step: 2 },
        { kind: 'categories' },
        { kind: 'cities' },
        {
          kind: 'bundle',
          productIds: ['cake-chocolate-truffle', 'gift-tea-hamper'],
          itemsTotal: 4885,
          deliveryFee: 300,
          total: 5185,
          label: 'Under LKR 5,500',
        },
        {
          kind: 'icing',
          productId: 'cake-vanilla-ribbon',
          productName: 'Vanilla Ribbon Birthday Cake',
        },
        {
          kind: 'order',
          ref: 'ORD-DEMO-LIVE',
          total: 5185,
          items: 2,
          deliveryFee: 300,
          expiresAt: Date.now() + 60 * 60 * 1000,
        },
      ],
    })
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 px-5 py-10 text-center max-w-2xl mx-auto">
      <div className="text-5xl" aria-hidden>
        🌳
      </div>
      <h1
        className={`text-[22px] font-bold ${lang === 'si' ? 'font-sinhala' : ''}`}
        style={{ color: 'var(--color-kavi-ink)' }}
      >
        {tr.welcomeTitle}
      </h1>
      <p
        className={`text-[15px] max-w-[360px] leading-relaxed ${
          lang === 'si' ? 'font-sinhala' : ''
        }`}
        style={{ color: 'var(--color-kavi-mute)' }}
      >
        {tr.welcomeSubtitle}
      </p>

      <div className="flex flex-wrap justify-center gap-2 mt-4 w-full max-w-[480px]">
        {chips.map((chip) => (
          <button
            key={chip}
            onClick={() => sendUserMessage(chip)}
            className={`min-h-11 w-full sm:w-auto rounded-full px-5 py-2.5 text-[13px] font-medium transition-all active:scale-[0.97] ${
              lang === 'si' ? 'font-sinhala' : ''
            }`}
            style={{
              background: '#FFFFFF',
              color: '#402970',
              border: '1.5px solid #402970',
              fontWeight: 500,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = '#f0ebff'
              e.currentTarget.style.borderColor = '#2E1D52'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = '#FFFFFF'
              e.currentTarget.style.borderColor = '#402970'
            }}
          >
            {chip}
          </button>
        ))}
      </div>

      <button
        onClick={demoAllFormats}
        className="mt-3 text-[12px] font-medium underline-offset-2 hover:underline"
        style={{ color: 'var(--color-kavi-mute)' }}
      >
        Demo all message formats
      </button>

      <div className="w-full max-w-[640px] mt-6">
        <ChatInput inline />
      </div>
    </div>
  )
}
