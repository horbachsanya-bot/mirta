// Catalog: warehouses, stock by warehouse, transfers and stock-taking. No React, fixed demo data without rnd().
// Demo only: three warehouses at the start, a new one is kept while the app is open, a person marks when a transfer has come, nothing is sent to a carrier or to an accounting system.
import { kop, t, usd, SIGN, type BuyCur } from './i18n.ts'
import { PRODUCTS, GONE, NOW, DAY, type Txn, type Order, type OrderItem, type OrderStatus, type Product } from './data.ts'

export interface Warehouse { id: string; name: string; city: string; note: string; removed?: boolean }
export const MAIN = 'main'
export const WAREHOUSES: Warehouse[] = [
  { id: MAIN, name: 'Main warehouse', city: 'Kyiv', note: 'Orders are packed and shipped from here' },
  { id: 'shop', name: 'Showroom', city: 'Lviv', note: 'Goods on the shelves for walk-in buyers' },
  { id: 'ff', name: 'Fulfilment partner', city: 'Warsaw', note: 'Stock for marketplace orders in the EU' },
]
/** The warehouses in use. A removed one stays in the list, so old transfers and counts keep its name. */
export const openWh = (list = WAREHOUSES) => list.filter(w => !w.removed)
type WhForm = { name: string; city: string; note?: string }
function whForm(list: Warehouse[], x: WhForm): Required<WhForm> | string {
  const name = x.name.trim().replace(/\s+/g, ' '), city = x.city.trim(), low = name.toLowerCase()
  if (name.length < 2) return 'Enter the warehouse name'
  if (!city) return 'Enter the city'
  if (openWh(list).some(w => w.name.toLowerCase() === low || t(w.name).toLowerCase() === low)) return 'There is already a warehouse with this name'
  return { name, city, note: (x.note ?? '').trim() }
}
/** A new warehouse for the list, or the reason as text. It starts empty: goods get there by a transfer. */
export function newWarehouse(list: Warehouse[], x: WhForm): Warehouse | string {
  const f = whForm(list, x)
  return typeof f === 'string' ? f : { id: 'w' + (list.length + 1), ...f }
}
/** The warehouse with new texts, or the reason as text. A text left as it was shown stays the English key, so it still follows the language. */
export function editWarehouse(list: Warehouse[], w: Warehouse, x: WhForm): Warehouse | string {
  const f = whForm(list.filter(y => y !== w), x), keep = (v: string, old: string) => v === t(old) ? old : v
  return typeof f === 'string' ? f : { ...w, name: keep(f.name, w.name), city: keep(f.city, w.city), note: keep(f.note, w.note) }
}
/** A warehouse by id, a removed one too; without an id: the main one. */
export const whOf = (id = MAIN) => WAREHOUSES.find(w => w.id === id)!
/** The order is still in the shop, so the warehouse it ships from can be changed. */
export const notShipped = (o: Pick<Order, 'status'>) => o.status === 'new' || o.status === 'confirmed' || o.status === 'packing'
/** Products of the order the warehouse does not hold enough of. */
export const shortAt = (items: Pick<OrderItem, 'productId' | 'qty'>[], wh: string, products: Product[], extra: Extra) =>
  products.filter(p => { const need = items.reduce((s, i) => i.productId === p.id ? s + i.qty : s, 0); return need > 0 && need > qtyAt(p, wh, extra) })
type StockOrder = Pick<Order, 'id' | 'status' | 'items' | 'warehouse' | 'received' | 'held' | 'left'>
export const imported = (o: Pick<Order, 'id'>) => o.id.startsWith('imp')   // orders from another system touch no stock (src/importer.ts)
/** A preorder and an order that waits for goods may be taken without free units. */
export const mayLack = (sub?: string) => sub === 'preorder' || sub === 'goods'
/** Goods the shop has too few free units of for these lines; `had`: the lines the order already keeps a reserve for. */
export const lacksFree = (items: OrderItem[], products: Product[], had: OrderItem[] = []) => { const n = (l: OrderItem[], id: string) => l.reduce((s, i) => i.productId === id ? s + i.qty : s, 0)
  return products.filter(p => { const more = n(items, p.id) - n(had, p.id); return more > 0 && more > p.stock - p.reserved }) }
