import { expect, test, describe } from 'bun:test'
import { buildOrderPayload } from './session-utils'
import type { KaprukaSearchResult, ShoppingSession } from '@kapruka/types'

const mockProduct = {
  id: 'cake-001',
  name: 'Chocolate Cake',
  price: { amount: 3500, currency: 'LKR' },
  in_stock: true,
  stock_level: 'medium',
  category: { id: 'cat-cakes', name: 'Cakes', slug: 'cakes' },
} as KaprukaSearchResult

const validSession = {
  phase: 'confirm',
  cart: [
    {
      product: mockProduct,
      quantity: 1,
      delivery_confirmed: true,
      icing_text: 'Happy Birthday',
    },
  ],
  recipient: {
    name: 'John Doe',
    phone: '0771234567',
  },
  delivery: {
    address: '123 Main St',
    city: 'Colombo 03',
    date: '2026-06-20',
    location_type: 'house',
  },
  sender: {
    name: 'Jane Doe',
    anonymous: false,
  },
  gift_message: 'Best wishes!',
} as ShoppingSession

describe('Session Utilities', () => {
  describe('buildOrderPayload', () => {
    test('should return a valid payload for a complete session', () => {
      const result = buildOrderPayload(validSession)
      expect(result.cart[0].product_id).toBe('cake-001')
      expect(result.recipient.name).toBe('John Doe')
      expect(result.delivery.address).toBe('123 Main St')
      expect(result.sender.name).toBe('Jane Doe')
      expect(result.gift_message).toBe('Best wishes!')
    })

    test('should throw on empty cart', () => {
      const session = { ...validSession, cart: [] }
      expect(() => buildOrderPayload(session)).toThrow('Cart is empty.')
    })

    test('should throw when delivery_confirmed is false', () => {
      const session = {
        ...validSession,
        cart: [{ ...validSession.cart![0], delivery_confirmed: false }],
      }
      expect(() => buildOrderPayload(session)).toThrow('Delivery not checked for all items.')
    })

    test('should throw on missing delivery address', () => {
      const session = {
        ...validSession,
        delivery: { ...validSession.delivery!, address: '' },
      }
      expect(() => buildOrderPayload(session)).toThrow('Delivery information is incomplete.')
    })

    test('should throw on missing recipient phone', () => {
      const session = {
        ...validSession,
        recipient: { ...validSession.recipient!, phone: '' },
      }
      expect(() => buildOrderPayload(session)).toThrow('Recipient details are incomplete.')
    })

    test('should include icing_text when set', () => {
      const result = buildOrderPayload(validSession)
      expect(result.cart[0].icing_text).toBe('Happy Birthday')
    })

    test('should default anonymous to false if missing', () => {
      const session = {
        ...validSession,
        sender: { name: 'Jane' },
      }
      const result = buildOrderPayload(session as ShoppingSession)
      expect(result.sender.anonymous).toBe(false)
    })
  })
})
