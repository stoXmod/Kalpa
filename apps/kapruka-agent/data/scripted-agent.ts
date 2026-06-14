import { search, catalog } from '@/data/catalog'
import { useKavi, type MessagePart } from '@/state/kavi-store'
import { t } from '@/data/i18n'

type Reply = {
  parts: MessagePart[]
  thinking?: string
  phaseAfter?: ReturnType<typeof useKavi.getState>['phase']
}

function pick(ids: string[]): MessagePart[] {
  return [{ kind: 'products', productIds: ids }]
}

export function scriptReply(userText: string): Reply {
  const s = userText.toLowerCase()
  const lang = useKavi.getState().language
  const tr = t[lang]

  // Track order
  if (s.includes('track') || s.includes('සොයන්න') || s.includes('கண்காணி')) {
    return {
      thinking: tr.thinkingTrack,
      parts: [
        {
          kind: 'text',
          text:
            lang === 'si'
              ? 'මෙහි ඔබේ ඇණවුමේ ස්ථානයයි:'
              : lang === 'ta'
                ? 'உங்கள் ஆர்டர் நிலை இதோ:'
                : "Here's the status of your latest order:",
        },
        { kind: 'tracker', ref: 'ORD-20260520-7823', step: 2 },
      ],
    }
  }

  // Compare
  if (s.includes('compare')) {
    return {
      parts: [
        { kind: 'text', text: 'Here are those two side by side:' },
        {
          kind: 'compare',
          productIds: ['cake-blueberry-bento', 'cake-chocolate-truffle'],
        },
      ],
    }
  }

  // Confirm
  if (s.trim() === 'confirm' || s.includes('confirm')) {
    const total = useKavi.getState().cart.reduce((sum, c) => {
      const p = catalog.find((x) => x.id === c.productId)
      return sum + (p ? p.price.amount * c.qty : 0)
    }, 0)
    const items = useKavi.getState().cart.length || 1
    return {
      thinking: tr.thinkingOrder,
      phaseAfter: 'ordered',
      parts: [
        {
          kind: 'text',
          text:
            lang === 'si'
              ? '🎉 ඔබේ ඇණවුම තහවුරු වී ඇත!'
              : lang === 'ta'
                ? '🎉 உங்கள் ஆர்டர் உறுதி!'
                : '🎉 Your order is confirmed! Tap Pay Now below to complete.',
        },
        {
          kind: 'order',
          ref: `ORD-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(Math.random() * 9000 + 1000)}`,
          total: total + 300,
          items,
          deliveryFee: 300,
          expiresAt: Date.now() + 60 * 60 * 1000,
        },
      ],
    }
  }

  // Delivery check — looks for a city + tomorrow/date keyword
  if (/(colombo|kandy|galle|jaffna|negombo|tomorrow|නගර|நகர)/i.test(userText)) {
    const cityMatch = userText.match(/(colombo|kandy|galle|jaffna|negombo)/i)
    const city = cityMatch ? cityMatch[1] : 'Colombo 03'
    return {
      thinking: tr.thinkingDelivery,
      phaseAfter: 'delivery',
      parts: [
        {
          kind: 'delivery',
          status: 'ok',
          city,
          date: new Date(Date.now() + 24 * 3600 * 1000).toDateString().slice(4, 10),
          fee: 300,
          perishable: true,
        },
      ],
    }
  }

  // Budget bundle
  if (s.includes('3000') || s.includes('budget') || s.includes('suggest')) {
    return {
      thinking: tr.thinkingSearch,
      phaseAfter: 'browsing',
      parts: [
        {
          kind: 'text',
          text:
            lang === 'si'
              ? 'ඔබේ අයවැයට ගැලපෙන විකල්ප කිහිපයක්:'
              : lang === 'ta'
                ? 'உங்கள் பட்ஜெட்டில் சில பரிந்துரைகள்:'
                : 'A few thoughtful picks under LKR 3,000:',
        },
        ...pick(['gift-tea-hamper', 'gift-chocolate-box', 'cake-vanilla-ribbon']),
      ],
    }
  }

  // Flowers
  if (s.includes('flower') || s.includes('මල්') || s.includes('மலர்')) {
    return {
      thinking: tr.thinkingSearch,
      phaseAfter: 'browsing',
      parts: [
        {
          kind: 'text',
          text:
            lang === 'si'
              ? 'හෙට බෙදාහැරිය හැකි අලුත් මල්:'
              : lang === 'ta'
                ? 'நாளை வழங்கக்கூடிய புதிய மலர்கள்:'
                : 'Fresh bouquets we can deliver tomorrow:',
        },
        ...pick(['flowers-red-roses', 'flowers-mixed-spring']),
      ],
    }
  }

  // Cake/birthday — default search
  if (
    s.includes('cake') ||
    s.includes('birthday') ||
    s.includes('කේක්') ||
    s.includes('கேக்') ||
    s.includes('தாய்') ||
    s.includes('dad')
  ) {
    return {
      thinking: tr.thinkingSearch,
      phaseAfter: 'browsing',
      parts: [
        {
          kind: 'text',
          text:
            lang === 'si'
              ? 'මෙන්න ඔබට ගැලපෙන කේක් කිහිපයක්:'
              : lang === 'ta'
                ? 'உங்களுக்கான சில கேக்குகள்:'
                : 'Here are a few cakes your dad would love:',
        },
        ...pick(['cake-chocolate-truffle', 'cake-blueberry-bento', 'cake-vanilla-ribbon']),
      ],
    }
  }

  // Generic — search the catalog
  const hits = search(s)
  if (hits.length > 0) {
    return {
      thinking: tr.thinkingSearch,
      parts: [
        {
          kind: 'text',
          text:
            lang === 'si'
              ? 'ඔබ සඳහා මෙන්න ප්‍රතිඵල:'
              : lang === 'ta'
                ? 'உங்களுக்கான முடிவுகள்:'
                : "Here's what I found:",
        },
        ...pick(hits.slice(0, 3).map((p) => p.id)),
      ],
    }
  }

  return {
    parts: [
      {
        kind: 'text',
        text:
          lang === 'si'
            ? 'මට පැහැදිලි නැත — කේක්, මල්, හෝ තෑගි ගැන විමසන්න.'
            : lang === 'ta'
              ? 'புரியவில்லை — கேக், மலர் அல்லது பரிசுகள் பற்றி கேளுங்கள்.'
              : "I'm not sure I caught that. Try asking about cakes, flowers, or gifts.",
      },
    ],
  }
}