/** Goods an order that has not shipped yet lacks in its warehouse. */
export const lacking = (o: StockOrder, products: Product[], extra: Extra) => notShipped(o) && !imported(o) ? shortAt(o.items, o.warehouse ?? MAIN, products, extra) : []
/** A returned order whose goods have not been taken back yet. */
export const toReceive = (o: StockOrder) => (o.status === 'returned' || o.status === 'cancelled' && !!o.left) && !o.received && !imported(o)
/** The good units to take back, typed per line of the order: the lines for the stock (empty when nothing is good), or null when a number is wrong. */
export function goodUnits(items: Pick<OrderItem, 'productId' | 'qty'>[], typed: string[]): Line[] | null {
  const n = typed.map(x => x.trim() === '' ? NaN : Number(x))
  if (items.some((it, i) => !Number.isInteger(n[i]) || n[i] < 0 || n[i] > it.qty)) return null
  return items.map((it, i) => ({ productId: it.productId, qty: n[i] })).filter(l => l.qty > 0)
}
/** The order in another status: goods taken back count only while it stays returned. */
const isBack = (s: OrderStatus) => s === 'returned' || s === 'cancelled'   // goods taken back stay taken back between these two
export const withStatus = <T extends StockOrder>(o: T, status: OrderStatus): T => ({ ...o, status, ...(status === o.status ? {} : { received: isBack(o.status) && isBack(status) ? o.received : undefined, held: undefined, sub: undefined, left: status === 'cancelled' && !notShipped(o) && !imported(o) || undefined }) })
/** What an order holds: units in reserve until it ships, units gone after it (a return does not bring them back by itself: the button in the order does, see `received`), nothing when cancelled. */
const holds = (s: OrderStatus) => notShipped({ status: s }) ? 'reserve' : s === 'cancelled' ? 'none' : 'gone'
/** Units off one warehouse: the new map, or null when it does not hold them all. Changes `product.stock` in place (demo data). */
function takeOff(products: Product[], extra: Extra, wh: string, lines: Line[]): Extra | null {
  if (lines.some(l => !products.some(p => p.id === l.productId)) || shortAt(lines, wh, products, extra).length) return null
  const next = { ...extra }
  for (const l of lines) { products.find(p => p.id === l.productId)!.stock -= l.qty
    if (wh !== MAIN) next[l.productId] = { ...next[l.productId], [wh]: (next[l.productId]?.[wh] ?? 0) - l.qty } }
  return next
}
/** Moves stock and reserve when an order goes to a new status: the new map, or the reason it cannot ship. Works both ways, so a status set by mistake can be set back. Changes the products in place (demo data). */
export function stockFor(o: StockOrder, to: OrderStatus, products: Product[], extra: Extra): Extra | string {
  const was = o.received ? 'none' : o.left ? 'gone' : holds(o.held ?? o.status), now = to === 'cancelled' && !notShipped(o) ? 'gone' : holds(to)   // cancelled on the way: the goods are not in the warehouse yet
  if (o.status === to || was === now || imported(o) || o.received && isBack(to)) return extra
  // the return was a mistake: only what was taken back goes off the stock again. To any other status the order is sent anew, with all its units
  if (o.received && to === 'delivered') return takeOff(products, extra, o.received.wh, o.received.lines) ?? 'Not enough goods in the warehouse'
  if (now === 'gone' && shortAt(o.items, o.warehouse ?? MAIN, products, extra).length) return 'Not enough goods in the warehouse'
  const wh = whOf(o.warehouse).removed ? MAIN : o.warehouse ?? MAIN, next = { ...extra }
  for (const l of o.items) { const p = products.find(x => x.id === l.productId); if (!p) continue
    p.reserved = Math.max(0, p.reserved + (now === 'reserve' ? l.qty : 0) - (was === 'reserve' ? l.qty : 0))
    const d = (was === 'gone' ? l.qty : 0) - (now === 'gone' ? l.qty : 0)
    p.stock += d
    if (d && wh !== MAIN) next[p.id] = { ...next[p.id], [wh]: (next[p.id]?.[wh] ?? 0) + d } }
  return next
}
// --- Reserve by warehouse: read from the orders, never stored, so it cannot drift from `product.reserved`
const reserves = (o: StockOrder) => !imported(o) && !o.received && holds(o.held ?? o.status) === 'reserve'
/** Units of a product kept for orders that ship from this warehouse. The main one holds the rest of `product.reserved`, as with the stock. */
export function reservedAt(p: Product, wh: string, orders: StockOrder[]): number {
  let there = 0, side = 0
  for (const o of orders) { const w = o.warehouse ?? MAIN; if (w === MAIN || !reserves(o) || whOf(w).removed) continue
    for (const i of o.items) if (i.productId === p.id) { side += i.qty; if (w === wh) there += i.qty } }
  return wh === MAIN ? Math.max(0, p.reserved - side) : there
}
/** Units of the warehouse no order waits for; below zero when more is promised than there is. */
export const freeAt = (p: Product, wh: string, extra: Extra, orders: StockOrder[]) => qtyAt(p, wh, extra) - reservedAt(p, wh, orders)
/** The goods are there, but some of them are kept for orders. */
export const keptForOrders = (lines: Line[], wh: string, products: Product[], extra: Extra, orders: StockOrder[]) =>
  !shortAt(lines, wh, products, extra).length && products.some(p => { const n = lines.reduce((s, l) => l.productId === p.id ? s + l.qty : s, 0); return n > 0 && n > freeAt(p, wh, extra, orders) })
