// Demo data. Everything here is generated locally — swap for your API.

export type ChannelId = 'instagram' | 'amazon' | 'etsy' | 'ebay' | 'shopify' | 'prom' | 'rozetka' | 'site'
export const CHANNELS: Record<ChannelId, { name: string; short: string; color: string }> = {
  instagram: { name: 'Instagram', short: 'Ig', color: '#D9538F' },
  amazon: { name: 'Amazon', short: 'Am', color: '#E0962B' },
  etsy: { name: 'Etsy', short: 'Et', color: '#E0683C' },
  ebay: { name: 'eBay', short: 'eB', color: '#4C8DF0' },
  shopify: { name: 'Shopify', short: 'Sh', color: '#5FAE56' },
  prom: { name: 'Prom', short: 'Pr', color: '#8C6BE8' },
  rozetka: { name: 'Rozetka', short: 'Rz', color: '#2FB58C' },
  site: { name: 'Own website', short: 'Ws', color: '#7C8798' },
}
export const CHANNEL_IDS = Object.keys(CHANNELS) as ChannelId[]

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

export type PayStatus = 'paid' | 'unpaid' | 'cod' | 'refunded'
export const PAY: Record<PayStatus, { label: string; tone: string }> = {
  paid: { label: 'Paid', tone: 'green' },
  unpaid: { label: 'Awaiting payment', tone: 'amber' },
  cod: { label: 'Cash on delivery', tone: 'gray' },
  refunded: { label: 'Refunded', tone: 'red' },
}

export interface Member { id: string; name: string; role: string; hue: number }
export interface Product { id: string; name: string; sku: string; category: string; price: number; cost: number; stock: number; reserved: number; sold30: number; hue: number }
export interface Customer { id: string; name: string; email: string; phone: string; city: string; country: string; channel: ChannelId; orders: number; spent: number; lastOrder: number; tags: string[]; hue: number }
export interface Delivery { name: string; phone: string; address: string }
export interface OrderItem { productId: string; qty: number; price: number }
export interface OrderEvent { at: number; text: string; by?: string }
export interface Order {
  id: string; num: number; createdAt: number; customerId: string; channel: ChannelId; status: OrderStatus; pay: PayStatus
  items: OrderItem[]; shipping: number; discount: number; total: number; carrier: string; tracking: string; managerId: string; note: string
  events: OrderEvent[]; delivery?: Delivery; eta?: number
}
export interface Deal { id: string; title: string; customerId: string; channel: ChannelId; value: number; stage: string; managerId: string; createdAt: number; next: string; chatId?: string }
export interface Message { id: string; from: 'them' | 'us'; text: string; at: number; tr?: string }
export type Lang = 'en' | 'de' | 'es' | 'fr' | 'pt'
export const LANGS: Record<Lang, string> = { en: 'English', de: 'Deutsch', es: 'Español', fr: 'Français', pt: 'Português' }
export interface Chat { id: string; customerId: string; channel: ChannelId; unread: number; messages: Message[]; orderId?: string; lang: Lang
  /** Who answers this chat; nobody yet when missing. */
  managerId?: string
  /** A pipeline stage id, 'lost' or 'none' (not a sale: returns, delivery questions). */
  stage: string; lostReason?: string
  /** When to write again if the buyer stays silent. */
  followUpAt?: number
  /** The order created from this chat. */
  saleOrderId?: string
  /** Notes for the team. They are never sent to the buyer. */
  notes?: Note[]
}
/** `after` is how many messages the chat had when the note was written, so it stays in its place in the thread. */
export interface Note { id: string; at: number; by: string; text: string; after: number }
export interface Template { id: string; text: string }
export interface Txn { id: string; at: number; kind: 'income' | 'expense'; category: string; amount: number; method: string; ref: string }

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
export const ME = TEAM[0]

