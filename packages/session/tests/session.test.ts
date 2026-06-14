import { describe, it, expect } from 'vitest'
import { buildOrderPayload } from '../src/index'
import { createEmptySession, type ShoppingSession } from '@kapruka/types'

describe('Session Utilities', () => {
  const validSession: ShoppingSession = {
    ...createEmptySession(),
    phase: 'confirm',
    cart: [
      {
        product: {
          id: 'cake001',
          name: 'Chocolate Cake',
          price: { amount: 1500, currency: 'LKR' },
          compare_at_price: null,
          image_url: 'http://example.com/img.jpg',
          in_stock: true,
          stock_level: 'in_stock',
          category: { name: 'Cakes' },
          summary: 'A nice cake',
          rating: 4.5,
          ships_internationally: false,
          url: 'http://example.com/cake',
        },
        quantity: 1,
        delivery_confirmed: true,
      },
    ],
    recipient: { name: 'John Doe', phone: '0771234567' },
    delivery: {
      address: '123 Galle Road',
      city: 'Colombo 03',
      date: '2026-06-25',
      location_type: 'house',
    },
    sender: { name: 'Jane Doe', anonymous: false },
  }

  describe('buildOrderPayload', () => {
    it('should build a valid payload from a complete session', () => {
      const payload = buildOrderPayload(validSession)
      expect(payload.recipient.name).toBe('John Doe')
      expect(payload.cart[0].product_id).toBe('cake001')
    })

    it('should throw on empty cart', () => {
      const invalid = { ...validSession, cart: [] }
      expect(() => buildOrderPayload(invalid)).toThrow('Cart is empty')
    })

    it('should throw on unconfirmed delivery', () => {
      const invalid = { ...validSession }
      invalid.cart[0].delivery_confirmed = false
      expect(() => buildOrderPayload(invalid)).toThrow('Delivery not confirmed')
    })

    it('should throw on missing address', () => {
      const invalid = { ...validSession, delivery: { ...validSession.delivery!, address: '' } }
      expect(() => buildOrderPayload(invalid)).toThrow('Missing delivery address')
    })
  })
})