/** Goods of an order that its warehouse has too few of for all its orders while the shop has enough in total: a transfer would help. */
export const overPromised = (o: StockOrder, products: Product[], extra: Extra, orders: StockOrder[]) => { const wh = o.warehouse ?? MAIN, short = lacking(o, products, extra)
  return reserves(o) ? products.filter(p => o.items.some(i => i.productId === p.id) && !short.includes(p) && p.stock >= p.reserved && freeAt(p, wh, extra, orders) < 0) : [] }

/** Why the warehouse cannot be removed, or '' when it can. */
export const whyKeep = (w: Warehouse, products: Product[], extra: Extra, orders: Pick<Order, 'status' | 'warehouse'>[], incoming: Incoming[] = [], transfers: Transfer[] = []) => w.id === MAIN ? 'Orders ship from this warehouse by default, so it cannot be removed.'
  : products.some(p => qtyAt(p, w.id, extra) !== 0) ? 'To remove this warehouse, move its goods to another one first.'
  : orders.some(o => o.warehouse === w.id && notShipped(o)) ? 'Some orders are still to ship from this warehouse. Pick another one for them first.'
  : incoming.some(x => x.to === w.id) ? 'Goods from a supplier are on the way to this warehouse. Receive or cancel them first.'
  : onRoad(transfers).some(x => x.to === w.id || x.from === w.id) ? 'A transfer to or from this warehouse is still on the way. Receive it or send it back first.' : ''

/** Units outside the main warehouse: product id, warehouse id, units. The main warehouse holds the rest of `product.stock`, so the total cannot drift and a new product starts in the main one. */
export type Extra = Record<string, Record<string, number>>
/** Units between two warehouses sit in the same map under this id: they stay in the product's total but in no warehouse. */
export const ROAD = 'road'
export const splitStock = (products: Product[]): Extra => Object.fromEntries(products.map((p, i) => [p.id, { shop: i % 3 === 0 ? Math.floor(p.stock * 0.2) : 0, ff: i % 4 === 1 ? Math.floor(p.stock * 0.15) : 0, [ROAD]: onRoad(TRANSFERS).reduce((s, x) => s + x.road!.reduce((n, l) => l.productId === p.id ? n + l.qty : n, 0), 0) }]))
export const qtyAt = (p: Product, wh: string, extra: Extra): number => { const e = extra[p.id] ?? {}; return wh === MAIN ? p.stock - Object.values(e).reduce((s, n) => s + n, 0) : e[wh] ?? 0 }
export const whStats = (wh: string, products: Product[], extra: Extra) => products.reduce((s, p) => { const n = qtyAt(p, wh, extra); return n > 0 ? { skus: s.skus + 1, units: s.units + n, value: s.value + n * p.cost } : s }, { skus: 0, units: 0, value: 0 })

/** `cost`: what the supplier took for a unit; the cost on the product card when missing. `was`: the cost on the card before the purchase. */
export interface Line { productId: string; qty: number; cost?: number; was?: number; /** The price as the supplier named it, when not in hryvnias; `rate`: hryvnias for one unit of the currency on that day. */ buy?: { cur: BuyCur; price: number; rate: number } }
/** A supplier's price in hryvnias at the rate of the purchase; NaN when one of them is not a number above zero. */
export const atRate = (price: number, rate: number) => price >= 0 && rate > 0 ? kop(price * rate) : NaN
/** Moves units between two warehouses: the new map, or the reason it cannot be done. A product's total does not change. */
export function moveStock(products: Product[], extra: Extra, from: string, to: string, lines: Line[]): Extra | string {
  if (from === to) return 'Pick two different warehouses'
  const next = { ...extra }
  for (const l of lines) {
    const p = products.find(x => x.id === l.productId)
    if (!p || !Number.isInteger(l.qty) || l.qty <= 0) return 'Enter a whole number of units'
    if (l.qty > qtyAt(p, from, next)) return 'Not enough units in that warehouse'
    const e = { ...next[p.id] }
    if (from !== MAIN) e[from] = (e[from] ?? 0) - l.qty
    if (to !== MAIN) e[to] = (e[to] ?? 0) + l.qty
    next[p.id] = e
  }
  return next
}

