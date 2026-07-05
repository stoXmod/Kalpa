// Mirrors the Kapruka API shapes (kapruka_get_product / kapruka_search_products).
export type Money = { amount: number; currency: string }
export type StockLevel = 'low' | 'medium' | 'high'

export type ProductVariant = {
  id: string
  name: string
  sku: string
  price: Money
  in_stock: boolean
  stock_level: StockLevel
  attributes: { weight?: string; [k: string]: string | undefined }
}

export type Product = {
  id: string
  name: string
  description: string
  description_format: 'plain' | 'html'
  qa?: string
  summary: string
  price: Money
  compare_at_price: Money | null
  in_stock: boolean
  stock_level: StockLevel
  category: { id: string; name: string; slug: string; path?: string }
  variants: ProductVariant[]
  images: string[]
  image_url?: string
  attributes: {
    type: string // 'cakes' triggers IcingTextInput
    subtype: string
    weight: string
    vendor: string
  }
  shipping: {
    ships_from: string
    ships_internationally: boolean
    restricted_countries: string[]
  }
  rating: number | null
  url: string
}

// Convenience accessors (keep call sites clean)
export const mainImage = (p: Product): string =>
  p.images?.[0] ?? p.image_url ?? 'https://via.placeholder.com/600x600?text=No+Image'
export const priceAmount = (p: Product): number => p.price?.amount || 0
export const isCake = (p: Product): boolean =>
  p.attributes?.type === 'cakes' || p.category?.slug === 'cakes'

const img = (seed: string, w = 600) =>
  `https://images.unsplash.com/${seed}?w=${w}&q=80&auto=format&fit=crop`

const LKR = (amount: number): Money => ({ amount, currency: 'LKR' })

const CAT_CAKES = { id: 'cat-cakes', name: 'Cakes', slug: 'cakes', path: 'Food/Cakes' }
const CAT_FLOWERS = { id: 'cat-flowers', name: 'Flowers', slug: 'flowers', path: 'Flowers' }
const CAT_HAMPERS = { id: 'cat-hampers', name: 'Hampers', slug: 'hampers', path: 'Gifts/Hampers' }
const CAT_GIFTS = { id: 'cat-gifts', name: 'Gifts', slug: 'gifts', path: 'Gifts' }

const SHIP_LK = {
  ships_from: 'LK',
  ships_internationally: true,
  restricted_countries: [] as string[],
}

const SHIP_LK_LOCAL = {
  ships_from: 'LK',
  ships_internationally: false,
  restricted_countries: [] as string[],
}

