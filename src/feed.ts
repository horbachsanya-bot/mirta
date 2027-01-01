// Prices and stock for the shops. No React. Demo only: "sent" means written down here, no shop is really connected.
import { CHANNEL_IDS, SHOP_IDS, allocation, sellingOn, type ChannelId, type Listings, type Product } from './data.ts'
import { promoFor, promoFloor, type Promo } from './stock.ts'

export interface Sent { price: number; qty: number }
/** What each shop was told last: product id, shop. */
export type SentMap = Record<string, Partial<Record<ChannelId, Sent>>>
/** `was` missing: the product is new there; `now` missing: it is taken off sale. */
export interface FeedLine { productId: string; ch: ChannelId; was?: Sent; now?: Sent }

/** What the shops should show for a product now: the shop's own price if it has one, a promotion taken off it, and the units the oversell guard leaves. */
export function shopFeed(p: Product, listings: Listings, promos: Promo[], buffer = 3): Partial<Record<ChannelId, Sent>> {
  const pr = promoFor(promos, p)
  return Object.fromEntries(allocation(p, buffer, sellingOn(p, listings).filter(c => SHOP_IDS.includes(c))).map(a => { const price = listings[p.id]?.[a.id]?.price ?? p.price
    return [a.id, { price: pr ? promoFloor(price, pr.pct, p.minPrice) : price, qty: a.qty }] }))
}
export const feedAll = (products: Product[], listings: Listings, promos: Promo[], buffers: Record<string, number> = {}): SentMap => Object.fromEntries(products.map(p => [p.id, shopFeed(p, listings, promos, buffers[p.id])]))
/** What has changed since the shops were told. */
export const toSend = (sent: SentMap, now: SentMap): FeedLine[] => [...new Set([...Object.keys(sent), ...Object.keys(now)])].flatMap(id => CHANNEL_IDS.flatMap(ch => { const a = sent[id]?.[ch], b = now[id]?.[ch]
  return a?.price === b?.price && a?.qty === b?.qty ? [] : [{ productId: id, ch, was: a, now: b }] }))
/** One row for the shops that get the same change. */
export function grouped(lines: FeedLine[]): (FeedLine & { chs: ChannelId[] })[] {
  const m = new Map<string, FeedLine & { chs: ChannelId[] }>()
  for (const l of lines) { const k = JSON.stringify([l.productId, l.was, l.now]), g = m.get(k); g ? g.chs.push(l.ch) : m.set(k, { ...l, chs: [l.ch] }) }
  return [...m.values()]
}
