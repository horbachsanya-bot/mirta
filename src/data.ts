// Demo data. Everything here is generated locally — swap for your API.
import { artOf } from './photos.ts'
import { t as t_, money, dateLocale, getLocale, fromShown, forBuyer, inText, kop, usd, UAH_RATE, type BuyCur } from './i18n.ts'

export type ChannelId = 'instagram' | 'amazon' | 'etsy' | 'ebay' | 'shopify' | 'prom' | 'rozetka' | 'site'
  | 'facebook' | 'telegram' | 'viber' | 'whatsapp' | 'tiktok' | 'olx' | 'epicentr' | 'kasta' | 'allo' | 'horoshop'
/** `kind`: social networks and messengers sell in chat, marketplaces and own stores also hold product listings. */
export type ChannelKind = 'social' | 'market' | 'store'
export const CHANNEL_KINDS: Record<ChannelKind, string> = { social: 'Social networks and messengers', market: 'Marketplaces', store: 'Your own stores' }
export const CHANNELS: Record<ChannelId, { name: string; short: string; color: string }> = {
  instagram: { name: 'Instagram', short: 'Ig', color: '#D9538F' },
  amazon: { name: 'Amazon', short: 'Am', color: '#E0962B' },
  etsy: { name: 'Etsy', short: 'Et', color: '#E0683C' },
  ebay: { name: 'eBay', short: 'eB', color: '#4C8DF0' },
  shopify: { name: 'Shopify', short: 'Sh', color: '#5FAE56' },
  prom: { name: 'Prom', short: 'Pr', color: '#8C6BE8' },
  rozetka: { name: 'Rozetka', short: 'Rz', color: '#2FB58C' },
  site: { name: 'Own website', short: 'Ws', color: '#7C8798' },
  facebook: { name: 'Facebook', short: 'Fb', color: '#4267E0' },
  telegram: { name: 'Telegram', short: 'Tg', color: '#2E9FDB' },
  viber: { name: 'Viber', short: 'Vb', color: '#9B4FD0' },
  whatsapp: { name: 'WhatsApp', short: 'Wa', color: '#1FAF60' },
  tiktok: { name: 'TikTok', short: 'Tt', color: '#14B8C4' },
  olx: { name: 'OLX', short: 'Ol', color: '#0E7C7B' },
  epicentr: { name: 'Epicentr', short: 'Ep', color: '#2D6FD6' },
  kasta: { name: 'Kasta', short: 'Ka', color: '#C9A227' },
  allo: { name: 'Allo', short: 'Al', color: '#E5484D' },
  horoshop: { name: 'Horoshop', short: 'Hs', color: '#5B6CF0' },
}
export const CHANNEL_IDS = Object.keys(CHANNELS) as ChannelId[]
const SOCIAL: ChannelId[] = ['instagram', 'facebook', 'telegram', 'viber', 'whatsapp', 'tiktok'], STORES: ChannelId[] = ['shopify', 'site', 'horoshop']
export const kindOf = (c: ChannelId): ChannelKind => SOCIAL.includes(c) ? 'social' : STORES.includes(c) ? 'store' : 'market'
/** Where a product can be listed. Messengers take orders in chat but hold no listing; Instagram keeps its catalogue. */
export const SHOP_IDS = CHANNEL_IDS.filter(c => kindOf(c) !== 'social' || c === 'instagram')

export type OrderStatus = 'new' | 'confirmed' | 'packing' | 'shipped' | 'delivered' | 'returned' | 'cancelled'
export const STATUSES: Record<OrderStatus, { label: string; tone: string }> = {
  new: { label: 'New', tone: 'blue' },
  confirmed: { label: 'Confirmed', tone: 'violet' },
  packing: { label: 'Packing', tone: 'amber' },
  shipped: { label: 'Shipped', tone: 'teal' },
  delivered: { label: 'Delivered', tone: 'green' },
  returned: { label: 'Returned', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
}
export const STATUS_IDS = Object.keys(STATUSES) as OrderStatus[]

/** Exact statuses inside a status: the seven above are the groups the rules work with (stock, tabs, money), these say what is going on. Settings adds the shop's own ones (`own`), kept while the app is open. */
export interface SubStatus { id: string; group: OrderStatus; label: string; own?: boolean }
export const SUB_STATUSES: SubStatus[] = ([
  ['new', [['noanswer', 'No answer'], ['callback', 'Call back later'], ['details', 'Checking details'], ['preorder', 'Preorder']]],
  ['confirmed', [['prepay', 'Waiting for prepayment'], ['goods', 'Waiting for goods'], ['making', 'Being made']]],
  ['packing', [['picked', 'Goods picked'], ['label', 'Label created'], ['ready', 'Ready to ship']]],
  ['shipped', [['road', 'On the way'], ['point', 'At the pickup point'], ['courier', 'With the courier'], ['problem', 'Delivery problem']]],
  ['delivered', [['got', 'Picked up'], ['codwait', 'Waiting for the cash'], ['review', 'Review requested'], ['closed', 'Closed']]],
  ['returned', [['refused', 'Refused on delivery'], ['back', 'Coming back'], ['exchange', 'Exchange']]],
  ['cancelled', [['mind', 'Changed their mind'], ['noreach', 'Could not reach'], ['nostock', 'Not in stock'], ['double', 'Duplicate'], ['fake', 'Suspicious']]],
] as [OrderStatus, [string, string][]][]).flatMap(([group, l]) => l.map(([id, label]) => ({ id, group, label })))
export const subsOf = (s: OrderStatus) => SUB_STATUSES.filter(x => x.group === s)
/** What to show for an order: its exact status, or the group when there is none. */
export const statusLabel = (s: OrderStatus, sub?: string) => SUB_STATUSES.find(x => x.id === sub && x.group === s)?.label ?? STATUSES[s].label
/** Adds the shop's own status to a group: the reason as text when it cannot be done. */
export function addSub(group: OrderStatus, name: string): string {
  const label = name.trim().replace(/\s+/g, ' '), low = label.toLowerCase()
  if (label.length < 2) return 'Enter the name'
  if ([STATUSES[group].label, ...subsOf(group).map(x => x.label)].some(x => x.toLowerCase() === low || t_(x).toLowerCase() === low)) return 'This group already has such a status'
  SUB_STATUSES.push({ id: 'own' + (SUB_STATUSES.reduce((n, x) => Math.max(n, Number(x.id.slice(3)) || 0), 0) + 1), group, label, own: true }); return ''
}
export type PayStatus = 'paid' | 'unpaid' | 'cod' | 'refunded'
/** What the badge shows: an order that waits for money but has a prepayment is 'part'. */
export type PayKey = PayStatus | 'part'
export const payKey = (o: Pick<Order, 'pay' | 'prepaid'>): PayKey => o.prepaid && (o.pay === 'unpaid' || o.pay === 'cod') ? 'part' : o.pay
export const PAY: Record<PayKey, { label: string; tone: string }> = {
  paid: { label: 'Paid', tone: 'green' },
  unpaid: { label: 'Awaiting payment', tone: 'amber' },
  part: { label: 'Prepaid', tone: 'blue' },
  cod: { label: 'Cash on delivery', tone: 'gray' },
  refunded: { label: 'Refunded', tone: 'red' },
}

export interface Member { id: string; name: string; role: string; hue: number }
export type Product = { id: string; name: string; sku: string; category: string; price: number; cost: number; stock: number; reserved: number; sold30: number; hue: number
  /** A product added without a photo cannot be published until one is added. */
  noPhoto?: boolean
  /** Pictures as addresses for <img>, the main one first. */
  photos?: string[]
  /** A variant is a product of its own (SKU, price, stock, reserve); `group` ties the variants together, `base` is their common name, `opts` the attributes of this one: { Colour: 'Sand', Size: 'M' }. `name` holds it all. */
  group?: string; base?: string; opts?: Record<string, string>
  /** For the shops and the carriers: the text of the listing, the code on the pack, grams, centimetres (length, width, height), who it is bought from. Each variant has its own; the form fills in one value for all of them. */
  desc?: string; barcode?: string; weight?: number; size?: number[]; supplier?: string } & CardMore
/** The rest of the card. Money in hryvnias; `buyCur` is the currency the cost is typed in, the cost itself is kept in hryvnias like all money. */
export interface CardMore {
  /** missing: on sale */ status?: ProductStatus; /** the price before, shown crossed out */ oldPrice?: number; /** the recommended retail price: never sold below it */ minPrice?: number; /** below this many free units the product is running out */ minStock?: number; buyCur?: BuyCur
  /** for the receipt; missing: no VAT, pieces */ uktzed?: string; vat?: string; unit?: string
  brand?: string; country?: string; /** for the team that packs, the buyer never sees it */ packNote?: string }
export type ProductStatus = 'draft' | 'waiting' | 'archived'
export const P_STATUS: Record<ProductStatus | 'active', { label: string; tone: 'green' | 'gray' | 'blue' | 'amber' }> = { active: { label: 'On sale', tone: 'green' }, draft: { label: 'Not finished', tone: 'gray' }, waiting: { label: 'Awaited', tone: 'blue' }, archived: { label: 'In the archive', tone: 'gray' } }
/** Drafts and the archive are not offered in orders and are not ordered from a supplier. */
export const inUse = (p: Product) => p.status !== 'draft' && p.status !== 'archived'
export const lowAt = (p: Product) => p.minStock ?? 8
export const VAT: Record<string, string> = { none: 'No VAT (sole trader)', '20': '20%', '7': '7%', '0': '0%' }, UNITS: Record<string, string> = { pcs: 'pcs', ml: 'ml', g: 'g', pack: 'pack' }
export interface Customer { id: string; name: string; email: string; phone: string; city: string; country: string; channel: ChannelId; orders: number; spent: number; lastOrder: number; tags: string[]; hue: number
  /** Other channels of the same person, added when cards are merged. */
  also?: ChannelId[]
  /** This card was merged into another one and is no longer shown. */
  mergedInto?: string }
export interface Delivery { name: string; phone: string; address: string }
export interface OrderItem { productId: string; qty: number; price: number; /** What a unit cost when the order shipped, kept once a purchase changes the cost on the card. */ cost?: number }
export interface OrderEvent { at: number; text: string; by?: string }
export interface Order {
  id: string; num: number; createdAt: number; customerId: string; channel: ChannelId; status: OrderStatus; pay: PayStatus
  /** The exact status inside `status` (an id in SUB_STATUSES); cleared when the group changes. */
  sub?: string
  items: OrderItem[]; shipping: number; discount: number; total: number; carrier: string; tracking: string; managerId: string; note: string
  /** The comment on the whole order, for the team only (`note` is printed on the packing slip). */
  comment?: string
  events: OrderEvent[]; delivery?: Delivery; eta?: number
  /** Notes of the team on the order, `by` is a member id; the buyer never sees them. */
  comments?: { at: number; by: string; text: string }[]
  /** The warehouse it ships from (ids in src/stock.ts); the main one when missing. */
  warehouse?: string
  /** Goods of a returned order taken back: the warehouse and how many good units (0: all damaged); cleared when the status changes. */
  received?: { at?: number; wh: string; units: number; lines: { productId: string; qty: number }[]; /** what the carrier took for bringing the parcel back */ back?: number }
  /** Demo receipts (src/seller.ts). */
  receipts?: { at: number; no: number; kind: 'sale' | 'return'; sum: number; way: string; back?: number[] }[]
  /** A cancelled order whose goods were not put back (that rule is off): the status whose stock it still holds. */
  held?: OrderStatus
  /** A cancelled order that had left the shop before: its goods are off the stock until they are taken back (`received`). */
  left?: boolean
  /** The promo code that gave `discount`, when there was one. */
  promoCode?: string
  /** The pay link sent to the buyer: when it went out, was opened and was paid. */
  /** `ask`: the part the link asks for; without it the link asks for all that is due. Kept after the payment: the link brought a prepayment. */
  payLink?: { sentAt: number; openedAt?: number; paidAt?: number; ask?: number; /** the chat it went to */ chatId?: string }
  /** Money given back so far; the order is 'refunded' once it reaches the total. */
  refunded?: number
  /** Money taken in advance while the order still waits for the rest (`pay` stays unpaid or cod); cleared once it is paid in full. */
  prepaid?: number
}
export interface Deal { id: string; title: string; customerId: string; channel: ChannelId; value: number; stage: string; managerId: string; createdAt: number; next: string; chatId?: string; /** Its pipeline (an id of PIPELINES), the main one when missing. */ pipe?: string; /** Why a hand-made deal was lost; a chat keeps its own reason. */ lostReason?: string }
export interface Message { id: string; from: 'them' | 'us'; text: string; at: number; tr?: string }
export type Lang = 'en' | 'de' | 'es' | 'fr' | 'pt' | 'uk'
export const LANGS: Record<Lang, string> = { en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français', pt: 'Português', uk: 'Українська' }
export interface Chat { id: string; customerId: string; channel: ChannelId; unread: number; messages: Message[]; orderId?: string; lang: Lang
  /** A real chat from a connected channel (kept in the database), not demo data. */
  live?: boolean
  /** Who answers this chat; nobody yet when missing. */
  managerId?: string
  /** A pipeline stage id, 'lost' or 'none' (not a sale: returns, delivery questions). */
  stage: string; lostReason?: string
  /** Where the buyer came from (a key of LEAD_SOURCES); '' when a manager cleared it. Read it through `sourceOf`. */
  source?: string
  /** When to write again if the buyer stays silent. */
  followUpAt?: number
  /** The order created from this chat. */
  saleOrderId?: string
  /** Notes for the team. They are never sent to the buyer. */
  notes?: Note[]
}
/** `after` is how many messages the chat had when the note was written, so it stays in its place in the thread. */
export interface Note { id: string; at: number; by: string; text: string; after: number }
export interface Template { id: string; text: string; group?: string }
export interface Txn { /** Typed on the Money screen: only such a line can be changed or deleted. */ hand?: true; /** Which source an ad was paid for (a key of AD_SOURCES), on lines of the category Ads. */ source?: string; /** The transfer (src/stock.ts) this supplier payment is for: undoing the purchase takes the line away. */ transfer?: string; id: string; at: number; /** a loss is goods spoiled, not money paid: it is listed but stays out of the totals */ kind: 'income' | 'expense' | 'loss'; category: string; amount: number; method: string; ref: string }

// --- seeded random so the demo looks the same on every load
let seed = 20261225
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]
const int = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1))
const weighted = <T,>(pairs: [T, number][]) => {
  const sum = pairs.reduce((s, p) => s + p[1], 0); let r = rnd() * sum
  for (const [v, w] of pairs) { if ((r -= w) <= 0) return v }
  return pairs[0][0]
}

export const NOW = new Date('2026-12-25T17:40:00').getTime()
const H = 3600e3, D = 24 * H

export const TEAM: Member[] = [
  { id: 'm1', name: 'Dana Whitlock', role: 'Owner', hue: 255 },
  { id: 'm2', name: 'Marco Bellini', role: 'Sales manager', hue: 20 },
  { id: 'm3', name: 'Aiko Tanaka', role: 'Sales manager', hue: 165 },
  { id: 'm4', name: 'Leon Fischer', role: 'Warehouse', hue: 95 },
  { id: 'm5', name: 'Priya Nair', role: 'Support', hue: 320 },
]
/** Who is using the app. The owner can look at it as someone else (`viewAs` in the store); importers see the change at once. */
export let ME: Member = TEAM[0]
export const setMe = (m: Member) => { ME = m }

const productSeed: [string, string, number][] = [
  ['Linen apron, sand', 'Kitchen', 38], ['Stoneware mug, 350 ml', 'Kitchen', 24], ['Oak cutting board', 'Kitchen', 56],
  ['Beeswax candle set', 'Home', 29], ['Wool throw, moss', 'Home', 112], ['Ceramic planter, large', 'Home', 64],
  ['Cotton tote, natural', 'Accessories', 18], ['Leather card holder', 'Accessories', 42], ['Brass keyring', 'Accessories', 16],
  ['Notebook A5, dotted', 'Stationery', 14], ['Fountain pen, matte', 'Stationery', 48], ['Desk organiser, walnut', 'Stationery', 72],
  ['Soy candle, cedar', 'Home', 22], ['Tea towel pair', 'Kitchen', 19], ['Glass carafe, 1 l', 'Kitchen', 34],
  ['Travel pouch, olive', 'Accessories', 27], ['Wall calendar 2027', 'Stationery', 21], ['Incense holder', 'Home', 17],
]
export const PRODUCTS: Product[] = productSeed.map(([name, category, price], i) => ({
  id: 'p' + (i + 1), name, category, price: usd(price), cost: usd(Math.round(price * (0.38 + rnd() * 0.15))),
  sku: category.slice(0, 2).toUpperCase() + '-' + (1040 + i * 7),
  stock: i % 6 === 3 ? int(0, 6) : int(12, 240), reserved: int(0, 9), sold30: int(8, 190), hue: (i * 47) % 360,
}))

