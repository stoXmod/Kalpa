import { describe, it, expect } from 'bun:test'
import { routeTurn } from './router'
import { normalizeInput } from './normalize'
import type { NormalizedInput } from '@kapruka/types'

function en(text: string): NormalizedInput {
  return normalizeInput(text)
}

function si(text: string): NormalizedInput {
  return normalizeInput(text)
}

// ---------------------------------------------------------------------------
// SIMPLE — greeting / small-talk
// ---------------------------------------------------------------------------

describe('SIMPLE — greeting', () => {
  it('EN "hi" → SIMPLE, no tools', () => {
    const r = routeTurn(en('hi'), 0)
    expect(r.tier).toBe('SIMPLE')
    expect(r.intent).toBe('greeting_smalltalk')
    expect(r.needsTools).toBe(false)
    expect(r.needsRetrieval).toBe(false)
    expect(r.routedBy).toBe('heuristic')
  })

  it('EN "thanks" → SIMPLE', () => {
    const r = routeTurn(en('thanks!'), 0)
    expect(r.tier).toBe('SIMPLE')
    expect(r.intent).toBe('greeting_smalltalk')
  })

  it('EN "hello there" → SIMPLE', () => {
    const r = routeTurn(en('hello there'), 0)
    expect(r.tier).toBe('SIMPLE')
  })

  it('EN "ok" → SIMPLE at depth 0', () => {
    const r = routeTurn(en('ok'), 0)
    expect(r.tier).toBe('SIMPLE')
  })

  it('greeting mid-conversation (depth ≥ 4) → STANDARD with tools', () => {
    const r = routeTurn(en('ok thanks'), 5)
    expect(r.tier).toBe('STANDARD')
    expect(r.intent).toBe('greeting_smalltalk')
    expect(r.needsTools).toBe(true)
  })

  it('romanized SI greeting → SIMPLE', () => {
    const r = routeTurn(si('ayubowan'), 0)
    expect(r.tier).toBe('SIMPLE')
    expect(r.intent).toBe('greeting_smalltalk')
  })

  it('romanized SI "istuti" → SIMPLE', () => {
    const r = routeTurn(si('istuti'), 0)
    expect(r.tier).toBe('SIMPLE')
  })
})

// ---------------------------------------------------------------------------
// STANDARD — product lookup
// ---------------------------------------------------------------------------

describe('STANDARD — product_lookup', () => {
  it('EN "show me flowers" → STANDARD, needsTools', () => {
    const r = routeTurn(en('show me flowers'), 0)
    expect(r.tier).toBe('STANDARD')
    expect(r.intent).toBe('product_lookup')
    expect(r.needsTools).toBe(true)
    expect(r.needsRetrieval).toBe(true)
  })

  it('EN "I need a birthday cake" → STANDARD', () => {
    const r = routeTurn(en('I need a birthday cake'), 0)
    expect(r.tier).toBe('STANDARD')
    expect(r.intent).toBe('product_lookup')
  })

  it('EN "do you have roses?" → STANDARD', () => {
    const r = routeTurn(en('do you have roses?'), 0)
    expect(r.tier).toBe('STANDARD')
  })

  it('EN "I want to order flowers" → STANDARD', () => {
    const r = routeTurn(en('I want to order flowers'), 0)
    expect(r.tier).toBe('STANDARD')
  })

  it('romanized SI flower search → STANDARD', () => {
    const r = routeTurn(si('mata mal ekak ona'), 0)
    expect(r.tier).toBe('STANDARD')
    expect(r.needsTools).toBe(true)
  })
})

// ---------------------------------------------------------------------------
// STANDARD — FAQ / policy
// ---------------------------------------------------------------------------

describe('STANDARD — faq_policy', () => {
  it('EN "when do you deliver?" → STANDARD, no retrieval', () => {
    const r = routeTurn(en('when do you deliver?'), 0)
    expect(r.tier).toBe('STANDARD')
    expect(r.intent).toBe('faq_policy')
    expect(r.needsRetrieval).toBe(false)
  })

  it('EN "what is your return policy?" → STANDARD', () => {
    const r = routeTurn(en('what is your return policy?'), 0)
    expect(r.tier).toBe('STANDARD')
    expect(r.intent).toBe('faq_policy')
  })

  it('EN "do you deliver to kandy?" → STANDARD', () => {
    const r = routeTurn(en('do you deliver to kandy?'), 0)
    expect(r.tier).toBe('STANDARD')
  })
})