/** Where goods come from when it is not another warehouse; stands in `from` of a transfer. */
export const SOURCES: Record<string, string> = { purchase: 'Purchase', return: 'Return from a buyer' }
/** Goods from outside: the warehouse and the product's total grow. The new map, or the reason as text. Changes `product.stock` in place (demo data). */
export function receiveStock(products: Product[], extra: Extra, to: string, lines: Line[]): Extra | string {
  if (lines.some(l => !products.some(p => p.id === l.productId) || !Number.isInteger(l.qty) || l.qty <= 0)) return 'Enter a whole number of units'
  const next = { ...extra }
  for (const l of lines) { products.find(p => p.id === l.productId)!.stock += l.qty
    if (to !== MAIN) next[l.productId] = { ...next[l.productId], [to]: (next[l.productId]?.[to] ?? 0) + l.qty } }
  return next
}

/** What a purchase writes to Money: the cost of each product, nothing for one without a cost. Not rounded to cents: a price typed in hryvnias has to come back the same. */
export const purchaseTxns = (products: Product[], num: number, lines: Line[]): Omit<Txn, 'id' | 'at'>[] => lines.flatMap(l => { const p = products.find(x => x.id === l.productId), cost = l.cost ?? p?.cost ?? 0
  return p && cost > 0 ? [{ kind: 'expense' as const, category: 'Supplier payment', amount: kop(cost * l.qty), method: 'Bank transfer', ref: `Purchase No. ${num}: ${p.name} × ${l.qty}${l.buy ? ` (${SIGN[l.buy.cur]}${l.buy.price.toFixed(2)} × ${l.buy.rate})` : ''}` }] : [] })

/** The average cost of a unit after a purchase: what is in stock at the old cost plus what came at the new one. A purchase without a price does not change it; with nothing in stock or no cost on the card the new price is the cost. */
export const averageCost = (p: Pick<Product, 'stock' | 'cost'>, qty: number, price: number) =>
  !(price > 0) || !(qty > 0) ? p.cost : p.stock <= 0 || p.cost <= 0 ? price : kop((p.stock * p.cost + qty * price) / (p.stock + qty))
/** Orders that already left keep the cost they were sold at, so a new purchase does not change their profit. */
export const keepCost = (orders: Order[], p: Pick<Product, 'id' | 'cost'>): Order[] => orders.map(o => notShipped(o) || !o.items.some(i => i.productId === p.id && i.cost === undefined) ? o
  : { ...o, items: o.items.map(i => i.productId === p.id && i.cost === undefined ? { ...i, cost: p.cost } : i) })

/** A cost typed by hand on the card: transfers forget the cost they would put back, so undoing an older purchase does not wipe it. */
export const forgetCost = (transfers: Transfer[], id: string): Transfer[] => transfers.map(x => x.lines.some(l => l.productId === id && l.was !== undefined) ? { ...x, lines: x.lines.map(l => l.productId === id ? { ...l, was: undefined } : l) } : x)

/** One change of a product's cost: by hand, by a purchase (`num`) or by undoing one. */
export interface CostChange { productId: string; at: number; by: string; was: number; now: number; why: 'hand' | 'purchase' | 'undo'; num?: number }
/** What undoing a purchase does to the costs; read it before `undoPurchase` changes the products. */
export const undoneCosts = (products: Product[], x: Pick<Transfer, 'num' | 'lines'>, by: string): CostChange[] => x.lines.flatMap(l => { const p = products.find(y => y.id === l.productId)
  return p && l.was !== undefined && l.was !== p.cost ? [{ productId: p.id, at: NOW, by, was: p.cost, now: l.was, why: 'undo' as const, num: x.num }] : [] })

export interface CountLine { productId: string; was: number; counted: number; /** of a unit on the day of the count */ cost: number }
/** Writes a count into stock: the warehouse gets what was counted, the product's total changes by the difference. Changes `product.stock` in place (demo data) and returns the new map. */
export function applyCount(products: Product[], extra: Extra, wh: string, lines: CountLine[]): Extra {
  const next = { ...extra }
  for (const l of lines) {
    const p = products.find(x => x.id === l.productId)
    if (!p || !Number.isInteger(l.counted) || l.counted < 0) continue
    p.stock += l.counted - qtyAt(p, wh, next)
    if (wh !== MAIN) next[p.id] = { ...next[p.id], [wh]: l.counted }
  }
  return next
}
export const countDiff = (lines: CountLine[]) => ({ changed: lines.filter(l => l.counted !== l.was).length, net: lines.reduce((s, l) => s + l.counted - l.was, 0) })