const first = ['Olivia', 'Noah', 'Emma', 'Liam', 'Sofia', 'Mateo', 'Hana', 'Jonas', 'Chloé', 'Lukas', 'Mia', 'Elias', 'Zofia', 'Hugo', 'Ines', 'Oskar', 'Lena', 'Tomás', 'Freya', 'Arjun', 'Nora', 'Felix', 'Yuna', 'Emil']
const last = ['Bennett', 'Marchetti', 'Lindqvist', 'Okafor', 'Dubois', 'Novak', 'Hartmann', 'Sato', 'Costa', 'Jensen', 'Kowalski', 'Moreau', 'Reyes', 'Keller', 'Ivanova', 'Byrne', 'Vega', 'Larsen']
const cities: [string, string][] = [['Berlin', 'DE'], ['Warsaw', 'PL'], ['Lisbon', 'PT'], ['Madrid', 'ES'], ['Lyon', 'FR'], ['Milan', 'IT'], ['Vienna', 'AT'], ['Prague', 'CZ'], ['Dublin', 'IE'], ['Austin', 'US'], ['Toronto', 'CA'], ['Kyiv', 'UA'], ['Oslo', 'NO'], ['Leeds', 'UK']]
const chanWeights: [ChannelId, number][] = [['instagram', 26], ['shopify', 20], ['amazon', 16], ['etsy', 13], ['ebay', 7], ['prom', 7], ['rozetka', 6], ['site', 5]]

export const CUSTOMERS: Customer[] = Array.from({ length: 96 }, (_, i) => {
  const f = pick(first), l = pick(last); const [city, country] = pick(cities)
  return {
    id: 'c' + (i + 1), name: `${f} ${l}`, email: `${f}.${l}`.toLowerCase().normalize('NFD').replace(/[^a-z.]/g, '') + '@mail.example',
    phone: '+' + int(30, 49) + ' ' + int(100, 999) + ' ' + int(100, 999) + ' ' + int(10, 99), city, country,
    channel: weighted(chanWeights), orders: 0, spent: 0, lastOrder: 0,
    tags: rnd() < 0.2 ? ['Wholesale'] : rnd() < 0.25 ? ['Repeat'] : rnd() < 0.1 ? ['VIP'] : [], hue: int(0, 359),
  }
})

const carriers = ['DHL', 'UPS', 'DPD', 'FedEx', 'Nova Poshta', 'InPost']
const notes = ['', '', '', 'Gift wrap, no invoice in the box', 'Call before delivery', 'Leave with the concierge', 'Customer asked for the darker shade']

export const ORDERS: Order[] = Array.from({ length: 250 }, (_, i) => {
  const age = i < 11 ? rnd() * 17 * H : 17 * H + rnd() * 29.3 * D
  const createdAt = NOW - age
  const cust = pick(CUSTOMERS)
  const channel = rnd() < 0.7 ? cust.channel : weighted(chanWeights)
  const n = weighted<number>([[1, 5], [2, 3], [3, 1.5], [4, 0.5]])
  const used = new Set<string>()
  const items: OrderItem[] = Array.from({ length: n }, () => {
    let p = pick(PRODUCTS); while (used.has(p.id)) p = pick(PRODUCTS); used.add(p.id)
    return { productId: p.id, qty: weighted<number>([[1, 6], [2, 2], [3, 1]]), price: p.price }
  })
  const days = age / D
  const status: OrderStatus = days < 0.25 ? weighted([['new', 6], ['confirmed', 2]] as [OrderStatus, number][])
    : days < 1.2 ? weighted([['new', 1], ['confirmed', 3], ['packing', 4], ['shipped', 1]] as [OrderStatus, number][])
    : days < 4 ? weighted([['packing', 1], ['shipped', 6], ['delivered', 2], ['cancelled', 1]] as [OrderStatus, number][])
    : weighted([['delivered', 12], ['returned', 1], ['cancelled', 1], ['shipped', 1]] as [OrderStatus, number][])
  const pay: PayStatus = status === 'returned' ? 'refunded' : status === 'cancelled' ? weighted([['unpaid', 2], ['refunded', 1]] as [PayStatus, number][])
    : status === 'new' ? weighted([['unpaid', 3], ['paid', 3], ['cod', 1]] as [PayStatus, number][]) : weighted([['paid', 8], ['cod', 1.5], ['unpaid', 0.7]] as [PayStatus, number][])
  const shipping = usd(pick([0, 4.9, 6.5, 9, 12]))
  const sub = items.reduce((s, it) => s + it.qty * it.price, 0)
  const discount = rnd() < 0.15 ? usd(Math.round(sub / UAH_RATE * 0.1)) : 0
  const manager = pick(TEAM.slice(0, 3))
  const shippedLike = ['shipped', 'delivered', 'returned'].includes(status)
  const events: OrderEvent[] = [{ at: createdAt, text: `Order received from ${CHANNELS[channel].name}` }]
  if (status !== 'new') events.push({ at: createdAt + 0.4 * H, text: 'Confirmed with the customer', by: manager.name })
  if (pay === 'paid') events.push({ at: createdAt + 0.6 * H, text: 'Payment received' })
  if (shippedLike) events.push({ at: createdAt + 20 * H, text: 'Handed to the carrier', by: 'Leon Fischer' })
  if (status === 'delivered') events.push({ at: createdAt + 70 * H, text: 'Delivered' })
  events.forEach(e => { e.at = Math.min(e.at, NOW) })   // nothing in the history is later than the demo clock
  return {
    id: 'o' + (i + 1), num: 0, createdAt, customerId: cust.id, channel, status, pay, items, shipping, discount, total: kop(sub + shipping - discount),
    carrier: pick(carriers), tracking: shippedLike ? String(int(1e9, 9e9)) + String(int(10, 99)) : '', managerId: manager.id, note: pick(notes), events,
  }
}).sort((a, b) => b.createdAt - a.createdAt)
ORDERS.forEach((o, i) => { o.num = 48210 - i })
// Channels added after the generator was written: some finished orders are moved to them here, so the seed stays as it was.
const NEW_MIX = Object.entries({ telegram: 9, olx: 8, horoshop: 8, viber: 7, tiktok: 5, epicentr: 5, facebook: 4, kasta: 4, whatsapp: 3, allo: 3 }).flatMap(([c, n]) => Array<ChannelId>(n).fill(c as ChannelId))
ORDERS.filter((_, i) => i >= 10 && i % 4 === 2).slice(0, NEW_MIX.length).forEach((o, k) => { o.channel = NEW_MIX[(k * 11) % NEW_MIX.length]; o.events[0].text = `Order received from ${CHANNELS[o.channel].name}` })
ORDERS.forEach((o, i) => { if (i >= 10 && i % 6 === 4) o.carrier = 'Ukrposhta' })   // added after the generators, like the channels above
// Ukrainian buyers, added after the generators so the seed is untouched: a few generated orders with Ukrainian carriers become theirs.
;([['Олена Шевченко', 'olena.shevchenko', 'Київ', 'instagram', ['Repeat'], 210], ['Тарас Мельник', 'taras.melnyk', 'Львів', 'telegram', [], 28], ['Ірина Коваль', 'iryna.koval', 'Одеса', 'viber', [], 320],
  ['Андрій Бондаренко', 'andrii.bondarenko', 'Дніпро', 'instagram', ['Wholesale'], 140], ['Марія Ткачук', 'mariia.tkachuk', 'Харків', 'tiktok', [], 265]] as [string, string, string, ChannelId, string[], number][])
  .forEach(([name, mail, city, channel, tags, hue], i) => CUSTOMERS.push({ id: 'ua' + (i + 1), name, email: mail + '@mail.example', phone: `+380 ${[67, 50, 93, 63, 98][i]} ${310 + i * 97} ${20 + i * 13} ${41 + i * 9}`, city, country: 'UA', channel, orders: 0, spent: 0, lastOrder: 0, tags, hue }))
{
  const busy = new Set([CUSTOMERS[0].id, ...Array.from({ length: 10 }, (_, i) => CUSTOMERS[i * 3 + 1].id)])   // buyers whose chats are generated below keep their orders
  const free = ORDERS.filter((o, i) => i >= 12 && (o.carrier === 'Nova Poshta' || o.carrier === 'Ukrposhta') && !busy.has(o.customerId))
  const sent = free.find(o => o.status === 'shipped' && o.tracking)
  ;[...(sent ? [sent] : []), ...free.filter(o => o !== sent)].slice(0, 7).forEach((o, k) => { o.customerId = ['ua3', 'ua1', 'ua1', 'ua5', 'ua4', 'ua5', 'ua1'][k] })
}
// Namesakes got one email from the generator; they are different people, so the later one gets a number.
{ const seen = new Set<string>(); for (const c of CUSTOMERS) { let n = 2, e = c.email; while (seen.has(e)) e = c.email.replace('@', n++ + '@'); seen.add(c.email = e) } }
// The same three people under a second card on another channel, for the duplicates demo: each second card takes one order of the first.
;([['d1', 'c13', 'Hana L.', 'instagram', '0041 628 28 090', ''], ['d2', 'c21', 'L. Marchetti', 'etsy', '', 'Lukas.Marchetti@mail.example'], ['d3', 'ua1', 'Olena Shevchenko', 'telegram', '380673102041', '']] as [string, string, string, ChannelId, string, string][])
  .forEach(([id, of, name, channel, phone, email]) => { const c = CUSTOMERS.find(x => x.id === of)!
    CUSTOMERS.push({ ...c, id, name, channel, phone, email, tags: [], orders: 0, spent: 0, lastOrder: 0 })
    const o = ORDERS.filter(x => x.customerId === of)[1]; if (o) o.customerId = id })
for (const o of ORDERS) {
  const c = CUSTOMERS.find(c => c.id === o.customerId)!
  c.orders++; if (o.status !== 'cancelled' && o.status !== 'returned') c.spent += o.total; c.lastOrder = Math.max(c.lastOrder, o.createdAt)
}

// Seasonal product for the demo journey: Instagram chat -> order -> shipment
PRODUCTS.push({ id: 'p19', name: 'Glass reindeer ornament, hand-blown', sku: 'SE-2026', category: 'Seasonal', price: usd(14), cost: usd(5), stock: 40, reserved: 2, sold30: 164, hue: 350 })
// Products with variants, added after the generators. Their prices and costs are those of the products whose order lines they take over, so no total changes.
{
  const costOf = (id: string) => PRODUCTS.find(p => p.id === id)!.cost
  const shirts = ['Sand', 'Black'].flatMap((c, i) => ['S', 'M', 'L'].map((s, k): Product => ({ id: 'v' + (i * 3 + k + 1), group: 'g1', base: 'Linen shirt', opts: { Colour: c, Size: s }, name: `Linen shirt (${c}, ${s})`, sku: `AC-1300-${i * 3 + k + 1}`, category: 'Accessories',
    price: usd(48), cost: costOf('p11'), stock: [34, 41, 5, 28, 0, 19][i * 3 + k], reserved: 0, sold30: [14, 22, 9, 12, 17, 8][i * 3 + k], hue: i ? 220 : 38, photos: [artOf(i ? 'shirtBlack' : 'shirtSand')!, artOf(i ? 'shirtSand' : 'shirtBlack')!] })))
  const scents = ([['50 ml', 'p13', 22, 46, 21], ['100 ml', 'p15', 34, 25, 13]] as const).map(([v, like, price, stock, sold30], i): Product => ({ id: 'v' + (i + 7), group: 'g2', base: 'Reed diffuser', opts: { Volume: v }, name: `Reed diffuser (${v})`, sku: `HO-1310-${i + 1}`, category: 'Home',
    price: usd(price), cost: costOf(like), stock, reserved: 0, sold30, hue: 25, photos: [artOf(i ? 'diffuser100' : 'diffuser50')!] }))
  PRODUCTS.push(...shirts, ...scents)
  const take = (from: string, to: string[], every: number) => ORDERS.flatMap(o => o.items.filter(i => i.productId === from)).forEach((it, n) => { if (n % every === 0) it.productId = to[(n / every) % to.length] })
  take('p11', ['v2', 'v4', 'v1', 'v6'], 2); take('p13', ['v7'], 2); take('p15', ['v8'], 3)
}
for (const p of PRODUCTS) p.photos ??= [artOf(p.id)].flatMap(x => x ?? [])
// The rest of the card, made without the generator; a few products are left with gaps for the filter "The card lacks".
PRODUCTS.forEach((p, i) => { const code = '482' + String(100200300 + i * 7919)
  if (i % 7 !== 3) p.barcode = code + eanDigit(code)
  if (i % 6 !== 4) { p.weight = p.group === 'g1' ? 210 : ({ Kitchen: 420, Home: 540, Accessories: 90, Stationery: 260, Seasonal: 110 }[p.category] ?? 300) + i * 5; p.size = p.group === 'g1' ? [30, 24, 3] : p.category === 'Home' ? [24, 18, 16] : p.category === 'Kitchen' ? [30, 20, 8] : [22, 16, 4] }
  p.supplier = ({ Kitchen: 'Polissia Craft', Home: 'Hearth Workshop', Stationery: 'Paper Yard' } as Record<string, string>)[p.category] ?? 'Linen House'
  p.desc = ({ 'Linen apron, sand': 'Washed linen, two pockets, adjustable neck strap. Machine wash at 40 °C.', 'Stoneware mug, 350 ml': 'Hand-glazed stoneware. Safe for a dishwasher and a microwave.', 'Oak cutting board': 'Solid oak treated with food-grade oil. Wash by hand and dry at once.', 'Linen shirt': 'Loose cut, washed linen, shell buttons. Does not shrink after washing.', 'Reed diffuser': 'Cedar and bergamot. Eight sticks in the box, lasts up to three months.', 'Glass reindeer ornament, hand-blown': 'Blown by hand, so no two are the same. Packed in a gift box.' } as Record<string, string>)[p.base ?? p.name]
  Object.assign(p, { 'Reed diffuser': { brand: 'Hearth & Loom', country: 'Ukraine', uktzed: '330749', packNote: 'Fragile: wrap in bubble film, keep upright' }, 'Glass reindeer ornament, hand-blown': { brand: 'Hearth & Loom', country: 'Ukraine', uktzed: '950510', packNote: 'Fragile: only in the gift box, with filler on all sides' } }[p.base ?? p.name]) })

/** `prob` is the chance that a deal on this stage ends in money: the forecast is counted from it. */
export interface Stage { id: string; label: string; tone: string; prob: number }
export const STAGES: Stage[] = [
  { id: 'new', label: 'New request', tone: 'blue', prob: .1 },
  { id: 'talk', label: 'In conversation', tone: 'violet', prob: .3 },
  { id: 'offer', label: 'Offer sent', tone: 'amber', prob: .6 },
  { id: 'invoice', label: 'Waiting for payment', tone: 'teal', prob: .85 },
  { id: 'won', label: 'Won', tone: 'green', prob: 1 },
]
const dealTitles = ['Wholesale candles, 120 pcs', 'Corporate gift boxes', 'Custom engraving on boards', 'Café opening order', 'Wedding favours', 'Restock for a boutique', 'Team welcome kits', 'Holiday bundle, 40 sets', 'Aprons with logo', 'Studio mugs, 60 pcs', 'Pop-up shop supply', 'Hotel room sets', 'Planters for an office', 'Subscription box trial', 'Notebook print run', 'Market stall pack', 'Showroom samples', 'Bulk tote order']
const nexts = ['Send price list', 'Call back tomorrow', 'Waiting for logo files', 'Follow up on invoice', 'Confirm delivery date', 'Send samples', 'Reply in direct']
export const DEALS: Deal[] = dealTitles.map((title, i) => ({
  id: 'd' + (i + 1), title, customerId: pick(CUSTOMERS).id, channel: weighted(chanWeights), value: usd(int(18, 420) * 10),
  stage: STAGES[weighted<number>([[0, 4], [1, 4], [2, 3], [3, 2], [4, 2]])].id, managerId: pick(TEAM.slice(0, 3)).id, createdAt: NOW - rnd() * 14 * D, next: pick(nexts),
}))