const productSeed: [string, string, number][] = [
  ['Linen apron, sand', 'Kitchen', 38], ['Stoneware mug, 350 ml', 'Kitchen', 24], ['Oak cutting board', 'Kitchen', 56],
  ['Beeswax candle set', 'Home', 29], ['Wool throw, moss', 'Home', 112], ['Ceramic planter, large', 'Home', 64],
  ['Cotton tote, natural', 'Accessories', 18], ['Leather card holder', 'Accessories', 42], ['Brass keyring', 'Accessories', 16],
  ['Notebook A5, dotted', 'Stationery', 14], ['Fountain pen, matte', 'Stationery', 48], ['Desk organiser, walnut', 'Stationery', 72],
  ['Soy candle, cedar', 'Home', 22], ['Tea towel pair', 'Kitchen', 19], ['Glass carafe, 1 l', 'Kitchen', 34],
  ['Travel pouch, olive', 'Accessories', 27], ['Wall calendar 2027', 'Stationery', 21], ['Incense holder', 'Home', 17],
]
export const PRODUCTS: Product[] = productSeed.map(([name, category, price], i) => ({
  id: 'p' + (i + 1), name, category, price, cost: Math.round(price * (0.38 + rnd() * 0.15)),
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

const carriers = ['DHL', 'UPS', 'DPD', 'FedEx', 'Nova Post', 'InPost']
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
  const shipping = pick([0, 4.9, 6.5, 9, 12])
  const sub = items.reduce((s, it) => s + it.qty * it.price, 0)
  const discount = rnd() < 0.15 ? Math.round(sub * 0.1) : 0
  const manager = pick(TEAM.slice(0, 3))
  const shippedLike = ['shipped', 'delivered', 'returned'].includes(status)
  const events: OrderEvent[] = [{ at: createdAt, text: `Order received from ${CHANNELS[channel].name}` }]
  if (status !== 'new') events.push({ at: createdAt + 0.4 * H, text: 'Confirmed with the customer', by: manager.name })
  if (pay === 'paid') events.push({ at: createdAt + 0.6 * H, text: 'Payment received' })
  if (shippedLike) events.push({ at: createdAt + 20 * H, text: 'Handed to the carrier', by: 'Leon Fischer' })
  if (status === 'delivered') events.push({ at: createdAt + 70 * H, text: 'Delivered' })
  return {
    id: 'o' + (i + 1), num: 0, createdAt, customerId: cust.id, channel, status, pay, items, shipping, discount, total: Math.round((sub + shipping - discount) * 100) / 100,
    carrier: pick(carriers), tracking: shippedLike ? String(int(1e9, 9e9)) + String(int(10, 99)) : '', managerId: manager.id, note: pick(notes), events,
  }
}).sort((a, b) => b.createdAt - a.createdAt)
ORDERS.forEach((o, i) => { o.num = 48210 - i })
for (const o of ORDERS) {
  const c = CUSTOMERS.find(c => c.id === o.customerId)!
  c.orders++; if (o.status !== 'cancelled' && o.status !== 'returned') c.spent += o.total; c.lastOrder = Math.max(c.lastOrder, o.createdAt)
}

// Seasonal product for the demo journey: Instagram chat -> order -> shipment
PRODUCTS.push({ id: 'p19', name: 'Glass reindeer ornament, hand-blown', sku: 'SE-2026', category: 'Seasonal', price: 14, cost: 5, stock: 40, reserved: 2, sold30: 164, hue: 350 })

export const STAGES = [
  { id: 'new', label: 'New request', tone: 'blue' },
  { id: 'talk', label: 'In conversation', tone: 'violet' },
  { id: 'offer', label: 'Offer sent', tone: 'amber' },
  { id: 'invoice', label: 'Waiting for payment', tone: 'teal' },
  { id: 'won', label: 'Won', tone: 'green' },
]
const dealTitles = ['Wholesale candles, 120 pcs', 'Corporate gift boxes', 'Custom engraving on boards', 'Café opening order', 'Wedding favours', 'Restock for a boutique', 'Team welcome kits', 'Holiday bundle, 40 sets', 'Aprons with logo', 'Studio mugs, 60 pcs', 'Pop-up shop supply', 'Hotel room sets', 'Planters for an office', 'Subscription box trial', 'Notebook print run', 'Market stall pack', 'Showroom samples', 'Bulk tote order']
const nexts = ['Send price list', 'Call back tomorrow', 'Waiting for logo files', 'Follow up on invoice', 'Confirm delivery date', 'Send samples', 'Reply in direct']
export const DEALS: Deal[] = dealTitles.map((title, i) => ({
  id: 'd' + (i + 1), title, customerId: pick(CUSTOMERS).id, channel: weighted(chanWeights), value: int(18, 420) * 10,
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

CHATS.unshift({ id: 'ch0', customerId: CUSTOMERS[0].id, channel: 'instagram', unread: 1, lang: 'en', managerId: 'm1', stage: 'talk', messages: [
  { id: 'c0a', from: 'them', at: NOW - 9 * 60e3, text: 'Hi! Do you still have the glass reindeer ornament? Will it arrive before New Year?' },
  { id: 'c0b', from: 'us', at: NOW - 6 * 60e3, text: 'Hi! Yes, 38 in stock. With InPost it arrives by 27 Dec, well before New Year.' },
  { id: 'c0c', from: 'them', at: NOW - 2 * 60e3, text: 'Great, I’ll take 2. Deliver to InPost locker WAW123M, Warsaw' },
] })

const expCats: [string, number, number][] = [['Carrier fees', 120, 480], ['Packaging', 60, 260], ['Ads', 150, 700], ['Marketplace fees', 90, 380], ['Supplier payment', 600, 2400], ['Subscriptions', 20, 90]]
export const TXNS: Txn[] = [
  ...ORDERS.filter(o => o.pay === 'paid').map((o, i) => ({ id: 't' + i, at: o.createdAt + 0.6 * H, kind: 'income' as const, category: 'Order payment', amount: o.total, method: pick(['Card', 'Card', 'PayPal', 'Bank transfer', 'Marketplace payout']), ref: '#' + o.num })),
  ...Array.from({ length: 30 }, (_, i) => { const [category, a, b] = pick(expCats); return { id: 'e' + i, at: NOW - rnd() * 30 * D, kind: 'expense' as const, category, amount: int(a, b), method: pick(['Card', 'Bank transfer']), ref: pick(['Invoice', 'Receipt', 'Auto-charge']) } }),
].sort((a, b) => b.at - a.at)

// --- helpers
export const money = (n: number, frac = 0) => '$' + n.toLocaleString('en-US', { minimumFractionDigits: frac, maximumFractionDigits: frac })
export const byId = <T extends { id: string }>(list: T[], id: string) => list.find(x => x.id === id)!
export const customer = (id: string) => byId(CUSTOMERS, id)
export const product = (id: string) => byId(PRODUCTS, id)
export const member = (id: string) => byId(TEAM, id)
export const initials = (name: string) => name.split(' ').map(w => w[0]).slice(0, 2).join('')
export function ago(t: number) {
  const d = NOW - t
  if (d < 60e3) return 'now'
  if (d < H) return Math.round(d / 60e3) + ' min ago'
  if (d < D) return Math.round(d / H) + ' h ago'
  if (d < 2 * D) return 'Yesterday'
  return new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
export const agoText = (t: number) => { const a = ago(t); return /^\d+ [A-Z]/.test(a) ? 'on ' + a : a.toLowerCase() }
export const clock = (t: number) => new Date(t).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
export const dayLabel = (t: number) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
export const DAY = D

// ---------------------------------------------------------------------------
// Killer features. The "smart" parts below are simple rules over demo data;
// in production they are replaced by real models and channel APIs.

// Demo fee rates. Replace with the seller's real marketplace and payment fees.
export const FEES: Record<ChannelId, { pct: number; fixed: number; ads: number }> = {
  instagram: { pct: 0.029, fixed: 0.3, ads: 0.11 },
  amazon: { pct: 0.15, fixed: 0.99, ads: 0.06 },
  etsy: { pct: 0.095, fixed: 0.45, ads: 0.03 },
  ebay: { pct: 0.13, fixed: 0.3, ads: 0.02 },
  shopify: { pct: 0.029, fixed: 0.3, ads: 0.08 },
  prom: { pct: 0.08, fixed: 0, ads: 0.02 },
  rozetka: { pct: 0.12, fixed: 0, ads: 0 },
  site: { pct: 0.029, fixed: 0.3, ads: 0.05 },
}
export interface Profit { revenue: number; goods: number; fee: number; delivery: number; ads: number; discount: number; profit: number; margin: number }
/** What is left from an order after goods, channel fee, delivery and ads. */
export function orderProfit(o: Order): Profit {
  const f = FEES[o.channel]
  const pcs = o.items.reduce((s, i) => s + i.qty, 0)
  const goods = o.items.reduce((s, i) => s + i.qty * product(i.productId).cost, 0)
  const fee = o.total * f.pct + f.fixed
  const delivery = 4.6 + 0.9 * (pcs - 1)          // what the carrier charges the seller
  const ads = o.total * f.ads
  const profit = o.total - goods - fee - delivery - ads
  return { revenue: o.total, goods, fee, delivery, ads, discount: o.discount, profit, margin: o.total ? profit / o.total : 0 }
}

const PLACES = ['Portugal', 'Spain', 'Germany', 'France', 'Italy', 'Poland', ...cities.map(c => c[0])]
const NUMWORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 }
const matchProducts = (text: string) => { const t = text.toLowerCase(); return PRODUCTS.filter(p => t.includes(p.name.split(',')[0].toLowerCase())) }
export interface Draft { items: OrderItem[]; place?: string; address?: string; carrier: string }
/** Reads the buyer's messages and proposes an order: products, quantity, destination. */
export function draftFromChat(chat: Chat): Draft | null {
  const theirs = chat.messages.filter(m => m.from === 'them').map(m => m.tr ?? m.text)
  const all = theirs.join(' \n ')
  if (/return|arrived|refund|delivered/i.test(all)) return null
  const last = chat.messages[chat.messages.length - 1]
  if (last.from !== 'them') return null
  const found = matchProducts(chat.messages.map(m => m.tr ?? m.text).join(' '))
  if (!found.length) return null
  const wants = /(yes please|i’ll take|i'll take|placing the order|i want|reserve|order)/i.test(all)
  if (!wants) return null
  const q = all.match(/(\d+)\s*(?:x|pcs|pieces|of)\b/i) ?? all.match(/take (\d+)/i) ?? all.match(/\b(one|two|three|four|five)\b/i)
  const qty = q ? (NUMWORDS[q[1].toLowerCase()] ?? Number(q[1])) : 1
  const place = PLACES.find(pl => all.includes(pl))
  const address = all.match(/deliver(?:y)? to ([^.!?\n]+)/i)?.[1].trim()
  const carrier = Object.keys(CARRIERS).find(c => (address ?? '').includes(c)) ?? 'DPD'
  return { items: found.slice(0, 2).map(p => ({ productId: p.id, qty, price: p.price })), place, address, carrier }
}

type ReplyKind = 'tracking' | 'preparing' | 'stock' | 'generic'
const REPLIES: Record<ReplyKind, Record<Lang, (a: string, b: string, c: string) => string>> = {
  tracking: {
    en: (n, c, t) => `Your order #${n} is with ${c}. Tracking number: ${t}. I’m checking the delivery details with them now.`,
    de: (n, c, t) => `Ihre Bestellung #${n} ist bei ${c}. Sendungsnummer: ${t}. Ich kläre die Zustelldetails gerade mit dem Zusteller.`,
    es: (n, c, t) => `Su pedido #${n} está con ${c}. Número de seguimiento: ${t}. Estoy revisando los detalles de la entrega con ellos.`,
    fr: (n, c, t) => `Votre commande #${n} est chez ${c}. Numéro de suivi : ${t}. Je vérifie les détails de livraison avec eux.`,
    pt: (n, c, t) => `O seu pedido #${n} está com a ${c}. Número de rastreio: ${t}. Estou a verificar os detalhes da entrega com eles.`,
  },
  preparing: {
    en: n => `Your order #${n} is being prepared and will ship soon. I’ll send the tracking number as soon as it leaves.`,
    de: n => `Ihre Bestellung #${n} wird gerade vorbereitet und bald versendet. Die Sendungsnummer schicke ich Ihnen sofort nach dem Versand.`,
    es: n => `Su pedido #${n} se está preparando y saldrá pronto. Le enviaré el número de seguimiento en cuanto salga.`,
    fr: n => `Votre commande #${n} est en préparation et partira bientôt. Je vous envoie le numéro de suivi dès son départ.`,
    pt: n => `O seu pedido #${n} está a ser preparado e será enviado em breve. Envio o número de rastreio assim que sair.`,
  },
  stock: {
    en: (name, k) => `Yes, ${name} is in stock, ${k} left. Shall I reserve one for you?`,
    de: (name, k) => `Ja, ${name} ist vorrätig, noch ${k} Stück. Soll ich eines für Sie reservieren?`,
    es: (name, k) => `Sí, ${name} está disponible, quedan ${k}. ¿Le reservo uno?`,
    fr: (name, k) => `Oui, ${name} est en stock, il en reste ${k}. Souhaitez-vous que j’en réserve un ?`,
    pt: (name, k) => `Sim, ${name} está disponível, restam ${k}. Quer que reserve um?`,
  },
  generic: {
    en: () => 'Thanks for your message! I’m checking and will reply in a few minutes.',
    de: () => 'Danke für Ihre Nachricht! Ich prüfe das und melde mich in wenigen Minuten.',
    es: () => '¡Gracias por su mensaje! Lo reviso y le respondo en unos minutos.',
    fr: () => 'Merci pour votre message ! Je vérifie et je vous réponds dans quelques minutes.',
    pt: () => 'Obrigado pela sua mensagem! Vou verificar e respondo em poucos minutos.',
  },
}
export interface Suggestion { text: string; english: string; why: string }
/** Proposes a reply in the buyer's language, filled in from their order and the stock. */
export function suggestReply(chat: Chat, orders: Order[]): Suggestion | null {
  const last = chat.messages[chat.messages.length - 1]
  if (last.from !== 'them') return null
  const text = (last.tr ?? last.text).toLowerCase()
  const order = orders.find(o => o.customerId === chat.customerId && o.status !== 'cancelled')
  const make = (kind: ReplyKind, why: string, a = '', b = '', c = ''): Suggestion => ({ text: REPLIES[kind][chat.lang](a, b, c), english: REPLIES[kind].en(a, b, c), why })
  if (order && /(parcel|package|delivered|where|urgent|tracking|shipped|gift)/.test(text))
    return order.tracking ? make('tracking', `Uses order #${order.num}: carrier and tracking number`, String(order.num), order.carrier, order.tracking)
      : make('preparing', `Uses order #${order.num}: not shipped yet`, String(order.num))
  const p = matchProducts(text)[0]
  if (p && /(available|in stock|have|possible|size|\?)/.test(text)) return make('stock', `Uses live stock: ${p.name}`, p.name, String(Math.max(p.stock - p.reserved, 0)))
  return make('generic', 'No order or product found in the message')
}

// Unified stock: which channels a product is listed on and how many each one may sell.
const AUTO: ChannelId[] = ['amazon', 'etsy', 'ebay', 'shopify', 'prom', 'rozetka', 'site']
export function listedOn(p: Product): ChannelId[] {
  const i = PRODUCTS.indexOf(p)
  return ['instagram', 'shopify', ...(i % 2 === 0 ? ['amazon'] : []), ...(i % 3 !== 0 ? ['etsy'] : []), ...(i % 4 === 0 ? ['ebay'] : []), ...(i % 5 === 0 ? ['prom'] : []), ...(i % 5 === 1 ? ['rozetka'] : []), 'site'] as ChannelId[]
}
/** Channels that sell without a person (marketplaces, storefronts) stop at the safety buffer. Chat sales go on. */
export function allocation(p: Product, buffer: number) {
  const free = Math.max(p.stock - p.reserved, 0)
  return listedOn(p).map(id => { const auto = AUTO.includes(id); const qty = auto ? Math.max(free - buffer, 0) : free; return { id, auto, qty, paused: auto && qty === 0 } })
}
export const daysLeft = (p: Product) => Math.round(Math.max(p.stock - p.reserved, 0) / Math.max(p.sold30 / 30, 0.1))

// Automations in plain words: turns a sentence into a condition and tests it on past orders.
export interface ParsedRule { when: string[]; then: string[]; test: (o: Order) => boolean }
export function parseRule(text: string): ParsedRule | null {
  const t = text.toLowerCase(); const when: string[] = [], then: string[] = []; const tests: ((o: Order) => boolean)[] = []
  const ch = CHANNEL_IDS.filter(id => t.includes(CHANNELS[id].name.toLowerCase()) || (id === 'site' && /website|site/.test(t)))
  if (ch.length) { when.push('order from ' + ch.map(c => CHANNELS[c].name).join(' or ')); tests.push(o => ch.includes(o.channel)) }
  if (/not paid|unpaid|awaiting payment|isn’t paid|isn't paid/.test(t)) { when.push('not paid yet'); tests.push(o => o.pay === 'unpaid') }
  else if (/cash on delivery|\bcod\b/.test(t)) { when.push('cash on delivery'); tests.push(o => o.pay === 'cod') }
  else if (/paid|payment (comes|arrives|received)/.test(t)) { when.push('paid'); tests.push(o => o.pay === 'paid') }
  const amount = t.match(/(?:over|above|more than|from)\s*\$?\s*(\d+)/)
  if (amount) { when.push('total over $' + amount[1]); tests.push(o => o.total > Number(amount[1])) }
  const under = t.match(/(?:under|below|less than)\s*\$?\s*(\d+)/)
  if (under) { when.push('total under $' + under[1]); tests.push(o => o.total < Number(under[1])) }
  if (/returned|return/.test(t)) { when.push('returned'); tests.push(o => o.status === 'returned') }
  if (/delivered/.test(t) && !/not delivered/.test(t)) { when.push('delivered'); tests.push(o => o.status === 'delivered') }
  if (/\d+\s*(items|pcs|pieces) or more|more than \d+ (items|pcs|pieces)/.test(t)) { const n = Number(t.match(/(\d+)\s*(?:items|pcs|pieces)/)![1]); when.push(n + ' pieces or more'); tests.push(o => o.items.reduce((s, i) => s + i.qty, 0) >= n) }
  const st = STATUS_IDS.find(id => new RegExp('(?:move|set|change|mark)[^.,;]*\\b' + STATUSES[id].label.toLowerCase()).test(t))
  if (st) then.push('move to ' + STATUSES[st].label)
  if (/message|write|text|send|ask|thank|remind/.test(t)) then.push('message the customer')
  if (/notify|tell|alert|warehouse|owner|manager/.test(t)) then.push('notify the team')
  if (/tag|label|vip/.test(t)) then.push('add a tag')
  if (/assign/.test(t)) then.push('assign a manager')
  if (!tests.length) return null
  if (!then.length) then.push('notify the team')
  return { when, then, test: o => tests.every(f => f(o)) }
}

// Delivery: demo carrier prices and transit times. Replace with live carrier rates.
export const CARRIERS: Record<string, { days: number; price: number }> = {
  InPost: { days: 2, price: 4.6 }, DPD: { days: 3, price: 6.2 }, 'Nova Post': { days: 3, price: 5.4 }, DHL: { days: 2, price: 9.4 }, UPS: { days: 2, price: 9.9 }, FedEx: { days: 2, price: 11.5 },
}
export const etaOf = (carrier: string, from = NOW) => from + (CARRIERS[carrier]?.days ?? 3) * DAY
export const NEW_YEAR = new Date('2026-12-31T23:59:00').getTime()
export const beforeNewYear = (carrier: string) => etaOf(carrier) < NEW_YEAR
export const parcelWeight = (o: Order) => Math.round(o.items.reduce((s, i) => s + i.qty * 0.28, 0.15) * 10) / 10
export const SHIPPED_TEXT: Record<Lang, (n: string, c: string, t: string, d: string) => string> = {
  en: (n, c, t, d) => `Your order #${n} is on its way with ${c}. Tracking number: ${t}. Expected delivery: ${d}.`,
  de: (n, c, t, d) => `Ihre Bestellung #${n} ist mit ${c} unterwegs. Sendungsnummer: ${t}. Voraussichtliche Zustellung: ${d}.`,
  es: (n, c, t, d) => `Su pedido #${n} va en camino con ${c}. Número de seguimiento: ${t}. Entrega prevista: ${d}.`,
  fr: (n, c, t, d) => `Votre commande #${n} est en route avec ${c}. Numéro de suivi : ${t}. Livraison prévue : ${d}.`,
  pt: (n, c, t, d) => `O seu pedido #${n} está a caminho com a ${c}. Número de rastreio: ${t}. Entrega prevista: ${d}.`,
}

CHATS.find(c => c.id === 'ch9')!.notes = [{ id: 'n1', at: NOW - 6 * H, by: 'm3', after: 2, text: 'Buys calendars for her studio every December. Offer the set of 10 if she writes back.' }]

/** Ready answers of the shop. {name} becomes the buyer's first name. They go out as written, without translation. */
export const TEMPLATES: Template[] = [
  { id: 't1', text: 'Hi {name}! Thanks for writing. Let me check and I’ll get back to you in a few minutes.' },
  { id: 't2', text: 'We ship within 1 working day. Delivery in the EU takes 3–5 days, tracking number included.' },
  { id: 't3', text: 'You can pay by card, PayPal or bank transfer. I’ll send the payment link as soon as the order is created.' },
  { id: 't4', text: 'Returns are free within 14 days if the item is unused. Tell me the order number and I’ll send a return label.' },
]
export const fillTemplate = (text: string, c: Chat) => text.split('{name}').join(customer(c.customerId).name.split(' ')[0])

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
export const span = (ms: number) => { const m = Math.max(Math.round(ms / 60e3), 0); return m < 60 ? `${m} min` : m < 48 * 60 ? `${Math.round(m / 60)} h` : `${Math.round(m / 1440)} d` }
export const isLate = (c: Chat) => { const s = waitingSince(c); return s !== null && NOW - s > SLA_MIN * 60e3 }
/** Buyers who wait longest come first, then the chats where the last word is ours, newest first. */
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
export const igWindowEnd = (c: Chat) => { const t = [...c.messages].reverse().find(m => m.from === 'them'); return c.channel === 'instagram' && t ? t.at + D : null }
const NUDGE: Record<Lang, (name: string) => string> = {
  en: n => `Hi ${n}! Just checking in. Can I help with anything else before you decide?`,
  de: n => `Hallo ${n}! Ich wollte kurz nachfragen: Kann ich Ihnen bei der Entscheidung noch helfen?`,
  es: n => `¡Hola ${n}! Solo quería saber si puedo ayudarle con algo más antes de decidirse.`,
  fr: n => `Bonjour ${n} ! Je reviens vers vous : puis-je encore vous aider dans votre choix ?`,
  pt: n => `Olá ${n}! Só queria saber se posso ajudar em mais alguma coisa antes de decidir.`,
}
export function followUpReply(c: Chat): Suggestion {
  const n = customer(c.customerId).name.split(' ')[0]
  return { text: NUDGE[c.lang](n), english: NUDGE.en(n), why: `Reminder to write again, set for ${dayLabel(c.followUpAt!)}, ${clock(c.followUpAt!)}` }
}
/** A sales chat as a pipeline card. Lost and not-a-sale chats stay out of the pipeline. */
export function chatDeal(c: Chat, orders: Order[]): Deal | null {
  if (!STAGES.some(s => s.id === c.stage)) return null
  const order = orders.find(o => o.id === c.saleOrderId), draft = order ? null : draftFromChat(c)
  const first = c.messages.find(m => m.from === 'them') ?? c.messages[0], ask = first.tr ?? first.text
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
export interface ChatRecord { managerId: string; at: number; replyMin?: number; late: boolean; sale: boolean; revenue?: number; lost?: string }
// Demo history of the last 30 days. Its own generator, so the seeded data above does not shift.
const pastRnd = (() => { let s = 7; return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648 })()
const PROFILE: [id: string, chats: number, replyMin: number, sales: number, win: number][] = [['m1', 22, 8, .8, .36], ['m2', 64, 4, .85, .33], ['m3', 58, 9, .85, .27], ['m5', 41, 6, .15, .2]]
const LOST_WEIGHTS: [string, number][] = [['price', 8], ['silent', 6], ['delivery', 3], ['stock', 2], ['other', 1]]
export const PAST_CHATS: ChatRecord[] = PROFILE.flatMap(([managerId, n, reply, sales, win]) => Array.from({ length: n }, (): ChatRecord => {
  const r = pastRnd(), slow = pastRnd() < .08, replyMin = Math.max(1, Math.round(reply * (.3 + 2 * r * r) + (slow ? 20 + pastRnd() * 90 : 0)))
  const sale = pastRnd() < sales, end = pastRnd()
  let w = pastRnd() * 20
  return { managerId, at: NOW - (.5 + pastRnd() * 29.5) * D, replyMin, late: replyMin > SLA_MIN, sale,
    revenue: sale && end < win ? Math.round(20 + pastRnd() * 200) : undefined,
    lost: sale && end >= win && end < win + .4 ? LOST_WEIGHTS.find(p => (w -= p[1]) <= 0)![0] : undefined }
}))
/** A live chat as a record. Unowned chats belong to nobody's figures. */
export function chatRecord(c: Chat, orders: Order[]): ChatRecord | null {
  if (!c.managerId) return null
  const i = c.messages.findIndex(m => m.from === 'them'); if (i < 0) return null
  const asked = c.messages[i].at, reply = c.messages.slice(i).find(m => m.from === 'us')
  const replyMin = reply ? Math.round((reply.at - asked) / 60e3) : undefined
  const order = orders.find(o => o.id === c.saleOrderId && o.status !== 'cancelled')
  return { managerId: c.managerId, at: asked, replyMin, late: (replyMin ?? (NOW - asked) / 60e3) > SLA_MIN, sale: c.stage !== 'none', revenue: order?.total, lost: c.stage === 'lost' ? c.lostReason ?? 'other' : undefined }
}
const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : Math.round((s[h - 1] + s[h]) / 2) }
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
