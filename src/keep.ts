// Changes to the catalogue kept in this browser: products made here, changed cards, removed ones, their shops and photos.
// IndexedDB, because photos do not fit into localStorage. Orders, stock movements and money start anew on a reload, so a product comes back with the stock it was made with.
// shortcut: the last open tab wins and nothing leaves this browser; move it to the server together with the catalogue.
import { PRODUCTS, GONE, LISTINGS, ORDERS, cardInfo, type Listings, type Product } from './data.ts'
import { keepCost, whyStays, TRANSFERS } from './stock.ts'
import { FILES } from './photos.ts'
import { usd } from './i18n.ts'

type Card = Partial<Product>
export interface Kept { /** as they were made, stock included */ own: Record<string, Product>; edited: Record<string, Card>; removed: string[]; listings: Listings; photos: Record<string, Blob>; /** money is in hryvnias; without the mark it was kept when money was in dollars */ uah?: true }
const empty = (): Kept => ({ uah: true, own: {}, edited: {}, removed: [], listings: {}, photos: {} })
let kept = empty()
const card = (p: Product): Card => ({ name: p.name, sku: p.sku, category: p.category, price: p.price, photos: p.photos, noPhoto: p.noPhoto, group: p.group, base: p.base, opts: p.opts, ...cardInfo(p) })
/** What was kept in dollars, in hryvnias. */
export function toUah(k: Kept): Kept {
  if (k.uah) return k
  const sums = <T extends object>(x: T): T => Object.fromEntries(Object.entries(x).map(([f, v]) => [f, ['price', 'cost', 'oldPrice', 'minPrice'].includes(f) && typeof v === 'number' ? usd(v) : v])) as T
  const all = <T extends object>(r: Record<string, T>) => Object.fromEntries(Object.entries(r).map(([id, x]) => [id, sums(x)]))
  return { ...k, uah: true, own: all(k.own), edited: all(k.edited), listings: Object.fromEntries(Object.entries(k.listings).map(([id, row]) => [id, all(row as Record<string, object>) as typeof row])) }
}
export const hasKept = (k = kept) => Object.keys(k.own).length + Object.keys(k.edited).length + k.removed.length + Object.keys(k.listings).length > 0

/** Puts what was kept on top of the demo catalogue. `urls`: the photo addresses of the last visit and the ones they have now. */
export function applyKept(k: Kept, urls: Record<string, string> = {}): Kept {
  const now = <T extends Card>(x: T): T => x.photos ? { ...x, photos: x.photos.map(u => urls[u] ?? u).filter(u => !u.startsWith('blob:') || Object.values(urls).includes(u)) } : x
  const own = Object.fromEntries(Object.entries(k.own).filter(([id]) => !k.removed.includes(id)).map(([id, p]) => [id, now(p)])), edited = Object.fromEntries(Object.entries(k.edited).map(([id, c]) => [id, now(c)]))
  for (const [id, c] of Object.entries(edited)) { const p = PRODUCTS.find(x => x.id === id); if (!p) continue
    if (c.cost !== undefined) ORDERS.splice(0, ORDERS.length, ...keepCost(ORDERS, p))   // shipped orders keep the cost they had
    Object.assign(p, c) }
  PRODUCTS.push(...Object.values(own).map(p => ({ ...p })))
  // the orders of the demo are open again after a reload: what they need stays in the catalogue
  const removed = k.removed.filter(id => { const p = PRODUCTS.find(x => x.id === id); return !!p && !whyStays(p, { orders: ORDERS, transfers: TRANSFERS, incoming: [], promos: [] }) })
  for (const id of removed) GONE.push(...PRODUCTS.splice(PRODUCTS.findIndex(p => p.id === id), 1))
  Object.assign(LISTINGS, k.listings)
  return { uah: true, own, edited, removed, listings: k.listings, photos: Object.fromEntries(Object.entries(k.photos).map(([u, b]) => [urls[u] ?? u, b])) }
}

const db = <T>(mode: IDBTransactionMode, act: (s: IDBObjectStore) => IDBRequest<T>) => new Promise<T>((ok, no) => {
  const r = indexedDB.open('mirta-catalog', 1)
  r.onupgradeneeded = () => r.result.createObjectStore('kept')
  r.onerror = () => no(r.error)
  r.onsuccess = () => { const d = r.result, tx = d.transaction('kept', mode), q = act(tx.objectStore('kept'))
    tx.oncomplete = () => { d.close(); ok(q.result) }; tx.onerror = tx.onabort = () => { d.close(); no(tx.error) } }
})
/** Called once, before the first screen is drawn. A browser that blocks the storage, or is too slow with it, gets the plain demo. */
export async function restore() {
  try {
    const k = await Promise.race([db<Kept | undefined>('readonly', s => s.get('catalog')), new Promise<undefined>(ok => setTimeout(ok, 2000))])
    if (!k) return
    const urls = Object.fromEntries(Object.entries(k.photos).map(([u, b]) => [u, URL.createObjectURL(b)]))
    for (const [u, b] of Object.entries(k.photos)) FILES.set(urls[u], b)
    kept = applyKept(toUah(k), urls)
  } catch (e) { console.warn('The catalogue kept in this browser could not be read', e) }
}
let last: Promise<unknown> = Promise.resolve()
function save() {
  const used = new Set([...Object.values(kept.own), ...Object.values(kept.edited)].flatMap(p => p.photos ?? []))
  kept.photos = Object.fromEntries([...FILES].filter(([u]) => used.has(u)))
  const doc = structuredClone(kept)
  last = last.then(() => db('readwrite', s => s.put(doc, 'catalog'))).catch(() => { window.dispatchEvent(new Event('mirta-not-kept')) })
}
export const keepMade = (list: Product[]) => { for (const p of list) kept.own[p.id] = { ...p }; save() }
export const keepCards = (list: Product[]) => { for (const p of list) if (kept.own[p.id]) Object.assign(kept.own[p.id], card(p)); else kept.edited[p.id] = { ...kept.edited[p.id], ...card(p) }; save() }
export const keepTypedCost = (p: Product) => { if (kept.own[p.id]) kept.own[p.id].cost = p.cost; else kept.edited[p.id] = { ...kept.edited[p.id], cost: p.cost }; save() }
export const keepRemoved = (ids: string[], removed: boolean) => { kept.removed = kept.removed.filter(id => !ids.includes(id)); if (removed) kept.removed.push(...ids); save() }
export const keepListings = (all: Listings) => { const ids = Object.keys(all).filter(id => all[id] !== (kept.listings[id] ?? LISTINGS[id])); if (!ids.length) return; for (const id of ids) kept.listings[id] = all[id]; save() }
/** Back to the demo catalogue: what was kept is deleted, the page starts anew. */
export async function forgetAll() { await last; await db('readwrite', s => s.clear()); location.reload() }