// [text, author, English translation when the text is in another language]
type Line = [string, 'them' | 'us', string?]
const scripts: { lang: Lang; lines: Line[] }[] = [
  { lang: 'en', lines: [['Hi! Is the wool throw still available in moss?', 'them'], ['Hello! Yes, we have 7 left. Would you like me to reserve one?', 'us'], ['Yes please, one. Do you ship to Portugal?', 'them']] },
  { lang: 'de', lines: [['Mein Paket wird als zugestellt angezeigt, aber ich kann es nicht finden', 'them', 'My parcel is shown as delivered but I can’t find it'], ['Das tut mir leid — ich prüfe das sofort beim Zusteller.', 'us', 'Sorry about that — I’m checking with the carrier right now.'], ['Danke, es ist ein Geschenk, deshalb ist es etwas dringend', 'them', 'Thank you, it’s a gift so it’s a bit urgent']] },
  { lang: 'en', lines: [['Can I change the delivery address?', 'them'], ['Of course. What’s the new address?', 'us'], ['Rua das Flores 18, 2nd floor, Lisbon', 'them'], ['Updated. You’ll get a new confirmation by email.', 'us']] },
  { lang: 'en', lines: [['Do you offer wholesale prices?', 'them'], ['We do, from 20 pieces. I’ll send the price list.', 'us']] },
  { lang: 'fr', lines: [['Bonjour, la planche à découper en chêne est-elle encore disponible ?', 'them', 'Hello, is the oak cutting board still available?']] },
  { lang: 'en', lines: [['Thanks, everything arrived, it looks great!', 'them'], ['So glad to hear it. Enjoy!', 'us']] },
  { lang: 'en', lines: [['How long does delivery to Austin take?', 'them'], ['Usually 5–7 working days with tracking.', 'us'], ['Great, I’ll take 2 of the stoneware mug then', 'them']] },
  { lang: 'en', lines: [['I’d like to return the mug, it’s smaller than I expected', 'them']] },
  { lang: 'en', lines: [['Is the calendar printed on recycled paper?', 'them'], ['Yes, 100% recycled, 200 gsm.', 'us']] },
  { lang: 'es', lines: [['¿Tienen la vela de soja en un tamaño más grande?', 'them', 'Do you have the soy candle in a bigger size?']] },
]
// owner, stage and reminder of each demo chat: fixed by index, no rnd(), so the generators around do not shift
const chatSeed: Pick<Chat, 'managerId' | 'stage' | 'followUpAt'>[] = [
  { managerId: 'm2', stage: 'talk' }, { managerId: 'm5', stage: 'none' }, { managerId: 'm5', stage: 'none' }, { managerId: 'm3', stage: 'offer', followUpAt: NOW - 2 * H }, { stage: 'new' },
  { managerId: 'm2', stage: 'none' }, { managerId: 'm1', stage: 'talk' }, { stage: 'none' }, { managerId: 'm3', stage: 'talk', followUpAt: NOW - 5 * H }, { stage: 'new' },
]
export const CHATS: Chat[] = scripts.map((s, i) => {
  const cust = CUSTOMERS[i * 3 + 1]
  const start = NOW - (i * 1.7 + 0.2) * H - (i > 5 ? D : 0)
  const messages: Message[] = s.lines.map(([text, from, tr], j) => ({ id: `c${i}m${j}`, from, text, tr, at: start + j * 4 * 60e3 }))
  const lastThem = s.lines[s.lines.length - 1][1] === 'them'
  const ord = ORDERS.find(o => o.customerId === cust.id)
  return { id: 'ch' + (i + 1), customerId: cust.id, channel: pick(['instagram', 'instagram', 'etsy', 'shopify', 'ebay', 'site'] as ChannelId[]), unread: lastThem ? (i < 4 ? int(1, 3) : 1) : 0, messages, orderId: ord?.id, lang: s.lang, ...chatSeed[i] }
})

// Same idea as with orders: a few generated chats are moved to the newer channels.
;([['ch1', 'olx'], ['ch3', 'viber'], ['ch4', 'telegram'], ['ch5', 'whatsapp'], ['ch6', 'tiktok'], ['ch9', 'facebook']] as [string, ChannelId][]).forEach(([id, ch]) => { CHATS.find(c => c.id === id)!.channel = ch })
CHATS.unshift({ id: 'ch0', customerId: CUSTOMERS[0].id, channel: 'instagram', unread: 1, lang: 'en', managerId: 'm1', stage: 'talk', messages: [
  { id: 'c0a', from: 'them', at: NOW - 9 * 60e3, text: 'Hi! Do you still have the glass reindeer ornament? Will it arrive before New Year?' },
  { id: 'c0b', from: 'us', at: NOW - 6 * 60e3, text: 'Hi! Yes, 38 in stock. With InPost it arrives by 27 Dec, well before New Year.' },
  { id: 'c0c', from: 'them', at: NOW - 2 * 60e3, text: 'Great, I’ll take 2. Deliver to InPost locker WAW123M, Warsaw' },
] })
// Ukrainian chats: the English line next to each message is what the rules read (order draft, reply suggestion).
{
  const M = 60e3, ua = (id: string, cust: string, channel: ChannelId, more: Partial<Chat>, lines: [string, 'them' | 'us', number, string?][]): Chat =>
    ({ id, customerId: cust, channel, unread: lines[lines.length - 1][1] === 'them' ? 1 : 0, lang: 'uk', stage: 'new', ...more, messages: lines.map(([text, from, ago, tr], j) => ({ id: id + 'm' + j, from, text, tr, at: NOW - ago * M })) })
  CHATS.push(
    ua('ua1', 'ua1', 'instagram', { managerId: 'm1', stage: 'talk' }, [
      ['Добрий день! Вовняний плед моховий ще є?', 'them', 14, 'Hello! Is the wool throw in moss still available?'],
      ['Добрий день, Олено! Так, є в наявності. Новою поштою буде у вас за три дні.', 'us', 11, 'Hello, Olena! Yes, it is in stock. With Nova Poshta it arrives in three days.'],
      ['Чудово, беру один. Доставка: Нова пошта, відділення 12, Київ', 'them', 5, 'Great, I’ll take one. Deliver to Nova Poshta branch 12, Kyiv'],
    ]),
    ua('ua2', 'ua2', 'telegram', {}, [['Вітаю! Керамічне горнятко 350 мл є в наявності?', 'them', 26, 'Hello! Is the stoneware mug 350 ml in stock?']]),
    ua('ua3', 'ua3', 'viber', { managerId: 'm5', stage: 'none', orderId: ORDERS.find(o => o.customerId === 'ua3')?.id }, [['Доброго дня. Де моя посилка? Замовляла ще минулого тижня', 'them', 190, 'Good afternoon. Where is my parcel? I placed it last week']]),
    ua('ua4', 'ua4', 'instagram', { managerId: 'm3', stage: 'offer', followUpAt: NOW - 3 * H }, [
      ['Доброго дня! Чи є у вас оптові ціни на свічки?', 'them', 1620, 'Good afternoon! Do you have wholesale prices for candles?'],
      ['Доброго дня, Андрію! Так, від 20 штук знижка 15%. Надіслати прайс?', 'us', 1600, 'Good afternoon, Andrii! Yes, 15% off from 20 pieces. Shall I send the price list?'],
    ]),
  )
}

const expCats: [string, number, number][] = [['Carrier fees', 120, 480], ['Packaging', 60, 260], ['Ads', 150, 700], ['Marketplace fees', 90, 380], ['Supplier payment', 600, 2400], ['Subscriptions', 20, 90]]
export const TXNS: Txn[] = [
  ...ORDERS.filter(o => o.pay === 'paid').map((o, i) => ({ id: 't' + i, at: Math.min(o.createdAt + 0.6 * H, NOW), kind: 'income' as const, category: 'Order payment', amount: o.total, method: pick(['Card', 'Card', 'PayPal', 'Bank transfer', 'Marketplace payout']), ref: '#' + o.num })),
  ...Array.from({ length: 30 }, (_, i) => { const [category, a, b] = pick(expCats); return { id: 'e' + i, at: NOW - rnd() * 30 * D, kind: 'expense' as const, category, amount: usd(int(a, b)), method: pick(['Card', 'Bank transfer']), ref: pick(['Invoice', 'Receipt', 'Auto-charge']) } }),
].sort((a, b) => b.at - a.at)
/** What a buyer can pick on the pay page. Demo: nothing is charged. */
export const PAY_METHODS = ['Card', 'Apple Pay', 'Google Pay', 'monobank', 'Privat24', 'PayPal'] as const
/** How money comes when a manager writes it down. */
export const HAND_METHODS = ['Card', 'Cash', 'Bank transfer', 'monobank', 'Privat24', 'PayPal']
export const PAY_SERVICES = [['Stripe', 'Card payments and payouts'], ['PayPal', 'Payments from buyers'], ['monobank', 'Cards and pay by link'], ['PrivatBank', 'Privat24 and cards'], ['LiqPay', 'Cards, Apple Pay and Google Pay'], ['WayForPay', 'Cards and invoices'], ['NovaPay', 'Cash on delivery at Nova Poshta']] as const
// Ukrainian payment services take over part of the generated card payments, so the seed is untouched
TXNS.forEach((t, i) => { if (t.kind === 'income' && t.method === 'Card' && i % 2) t.method = ['monobank', 'Privat24', 'LiqPay', 'WayForPay', 'Apple Pay'][(i >> 1) % 5] })

// --- helpers
export { money }
export const byId = <T extends { id: string }>(list: T[], id: string) => list.find(x => x.id === id)!
export const customer = (id: string) => byId(CUSTOMERS, id)
/** City and country without a stray comma: imported buyers may have neither. */
export const place = (c: Customer) => [c.city, c.country].filter(Boolean).join(', ')
/** Products taken out of the catalogue: no list shows them, old orders, transfers and counts still find them by id. */
export const GONE: Product[] = []
export const product = (id: string) => GONE.find(p => p.id === id) ?? byId(PRODUCTS, id)
export const member = (id: string) => byId(TEAM, id)
export const initials = (name: string) => name.split(' ').map(w => w[0]).slice(0, 2).join('')
export function ago(t: number) {
  const d = NOW - t
  if (d < 60e3) return t_('now')
  if (d < H) return t_('{0} min ago', Math.round(d / 60e3))
  if (d < D) return t_('{0} h ago', Math.round(d / H))
  if (d < 2 * D) return t_('Yesterday')
  return new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })
}
export const agoText = (t: number) => { const a = ago(t); return /^\d+ \p{Lu}/u.test(a) ? (getLocale() === 'en' ? 'on ' : '') + a : a.toLowerCase() }
export const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })   // 24-hour clock in both languages
export const dayLabel = (t: number) => new Date(t).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short' })
export const DAY = D

// ---------------------------------------------------------------------------
// Killer features. The "smart" parts below are simple rules over demo data;
// in production they are replaced by real models and channel APIs.

// Demo fee rates. Replace with the seller's real marketplace and payment fees.
export const FEES: Record<ChannelId, { pct: number; fixed: number; ads: number }> = {
  instagram: { pct: 0.029, fixed: usd(0.3), ads: 0.11 },
  amazon: { pct: 0.15, fixed: usd(0.99), ads: 0.06 },
  etsy: { pct: 0.095, fixed: usd(0.45), ads: 0.03 },
  ebay: { pct: 0.13, fixed: usd(0.3), ads: 0.02 },
  shopify: { pct: 0.029, fixed: usd(0.3), ads: 0.08 },
  prom: { pct: 0.08, fixed: 0, ads: 0.02 },
  rozetka: { pct: 0.12, fixed: 0, ads: 0 },
  site: { pct: 0.029, fixed: usd(0.3), ads: 0.05 },
  // demo figures, not the real price lists of these services
  facebook: { pct: 0.029, fixed: usd(0.3), ads: 0.09 },
  telegram: { pct: 0.015, fixed: 0, ads: 0.02 },
  viber: { pct: 0.015, fixed: 0, ads: 0.01 },
  whatsapp: { pct: 0.015, fixed: 0, ads: 0.01 },
  tiktok: { pct: 0.029, fixed: usd(0.3), ads: 0.12 },
  olx: { pct: 0.02, fixed: 0, ads: 0.03 },
  epicentr: { pct: 0.15, fixed: 0, ads: 0 },
  kasta: { pct: 0.2, fixed: 0, ads: 0 },
  allo: { pct: 0.12, fixed: 0, ads: 0 },
  horoshop: { pct: 0.02, fixed: 0, ads: 0.06 },
}
export interface Profit { revenue: number; goods: number; fee: number; delivery: number; /** the way back of a returned parcel */ back: number; ads: number; discount: number; profit: number; margin: number }
/** What the carrier charges the seller for a parcel. */
export const deliveryCost = (o: Pick<Order, 'items'>) => usd(4.6 + 0.9 * (o.items.reduce((s, i) => s + i.qty, 0) - 1))
/** What is left from an order after goods, channel fee, delivery and ads. An order that was cancelled or came back unpaid brought only its prepayment; a cancelled one spent no goods, and no delivery unless it had left. */
export function orderProfit(o: Order): Profit {
  const f = FEES[o.channel]
  const off = o.status === 'cancelled', unpaid = (off || o.status === 'returned') && (o.pay === 'unpaid' || o.pay === 'cod'), revenue = unpaid ? o.prepaid ?? 0 : o.total
  const goods = off && !o.left ? 0 : o.items.reduce((s, i) => s + i.qty * (i.cost ?? product(i.productId).cost), 0)
    - (o.received?.lines ?? []).reduce((s, l) => s + l.qty * (o.items.find(i => i.productId === l.productId)?.cost ?? product(l.productId).cost), 0)   // units that came back are not spent
  const fee = revenue * f.pct + (revenue ? f.fixed : 0)
  const delivery = off && !o.tracking && !o.left ? 0 : deliveryCost(o), back = o.received?.back ?? 0
  const ads = o.total * f.ads
  const profit = revenue - goods - fee - delivery - back - ads - (o.pay === 'refunded' ? o.total : o.refunded ?? 0)   // money given back is gone, the costs stay
  return { revenue, goods, fee, delivery, back, ads, discount: o.discount, profit, margin: revenue ? profit / revenue : 0 }
}

const PLACES = ['Portugal', 'Spain', 'Germany', 'France', 'Italy', 'Poland', ...cities.map(c => c[0])]
const NUMWORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 }
/** Products named in the text. Of a product with variants only those whose attributes are named too, or all of them when that does not leave any. */
const matchProducts = (text: string) => { const t = text.toLowerCase(), hit = PRODUCTS.filter(p => inUse(p) && t.includes((p.base ?? p.name).split(',')[0].toLowerCase()))
  // a size is one capital letter, so short values are looked up as written
  const said = (v: string) => new RegExp(`(^|[^\\w’'])${v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\w])`, v.length < 4 ? '' : 'i').test(text)
  const full = hit.filter(p => p.opts && Object.values(p.opts).every(said))
  return hit.filter(p => !p.group || full.includes(p) || !full.some(x => x.group === p.group)) }