export interface Transfer { id: string; num: number; at: number; from: string; to: string; lines: Line[]; by: string; /** Undone: stays in the list, moved nothing in the end. */ undone?: boolean; /** The supplier order it came from, as it was before: undoing puts it back. */ order?: Incoming; /** What of it is still between the warehouses; none: it has all come. */ road?: Line[]; /** the end of the day it should come */ due?: number }
/** Transfers that have not come in full yet. */
export const onRoad = (list: Transfer[]) => list.filter(x => !!x.road?.length)
const minus = (lines: Line[], got: Line[]) => lines.map(l => ({ ...l, qty: l.qty - got.reduce((s, g) => g.productId === l.productId ? s + g.qty : s, 0) })).filter(l => l.qty > 0)
/** A transfer comes, whole or in part: what did not come stays on the way. The new map and the transfer, or the reason as text. */
export function arriveTransfer(products: Product[], extra: Extra, x: Transfer, got: Line[]): { extra: Extra; transfer: Transfer } | string {
  const road = x.road ?? []
  if (!got.length || got.some(g => g.qty > (road.find(l => l.productId === g.productId)?.qty ?? 0))) return 'Enter what has come, not more than was on the way'
  const r = moveStock(products, extra, ROAD, x.to, got); if (typeof r === 'string') return r
  const rest = minus(road, got); return { extra: r, transfer: { ...x, road: rest.length ? rest : undefined } }
}
/** What is still on the way goes back to the warehouse it left. If nothing had come, the transfer is marked undone. */
export function returnTransfer(products: Product[], extra: Extra, x: Transfer): { extra: Extra; transfer: Transfer } | string {
  const r = moveStock(products, extra, ROAD, x.from, x.road ?? []); if (typeof r === 'string') return r
  const came = minus(x.lines, x.road ?? []); return { extra: r, transfer: { ...x, road: undefined, ...(came.length ? { lines: came } : { undone: true }) } }
}
/** Goods ordered from a supplier that have not come yet. They are not in stock; the restock forecast counts them. */
export interface Incoming { id: string; at: number; /** the end of the day it should come; none: not known */ due?: number; to: string; lines: Line[]; by: string }
export const isOverdue = (x: { due?: number }, now = NOW) => x.due !== undefined && x.due < now
/** Units on the way: product id, units. */
export const comingIn = (list: Incoming[]) => list.reduce<Record<string, number>>((m, x) => { x.lines.forEach(l => { m[l.productId] = (m[l.productId] ?? 0) + l.qty }); return m }, {})
/** What is still on the way after `got` came; nothing left: null. */
export function afterArrival(x: Incoming, got: Line[]): Incoming | null {
  const lines = minus(x.lines, got)
  return lines.length ? { ...x, lines } : null
}
/** The purchase that can still be undone: only when nothing was moved or received after it. */
export const lastPurchase = (transfers: Transfer[]) => { const x = transfers.find(y => !y.undone); return x?.from === 'purchase' ? x : undefined }
/** Takes a purchase back: units off the warehouse and the cost on the card as it was. The new map, or the reason as text. Changes the products in place (demo data). */
export function undoPurchase(products: Product[], extra: Extra, x: Pick<Transfer, 'to' | 'lines'>): Extra | string {
  const next = takeOff(products, extra, x.to, x.lines); if (!next) return 'Some of these goods have already left the warehouse'
  for (const l of x.lines) if (l.was !== undefined) products.find(p => p.id === l.productId)!.cost = l.was
  return next
}
export interface StockCount { id: string; num: number; at: number; wh: string; lines: CountLine[]; by: string }
const P = (i: number) => PRODUCTS[i].id
// history before the demo starts: already inside the numbers above
/** Missing units at cost, a line per product of a count. Read from the counts: units of that product found by a later count, in any warehouse, take the newest losses back, so a wrong count is put right by counting again. */
export function shortTxns(counts: StockCount[]): Txn[] {
  const out: { x: StockCount; l: CountLine; qty: number }[] = []
  for (const x of [...counts].sort((a, b) => a.num - b.num)) {
    for (const l of x.lines) { let found = l.counted - l.was
      for (let i = out.length - 1; i >= 0 && found > 0; i--) if (out[i].l.productId === l.productId) { const n = Math.min(found, out[i].qty); out[i].qty -= n; found -= n } }
    for (const l of x.lines) if (l.counted < l.was) out.push({ x, l, qty: l.was - l.counted })
  }
  return out.filter(s => s.qty > 0 && s.l.cost > 0).map(({ x, l, qty }): Txn => ({ id: 'short' + x.id + l.productId, at: x.at, kind: 'loss', category: 'Stock shortage', amount: qty * l.cost, method: 'Write-off', ref: `Count No. ${x.num}: ${[...PRODUCTS, ...GONE].find(p => p.id === l.productId)?.name ?? ''} × ${qty}` }))
}
const sent = [{ productId: P(14), qty: 10 }, { productId: P(17), qty: 8 }]
export const TRANSFERS: Transfer[] = [
  { id: 'tr4', num: 4, at: NOW - DAY, from: MAIN, to: 'ff', lines: sent, road: sent, due: new Date(NOW + DAY).setHours(23, 59, 59, 999), by: 'Leon Fischer' },
  { id: 'tr3', num: 3, at: NOW - 2 * DAY, from: MAIN, to: 'shop', lines: [{ productId: P(0), qty: 6 }, { productId: P(6), qty: 4 }], by: 'Leon Fischer' },
  { id: 'tr2', num: 2, at: NOW - 9 * DAY, from: MAIN, to: 'ff', lines: [{ productId: P(1), qty: 20 }, { productId: P(5), qty: 12 }], by: 'Leon Fischer' },
  { id: 'tr1', num: 1, at: NOW - 16 * DAY, from: 'shop', to: MAIN, lines: [{ productId: P(3), qty: 3 }], by: 'Dana Whitlock' },
]
export const COUNTS: StockCount[] = [
  { id: 'sc2', num: 2, at: NOW - 6 * DAY, wh: 'shop', lines: [{ productId: P(0), was: 9, counted: 8, cost: PRODUCTS[0].cost }, { productId: P(3), was: 2, counted: 2, cost: PRODUCTS[3].cost }, { productId: P(6), was: 11, counted: 11, cost: PRODUCTS[6].cost }], by: 'Aiko Tanaka' },
  { id: 'sc1', num: 1, at: NOW - 30 * DAY, wh: MAIN, lines: [{ productId: P(2), was: 64, counted: 66, cost: PRODUCTS[2].cost }, { productId: P(4), was: 30, counted: 27, cost: PRODUCTS[4].cost }, { productId: P(7), was: 18, counted: 18, cost: PRODUCTS[7].cost }], by: 'Leon Fischer' },
]