export const catalog: Product[] = [
  {
    id: 'cake-blueberry-bento',
    name: 'Blueberry Bliss Bento Cheesecake',
    description:
      'A rich, creamy blueberry cheesecake in a charming bento-style box. Hand-piped, ready to gift.',
    description_format: 'plain',
    summary: 'Creamy blueberry cheesecake in a bento box.',
    price: LKR(4200),
    compare_at_price: LKR(5000),
    in_stock: true,
    stock_level: 'low',
    category: CAT_CAKES,
    variants: [
      {
        id: 'default',
        name: 'Default (1.1 kg)',
        sku: 'BLBB-1.1',
        price: LKR(4200),
        in_stock: true,
        stock_level: 'low',
        attributes: { weight: '1.1 kg' },
      },
      {
        id: 'large',
        name: 'Large (1.8 kg)',
        sku: 'BLBB-1.8',
        price: LKR(6100),
        in_stock: false,
        stock_level: 'low',
        attributes: { weight: '1.8 kg' },
      },
    ],
    images: [
      img('photo-1565958011703-44f9829ba187'),
      img('photo-1567306226416-28f0efdc88ce'),
      img('photo-1551024601-bec78aea704b'),
    ],
    attributes: { type: 'cakes', subtype: 'cheesecake', weight: '1.1 kg', vendor: 'Kapruka Cakes' },
    shipping: SHIP_LK_LOCAL,
    rating: 4.2,
    url: 'https://www.kapruka.com/shops/specialGifts/product/cake-blueberry-bento',
  },
  {
    id: 'cake-chocolate-truffle',
    name: 'Chocolate Truffle Layer Cake',
    description: 'Triple-layer dark chocolate cake with rich truffle ganache.',
    description_format: 'plain',
    summary: 'Triple-layer dark chocolate truffle cake.',
    price: LKR(5400),
    compare_at_price: null,
    in_stock: true,
    stock_level: 'high',
    category: CAT_CAKES,
    variants: [
      {
        id: 'default',
        name: 'Default (1.5 kg)',
        sku: 'CHTR-1.5',
        price: LKR(5400),
        in_stock: true,
        stock_level: 'high',
        attributes: { weight: '1.5 kg' },
      },
    ],
    images: [
      img('photo-1578985545062-69928b1d9587'),
      img('photo-1606890737304-57a1ca8a5b62'),
      img('photo-1571115177098-24ec42ed204d'),
    ],
    attributes: { type: 'cakes', subtype: 'chocolate', weight: '1.5 kg', vendor: 'Kapruka Cakes' },
    shipping: SHIP_LK_LOCAL,
    rating: 4.6,
    url: 'https://www.kapruka.com/shops/specialGifts/product/cake-chocolate-truffle',
  },
  {
    id: 'cake-vanilla-ribbon',
    name: 'Vanilla Ribbon Birthday Cake',
    description: 'Light vanilla sponge with a classic buttercream ribbon.',
    description_format: 'plain',
    summary: 'Vanilla sponge with buttercream ribbon.',
    price: LKR(3800),
    compare_at_price: null,
    in_stock: true,
    stock_level: 'medium',
    category: CAT_CAKES,
    variants: [],
    images: [
      img('photo-1535141192574-5d4897c12636'),
      img('photo-1557925923-cd4648e211a0'),
      img('photo-1464349095431-e9a21285b5f3'),
    ],
    attributes: { type: 'cakes', subtype: 'sponge', weight: '0.9 kg', vendor: 'Kapruka Cakes' },
    shipping: SHIP_LK_LOCAL,
    rating: null,
    url: 'https://www.kapruka.com/shops/specialGifts/product/cake-vanilla-ribbon',
  },
  {
    id: 'flowers-red-roses',
    name: 'Dozen Red Roses Bouquet',
    description: 'Twelve long-stem red roses, hand-tied with eucalyptus.',
    description_format: 'plain',
    summary: 'Twelve long-stem red roses.',
    price: LKR(6500),
    compare_at_price: null,
    in_stock: true,
    stock_level: 'high',
    category: CAT_FLOWERS,
    variants: [],
    images: [
      img('photo-1561181286-d3fee7d55364'),
      img('photo-1494972308805-463bc619d34e'),
      img('photo-1490750967868-88aa4486c946'),
    ],
    attributes: { type: 'flowers', subtype: 'bouquet', weight: '', vendor: 'Kapruka Floral' },
    shipping: SHIP_LK_LOCAL,
    rating: 4.8,
    url: 'https://www.kapruka.com/shops/specialGifts/product/flowers-red-roses',
  },
  {
    id: 'flowers-mixed-spring',
    name: 'Mixed Spring Bouquet',
    description: 'Fresh seasonal mix in pastel tones — tulips, gerberas, lilies.',
    description_format: 'plain',
    summary: 'Pastel mix of tulips, gerberas, lilies.',
    price: LKR(4900),
    compare_at_price: null,
    in_stock: true,
    stock_level: 'medium',
    category: CAT_FLOWERS,
    variants: [],
    images: [
      img('photo-1469259943454-aa100abba749'),
      img('photo-1487070183336-b863922373d4'),
      img('photo-1508610048659-a06b669e3321'),
    ],
    attributes: { type: 'flowers', subtype: 'bouquet', weight: '', vendor: 'Kapruka Floral' },
    shipping: SHIP_LK_LOCAL,
    rating: 4.4,
    url: 'https://www.kapruka.com/shops/specialGifts/product/flowers-mixed-spring',
  },
  {
    id: 'gift-tea-hamper',
    name: 'Ceylon Tea Gift Hamper',
    description: 'Curated selection of premium Ceylon teas in a wooden box.',
    description_format: 'plain',
    summary: 'Premium Ceylon teas in a wooden box.',
    price: LKR(2950),
    compare_at_price: null,
    in_stock: true,
    stock_level: 'high',
    category: CAT_HAMPERS,
    variants: [],
    images: [
      img('photo-1576092768241-dec231879fc3'),
      img('photo-1597318181409-cf64d0b5d8a2'),
      img('photo-1547825407-2d060104b7f8'),
    ],
    attributes: { type: 'hampers', subtype: 'tea', weight: '1.2 kg', vendor: 'Kapruka Hampers' },
    shipping: SHIP_LK,
    rating: 4.5,
    url: 'https://www.kapruka.com/shops/specialGifts/product/gift-tea-hamper',
  },
  {
    id: 'gift-chocolate-box',
    name: 'Premium Chocolate Box',
    description: '24-piece assorted chocolate gift box.',
    description_format: 'plain',
    summary: '24-piece assorted chocolate box.',
    price: LKR(2400),
    compare_at_price: null,
    in_stock: true,
    stock_level: 'high',
    category: CAT_GIFTS,
    variants: [],
    images: [
      img('photo-1549007994-cb92caebd54b'),
      img('photo-1481391319762-47dff72954d9'),
      img('photo-1511381939415-e44015466834'),
    ],
    attributes: { type: 'gifts', subtype: 'chocolate', weight: '0.6 kg', vendor: 'Kapruka Gifts' },
    shipping: SHIP_LK,
    rating: null,
    url: 'https://www.kapruka.com/shops/specialGifts/product/gift-chocolate-box',
  },
]