export interface Draft { items: OrderItem[]; place?: string; address?: string; carrier: string }
/** Reads the buyer's messages and proposes an order: products, quantity, destination. */
/** `asked`: a manager pressed “Create order”, so one named product is enough, without “I’ll take it” and also after our reply. */
/** `priceOf` gives the price to charge now (a promo price while a promotion is on); without it the list price is used. */
export function draftFromChat(chat: Chat, priceOf: (p: Product) => number = p => p.price, asked = false): Draft | null {
  const theirs = chat.messages.filter(m => m.from === 'them').map(m => m.tr ?? m.text)
  const all = theirs.join(' \n ')
  if (/return|arrived|refund|delivered/i.test(all)) return null
  const last = chat.messages[chat.messages.length - 1]
  if (last.from !== 'them' && (!asked || chat.saleOrderId)) return null
  const found = matchProducts(chat.messages.map(m => m.tr ?? m.text).join(' '))
  if (!found.length || found.some((p, i) => p.group && found.findIndex(x => x.group === p.group) !== i)) return null   // which variant is not clear: nothing is guessed
  const wants = /(yes please|i’ll take|i'll take|placing the order|i want|reserve|order)/i.test(all)
  if (!wants && !(asked && found.length === 1)) return null
  const q = all.match(/(\d+)\s*(?:x|pcs|pieces|of)\b/i) ?? all.match(/take (\d+)/i) ?? all.match(/\b(one|two|three|four|five)\b/i)
  const qty = q ? (NUMWORDS[q[1].toLowerCase()] ?? Number(q[1])) : 1
  const place = PLACES.find(pl => all.includes(pl))
  const address = all.match(/deliver(?:y)? to ([^.!?\n]+)/i)?.[1].trim()
  const carrier = Object.keys(CARRIERS).find(c => (address ?? '').includes(c)) ?? 'DPD'
  const own = chat.lang === 'uk' ? chat.messages.filter(m => m.from === 'them').map(m => m.text).join(' \n ').match(/доставка:\s*([^.!?\n]+)/i)?.[1].trim() : undefined   // the address as the buyer wrote it
  return { items: found.slice(0, 2).map(p => ({ productId: p.id, qty, price: priceOf(p) })), place, address: own ?? address, carrier }
}

type ReplyKind = 'tracking' | 'preparing' | 'stock' | 'generic'
const REPLIES: Record<ReplyKind, Record<Lang, (a: string, b: string, c: string) => string>> = {
  tracking: {
    en: (n, c, t) => `Your order #${n} is with ${c}. Tracking number: ${t}. I’m checking the delivery details with them now.`,
    de: (n, c, t) => `Ihre Bestellung #${n} ist bei ${c}. Sendungsnummer: ${t}. Ich kläre die Zustelldetails gerade mit dem Zusteller.`,
    es: (n, c, t) => `Su pedido #${n} está con ${c}. Número de seguimiento: ${t}. Estoy revisando los detalles de la entrega con ellos.`,
    fr: (n, c, t) => `Votre commande #${n} est chez ${c}. Numéro de suivi : ${t}. Je vérifie les détails de livraison avec eux.`,
    pt: (n, c, t) => `O seu pedido #${n} está com a ${c}. Número de rastreio: ${t}. Estou a verificar os detalhes da entrega com eles.`,
    uk: (n, c, t) => `Ваше замовлення #${n} у перевізника ${c}. Номер накладної: ${t}. Зараз уточнюю в них деталі доставки.`,
  },
  preparing: {
    en: n => `Your order #${n} is being prepared and will ship soon. I’ll send the tracking number as soon as it leaves.`,
    de: n => `Ihre Bestellung #${n} wird gerade vorbereitet und bald versendet. Die Sendungsnummer schicke ich Ihnen sofort nach dem Versand.`,
    es: n => `Su pedido #${n} se está preparando y saldrá pronto. Le enviaré el número de seguimiento en cuanto salga.`,
    fr: n => `Votre commande #${n} est en préparation et partira bientôt. Je vous envoie le numéro de suivi dès son départ.`,
    pt: n => `O seu pedido #${n} está a ser preparado e será enviado em breve. Envio o número de rastreio assim que sair.`,
    uk: n => `Ваше замовлення #${n} готуємо, скоро відправимо. Номер накладної надішлю, щойно посилка поїде.`,
  },
  stock: {
    en: (name, k) => `Yes, ${name} is in stock, ${k} left. Shall I reserve one for you?`,
    de: (name, k) => `Ja, ${name} ist vorrätig, noch ${k} Stück. Soll ich eines für Sie reservieren?`,
    es: (name, k) => `Sí, ${name} está disponible, quedan ${k}. ¿Le reservo uno?`,
    fr: (name, k) => `Oui, ${name} est en stock, il en reste ${k}. Souhaitez-vous que j’en réserve un ?`,
    pt: (name, k) => `Sim, ${name} está disponível, restam ${k}. Quer que reserve um?`,
    uk: (name, k) => `Так, «${t_(name)}» є в наявності, залишилось ${k} шт. Відкласти для вас?`,
  },
  generic: {
    en: () => 'Thanks for your message! I’m checking and will reply in a few minutes.',
    de: () => 'Danke für Ihre Nachricht! Ich prüfe das und melde mich in wenigen Minuten.',
    es: () => '¡Gracias por su mensaje! Lo reviso y le respondo en unos minutos.',
    fr: () => 'Merci pour votre message ! Je vérifie et je vous réponds dans quelques minutes.',
    pt: () => 'Obrigado pela sua mensagem! Vou verificar e respondo em poucos minutos.',
    uk: () => 'Дякую за повідомлення! Перевіряю й відповім за кілька хвилин.',
  },
}
export interface Suggestion { text: string; english: string; why: string }
/** Proposes a reply in the buyer's language, filled in from their order and the stock. */
export function suggestReply(chat: Chat, orders: Order[]): Suggestion | null {
  const last = chat.messages[chat.messages.length - 1]
  if (last.from !== 'them') return null
  const text = (last.tr ?? last.text).toLowerCase()
  const order = orders.find(o => o.customerId === chat.customerId && o.status !== 'cancelled')
  const make = (kind: ReplyKind, why: string, a = '', b = '', c = ''): Suggestion => ({ text: forBuyer(() => REPLIES[kind][chat.lang](a, b, c), chat.lang), english: REPLIES[kind].en(a, b, c), why })
  if (order && /(parcel|package|delivered|where|urgent|tracking|shipped|gift)/.test(text))
    return order.tracking ? make('tracking', `Uses order #${order.num}: carrier and tracking number`, String(order.num), order.carrier, order.tracking)
      : make('preparing', `Uses order #${order.num}: not shipped yet`, String(order.num))
  const p = matchProducts(text)[0]
  if (p && /(available|in stock|have|possible|size|\?)/.test(text)) return make('stock', `Uses live stock: ${p.name}`, p.name, String(Math.max(p.stock - p.reserved, 0)))
  return make('generic', 'No order or product found in the message')
}

// Unified stock: which channels a product is listed on and how many each one may sell.
const AUTO: ChannelId[] = ['amazon', 'etsy', 'ebay', 'shopify', 'prom', 'rozetka', 'site', 'olx', 'epicentr', 'kasta', 'allo', 'horoshop']
export function listedOn(p: Product): ChannelId[] {
  const i = PRODUCTS.indexOf(p)
  return ['instagram', 'shopify', ...(i % 2 === 0 ? ['amazon'] : []), ...(i % 3 !== 0 ? ['etsy'] : []), ...(i % 4 === 0 ? ['ebay'] : []), ...(i % 5 === 0 ? ['prom'] : []), ...(i % 5 === 1 ? ['rozetka'] : []), 'site'] as ChannelId[]
}
/** Channels that sell without a person (marketplaces, storefronts) stop at the safety buffer. Chat sales go on. */
export function allocation(p: Product, buffer: number, channels: ChannelId[] = listedOn(p)) {
  const free = Math.max(p.stock - p.reserved, 0)
  return channels.map(id => { const auto = AUTO.includes(id); const qty = auto ? Math.max(free - buffer, 0) : free; return { id, auto, qty, paused: auto && qty === 0 } })
}
export const daysLeft = (p: Product) => Math.round(Math.max(p.stock - p.reserved, 0) / Math.max(p.sold30 / 30, 0.1))

// Automations in plain words: turns a sentence into a condition and tests it on past orders.
export interface ParsedRule { when: string[]; then: string[]; test: (o: Order) => boolean }
export function parseRule(text: string): ParsedRule | null {
  const t = text.toLowerCase(); const when: string[] = [], then: string[] = []; const tests: ((o: Order) => boolean)[] = []
  const ch = CHANNEL_IDS.filter(id => t.includes(CHANNELS[id].name.toLowerCase()) || (id === 'site' && /website|site|сайт/.test(t)))
  if (ch.length) { when.push('order from ' + ch.map(c => CHANNELS[c].name).join(' or ')); tests.push(o => ch.includes(o.channel)) }
  // Ukrainian wording is read next to the English one; an amount without $ is in the currency of the interface
  const sum = (n: string, sign: string) => sign ? usd(Number(n)) : fromShown(Number(n))
  if (/not paid|unpaid|awaiting payment|isn’t paid|isn't paid|не оплачен|неоплачен|не сплачен|очікує оплати/.test(t)) { when.push('not paid yet'); tests.push(o => o.pay === 'unpaid') }
  else if (/cash on delivery|\bcod\b|післяплат|накладен/.test(t)) { when.push('cash on delivery'); tests.push(o => o.pay === 'cod') }
  else if (/paid|payment (comes|arrives|received)|оплачен|сплачен|оплата надходить/.test(t)) { when.push('paid'); tests.push(o => o.pay === 'paid') }
  const amount = t.match(/(?:over|above|more than|from|понад|більше ніж|більше|від)\s*(\$?)\s*(\d+)(?!\s*(?:шт|товар))/)
  if (amount) { const n = sum(amount[2], amount[1]); when.push('total over ₴' + n); tests.push(o => o.total > n) }
  const under = t.match(/(?:under|below|less than|менше ніж|менше|до)\s*(\$?)\s*(\d+)/)
  if (under) { const n = sum(under[2], under[1]); when.push('total under ₴' + n); tests.push(o => o.total < n) }
  if (/returned|return|повернен|повернут/.test(t)) { when.push('returned'); tests.push(o => o.status === 'returned') }
  if (/delivered|доставлен/.test(t) && !/not delivered|не доставлен/.test(t)) { when.push('delivered'); tests.push(o => o.status === 'delivered') }
  if (/\d+\s*(items|pcs|pieces) or more|more than \d+ (items|pcs|pieces)|\d+\s*(шт\.?|штук|товарів|товари)\s*(і|або|чи) більше/.test(t)) { const n = Number(t.match(/(\d+)\s*(?:items|pcs|pieces|шт|товар)/)![1]); when.push(n + ' pieces or more'); tests.push(o => o.items.reduce((s, i) => s + i.qty, 0) >= n) }
  const st = STATUS_IDS.find(id => new RegExp('(?:move|set|change|mark)[^.,;]*\\b' + STATUSES[id].label.toLowerCase()).test(t)
    || new RegExp('(?:перевести|перемістити|перенести|змінити|позначити|поставити)[^.,;]*' + forBuyer(() => t_(STATUSES[id].label), 'uk').toLowerCase()).test(t))
  if (st) then.push('move to ' + STATUSES[st].label)
  if (/message|write|text|send|ask|thank|remind|напис|надісл|нагада|подяку|запита|повідом[а-яіїє]* (?:покупц|клієнт)/.test(t)) then.push('message the customer')
  if (/notify|tell|alert|warehouse|owner|manager|сповіст|склад|власник|менеджер|команд/.test(t)) then.push('notify the team')
  if (/tag|label|vip|мітк/.test(t)) then.push('add a tag')
  if (/assign|признач/.test(t)) then.push('assign a manager')
  if (!tests.length) return null
  if (!then.length) then.push('notify the team')
  return { when, then, test: o => tests.every(f => f(o)) }
}

// Delivery: demo carrier prices and transit times. Replace with live carrier rates.
export const CARRIERS: Record<string, { days: number; price: number }> = {
  InPost: { days: 2, price: usd(4.6) }, DPD: { days: 3, price: usd(6.2) }, 'Nova Poshta': { days: 3, price: usd(5.4) }, Ukrposhta: { days: 5, price: usd(3.4) }, Meest: { days: 4, price: usd(3.9) }, DHL: { days: 2, price: usd(9.4) }, UPS: { days: 2, price: usd(9.9) }, FedEx: { days: 2, price: usd(11.5) },
}
export const etaOf = (carrier: string, from = NOW) => from + (CARRIERS[carrier]?.days ?? 3) * DAY
export const NEW_YEAR = new Date('2026-12-31T23:59:00').getTime()
export const beforeNewYear = (carrier: string) => etaOf(carrier) < NEW_YEAR
export const parcelWeight = (o: Order) => Math.round(o.items.reduce((s, i) => s + i.qty * (product(i.productId).weight ?? 280) / 1000, 0.15) * 10) / 10
export const SHIPPED_TEXT: Record<Lang, (n: string, c: string, t: string, d: string) => string> = {
  en: (n, c, t, d) => `Your order #${n} is on its way with ${c}. Tracking number: ${t}. Expected delivery: ${d}.`,
  de: (n, c, t, d) => `Ihre Bestellung #${n} ist mit ${c} unterwegs. Sendungsnummer: ${t}. Voraussichtliche Zustellung: ${d}.`,
  es: (n, c, t, d) => `Su pedido #${n} va en camino con ${c}. Número de seguimiento: ${t}. Entrega prevista: ${d}.`,
  fr: (n, c, t, d) => `Votre commande #${n} est en route avec ${c}. Numéro de suivi : ${t}. Livraison prévue : ${d}.`,
  pt: (n, c, t, d) => `O seu pedido #${n} está a caminho com a ${c}. Número de rastreio: ${t}. Entrega prevista: ${d}.`,
  uk: (n, c, t, d) => `Ваше замовлення #${n} уже в дорозі, перевізник ${c}. Номер накладної: ${t}. Очікувана доставка: ${d.replace(/\.$/, '')}.`,
}

CHATS.find(c => c.id === 'ch9')!.notes = [{ id: 'n1', at: NOW - 6 * H, by: 'm3', after: 2, text: 'Buys calendars for her studio every December. Offer the set of 10 if she writes back.' }]

/** Ready answers of the shop. {name} becomes the buyer's first name. They go out as written, without translation. */
export const TEMPLATE_GROUPS = ['Hello', 'Stock and price', 'Payment', 'Delivery', 'Returns', 'Doubts', 'Follow-up', 'After the sale', 'Sorry']
const tpl = (group: string, ...texts: string[]): Template[] => texts.map((text, i) => ({ id: 't' + group.slice(0, 3).toLowerCase() + i, text, group }))
export const TEMPLATES: Template[] = [
  ...tpl('Hello',
    'Hi {name}! Thanks for writing. Let me check and I’ll get back to you in a few minutes.',
    'Hi {name}, good to see you again! What can I help you with today?',
    'Hi {name}! We are closed right now. I’ll answer first thing in the morning, from 9:00.',
    'Hi {name}! Could you send a photo or a link to the item you mean? I’ll find it right away.'),
  ...tpl('Stock and price',
    'Yes, {product} is in stock and ready to ship today.',
    '{product} is sold out right now. I can write to you the day it is back. Shall I?',
    'The price is the same in every shop of ours, so you can order here in the chat. I only need a name, a phone and an address.',
    'From 5 pieces there is a 10% discount, from 20 pieces we agree a wholesale price. How many do you need?',
    'I can hold {product} for you until tomorrow evening. After that it goes back on sale.'),
  ...tpl('Payment',
    'You can pay by card, PayPal or bank transfer. I’ll send the payment link as soon as the order is created.',
    'Order {order} comes to {total}. Shall I send the pay link here?',
    'A reminder: order {order} for {total} is still waiting for payment. I’ll hold it until tomorrow. Do you need the link again?',
    'Payment received, thank you! Order {order} goes to packing.',
    'Cash on delivery is possible in some countries. Tell me yours and I’ll check.'),
  ...tpl('Delivery',
    'We ship within 1 working day. Delivery in the EU takes 3–5 days, tracking number included.',
    'Order {order} is on its way. Tracking number: {tracking}.',
    'Delivery is free from $80. Below that it is $4.90 to a parcel locker and $6.50 to the door.',
    'Could you send the full address: street, house, postcode, city and a phone for the courier?',
    'Yes, we can deliver before the holidays if you order by tomorrow 14:00.',
    'I checked with the carrier: the parcel is at the sorting centre and should move again within a day. I’ll keep an eye on it.'),
  ...tpl('Returns',
    'Returns are free within 14 days if the item is unused. Tell me the order number and I’ll send a return label.',
    'I’m sorry it did not fit. Would you like a refund or an exchange for another item?',
    'Could you send a photo of the damage and of the box? I’ll sort it out today.',
    'The refund for order {order} is sent. Banks usually show it within 3–5 working days.'),
  ...tpl('Doubts',
    'I understand, it is not a small sum. It is made by hand in small batches and lasts for years. Shall I show a similar one at a lower price?',
    'Of course, take your time. Shall I hold it for you until tomorrow, so it does not sell out?',
    'Here is what buyers say about {product}: most write about the quality and the packaging. I can send a couple of real photos.',
    'If it helps: you can return it within 14 days at no cost, so there is no risk in trying.'),
  ...tpl('Follow-up',
    'Hi {name}! You were looking at {product}. It is still here, a few left. Shall I put one aside?',
    'Hi {name}, just checking in. Do you have any questions left about the order?',
    'Hi {name}! {product} is back in stock, as promised. Shall I create the order?'),
  ...tpl('After the sale',
    'Hi {name}! Has order {order} arrived safely? I’d love to hear how you like it.',
    'Thank you for the order, {name}! If you have a minute, a short review would help our small shop a lot.',
    'A thank-you from us: 10% off your next order with the code THANKS10, valid for 30 days.'),
  ...tpl('Sorry',
    'I’m sorry for the delay, {name}. Order {order} ships tomorrow, and delivery is on us.',
    'You are right, that is our mistake, and I’m sorry. I’m sending the right item today at no cost, no need to return the first one.',
    'Sorry for the slow answer, {name}. I’m here now. Let me sort this out.'),
]
/** Fills what is known: the first name, the buyer's latest order, the product they asked about. An unknown field stays as {field} for the manager to fill in. */
export function fillTemplate(text: string, c: Chat, orders: Order[] = ORDERS) {
  const o = orders.filter(x => x.customerId === c.customerId).sort((a, b) => b.createdAt - a.createdAt)[0]
  const pid = o?.items[0]?.productId ?? draftFromChat(c)?.items[0]?.productId
  const known: Record<string, string | undefined> = { name: customer(c.customerId).name.split(' ')[0], order: o && '#' + o.num, total: o && forBuyer(() => money(o.total, 2), c.lang), tracking: o?.tracking || undefined, product: pid && forBuyer(() => t_(product(pid).name), c.lang) }
  return text.replace(/\{(\w+)\}/g, (m, k: string) => known[k] ?? m)
}

// ---------------------------------------------------------------------------
// A Direct manager's day: who owns a chat, who waits longest, where the sale stands, when to write again.
export const MANAGERS = TEAM.filter(m => m.role !== 'Warehouse')
/** Minutes a buyer may wait before the chat is marked late. */
export const SLA_MIN = 15
export const LOST_REASONS: Record<string, string> = { price: 'too expensive', stock: 'out of stock', delivery: 'delivery does not suit', silent: 'went silent', other: 'other reason' }
export const stageOf = (c: Chat): { label: string; tone: string } => STAGES.find(s => s.id === c.stage)
  ?? (c.stage === 'lost' ? { label: 'Lost' + (c.lostReason ? `: ${LOST_REASONS[c.lostReason]}` : ''), tone: 'red' } : { label: 'Not a sale', tone: 'gray' })
const lastOf = (c: Chat) => c.messages[c.messages.length - 1]
/** When the buyer started waiting: their first message we have not answered. Null when the last word is ours. */
export function waitingSince(c: Chat): number | null {
  let since: number | null = null
  for (let i = c.messages.length - 1; i >= 0 && c.messages[i].from === 'them'; i--) since = c.messages[i].at
  return since
}
export const span = (ms: number) => { const m = Math.max(Math.round(ms / 60e3), 0); return m < 60 ? t_('{0} min', m) : m < 48 * 60 ? t_('{0} h', Math.round(m / 60)) : t_('{0} d', Math.round(m / 1440)) }
export const isLate = (c: Chat) => { const s = waitingSince(c); return s !== null && NOW - s > SLA_MIN * 60e3 }
/** Buyers who wait longest come first, then the chats where the last word is ours, newest first. */
// An earlier chat of the first buyer on another channel, so the chat's side panel has a history to show. Answered and not a sale: it adds no deal and nobody waits in it.
CHATS.push({ id: 'ch0old', customerId: CUSTOMERS[0].id, channel: 'telegram', unread: 0, lang: 'en', managerId: 'm1', stage: 'none', messages: [
  { id: 'c0oa', from: 'them', at: NOW - 16 * DAY, text: 'Hello! Do you ship to parcel lockers in Warsaw?' },
  { id: 'c0ob', from: 'us', at: NOW - 16 * DAY + 4 * 60e3, text: 'Hello! Yes, InPost lockers, 2 to 3 days.' },
] })
export const chatQueue = (chats: Chat[]) => [...chats].sort((a, b) => {
  const x = waitingSince(a), y = waitingSince(b)
  return x !== null && y !== null ? x - y : x !== null ? -1 : y !== null ? 1 : lastOf(b).at - lastOf(a).at
})
/** A reminder to write again counts only while the buyer is silent: their reply cancels it. */
export const followUpSet = (c: Chat) => c.followUpAt !== undefined && lastOf(c).from === 'us'
export const followUpDue = (c: Chat) => followUpSet(c) && c.followUpAt! <= NOW
const morning = (days: number) => { const d = new Date(NOW); d.setDate(d.getDate() + days); return d.setHours(10, 0, 0, 0) }
export const FOLLOW_UPS: [string, number][] = [['In an hour', NOW + H], ['Tomorrow, 10:00', morning(1)], ['In 3 days, 10:00', morning(3)]]
/** Meta lets a business answer for 24 hours after the buyer's last message. Re-check the rule before a real integration. */
/** Meta channels let a business answer freely only for 24 hours after the buyer's last message. */
export const igWindowEnd = (c: Chat) => { const t = [...c.messages].reverse().find(m => m.from === 'them'); return ['instagram', 'facebook', 'whatsapp'].includes(c.channel) && t ? t.at + D : null }
const NUDGE: Record<Lang, (name: string) => string> = {
  en: n => `Hi ${n}! Just checking in. Can I help with anything else before you decide?`,
  de: n => `Hallo ${n}! Ich wollte kurz nachfragen: Kann ich Ihnen bei der Entscheidung noch helfen?`,
  es: n => `¡Hola ${n}! Solo quería saber si puedo ayudarle con algo más antes de decidirse.`,
  fr: n => `Bonjour ${n} ! Je reviens vers vous : puis-je encore vous aider dans votre choix ?`,
  pt: n => `Olá ${n}! Só queria saber se posso ajudar em mais alguma coisa antes de decidir.`,
  uk: n => `Добрий день, ${n}! Хотіла уточнити: можу ще чимось допомогти з вибором?`,
}
export function followUpReply(c: Chat): Suggestion {
  const n = customer(c.customerId).name.split(' ')[0]
  return { text: NUDGE[c.lang](n), english: NUDGE.en(n), why: `Reminder to write again, set for ${dayLabel(c.followUpAt!)}, ${clock(c.followUpAt!)}` }
}
/** A sales chat as a pipeline card. Lost and not-a-sale chats stay out of the pipeline. */
export function chatDeal(c: Chat, orders: Order[], priceOf?: (p: Product) => number): Deal | null {
  if (!STAGES.some(s => s.id === c.stage)) return null
  const order = orders.find(o => o.id === c.saleOrderId), draft = order ? null : draftFromChat(c, priceOf)
  const first = c.messages.find(m => m.from === 'them') ?? c.messages[0], ask = getLocale() === c.lang ? first.text : first.tr ?? first.text
  return {
    id: c.id, chatId: c.id, customerId: c.customerId, channel: c.channel, stage: c.stage, managerId: c.managerId ?? '', createdAt: c.messages[0].at,
    title: order ? `Order #${order.num}` : draft ? draft.items.map(i => `${product(i.productId).name} × ${i.qty}`).join(', ') : ask.length > 44 ? ask.slice(0, 42) + '…' : ask,
    value: order?.total ?? draft?.items.reduce((sum, i) => sum + i.qty * i.price, 0) ?? 0,
    next: followUpDue(c) ? 'Write again today' : followUpSet(c) ? `Write again ${dayLabel(c.followUpAt!)}` : waitingSince(c) !== null ? 'Reply in the chat' : 'Waiting for the buyer',
  }
}

/** What the shop knows about a buyer from their orders: used on the customer card. */
export function customerSummary(id: string, orders: Order[]) {
  const all = orders.filter(o => o.customerId === id), good = all.filter(o => o.status !== 'cancelled' && o.status !== 'returned')
  const qty = new Map<string, number>()
  good.forEach(o => o.items.forEach(i => qty.set(i.productId, (qty.get(i.productId) ?? 0) + i.qty)))
  const fav = [...qty.entries()].sort((a, b) => b[1] - a[1])[0]
  return {
    last: all.length ? Math.max(...all.map(o => o.createdAt)) : null,
    favourite: fav ? { product: product(fav[0]), qty: fav[1] } : null,
    returned: all.filter(o => o.status === 'returned').length, cancelled: all.filter(o => o.status === 'cancelled').length,
    profit: good.reduce((s, o) => s + orderProfit(o).profit, 0),
    addresses: [...new Set(all.flatMap(o => o.delivery?.address ?? []))],
  }
}

// ---------------------------------------------------------------------------
// Manager figures: speed of the first reply, share of sales chats that became an order, why buyers leave.
/** One finished or running chat, reduced to what the figures need. */
export interface ChatRecord { managerId: string; at: number; replyMin?: number; late: boolean; sale: boolean; revenue?: number; lost?: string; source?: string }
/** Where buyers who write come from. A manager picks it in the chat; nothing is read from an ad account. */
export const LEAD_SOURCES: Record<string, string> = { ad: 'Ad', post: 'Post or reel', story: 'Story', blogger: 'Blogger', friend: 'Recommendation', again: 'Bought before', search: 'Search or website', market: 'Marketplace' }
/** A chat from a marketplace or from an own store names its source by itself. */
export const sourceOf = (c: Chat): string => c.source ?? { market: 'market', store: 'search', social: '' }[kindOf(c.channel)]
for (const [id, source] of Object.entries({ ch0: 'ad', ch4: 'friend', ch5: 'post', ch7: 'story', ch9: 'again', ua1: 'ad', ua2: 'post', ua4: 'blogger' })) CHATS.find(c => c.id === id)!.source = source
// Demo history of the last 30 days. Its own generator, so the seeded data above does not shift.
const pastRnd = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648 })()
const PROFILE: [id: string, chats: number, replyMin: number, sales: number, win: number][] = [['m1', 22, 8, .8, .36], ['m2', 64, 4, .85, .33], ['m3', 58, 9, .85, .27], ['m5', 41, 6, .15, .2]]
const LOST_WEIGHTS: [string, number][] = [['price', 8], ['silent', 6], ['delivery', 3], ['stock', 2], ['other', 1]]
export const PAST_CHATS: ChatRecord[] = PROFILE.flatMap(([managerId, n, reply, sales, win]) => Array.from({ length: n }, (): ChatRecord => {
  const r = pastRnd(), slow = pastRnd() < .08, replyMin = Math.max(1, Math.round(reply * (.3 + 2 * r * r) + (slow ? 20 + pastRnd() * 90 : 0)))
  const sale = pastRnd() < sales, end = pastRnd()
  let w = pastRnd() * 20
  return { managerId, at: NOW - (.5 + pastRnd() * 29.5) * D, replyMin, late: replyMin > SLA_MIN, sale,
    revenue: sale && end < win ? usd(Math.round(20 + pastRnd() * 200)) : undefined,
    lost: sale && end >= win && end < win + .4 ? LOST_WEIGHTS.find(p => (w -= p[1]) <= 0)![0] : undefined }
}))
// Sources of the past chats: a second pass, so the figures above stay as they were. Ads bring many, recommendations and earlier buyers order more often.
const SRC_WON: [string, number][] = [['ad', 5], ['again', 6], ['friend', 5], ['post', 4], ['story', 3], ['search', 3], ['blogger', 2], ['market', 2], ['', 1]], SRC_REST: [string, number][] = [['ad', 9], ['post', 5], ['story', 4], ['blogger', 4], ['search', 3], ['market', 2], ['friend', 1], ['again', 1], ['', 2]]
for (const r of PAST_CHATS) { const l = r.revenue !== undefined ? SRC_WON : SRC_REST; let w = pastRnd() * l.reduce((s, x) => s + x[1], 0); r.source = l.find(p => (w -= p[1]) <= 0)![0] }
/** A live chat as a record. Unowned chats belong to nobody's figures, but they still came from somewhere (`owned` false). */
export function chatRecord(c: Chat, orders: Order[], owned = true): ChatRecord | null {
  if (owned && !c.managerId) return null
  const i = c.messages.findIndex(m => m.from === 'them'); if (i < 0) return null
  const asked = c.messages[i].at, reply = c.messages.slice(i).find(m => m.from === 'us')
  const replyMin = reply ? Math.round((reply.at - asked) / 60e3) : undefined
  const order = orders.find(o => o.id === c.saleOrderId && o.status !== 'cancelled')
  return { managerId: c.managerId ?? '', source: sourceOf(c), at: asked, replyMin, late: (replyMin ?? (NOW - asked) / 60e3) > SLA_MIN, sale: c.stage !== 'none', revenue: order?.total, lost: c.stage === 'lost' ? c.lostReason ?? 'other' : undefined }
}
export const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2) }
export interface ManagerStat { m: Member; chats: number; replyMin: number | null; late: number; sales: number; orders: number; revenue: number }
/** Figures per manager and the reasons of lost chats over the last `days`. Not-a-sale chats count for speed, not for sales. */
export function chatStats(chats: Chat[], orders: Order[], days: number, past: ChatRecord[] = PAST_CHATS) {
  const recs = [...past, ...chats.flatMap(c => chatRecord(c, orders) ?? [])].filter(r => NOW - r.at < days * D)
  const rows: ManagerStat[] = MANAGERS.map(m => { const l = recs.filter(r => r.managerId === m.id), won = l.filter(r => r.revenue !== undefined)
    return { m, chats: l.length, replyMin: median(l.flatMap(r => r.replyMin ?? [])), late: l.filter(r => r.late).length, sales: l.filter(r => r.sale).length, orders: won.length, revenue: won.reduce((s, r) => s + r.revenue!, 0) } })
    .filter(r => r.chats).sort((a, b) => b.revenue - a.revenue)
  const lostAll = recs.filter(r => r.lost)
  const lost = Object.entries(LOST_REASONS).map(([id, label]) => ({ id, label, n: lostAll.filter(r => r.lost === id).length })).filter(x => x.n).sort((a, b) => b.n - a.n)
  return { rows, lost, lostTotal: lostAll.length, sales: recs.filter(r => r.sale).length }
}