// Promotions: a discount on one product, or on every product of a category, between two days. Demo only: the price goes into new orders made by hand and, as a demo, to the shops (src/feed.ts).
export interface Promo { id: string; productId: string; /** set: the whole category, productId is '' */ category?: string; /** set: all variants of one product (Family.key), productId is '' */ group?: string; pct: number; from: number; to: number }
type Covered = Pick<Promo, 'productId' | 'category' | 'group'>
const covers = (p: Covered, x: Product) => p.category ? p.category === x.category : p.group ? p.group === (x.group ?? x.id) : p.productId === x.id
/** The products a promotion covers: one, the variants of one, or the whole category as it is now. A removed product counts only when there is no other, for promotions that are over. */
export const promoProducts = (p: Covered) => { const l = PRODUCTS.filter(x => covers(p, x)); return l.length ? l : GONE.filter(x => covers(p, x)) }
export type PromoState = 'on' | 'soon' | 'over'
export const promoState = (p: Promo, now = NOW): PromoState => now < p.from ? 'soon' : now > p.to ? 'over' : 'on'
export const promoFor = (promos: Promo[], x: Product, now = NOW) => promos.find(p => covers(p, x) && promoState(p, now) === 'on')
export const promoPrice = (price: number, pct: number) => Math.round(price * (100 - pct)) / 100
/** The price to put into a new order: the promo price while a promotion is on. */
/** The same, but not below the minimum price of the card. */
export const promoFloor = (price: number, pct: number, min?: number) => Math.max(promoPrice(price, pct), Math.min(min ?? 0, price))
export const priceNow = (promos: Promo[], p: Product, now = NOW) => { const pr = promoFor(promos, p, now); return pr ? promoFloor(p.price, pr.pct, p.minPrice) : p.price }
/** Returns the new list, or the reason as text when the promotion cannot be started. */
export function addPromo(promos: Promo[], x: Omit<Promo, 'id'>, now = NOW): Promo[] | string {
  if (!x.productId && !x.category && !x.group) return 'Pick a product'
  if (!Number.isInteger(x.pct) || x.pct < 1 || x.pct > 90) return 'The discount is a whole number from 1 to 90'
  if (!(x.to > x.from)) return 'The last day is before the first one'
  if (x.to < now) return 'These days have already passed'
  if (promoProducts(x).some(p => p.minPrice !== undefined && promoPrice(p.price, x.pct) < p.minPrice - .001)) return 'With this discount a price falls below the minimum one on the card'
  // one product never sits in two promotions at once, so there is no question which discount wins
  const mine = promoProducts(x)
  if (promos.some(p => promoState(p, now) !== 'over' && p.from <= x.to && x.from <= p.to && mine.some(y => covers(p, y)))) return x.category ? 'A product of this category already has a promotion on these days' : x.group ? 'A variant of this product already has a promotion on these days' : 'This product already has a promotion on these days'
  return [{ ...x, id: 'pr' + (promos.length + 1) }, ...promos]
}
/** A running promotion ends now and stays in the list; one that has not started is removed. */
export const endPromo = (promos: Promo[], id: string, now = NOW) => promos.flatMap(p => p.id !== id ? [p] : promoState(p, now) === 'on' ? [{ ...p, to: now - 1 }] : promoState(p, now) === 'soon' ? [] : [p])
const day0 = (at: number) => new Date(at).setHours(0, 0, 0, 0)
export const PROMOS: Promo[] = [
  { id: 'pr3', productId: P(5), pct: 20, from: day0(NOW + 5 * DAY), to: day0(NOW + 12 * DAY) + DAY - 1 },
  { id: 'pr2', productId: P(2), pct: 15, from: day0(NOW - 3 * DAY), to: day0(NOW + 4 * DAY) + DAY - 1 },
  { id: 'pr1', productId: P(8), pct: 10, from: day0(NOW - 20 * DAY), to: day0(NOW - 13 * DAY) + DAY - 1 },
]

