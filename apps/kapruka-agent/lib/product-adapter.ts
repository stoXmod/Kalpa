import type { Product } from '@/data/catalog'

export function toProduct(api: any): Product {
  const images: string[] = api.images ?? (api.image_url ? [api.image_url] : [])
  return {
    id: api.id,
    name: api.name,
    description: api.description ?? api.summary ?? '',
    description_format: api.description_format ?? 'plain',
    summary: api.summary ?? '',
    price: api.price ?? { amount: 0, currency: 'LKR' },
    compare_at_price: api.compare_at_price ?? null,
    in_stock: api.in_stock ?? true,
    stock_level: api.stock_level ?? 'high',
    category: {
      id: api.category?.id ?? '',
      name: api.category?.name ?? '',
      slug: api.category?.slug ?? '',
      path: api.category?.path,
    },
    variants: api.variants ?? [],
    images,
    attributes: {
      type: api.attributes?.type ?? api.category?.slug ?? '',
      subtype: api.attributes?.subtype ?? '',
      weight: api.attributes?.weight ?? '',
      vendor: api.attributes?.vendor ?? '',
    },
    shipping: {
      ships_from: api.shipping?.ships_from ?? 'Sri Lanka',
      ships_internationally:
        api.shipping?.ships_internationally ?? api.ships_internationally ?? false,
      restricted_countries: api.shipping?.restricted_countries ?? [],
    },
    rating: api.rating ?? null,
    url: api.url ?? '',
  }
}