export interface SourceStat { id: string; label: string; chats: number; orders: number; lost: number; revenue: number; /** paid for ads in the period */ spent: number }
/** Sources one can pay for: a recommendation and a returning buyer cost no ads. */
export const AD_SOURCES = Object.keys(LEAD_SOURCES).filter(k => k !== 'friend' && k !== 'again')
// the generated ad expenses get a source, newest first
TXNS.filter(x => x.category === 'Ads').forEach((x, i) => { x.source = ['story', 'ad', 'blogger'][i % 3] })
/** Sales chats by where the buyer came from, chats nobody owns yet included, next to what was spent on ads there. */
export function sourceStats(chats: Chat[], orders: Order[], days: number, past: ChatRecord[] = PAST_CHATS, txns: Txn[] = []): SourceStat[] {
  const ads = ledger(txns, { kind: 'expense', category: 'Ads', days }).rows
  const leads = [...past, ...chats.flatMap(c => chatRecord(c, orders, false) ?? [])].filter(r => r.sale && NOW - r.at < days * D)
  return Object.entries({ ...LEAD_SOURCES, '': 'Not set' }).map(([id, label]) => { const l = leads.filter(r => (r.source ?? '') === id), won = l.filter(r => r.revenue !== undefined)
    return { id, label, chats: l.length, orders: won.length, lost: l.filter(r => r.lost).length, revenue: won.reduce((s, r) => s + r.revenue!, 0), spent: ads.filter(x => (x.source ?? '') === id).reduce((s, x) => s + x.amount, 0) } }).filter(r => r.chats || r.spent).sort((a, b) => b.chats - a.chats)
}

// --- Money and documents: pay link, invoice number, refunds. Demo only: no payment provider is called.