// Promo codes: a percent off a whole order, typed by the manager in the new order form. Demo only: no shop or marketplace knows them.
export interface PromoCode { code: string; pct: number; /** end of the last day; none: no end */ to?: number; /** uses before the demo; those of the orders at hand are added by withUses */ used: number; /** most orders it may be used in */ limit?: number; /** least goods total, dollars */ min?: number }
export const codeOver = (c: PromoCode, now = NOW) => c.to !== undefined && now > c.to
/** The codes with their uses counted from the orders, so a cancelled order gives its use back whichever way it was cancelled. */
export const withUses = (codes: PromoCode[], orders: Pick<Order, 'promoCode' | 'status'>[]) => codes.map(c => ({ ...c, used: c.used + orders.filter(o => o.promoCode === c.code && o.status !== 'cancelled').length }))
export const codeSpent = (c: PromoCode) => c.limit !== undefined && c.used >= c.limit
/** The goods of the order reach the least total of the code. */
export const codeFits = (c: PromoCode, sub: number) => !c.min || sub >= c.min
/** This buyer already has an order with the code. A cancelled order gives the code back. */
export const codeTaken = (c: PromoCode, customerId: string, orders: Pick<Order, 'promoCode' | 'customerId' | 'status'>[]) => orders.some(o => o.promoCode === c.code && o.customerId === customerId && o.status !== 'cancelled')
/** The code for what was typed, or the reason as text. */
export function readCode(codes: PromoCode[], text: string, now = NOW): PromoCode | string {
  const c = codes.find(x => x.code === text.trim().toUpperCase())
  return !c ? 'There is no such promo code' : codeOver(c, now) ? 'This promo code is over' : codeSpent(c) ? 'This promo code has been used up' : c
}
/** Money off an order: the percent of the goods, to the cent. */
export const codeOff = (sub: number, pct: number) => Math.round(sub * pct) / 100
/** How much can still be taken off each line before its product gets cheaper than the minimum price on the card. */
const room = (i: OrderItem) => { const min = (PRODUCTS.find(p => p.id === i.productId) ?? GONE.find(p => p.id === i.productId))?.minPrice; return min === undefined ? i.qty * i.price : Math.max(0, i.qty * (i.price - min)) }
/** The same by lines: each gives its percent, but stops at the minimum price. What is cut off one line is not moved to the others. */
export function itemsOff(items: OrderItem[], pct: number): number {
  const full = codeOff(items.reduce((s, i) => s + i.qty * i.price, 0), pct), held = items.reduce((s, i) => s + Math.min(i.qty * i.price * pct / 100, room(i)), 0)
  return Math.min(full, held < full - .005 ? Math.floor(held * 100 + 1e-6) / 100 : full)
}
/** Returns the new list, or the reason as text. */
export function addCode(codes: PromoCode[], x: { code: string; pct: number; to?: number; limit?: number; min?: number }, now = NOW): PromoCode[] | string {
  const code = x.code.trim().toUpperCase()
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return 'A code is 3 to 20 Latin letters and digits'
  if (!Number.isInteger(x.pct) || x.pct < 1 || x.pct > 90) return 'The discount is a whole number from 1 to 90'
  if (x.to !== undefined && x.to < now) return 'These days have already passed'
  if (x.limit !== undefined && (!Number.isInteger(x.limit) || x.limit < 1)) return 'The limit is a whole number from 1'
  if (x.min !== undefined && !(x.min >= 0)) return 'The least total cannot be below zero'
  if (codes.some(c => c.code === code)) return 'There is already such a code'
  return [{ code, pct: x.pct, to: x.to, used: 0, limit: x.limit, min: x.min || undefined }, ...codes]
}
export const CODES: PromoCode[] = [
  { code: 'WELCOME10', pct: 10, used: 34, min: usd(20) },
  { code: 'XMAS15', pct: 15, to: day0(NOW + 6 * DAY) + DAY - 1, used: 12, limit: 100 },
  { code: 'BLOG5', pct: 5, used: 20, limit: 20 },
  { code: 'AUTUMN20', pct: 20, to: day0(NOW - 25 * DAY) + DAY - 1, used: 57 },
]