// ---------------------------------------------------------------------------
// COMPLEX — recommendation
// ---------------------------------------------------------------------------

describe('COMPLEX — recommendation', () => {
  it('EN "suggest a gift for my wife" → COMPLEX', () => {
    const r = routeTurn(en('suggest a gift for my wife'), 0)
    expect(r.tier).toBe('COMPLEX')
    expect(r.intent).toBe('recommendation')
    expect(r.needsRetrieval).toBe(true)
  })

  it('EN "what is the best flower for an anniversary?" → COMPLEX', () => {
    const r = routeTurn(en('what is the best flower for an anniversary?'), 0)
    expect(r.tier).toBe('COMPLEX')
  })

  it('EN "help me choose a birthday gift for my mom" → COMPLEX', () => {
    const r = routeTurn(en('help me choose a birthday gift for my mom'), 0)
    expect(r.tier).toBe('COMPLEX')
    expect(r.needsTools).toBe(true)
  })

  it('EN "surprise my girlfriend with something special" → COMPLEX', () => {
    const r = routeTurn(en('surprise my girlfriend with something special'), 0)
    expect(r.tier).toBe('COMPLEX')
  })
})

// ---------------------------------------------------------------------------
// COMPLEX — persuasion
// ---------------------------------------------------------------------------

describe('COMPLEX — persuasion_convert', () => {
  it('EN "is it worth it?" → COMPLEX', () => {
    const r = routeTurn(en('is it worth it?'), 0)
    expect(r.tier).toBe('COMPLEX')
    expect(r.intent).toBe('persuasion_convert')
  })

  it('EN "convince me to buy this" → COMPLEX', () => {
    const r = routeTurn(en('convince me to buy this'), 0)
    expect(r.tier).toBe('COMPLEX')
    expect(r.intent).toBe('persuasion_convert')
  })

  it('EN "are your flowers fresh? can i trust you?" → COMPLEX', () => {
    const r = routeTurn(en('are your flowers fresh? can i trust you?'), 0)
    expect(r.tier).toBe('COMPLEX')
  })
})

// ---------------------------------------------------------------------------
// COMPLEX — depth signal
// ---------------------------------------------------------------------------

describe('COMPLEX — depth floor', () => {
  it('STANDARD intent bumps to COMPLEX at historyLength ≥ 10', () => {
    const r = routeTurn(en('show me flowers'), 10)
    expect(r.tier).toBe('COMPLEX')
  })

  it('product_lookup stays STANDARD at depth 5', () => {
    const r = routeTurn(en('show me flowers'), 5)
    expect(r.tier).toBe('STANDARD')
  })
})

// ---------------------------------------------------------------------------
// COMPLEX — length + constraint signals
// ---------------------------------------------------------------------------

describe('COMPLEX — complexity score', () => {
  it('long multi-constraint message → COMPLEX', () => {
    const r = routeTurn(
      en(
        'I need flowers for my wife delivered tomorrow morning budget under LKR 5000 and also maybe a cake',
      ),
      0,
    )
    expect(r.tier).toBe('COMPLEX')
  })

  it('simple product + budget → at least STANDARD', () => {
    const r = routeTurn(en('show me cakes under LKR 2000'), 0)
    expect(r.tier).not.toBe('SIMPLE')
  })
})

// ---------------------------------------------------------------------------
// RoutingDecision shape
// ---------------------------------------------------------------------------

describe('RoutingDecision contract', () => {
  it('always has routedBy=heuristic (no LLM calls)', () => {
    const cases = [
      en('hi'),
      en('show me flowers'),
      en('suggest a gift for mom'),
      en('when do you deliver?'),
    ]
    for (const input of cases) {
      const r = routeTurn(input)
      expect(r.routedBy).toBe('heuristic')
    }
  })

  it('always has a non-empty reason string', () => {
    const r = routeTurn(en('show me flowers'))
    expect(r.reason.length).toBeGreaterThan(0)
  })

  it('SIMPLE never has needsTools=true at depth 0', () => {
    const simpleInputs = [en('hi'), en('thanks'), en('ok'), en('bye')]
    for (const input of simpleInputs) {
      const r = routeTurn(input, 0)
      if (r.tier === 'SIMPLE') {
        expect(r.needsTools).toBe(false)
      }
    }
  })
})