/** The shop on documents. The legal details are made up and no bank has that account; Settings, Business details changes them (src/seller.ts). */
export const SELLER = { name: 'Hearth & Loom', kind: 'fop' as 'fop' | 'company', legal: 'ФОП Зразок Олександр Іванович', taxId: '1234567899', iban: 'UA490000000000026001234567890', bank: 'Демо-банк', address: 'м. Київ, вул. Зразкова, 1', email: 'hello@hearthandloom.example', /** pays VAT */ vat: false, /** nobody has typed the real details yet */ demo: true }
export const payUrl = (o: Order) => `pay.mirta.example/${o.num}`
export const invoiceNo = (o: Order) => `INV-${o.num}`
export const PAY_LINK_TEXT: Record<Lang, (n: number, total: string, url: string) => string> = {
  en: (n, t, u) => `Here is the link to pay for order #${n}, ${t}: ${u}`,
  de: (n, t, u) => `Hier ist der Link zur Zahlung der Bestellung #${n}, ${t}: ${u}`,
  es: (n, t, u) => `Aquí tiene el enlace para pagar el pedido #${n}, ${t}: ${u}`,
  fr: (n, t, u) => `Voici le lien pour payer la commande #${n}, ${t} : ${u}`,
  pt: (n, t, u) => `Aqui está o link para pagar o pedido #${n}, ${t}: ${u}`,
  uk: (n, t, u) => `Ось посилання для оплати замовлення #${n}, ${t}: ${u}`,
}
export const PAID_TEXT: Record<Lang, (n: number) => string> = {
  en: n => `Thank you! We received the payment for order #${n} and are getting it ready.`,
  de: n => `Vielen Dank! Die Zahlung für Bestellung #${n} ist eingegangen, wir bereiten sie vor.`,
  es: n => `¡Gracias! Hemos recibido el pago del pedido #${n} y ya lo estamos preparando.`,
  fr: n => `Merci ! Nous avons reçu le paiement de la commande #${n} et nous la préparons.`,
  pt: n => `Obrigado! Recebemos o pagamento do pedido #${n} e já o estamos a preparar.`,
  uk: n => `Дякуємо! Оплату замовлення #${n} отримали, уже готуємо його до відправлення.`,
}
/** The link asks for a part: how much now, how much later. `cod`: the rest is paid on delivery. */
export const PART_LINK_TEXT: Record<Lang, (n: number, part: string, left: string, url: string, cod: boolean) => string> = {
  en: (n, p, l, u, cod) => `Here is the link for the prepayment for order #${n}, ${p}: ${u} The rest, ${l}, is paid ${cod ? 'on delivery' : 'later'}.`,
  de: (n, p, l, u, cod) => `Hier ist der Link für die Anzahlung zur Bestellung #${n}, ${p}: ${u} Den Rest, ${l}, zahlen Sie ${cod ? 'bei der Lieferung' : 'später'}.`,
  es: (n, p, l, u, cod) => `Aquí tiene el enlace para el anticipo del pedido #${n}, ${p}: ${u} El resto, ${l}, se paga ${cod ? 'en la entrega' : 'más tarde'}.`,
  fr: (n, p, l, u, cod) => `Voici le lien pour l’acompte de la commande #${n}, ${p} : ${u} Le reste, ${l}, se règle ${cod ? 'à la livraison' : 'plus tard'}.`,
  pt: (n, p, l, u, cod) => `Aqui está o link para o sinal do pedido #${n}, ${p}: ${u} O restante, ${l}, é pago ${cod ? 'na entrega' : 'mais tarde'}.`,
  uk: (n, p, l, u, cod) => `Ось посилання для передоплати замовлення #${n}, ${p}: ${u} Решту, ${l}, сплатите ${cod ? 'при отриманні' : 'пізніше'}.`,
}
export const PART_PAID_TEXT: Record<Lang, (n: number, part: string, left: string) => string> = {
  en: (n, p, l) => `Thank you! We received the prepayment of ${p} for order #${n}. ${l} is left to pay.`,
  de: (n, p, l) => `Vielen Dank! Die Anzahlung von ${p} für Bestellung #${n} ist eingegangen. Offen sind noch ${l}.`,
  es: (n, p, l) => `¡Gracias! Hemos recibido el anticipo de ${p} del pedido #${n}. Quedan ${l} por pagar.`,
  fr: (n, p, l) => `Merci ! Nous avons reçu l’acompte de ${p} pour la commande #${n}. Il reste ${l} à payer.`,
  pt: (n, p, l) => `Obrigado! Recebemos o sinal de ${p} do pedido #${n}. Falta pagar ${l}.`,
  uk: (n, p, l) => `Дякуємо! Передоплату ${p} за замовлення #${n} отримали. Лишилося сплатити ${l}.`,
}
export const INVOICE_TEXT: Record<Lang, (n: number, url: string) => string> = {
  en: (n, u) => `Here is the invoice for order #${n}: ${u}`,
  de: (n, u) => `Hier ist die Rechnung zur Bestellung #${n}: ${u}`,
  es: (n, u) => `Aquí tiene la factura del pedido #${n}: ${u}`,
  fr: (n, u) => `Voici la facture de la commande #${n} : ${u}`,
  pt: (n, u) => `Aqui está a fatura do pedido #${n}: ${u}`,
  uk: (n, u) => `Ось рахунок до замовлення #${n}: ${u}`,
}
export type PayLinkState = 'none' | 'sent' | 'opened' | 'paid'
export const payLinkState = (o: Order): PayLinkState => !o.payLink ? 'none' : o.payLink.paidAt ? 'paid' : o.payLink.openedAt ? 'opened' : 'sent'
/** A link can be sent while the order waits for money and is not cancelled. */
export const canSendPayLink = (o: Order) => o.pay === 'unpaid' && o.status !== 'cancelled'
/** A paid new order is confirmed without a click. */
export const paidPatch = (o: Order): Partial<Order> => ({ pay: 'paid', prepaid: undefined, status: o.status === 'new' ? 'confirmed' : o.status })

export const REFUND_TEXT: Record<Lang, (n: number, sum: string) => string> = {
  en: (n, sum) => `We have refunded ${sum} for order #${n}. The money usually arrives within a few days.`,
  de: (n, sum) => `Wir haben ${sum} für Bestellung #${n} erstattet. Das Geld kommt in der Regel innerhalb weniger Tage an.`,
  es: (n, sum) => `Hemos reembolsado ${sum} del pedido #${n}. El dinero suele llegar en unos días.`,
  fr: (n, sum) => `Nous avons remboursé ${sum} pour la commande #${n}. L’argent arrive généralement sous quelques jours.`,
  pt: (n, sum) => `Reembolsámos ${sum} da encomenda #${n}. O dinheiro costuma chegar em poucos dias.`,
  uk: (n, sum) => `Ми повернули ${sum} за замовлення #${n}. Гроші зазвичай надходять протягом кількох днів.`,
}
export const REFUND_REASONS = ['Item returned', 'Arrived damaged', 'Wrong item sent', 'Order cancelled', 'Goodwill']
// Payments and refunds are added up in whole kopiykas.
const cents = (n: number) => Math.round(n * 100), back = (c: number) => c / 100
/** What can still be given back: only money that was paid, minus earlier refunds. */
export const refundLeft = (o: Order) => o.pay === 'paid' ? back(cents(o.total) - cents(o.refunded ?? 0)) : payKey(o) === 'part' ? o.prepaid! : 0
/** What the buyer still has to pay. */
export const dueOf = (o: Pick<Order, 'pay' | 'prepaid' | 'total'>) => o.pay === 'paid' || o.pay === 'refunded' ? 0 : back(cents(o.total) - cents(o.prepaid ?? 0))
/** The change a prepayment makes, or null when it is not above zero and below what is due (all of it is a full payment). A second one adds up. */
export const prepayPatch = (o: Order, amount: number): Partial<Order> | null => { const a = cents(amount); return a > 0 && a < cents(dueOf(o)) ? { prepaid: back(cents(o.prepaid ?? 0) + a) } : null }
export const isFull = (o: Order, amount: number) => cents(amount) > 0 && cents(amount) === cents(dueOf(o))
/** A part can be asked by a link when the whole sum can, and once for cash on delivery until the parcel leaves. */
export const canAskPart = (o: Order) => canSendPayLink(o) || (o.pay === 'cod' && !o.prepaid && ['new', 'confirmed', 'packing'].includes(o.status))
/** The part a link would ask for; undefined: all that is due; null: the amount does not fit. Cash on delivery takes only a part. */
export const askFor = (o: Order, amount?: number): number | undefined | null =>
  amount === undefined || isFull(o, amount) ? (canSendPayLink(o) ? undefined : null) : canAskPart(o) && prepayPatch(o, amount) ? back(cents(amount)) : null
/** What the link asks for now. When the order got cheaper than the asked part, it is all that is due. */
export const linkSum = (o: Order) => { const a = o.payLink?.ask; return a !== undefined && prepayPatch(o, a) ? a : dueOf(o) }
/** The change a refund makes, or null when the amount is not positive or is more than what is left. */
export function refundPatch(o: Order, amount: number): Partial<Order> | null {
  const left = cents(refundLeft(o)), a = cents(amount)
  if (!(a > 0) || a > left) return null
  if (o.pay !== 'paid') return { prepaid: a === left ? undefined : back(left - a) }   // a prepayment given back: the order waits for the whole sum again
  return { refunded: back(cents(o.refunded ?? 0) + a), pay: a === left ? 'refunded' : 'paid' }
}

// ---------------------------------------------------------------------------
// Products on several shops: one status per product and channel. Demo only: nothing is sent to a marketplace.

/** What the seller or the marketplace decided. 'out' and a pause by the oversell guard are worked out from stock. */
export type ListingState = 'draft' | 'review' | 'active' | 'paused' | 'rejected' | 'archived'
export type ListingStatus = ListingState | 'none' | 'out'
export interface Listing { state: ListingState; reason?: string; price?: number }
/** A removed product that is back in the catalogue: what was on sale waits until somebody puts it on sale again. */
export const offSale = <T extends Partial<Record<ChannelId, Listing>>>(row: T): T => Object.fromEntries(Object.entries(row).map(([ch, l]) => [ch, l && (l.state === 'active' || l.state === 'review') ? { ...l, state: 'paused' } : l])) as T
export type Listings = Record<string, Partial<Record<ChannelId, Listing>>>
export const LISTING: Record<ListingStatus, { label: string; tone: string; hint: string }> = {
  none: { label: 'Not listed', tone: 'gray', hint: 'The product is not on this channel.' },
  draft: { label: 'Draft', tone: 'gray', hint: 'Saved here, buyers do not see it yet.' },
  review: { label: 'In review', tone: 'blue', hint: 'The marketplace is checking the listing.' },
  active: { label: 'Active', tone: 'green', hint: 'On sale.' },
  paused: { label: 'Paused', tone: 'amber', hint: 'Taken off sale for now.' },
  out: { label: 'Out of stock', tone: 'red', hint: 'Nothing left to sell. Comes back on sale when stock arrives.' },
  rejected: { label: 'Rejected', tone: 'red', hint: 'The marketplace did not accept the listing.' },
  archived: { label: 'Archived', tone: 'gray', hint: 'Removed from this channel for good.' },
}
/** Marketplaces check a listing before it goes live; own channels publish at once. */
export const MODERATED: ChannelId[] = ['amazon', 'etsy', 'ebay', 'prom', 'rozetka', 'olx', 'epicentr', 'kasta', 'allo']
export const LISTINGS: Listings = Object.fromEntries(PRODUCTS.map(p => [p.id, Object.fromEntries(listedOn(p).map(c => [c, { state: 'active' }]))]))
LISTINGS.p2.amazon = { state: 'review' }
LISTINGS.p5.etsy = { state: 'rejected', reason: 'The main photo has text on it' }
LISTINGS.p7.ebay = { state: 'draft' }
LISTINGS.p9.shopify = { state: 'paused' }
LISTINGS.p12.site = { state: 'archived' }
LISTINGS.p12.etsy = { state: 'active', price: usd(79) }

const freeOf = (p: Product) => Math.max(p.stock - p.reserved, 0)
/** The status to show: stock overrides an active listing (sold out, or held back by the oversell guard on automatic channels). */
export function listingStatus(p: Product, ch: ChannelId, all: Listings, buffer = 3): ListingStatus {
  const l = all[p.id]?.[ch]
  if (!l) return 'none'
  if (l.state !== 'active') return l.state
  if (p.status) return 'paused'
  return freeOf(p) <= 0 ? 'out' : AUTO.includes(ch) && freeOf(p) <= buffer ? 'paused' : 'active'
}
/** Channels where the product is meant to sell, whatever the stock says. */
export const sellingOn = (p: Product, all: Listings) => p.status ? [] : CHANNEL_IDS.filter(c => all[p.id]?.[c]?.state === 'active')
export function listingSummary(p: Product, all: Listings, buffer = 3) {
  const st = CHANNEL_IDS.map(c => listingStatus(p, c, all, buffer)).filter(s => s !== 'none' && s !== 'archived')
  return { listed: st.length, active: st.filter(s => s === 'active').length, attention: st.filter(s => s === 'draft' || s === 'rejected' || s === 'out' || s === 'paused').length }
}
/** What a product lacks before it can be published anywhere. */
export const productGaps = (p: Product) => [!p.name.trim() && 'name', !(p.price > 0) && 'price', !p.category.trim() && 'category', p.noPhoto && 'photo', p.status && 'the status “On sale”'].filter(Boolean) as string[]
/** Publishing: null while something is missing; marketplaces go to review first. */
export const publishListing = (p: Product, ch: ChannelId, old?: Listing): Listing | null => productGaps(p).length ? null : { price: old?.price, state: MODERATED.includes(ch) ? 'review' : 'active' }

// Adding products: by hand, from a pasted list, or from a channel that already has them.
export interface ProductInput extends CardMore { name: string; sku: string; category: string; price: number; cost: number; stock: number; noPhoto?: boolean; photos?: string[]; group?: string; base?: string; opts?: Record<string, string>; desc?: string; barcode?: string; weight?: number; size?: number[]; supplier?: string }
/** The part of a card that a shop, a carrier or a supplier needs. */
export const cardInfo = (x: Pick<Product, 'desc' | 'barcode' | 'weight' | 'size' | 'supplier' | keyof CardMore>) => ({
  status: x.status, oldPrice: x.oldPrice, minPrice: x.minPrice, minStock: x.minStock, buyCur: x.buyCur, uktzed: x.uktzed?.trim() || undefined, vat: x.vat, unit: x.unit, brand: x.brand?.trim() || undefined, country: x.country?.trim() || undefined, packNote: x.packNote?.trim() || undefined,
  desc: x.desc?.trim() || undefined, barcode: x.barcode?.trim() || undefined, weight: x.weight, size: x.size, supplier: x.supplier?.trim() || undefined })
/** The last digit of a factory code (EAN and UPC) is counted from the others; codes of other lengths are the shop's own. */
export function eanDigit(code: string) { return String((10 - [...code].reverse().reduce((n, d, i) => n + Number(d) * (i % 2 ? 1 : 3), 0) % 10) % 10) }
export const barcodeOk = (c: string) => /^\d{3,24}$/.test(c) && (!/^(\d{8}|\d{12,14})$/.test(c) || eanDigit(c.slice(0, -1)) === c.slice(-1))
const skuNum = (sku: string) => Number(sku.match(/(\d+)\s*$/)?.[1] ?? 0)
/** Category letters plus the next free number. */
export const suggestSku = (category: string, taken: string[]) => `${(category.replace(/[^a-z]/gi, '').slice(0, 2) || 'PR').toUpperCase()}-${Math.max(1000, ...taken.map(skuNum)) + 1}`
export function productErrors(x: ProductInput, taken: string[], codes: string[] = []): string[] {
  const e: string[] = []
  if (!x.name.trim()) e.push('no name')
  if (!x.sku.trim()) e.push('no SKU')
  else if (taken.some(t => t.toLowerCase() === x.sku.trim().toLowerCase())) e.push(`SKU ${x.sku.trim()} is already used`)
  if (!(x.price > 0)) e.push('price must be above 0')
  if (!(x.cost >= 0)) e.push('cost is not a number')
  if (!Number.isInteger(x.stock) || x.stock < 0) e.push('stock must be a whole number from 0')
  const code = x.barcode?.trim()
  if (code) { if (!barcodeOk(code)) e.push(`barcode ${code} has a mistake`); else if (codes.includes(code)) e.push(`barcode ${code} is already used`) }
  if (x.weight !== undefined && !(x.weight > 0)) e.push('weight must be above 0')
  if (x.size && (x.size.length !== 3 || x.size.some(n => !(n > 0)))) e.push('dimensions are three numbers above 0')
  if (x.oldPrice !== undefined && !(x.oldPrice > 0)) e.push('old price must be above 0')
  if (x.minPrice !== undefined && !(x.minPrice > 0)) e.push('minimum price must be above 0')
  else if (x.minPrice !== undefined && x.price < x.minPrice - .001) e.push('price is below the minimum one')
  if (x.minStock !== undefined && (!Number.isInteger(x.minStock) || x.minStock < 0)) e.push('minimum stock must be a whole number from 0')
  if (x.uktzed && !/^\d{4,10}$/.test(x.uktzed.trim())) e.push('UKTZED code is 4 to 10 digits')
  return e
}
export const makeProduct = (x: ProductInput, n: number): Product => ({ id: 'n' + n, name: x.name.trim(), sku: x.sku.trim(), category: x.category.trim(), price: x.price, cost: x.cost, stock: x.stock, reserved: 0, sold30: 0,
  hue: [...x.name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7), noPhoto: x.noPhoto, photos: x.photos, group: x.group, base: x.base?.trim(), opts: x.opts, ...cardInfo(x) })