// --- Changing the goods of an order that has not left yet
/** Why the goods of an order cannot be changed, or '' when they can. */
export const itemsLocked = (o: Pick<Order, 'id' | 'status' | 'pay'>) => !notShipped(o) ? 'The goods can be changed only until the order ships.'
  : o.pay === 'paid' || o.pay === 'refunded' ? 'The order is already paid. To change the goods, refund it and create a new one.' : ''
/** The order with other goods: what to patch, or the reason it cannot be done. A promo code is counted again and falls off below its least total or when the minimum prices leave nothing to take off; any other discount stays as it was, as far as the minimum prices let it. */
export function withItems(o: Order, items: OrderItem[], codes: Pick<PromoCode, 'code' | 'pct' | 'min'>[]): Pick<Order, 'items' | 'discount' | 'total' | 'promoCode'> | string {
  const why = itemsLocked(o); if (why) return why
  if (!items.length || items.some(i => !Number.isInteger(i.qty) || i.qty < 1)) return 'Leave at least one item'
  const sum = (l: OrderItem[]) => l.reduce((s, i) => s + i.qty * i.price, 0), sub = sum(items), was = sum(o.items), code = codes.find(c => c.code === o.promoCode)
  const keeps = !code || !code.min || sub >= code.min
  const discount = !o.promoCode ? Math.min(o.discount, Math.floor(items.reduce((s, i) => s + room(i), 0) * 100 + 1e-6) / 100) : !keeps ? 0 : itemsOff(items, code?.pct ?? (was ? Math.round(o.discount / was * 100) : 0))
  const total = kop(sub + o.shipping - discount)
  if (o.prepaid && total <= o.prepaid) return 'The new total must stay above the prepayment. Return a part of it first.'
  return { items, discount, promoCode: keeps && discount > 0 ? o.promoCode : undefined, total }
}
/** Units each product gains or loses in the reserve when the goods change; nothing for an imported order. */
export const reserveShift = (o: Pick<Order, 'id' | 'items'>, items: OrderItem[]): Line[] => imported(o) ? []
  : [...new Set([...o.items, ...items].map(i => i.productId))].map(id => { const n = (l: OrderItem[]) => l.reduce((s, i) => i.productId === id ? s + i.qty : s, 0); return { productId: id, qty: n(items) - n(o.items) } }).filter(l => l.qty)

// --- Taking a product or a variant out of the catalogue
/** Why it has to stay, or '' when it can go. A promotion on all variants holds only the last of them (`leaving` is all that goes). Units in stock do not hold it: they are written off (see `writeOff`). */
export function whyStays(p: Product, x: { orders: Order[]; transfers: Transfer[]; incoming: Incoming[]; promos: Promo[] }, now = NOW, leaving = [p]): string {
  if (x.orders.some(o => !imported(o) && o.items.some(i => i.productId === p.id) && (notShipped(o) || o.status === 'shipped' || toReceive(o) || o.held))) return 'It is in orders that are not closed yet'
  if (onRoad(x.transfers).some(y => y.road!.some(l => l.productId === p.id))) return 'Units of it are on the way between warehouses'
  if (x.incoming.some(y => y.lines.some(l => l.productId === p.id))) return 'A supplier is to bring it: receive or cancel that delivery first'
  if (x.promos.some(y => promoState(y, now) !== 'over' && (y.productId === p.id || !!y.group && covers(y, p) && !promoProducts(y).some(v => !leaving.includes(v))))) return 'It has a promotion: end it first'
  return ''
}
/** Never sold, moved or counted: a card made by mistake, whose units are only a typed number. */
export const untouched = (p: Product, x: { orders: Order[]; transfers: Transfer[]; counts: StockCount[] }) => p.id.startsWith('n') && !x.orders.some(o => o.items.some(i => i.productId === p.id)) && ![...x.transfers, ...x.counts].some(y => y.lines.some((l: { productId: string }) => l.productId === p.id))
/** Counts to zero of what is left in every warehouse: Money then shows the units as a shortage. */
export const writeOff = (list: Product[], extra: Extra): { wh: string; lines: CountLine[] }[] => openWh().map(w => ({ wh: w.id, lines: list.flatMap(p => { const was = qtyAt(p, w.id, extra); return was > 0 ? [{ productId: p.id, was, counted: 0, cost: p.cost }] : [] }) })).filter(c => c.lines.length)
