// The seller's details for documents and the demo receipt. No React.
// Demo only: nothing goes to the tax office or a cash register service; the details stay in this browser.
import { SELLER, type Order } from './data.ts'
import { kop } from './i18n.ts'

export type Seller = typeof SELLER
/** A Ukrainian IBAN: UA, 27 digits, the check digits fit (remainder 1 after division by 97). */
export function ibanOk(text: string): boolean {
  const s = text.replace(/\s/g, '').toUpperCase(); if (!/^UA\d{27}$/.test(s)) return false
  return [...(s.slice(4) + '3010' + s.slice(2, 4))].reduce((r, d) => (r * 10 + +d) % 97, 0) === 1   // U is 30, A is 10
}
/** A sole trader has a personal tax number of 10 digits with a check digit, a company a code of 8. */
export function taxIdOk(id: string, kind: Seller['kind']): boolean {
  if (kind === 'company') return /^\d{8}$/.test(id)
  if (!/^\d{10}$/.test(id) || /^(\d)\1+$/.test(id)) return false
  const sum = [-1, 5, 7, 9, 4, 6, 10, 5, 7].reduce((s, w, i) => s + w * +id[i], 0)
  return ((sum % 11) + 11) % 11 % 10 === +id[9]
}
export const ibanShown = (s: string) => s.replace(/\s/g, '').replace(/(.{4})(?=.)/g, '$1 ')
/** What is wrong with the details, by field. */
export const sellerErrors = (x: Seller): Partial<Record<keyof Seller, string>> => ({ ...(x.legal.trim().length < 5 ? { legal: 'Enter the full name as in the register' } : {}),
  ...(taxIdOk(x.taxId.trim(), x.kind) ? {} : { taxId: x.kind === 'fop' ? 'A tax number has 10 digits, check them' : 'A company code has 8 digits' }),
  ...(ibanOk(x.iban) ? {} : { iban: 'An IBAN is UA and 27 digits, check them' }), ...(x.address.trim().length < 5 ? { address: 'Enter the address' } : {}) })
const KEY = 'mirta-seller', FIELDS = ['kind', 'legal', 'taxId', 'iban', 'bank', 'address', 'email', 'vat'] as const
const DEMO = { ...SELLER }
export function saveSeller(x: Seller): boolean {
  if (Object.keys(sellerErrors(x)).length) return false
  Object.assign(SELLER, { ...x, legal: x.legal.trim(), taxId: x.taxId.trim(), iban: x.iban.replace(/\s/g, '').toUpperCase(), demo: false })
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(FIELDS.map(f => [f, SELLER[f]])))) } catch { /* storage may be blocked */ }
  return true
}
export function resetSeller() { Object.assign(SELLER, DEMO); try { localStorage.removeItem(KEY) } catch { /* storage may be blocked */ } }
try { const k = JSON.parse(localStorage.getItem(KEY) ?? 'null'); if (k && !Object.keys(sellerErrors({ ...DEMO, ...k })).length) Object.assign(SELLER, k, { demo: false }) } catch { /* Node, or the storage is blocked or spoiled: the demo details stay */ }

// --- Receipts
export interface Receipt { at: number; no: number; kind: 'sale' | 'return'; sum: number; way: string; /** On a return: units given back, by line of the order; missing when a prepayment went back. */ back?: number[] }
/** Money of the buyer the shop holds now. */
const held = (o: Order) => o.pay === 'refunded' ? 0 : o.pay === 'paid' ? o.total - (o.refunded ?? 0) : o.prepaid ?? 0
/** What has no receipt yet: above zero a sale, below zero a return. */
export const receiptDue = (o: Order) => kop(held(o) - (o.receipts ?? []).reduce((s, r) => s + (r.kind === 'sale' ? r.sum : -r.sum), 0))
/** The next receipt of an order, or null when all its money has one. */
export function nextReceipt(o: Order, orders: Order[], way: string, at: number, back?: number[]): Receipt | null {
  const due = receiptDue(o)
  return due ? { at, no: Math.max(0, ...orders.flatMap(x => (x.receipts ?? []).map(r => r.no))) + 1, kind: due > 0 ? 'sale' : 'return', sum: Math.abs(due), way,
    ...(due < 0 && (o.pay === 'paid' || o.pay === 'refunded') ? { back: back ?? (o.status === 'returned' || !held(o) ? backLeft(o) : o.items.map(() => 0)) } : {}) } : null
}
/** Units no return receipt has named yet, by line of the order. */
export const backLeft = (o: Order) => o.items.map((it, i) => it.qty - (o.receipts ?? []).reduce((s, r) => s + (r.back?.[i] ?? 0), 0))
/** How the sum of a return receipt is made up: the goods at their price less their share of the discount, and what the money differs by. `before`: the receipts issued earlier. */
export function returnParts(o: Order, r: Pick<Receipt, 'sum' | 'back'>, before: Receipt[]) {
  const worth = (n: number[]) => o.items.reduce((s, it, i) => s + it.price * (n[i] ?? 0), 0), all = worth(o.items.map(i => i.qty)), past = before.filter(x => x.back)
  const cut = (v: number) => all ? kop(o.discount * v / all) : 0   // counted from the running total, so the shares add up to the whole discount
  const done = past.reduce((s, x) => s + worth(x.back!), 0), goods = worth(r.back ?? []), discount = kop(cut(done + goods) - cut(done)), rest = kop(r.sum - goods + discount)
  const ahead = Math.max(0, kop(past.reduce((s, x) => s + x.sum, 0) - done + cut(done))), earlier = Math.min(ahead, Math.max(0, -rest))
  return { goods: kop(goods), discount, /** Money above the goods: delivery, a price cut. */ other: Math.max(0, rest), /** Went back earlier without goods. */ earlier, /** The shop kept it. */ withheld: kop(Math.max(0, -rest) - earlier) }
}
export const receiptNo = (n: number) => 'DEMO-' + String(n).padStart(6, '0')