/** Demo: products that sit in a connected shop and are not in the CRM yet (the first one already is). */
export const CHANNEL_CATALOG: Partial<Record<ChannelId, ProductInput[]>> = {
  shopify: [
    { name: 'Linen apron, sand', sku: 'KI-1040', category: 'Kitchen', price: usd(38), cost: usd(17), stock: 60 },
    { name: 'Linen napkins, set of 4', sku: 'KI-2101', category: 'Kitchen', price: usd(26), cost: usd(11), stock: 48 },
    { name: 'Olive wood spoon', sku: 'KI-2102', category: 'Kitchen', price: usd(12), cost: usd(4), stock: 120 },
    { name: 'Wool cushion cover, oat', sku: 'HO-2103', category: 'Home', price: usd(44), cost: usd(19), stock: 22 },
  ],
  etsy: [
    { name: 'Hand-poured candle, fig', sku: 'HO-2201', category: 'Home', price: usd(24), cost: usd(9), stock: 35 },
    { name: 'Ceramic spoon rest', sku: 'KI-2202', category: 'Kitchen', price: usd(15), cost: usd(6), stock: 40 },
  ],
}

// Labels for buyers: a ready set with colours; any other text works as a label too.
export const TAG_PRESETS: { name: string; tone: string }[] = [
  { name: 'VIP', tone: 'violet' }, { name: 'Wholesale', tone: 'blue' }, { name: 'Repeat', tone: 'green' }, { name: 'New', tone: 'teal' },
  { name: 'Reseller', tone: 'blue' }, { name: 'Blogger', tone: 'violet' }, { name: 'Gift buyer', tone: 'teal' }, { name: 'Discount hunter', tone: 'amber' },
  { name: 'Slow payer', tone: 'amber' }, { name: 'Often returns', tone: 'red' }, { name: 'Problem', tone: 'red' }, { name: 'Do not message', tone: 'gray' },
]

// --- Connections: what each service asks for before it can be linked. Demo: nothing is sent anywhere.
// `via` is a sign-in on the service's side, `fields` are keys the seller copies from the service's cabinet. Re-check each against the service's current docs before a real integration.
export interface Connect { via?: string; fields?: string[]; need: string; gives: string }
const key = (need: string, gives: string, ...fields: string[]): Connect => ({ fields, need, gives })
const LABELS = 'Labels, tracking numbers and delivery statuses', PAYS = 'Pay links and payment statuses in the order', SHOP = 'Orders, stock and prices', TALK = 'Chats in the shared inbox'
export const CONNECT: Record<string, Connect> = {
  instagram: { via: 'Meta', need: 'A professional Instagram account linked to a Facebook Page', gives: 'Direct messages and comments in the shared inbox' },
  facebook: { via: 'Meta', need: 'A Facebook Page you manage', gives: 'Messenger chats in the shared inbox' },
  whatsapp: { via: 'Meta', need: 'A WhatsApp Business Platform account and a number that is not used in the WhatsApp app', gives: 'Chats in the shared inbox; after 24 hours only approved templates can be sent' },
  telegram: key('A bot created in @BotFather', 'Chats with the bot in the shared inbox', 'Bot token'),
  viber: key('A Viber bot from the Viber admin panel', TALK, 'Bot token'),
  tiktok: { via: 'TikTok', need: 'A TikTok business account', gives: 'Messages and leads in the shared inbox' },
  amazon: { via: 'Amazon', need: 'A Seller Central account', gives: SHOP }, etsy: { via: 'Etsy', need: 'An Etsy shop', gives: SHOP }, ebay: { via: 'eBay', need: 'An eBay seller account', gives: SHOP },
  shopify: { via: 'Shopify', fields: ['Store address'], need: 'Owner or staff access to the Shopify store', gives: SHOP },
  prom: key('An API token from the Prom cabinet', SHOP, 'API token'), rozetka: key('API access from the Rozetka seller cabinet', SHOP, 'API login', 'API key'),
  olx: { via: 'OLX', need: 'An OLX business account', gives: 'Orders and listings' },
  epicentr: key('API access from the seller cabinet', SHOP, 'API key'), kasta: key('API access from the seller cabinet', SHOP, 'API key'), allo: key('API access from the seller cabinet', SHOP, 'API key'),
  horoshop: key('API access switched on in the Horoshop admin panel', SHOP, 'Store address', 'API login', 'API password'),
  site: key('Access to the code of your website or its form builder', 'Orders and requests from your website forms', 'Website address'),
  'Nova Poshta': key('An API key from the Nova Poshta business cabinet', LABELS, 'API key'), Ukrposhta: key('API tokens from your Ukrposhta contract', LABELS, 'Bearer token', 'Counterparty token'),
  Meest: key('API access from your Meest contract', LABELS, 'API login', 'API password'),
  InPost: key('A business account with API access', LABELS, 'Account number', 'API key'), DPD: key('A business account with API access', LABELS, 'Account number', 'API key'), DHL: key('A business account with API access', LABELS, 'Account number', 'API key'),
  UPS: key('A business account with API access', LABELS, 'Account number', 'API key'), FedEx: key('A business account with API access', LABELS, 'Account number', 'API key'),
  Stripe: { via: 'Stripe', need: 'A Stripe account', gives: PAYS }, PayPal: { via: 'PayPal', need: 'A PayPal business account', gives: PAYS },
  monobank: key('Online acquiring from monobank', PAYS, 'Acquiring token'), PrivatBank: key('Online acquiring from PrivatBank', PAYS, 'Merchant ID', 'Merchant password'),
  LiqPay: key('A LiqPay merchant account', PAYS, 'Public key', 'Private key'), WayForPay: key('A WayForPay merchant account', PAYS, 'Merchant account', 'Secret key'),
  NovaPay: key('A NovaPay contract for cash on delivery', 'Cash on delivery payouts matched to orders', 'Merchant ID', 'API key'),
}

// --- Ready-made automations: [group, when, then, on at start]. Demo: the switches run nothing.
export const AUTOMATIONS: [string, string, string, boolean][] = [
  ['Orders', 'When an order is paid', 'move it to Confirmed and notify the warehouse', true],
  ['Orders', 'When an order comes from a marketplace', 'reserve the stock and confirm it', true],
  ['Orders', 'When a new order waits 2 hours', 'remind its manager', false],
  ['Orders', 'When an order is cancelled', 'return the goods to stock', true],
  ['Orders', 'When an order is created from a chat', 'send the buyer a confirmation with the total', true],
  ['Payments', 'When a pay link is not paid in 24 hours', 'remind the buyer in the chat', true],
  ['Payments', 'When a payment arrives by the pay link', 'mark the order paid and send the receipt', true],
  ['Payments', 'When a cash on delivery parcel is collected', 'mark the order paid', false],
  ['Payments', 'When a refund is made', 'message the buyer with the amount', false],
  ['Delivery', 'When a parcel ships', 'send the tracking link to the customer', true],
  ['Delivery', 'When a parcel arrives at the branch', 'tell the buyer where to collect it', true],
  ['Delivery', 'When a parcel waits at the branch for 3 days', 'remind the buyer', true],
  ['Delivery', 'When a parcel is not collected in 5 days', 'warn the manager about a return', false],
  ['Delivery', 'When an order is delivered', 'ask for a review after 3 days', false],
  ['Chats', 'When a chat waits 15 minutes', 'assign it to whoever is online', false],
  ['Chats', 'When a buyer writes outside working hours', 'answer with the working hours', true],
  ['Chats', 'When a new buyer writes for the first time', 'send a greeting', false],
  ['Chats', 'When a buyer is silent for a day after an offer', 'remind the manager to write again', true],
  ['Chats', 'When the 24-hour reply window is closing', 'warn the chat owner', false],
  ['Stock', 'When stock falls below 8', 'create a restock task for the owner', true],
  ['Stock', 'When a product runs out', 'pause its listings on marketplaces', true],
  ['Stock', 'When a product is back in stock', 'message the buyers who asked for it', false],
  ['Customers', 'When a buyer places a third order', 'add the Repeat tag', true],
  ['Customers', 'When a buyer has not ordered for 60 days', 'add them to the win-back list', false],
  ['Customers', 'When a buyer returns an order', 'add a note to the buyer card', false],
]

// ---------------------------------------------------------------------------
// Second wave: restock forecast, buyer risk, packing by scanning. Rules over the same demo data.

export type RestockLevel = 'out' | 'now' | 'soon' | 'ok'
export interface Restock { /** ordered from the supplier, not here yet */ coming: number; free: number; perDay: number; days: number; order: number; cost: number; level: RestockLevel }
/** How long the free stock lasts at the pace of the last 30 days, and how much to order so it covers the supplier's lead time plus `cover` days. Goods on the way (`coming`) count as if they were here, but `free` and `days` tell what there is now. */
export function restock(p: Product, lead = 14, cover = 30, coming = 0): Restock {
  const free = Math.max(p.stock - p.reserved, 0), perDay = p.sold30 / 30
  const days = perDay > 0 ? Math.floor(free / perDay) : Infinity
  const have = p.stock - p.reserved + coming, lasts = Math.floor(have / perDay)
  const low = p.minStock !== undefined && have < p.minStock   // the limit set on the card counts also for what sells slowly
  const level: RestockLevel = !inUse(p) ? 'ok' : (perDay > 0 || low) && have <= 0 ? 'out' : low || perDay > 0 && lasts <= lead ? 'now' : perDay > 0 && lasts <= lead + 7 ? 'soon' : 'ok'
  const order = level === 'ok' ? 0 : Math.max(Math.ceil(perDay * (lead + cover) - have), low ? p.minStock! - have : 0, 0)   // units sold beyond the stock are ordered too
  return { coming, free, perDay, days, order, cost: order * p.cost, level }
}
export const restockList = (products: Product[], lead = 14, cover = 30, coming: Record<string, number> = {}) =>
  products.map(p => ({ p, r: restock(p, lead, cover, coming[p.id]) })).filter(x => x.r.level !== 'ok').sort((a, b) => a.r.days - b.r.days || b.r.cost - a.r.cost)

export type RiskLevel = 'ok' | 'watch' | 'high'
/** Orders the buyer cancelled or sent back, against all their orders. Two or more and at least 30% is high; one of few is worth a call first. */
export function buyerRisk(id: string, orders: Order[]): { level: RiskLevel; bad: number; all: number } {
  const mine = orders.filter(o => o.customerId === id), bad = mine.filter(o => o.status === 'returned' || o.status === 'cancelled').length
  const share = mine.length ? bad / mine.length : 0
  return { level: bad >= 2 && share >= .3 ? 'high' : bad >= 1 && share >= .3 ? 'watch' : 'ok', bad, all: mine.length }
}
export const RISK: Record<Exclude<RiskLevel, 'ok'>, { label: string; tone: string; advice: string }> = {
  high: { label: 'High risk', tone: 'red', advice: 'Ask for prepayment before you ship.' },
  watch: { label: 'Check first', tone: 'amber', advice: 'Confirm the order by phone or in the chat before you ship.' },
}

/** One scan while packing: the code is a product's SKU; a line is done when its count reaches the ordered quantity. */
export function scanPack(items: OrderItem[], counts: number[], code: string): { counts: number[]; error?: 'unknown' | 'full' } {
  const sku = code.trim().toLowerCase(); if (!sku) return { counts }
  const lines = items.map((it, i) => ({ it, i })).filter(x => { const p = product(x.it.productId); return p.sku.toLowerCase() === sku || p.barcode?.toLowerCase() === sku })
  if (!lines.length) return { counts, error: 'unknown' }
  const open = lines.find(x => (counts[x.i] ?? 0) < x.it.qty)
  if (!open) return { counts, error: 'full' }
  return { counts: items.map((_, i) => (counts[i] ?? 0) + (i === open.i ? 1 : 0)) }
}

// Merged buyer profiles: the same person often writes from two channels and gets two cards.
export const phoneKey = (p: string) => { const d = p.replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : '' }   // the last nine digits, so +380 67…, 067… and 0038067… match
export interface DupGroup { key: string; list: Customer[]; why: 'phone' | 'email' | 'both' }
/** Cards that share a phone number or an email. shortcut: a card that links two existing groups joins only the first, upgrade to union-find when imports bring messy data. */
export function duplicateGroups(customers: Customer[]): DupGroup[] {
  const groups: Customer[][] = [], at = new Map<string, Customer[]>()
  const keys = (c: Customer) => [phoneKey(c.phone) && 'p:' + phoneKey(c.phone), c.email.trim() && 'e:' + c.email.trim().toLowerCase()].filter(Boolean) as string[]
  for (const c of customers) { if (c.mergedInto) continue
    const ks = keys(c); if (!ks.length) continue
    let g = ks.map(k => at.get(k)).find(Boolean); if (!g) groups.push(g = [])
    g.push(c); ks.forEach(k => { if (!at.has(k)) at.set(k, g!) }) }
  const shared = (g: Customer[], p: string) => { const ks = g.flatMap(c => keys(c).filter(k => k.startsWith(p))); return new Set(ks).size < ks.length }
  return groups.filter(g => g.length > 1).map(g => ({ key: g.map(c => c.id).sort().join('+'), list: [...g].sort((a, b) => b.orders - a.orders), why: shared(g, 'p:') && shared(g, 'e:') ? 'both' : shared(g, 'p:') ? 'phone' : 'email' }))
}
/** Folds the other cards into the one that stays: counts, missing contacts, channels and tags. The store moves orders, chats and deals. */
export function mergeInto(keep: Customer, others: Customer[]) {
  for (const o of others) { if (o === keep || o.mergedInto) continue
    keep.orders += o.orders; keep.spent += o.spent; keep.lastOrder = Math.max(keep.lastOrder, o.lastOrder)
    keep.phone ||= o.phone; keep.email ||= o.email
    keep.also = [...new Set([...(keep.also ?? []), o.channel, ...(o.also ?? [])])].filter(c => c !== keep.channel)
    keep.tags = [...new Set([...keep.tags, ...o.tags])]
    o.orders = 0; o.spent = 0; o.mergedInto = keep.id }
}

// Sales plans of the managers. A plan is revenue for 30 days, set in Settings (Team), kept while the app is open.
export const PLANS: Record<string, number> = { m1: usd(7000), m2: usd(9500), m3: usd(8500) }
export type PlanPeriod = 'day' | 'week' | 'month'
export const PLAN_DAYS: Record<PlanPeriod, number> = { day: 1, week: 7, month: 30 }
export interface ManagerResult { id: string; fact: number; plan: number; orders: number; pct: number | null }
/** What each manager sold in the last day, 7 or 30 days against the plan cut to that period. Cancelled and returned orders do not count, as on the revenue chart. A manager without a plan is listed only when they sold something. */
export function managerResults(orders: Order[], period: PlanPeriod, plans: Record<string, number> = PLANS, now = NOW): ManagerResult[] {
  const days = PLAN_DAYS[period], live = orders.filter(o => o.status !== 'cancelled' && o.status !== 'returned' && o.createdAt <= now && now - o.createdAt < days * D)
  return TEAM.flatMap(m => { const l = live.filter(o => o.managerId === m.id), plan = (plans[m.id] ?? 0) * days / 30, fact = l.reduce((s, o) => s + o.total, 0)
    return plan || l.length ? [{ id: m.id, fact, plan, orders: l.length, pct: plan ? Math.round(fact / plan * 100) : null }] : [] })
}

/** Rows in the order of one column: numbers by value, text by the alphabet of the interface. A copy; equal rows keep their order. */
export function sortBy<T>(rows: T[], val: (r: T) => number | string, dir: 1 | -1 = 1, locale = 'en'): T[] {
  return [...rows].sort((a, b) => { const x = val(a), y = val(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), locale)) * dir })
}