/**
 * Repairs a specific upstream data-quality corruption seen in some real
 * Kapruka product names/text — NOT a bug in our own code (verified: nothing
 * in this codebase generates HTML-entity-style text at all). A Unicode
 * apostrophe/quote character got mis-decoded through Windows-1252 into the
 * classic 3-character UTF-8-as-Latin1 mojibake (e.g. "â€™" for a right
 * single quote), and that mojibake was then further mangled by whatever
 * escaped it upstream using the literal letter "n" instead of "&" before
 * each numeric character reference — e.g. "Gentleman's" became
 * "Gentlemann#226;n#8364;n#8482;s" instead of "Gentleman&#226;&#8364;&#8482;s".
 * Reversing both steps recovers the real character.
 */
const MOJIBAKE_ENTITY_PATTERN = /n#(\d{2,5});/g

// Only well-documented, high-confidence UTF-8-as-Windows-1252 mojibake
// triplets for common punctuation — deliberately NOT guessing at dash
// variants we can't verify byte-for-byte, to avoid introducing a WRONG
// replacement for a case we haven't actually seen.
const MOJIBAKE_MAP: Record<string, string> = {
  'â€™': '\u2019', // '
  'â€˜': '\u2018', // '
  'â€œ': '\u201C', // "
  'â€¦': '\u2026', // …
}

export function fixMojibakeText<T extends string | undefined | null>(text: T): T {
  if (!text || typeof text !== 'string' || !text.includes('#')) return text
  let fixed = text.replace(MOJIBAKE_ENTITY_PATTERN, (_match, code: string) =>
    String.fromCharCode(Number(code)),
  )
  for (const [bad, good] of Object.entries(MOJIBAKE_MAP)) {
    fixed = fixed.split(bad).join(good)
  }
  return fixed as T
}

export const dynamicCatalog: Map<string, Product> = new Map()

export function registerProducts(products: Product[]) {
  for (const p of products) {
    if (p && p.id) {
      // Fix mojibake in every visible title/text field, once, right at
      // ingestion — every render site (product cards, compare, popups,
      // bundles, variant pickers, category labels) benefits automatically
      // without needing its own cleanup. Covers the product's own name,
      // description, summary, and Q&A text, plus every variant's title, the
      // category name, and the vendor name — anywhere the same upstream
      // catalog corruption could show up as a title, not just body text.
      const cleaned: Product = {
        ...p,
        name: fixMojibakeText(p.name),
        summary: fixMojibakeText(p.summary),
        description: fixMojibakeText(p.description),
        qa: fixMojibakeText(p.qa),
        category: {
          ...p.category,
          name: fixMojibakeText(p.category?.name),
        },
        variants: (p.variants || []).map((v) => ({
          ...v,
          name: fixMojibakeText(v.name),
        })),
        attributes: {
          ...p.attributes,
          vendor: fixMojibakeText(p.attributes?.vendor),
        },
      }
      dynamicCatalog.set(p.id, cleaned)
    }
  }
}

export function search(q: string): Product[] {
  const s = q.toLowerCase()
  return catalog.filter(
    (p) =>
      p.name.toLowerCase().includes(s) ||
      p.category.slug.includes(s) ||
      p.category.name.toLowerCase().includes(s) ||
      p.description.toLowerCase().includes(s),
  )
}

export function byId(id: string): Product | undefined {
  return dynamicCatalog.get(id) || catalog.find((p) => p.id === id)
}