/** The money ledger: lines of one kind, period and category, newest first, with what came in and went out over them. `days` 0 is the whole history. */
export function ledger(txns: Txn[], f: { kind?: 'all' | Txn['kind']; days?: number; category?: string; match?: (x: Txn) => boolean }, now = NOW) {
  const rows = txns.filter(x => (!f.kind || f.kind === 'all' || x.kind === f.kind) && (!f.days || now - x.at < f.days * DAY) && (!f.category || x.category === f.category) && (!f.match || f.match(x))).sort((a, b) => b.at - a.at)
  const sum = (k: Txn['kind']) => rows.filter(x => x.kind === k).reduce((n, x) => n + x.amount, 0)
  return { rows, inc: sum('income'), exp: sum('expense'), loss: sum('loss') }
}
/** Damaged units of returned orders at cost, a line per order. Read from the orders, so a return that is taken back takes its loss away. */
export const lossTxns = (orders: Order[]): Txn[] => orders.filter(o => (o.status === 'returned' || o.status === 'cancelled') && o.received).map((o): Txn => ({ id: 'loss' + o.id, at: o.received!.at ?? NOW, kind: 'loss', category: 'Damaged goods', amount: kop(orderProfit(o).goods), method: 'Write-off', ref: '#' + o.num })).filter(x => x.amount > 0.005)
export const EXPENSE_CATS = ['Carrier fees', 'Packaging', 'Ads', 'Marketplace fees', 'Supplier payment', 'Subscriptions', 'Other expense'], INCOME_CATS = ['Order payment', 'Other income']
/** The ledger after a line typed by hand is changed, or deleted when `patch` is null. Lines written by orders, purchases and refunds stay as they are. */
export const editLine = (txns: Txn[], id: string, patch: Partial<Txn> | null) => patch ? txns.map(x => x.id === id && x.hand ? { ...x, ...patch } : x) : txns.filter(x => x.id !== id || !x.hand)

/** A phone as it is kept: a Ukrainian one in any spelling becomes +380 67 123 45 67, another country needs its code. Null when it is not a phone. */
export function normPhone(text: string): string | null {
  const x = text.trim(), plus = x.startsWith('+') || /^00/.test(x); let d = x.replace(/\D/g, '').replace(/^00/, '')
  if (!/^[+\d\s().-]+$/.test(x) || /^(\d)\1*$/.test(d.slice(-9))) return null
  if (!plus && /^0\d{9}$/.test(d)) d = '38' + d
  if (d.startsWith('380')) return /^380[1-9]\d{8}$/.test(d) ? `+380 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : null
  return plus && /^[1-9]\d{7,14}$/.test(d) ? x.replace(/^00/, '+') : null
}
export const PHONE_HELP = 'Enter the phone as +380 67 123 45 67, or with the code of another country'
/** What is missing in the delivery of a new order, by field. */
export function deliveryErrors(d: Delivery): Partial<Record<keyof Delivery, string>> {
  return { ...(d.name.trim().length < 2 ? { name: 'Enter the name of the recipient' } : {}), ...(normPhone(d.phone) ? {} : { phone: PHONE_HELP }), ...(/[\p{L}\d]{2}/u.test(d.address) ? {} : { address: 'Enter the address or the pickup point' }) }
}

/** The card that already has this phone or email. */
export const twinOf = (existing: Customer[], phone: string, email = '') => existing.find(c => !c.mergedInto && ((phoneKey(phone) && phoneKey(c.phone) === phoneKey(phone)) || (email.trim() && c.email.toLowerCase() === email.trim().toLowerCase())))
/** A buyer card made by hand, or the reason as text. Ids are `i…`, like imported buyers, so the card shows in the list without orders. */
export function newCustomer(existing: Customer[], x: { name: string; phone: string; email: string; city: string; channel: ChannelId }): Customer | string {
  const name = x.name.trim().replace(/\s+/g, ' '), typed = x.phone.trim(), phone = normPhone(typed) ?? '', email = x.email.trim().toLowerCase()
  if (name.length < 2) return 'Enter the name'
  if (!typed && !email) return 'Enter a phone number or an email'
  if (typed && !phone) return PHONE_HELP
  if (email && !/^\S+@\S+\.\S+$/.test(email)) return 'This does not look like an email'
  const twin = twinOf(existing, phone, email)
  if (twin) return `This contact is already on the card of ${twin.name}`
  return { id: 'i' + (existing.length + 1), name, phone, email, city: x.city.trim(), country: '', channel: x.channel, orders: 0, spent: 0, lastOrder: 0, tags: [], hue: [...name].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7) }
}

/** Is what was typed a part of this phone, in any spelling? Leading zeros are dropped only from six digits on (0038067…): in a short query 050 would find any number with 50. */
export function phoneMatches(phone: string, text: string): boolean {
  const raw = /^[\d\s()+-]+$/.test(text) ? text.replace(/\D/g, '') : '', digits = raw.length >= 6 ? raw.replace(/^0+/, '') : raw
  return digits.length >= 2 && phone.replace(/\D/g, '').includes(digits)
}
/** Does a buyer card match what was typed: name, email, city or phone. */
export function customerMatches(c: Customer, text: string): boolean {
  const q = text.trim().toLowerCase()
  return !q || (c.name + c.email + c.city).toLowerCase().includes(q) || phoneMatches(c.phone, q)
}

// The seeded reserve knows nothing of the seeded orders: it holds at least what the open ones need, so it can be split between warehouses (`reservedAt` in stock.ts).
for (const p of PRODUCTS) p.reserved = Math.max(p.reserved, ORDERS.reduce((n, o) => o.status === 'new' || o.status === 'confirmed' || o.status === 'packing' ? o.items.reduce((s, i) => i.productId === p.id ? s + i.qty : s, n) : n, 0))

// Exact statuses of the seeded orders, picked by the order number so the generators stay as they were.
for (const o of ORDERS) { const l = subsOf(o.status).filter(x => (x.id !== 'prepay' || o.pay === 'unpaid') && (x.id !== 'codwait' || o.pay === 'cod')); o.sub = l[(o.num % (l.length + 1)) - 1]?.id }
// Some open orders come with a prepayment, 30% of the total, and its line in the ledger.
for (const o of ORDERS) if ((o.pay === 'unpaid' || o.pay === 'cod') && o.sub !== 'prepay' && (o.status === 'confirmed' || o.status === 'packing' || o.status === 'shipped') && o.num % 2 === 0) {
  o.prepaid = Math.round(o.total * 30) / 100; const at = Math.min(NOW, o.createdAt + 0.5 * H)
  o.events.push({ at, text: `Prepayment received: ${inText(o.prepaid)}, monobank` }); TXNS.push({ id: 'pp' + o.num, at, kind: 'income', category: 'Prepayment', amount: o.prepaid, method: 'monobank', ref: '#' + o.num }) }
TXNS.sort((a, b) => b.at - a.at)

// --- Pipelines: each has its own stages. Every one ends with the shared Won, Lost is outside of the list. Chats sell through the main one,
// since replies, orders and payments move them along its stages. Stage ids do not repeat between pipelines. Kept while the app is open.
export interface Pipe { id: string; name: string; stages: Stage[] }
const WON = STAGES[STAGES.length - 1], TONES = ['blue', 'violet', 'amber', 'teal']
const stagesOf = (l: [id: string, label: string, prob: number][]): Stage[] => [...l.map(([id, label, prob], i) => ({ id, label, prob, tone: TONES[i % 4] })), WON]
export const MAIN_PIPE = 'main'
export const PIPELINES: Pipe[] = [
  { id: MAIN_PIPE, name: 'Retail', stages: STAGES },
  { id: 'wholesale', name: 'Wholesale', stages: stagesOf([['w-ask', 'Price list requested', .1], ['w-sample', 'Samples sent', .3], ['w-terms', 'Terms agreed', .6], ['w-contract', 'Contract and prepayment', .85]]) },
  { id: 'repeat', name: 'Repeat sales', stages: stagesOf([['r-due', 'Time to write', .1], ['r-wrote', 'Offer written', .3], ['r-want', 'Interested', .6], ['r-pay', 'Invoice sent', .85]]) },
]
export const pipeOf = (d: Pick<Deal, 'pipe'>) => PIPELINES.find(p => p.id === d.pipe) ?? PIPELINES[0]
export const stageById = (id: string): Stage | undefined => PIPELINES.flatMap(p => p.stages).find(s => s.id === id)
let pipeN = 0
const nameTaken = (l: { name: string }[], name: string) => l.some(x => [x.name, t_(x.name)].some(n => n.toLowerCase() === name.toLowerCase()))
const tidy = (s: string) => s.trim().replace(/\s+/g, ' ')
/** The rules below change PIPELINES in place and give the reason as text when they cannot. */
export function addPipe(name: string): string {
  name = tidy(name)
  if (name.length < 2) return 'Enter the name'
  if (nameTaken(PIPELINES, name)) return 'There is already such a pipeline'
  const n = ++pipeN
  PIPELINES.push({ id: 'pipe' + n, name, stages: stagesOf([[`p${n}-1`, 'New request', .1], [`p${n}-2`, 'In conversation', .3], [`p${n}-3`, 'Offer sent', .6]]) }); return ''
}
export function addStage(p: Pipe, name: string): string {
  name = tidy(name)
  if (name.length < 2) return 'Enter the name'
  if (nameTaken([...p.stages.map(s => ({ name: s.label })), { name: 'Lost' }], name)) return 'This pipeline already has such a stage'
  const open = p.stages.length - 1, prev = p.stages[open - 1]
  p.stages.splice(open, 0, { id: 'st' + ++pipeN, label: name, tone: TONES[open % 4], prob: prev?.prob ?? .1 }); return ''
}
export function renameStage(p: Pipe, s: Stage, name: string): string {
  name = tidy(name)
  if (name.length < 2) return 'Enter the name'
  if (nameTaken([...p.stages.filter(x => x !== s).map(x => ({ name: x.label })), { name: 'Lost' }], name)) return 'This pipeline already has such a stage'
  s.label = name; return ''
}
/** One place up or down; Won stays last. */
export function shiftStage(p: Pipe, s: Stage, by: 1 | -1) { const i = p.stages.indexOf(s), j = i + by; if (j >= 0 && j < p.stages.length - 1) [p.stages[i], p.stages[j]] = [p.stages[j], p.stages[i]] }
export function dropStage(p: Pipe, s: Stage, deals: Deal[]): string {
  if (p.stages.length < 3) return 'A pipeline needs at least one stage before Won'
  if (deals.some(d => d.stage === s.id)) return 'There are deals on this stage. Move them first.'
  p.stages.splice(p.stages.indexOf(s), 1); return ''
}
export function dropPipe(p: Pipe, deals: Deal[]): string {
  if (p.id === MAIN_PIPE) return 'The main pipeline stays'
  if (deals.some(d => d.pipe === p.id)) return 'There are deals in this pipeline. Move them first.'
  PIPELINES.splice(PIPELINES.indexOf(p), 1); return ''
}
// Part of the generated deals sells through the other two pipelines, on the stage in the same place.
for (const [pipe, ids] of [['wholesale', [1, 4, 6, 10, 12, 13, 18]], ['repeat', [8, 14, 16]]] as const) for (const n of ids) { const d = DEALS[n - 1], i = STAGES.findIndex(s => s.id === d.stage); d.pipe = pipe; d.stage = pipeOf(d).stages[i].id }

// --- Growth: a period against the one before it
/** Demo history of the month before the orders: the same orders 30 days earlier, every eighth one left out. Only figures compare with it, no list shows it. */
export const PAST_ORDERS: Order[] = ORDERS.filter((_, i) => i % 8 !== 3).map(o => ({ ...o, id: 'past' + o.id, createdAt: o.createdAt - 30 * D, status: o.status === 'cancelled' || o.status === 'returned' ? o.status : 'delivered',
  items: o.items.map(i => ({ ...i, cost: i.cost ?? product(i.productId).cost })) }))
/** Orders of the period before the last `days`. */
export const periodBefore = (orders: Order[], days: number) => [...orders, ...PAST_ORDERS].filter(o => NOW - o.createdAt >= days * D && NOW - o.createdAt < 2 * days * D)
/** Change in percent; nothing when there was nothing to compare with. */
export const growth = (now: number, before: number) => before > 0 ? Math.round((now - before) / before * 100) : undefined
/** The same for past chats: every ninth one is left out. */
const OLDER_CHATS: ChatRecord[] = PAST_CHATS.filter((_, i) => i % 9 !== 4).map(r => ({ ...r, at: r.at - 30 * D }))
/** Sales chats that ended in an order: `rate` in percent, `delta` in points against the period before. */
export function conversion(chats: Chat[], orders: Order[], days: number, past: ChatRecord[] = [...PAST_CHATS, ...OLDER_CHATS]) {
  const leads = [...past, ...chats.flatMap(c => chatRecord(c, orders, false) ?? [])].filter(r => r.sale)
  const part = (from: number) => { const l = leads.filter(r => NOW - r.at >= from * D && NOW - r.at < (from + days) * D), won = l.filter(r => r.revenue !== undefined).length; return { chats: l.length, won, rate: l.length ? Math.round(won / l.length * 100) : 0 } }
  const now = part(0), was = part(days)
  return { ...now, delta: now.chats && was.chats ? now.rate - was.rate : undefined }
}

// --- Variants: one product in several colours, sizes and so on
/** Attributes offered in the form; any other text works too. Colours come with a swatch. */
export const OPTIONS: Record<string, string[]> = { Colour: ['White', 'Black', 'Grey', 'Sand', 'Brown', 'Red', 'Pink', 'Yellow', 'Green', 'Blue'], Size: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'One size'], Volume: ['50 ml', '100 ml', '250 ml', '500 ml'], Material: ['Cotton', 'Linen', 'Wool', 'Leather', 'Wood', 'Ceramic'] }
export const SWATCH: Record<string, string> = { White: '#ffffff', Black: '#30343f', Grey: '#9aa1ad', Sand: '#d9c39d', Brown: '#8a5637', Red: '#d0473f', Pink: '#eda3b8', Yellow: '#efc44a', Green: '#5f9a63', Blue: '#4a78c2' }
export interface Option { name: string; values: string[] }
/** Every combination of the values, the last attribute changing fastest. */
export const combos = (options: Option[]): Record<string, string>[] => options.length ? options.reduce<Record<string, string>[]>((l, o) => l.flatMap(x => o.values.map(v => ({ ...x, [o.name]: v }))), [{}]) : []
/** Kept in the language of the data: t() reads the name and the values apart. */
export const variantName = (base: string, opts: Record<string, string>) => `${base.trim()} (${Object.values(opts).join(', ')})`
/** A product as people see it: one card, with its variants or alone. */
export interface Family { key: string; name: string; list: Product[] }
export const families = (products: Product[]): Family[] => { const m = new Map<string, Family>()
  for (const p of products) { const key = p.group ?? p.id, f = m.get(key); f ? f.list.push(p) : m.set(key, { key, name: p.base ?? p.name, list: [p] }) }
  return [...m.values()] }
export const familyOf = (p: Product): Family => families(PRODUCTS).find(f => f.key === (p.group ?? p.id)) ?? families([p])[0]
/** The number for the next product id: never one that was used, also by a removed product. */
export const nextN = () => Math.max(PRODUCTS.length, ...[...PRODUCTS, ...GONE].map(p => Number(p.id.match(/^n(\d+)$/)?.[1] ?? 0))) + 1
/** The catalogue as the demo starts, before anything kept in the browser is added. */
export const SEEDED = [...PRODUCTS]
/** The attributes of a product with all their values, in the order they appear. */
export const optionsOf = (list: Product[]): Option[] => { const m = new Map<string, Set<string>>()
  for (const p of list) for (const [k, v] of Object.entries(p.opts ?? {})) m.set(k, (m.get(k) ?? new Set()).add(v))
  return [...m].map(([name, v]) => ({ name, values: [...v] })) }
/** The variant with one attribute changed: the rest stays if there is such a variant, otherwise the first one with the new value. */
export const switchTo = (list: Product[], from: Product, name: string, value: string) => { const has = list.filter(p => p.opts?.[name] === value)
  return has.find(p => Object.entries(from.opts ?? {}).every(([k, v]) => k === name || p.opts?.[k] === v)) ?? has[0] }
// A few orders with a comment for the team, added after the generators.
;['Gift: no price in the parcel', 'The buyer asks to call before sending', 'Second order this month, add a thank-you card'].forEach((c, i) => { ORDERS[[1, 4, 9][i]].comment = t_(c) })   // as if typed by a person: it stays in the language it was written in
