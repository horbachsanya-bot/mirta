// Import from another system: reads a CSV export, finds the columns by their names and builds buyers and orders. No React.
import { NOW, ME, PRODUCTS, phoneKey, type ChannelId, type Customer, type Order, type OrderStatus, type PayStatus } from './data.ts'
import { fromShown, t } from './i18n.ts'

export interface Table { head: string[]; rows: string[][] }
/** Splits an export into cells; the separator is taken from the header line. A quoted cell may hold line breaks; empty rows are left out. */
export function parseTable(text: string): Table {
  const s = text.replace(/^\uFEFF/, '').trimStart(), first = s.split(/\r?\n/, 1)[0], sep = ['\t', ';', ','].find(x => first.includes(x)) ?? ','
  const all: string[][] = [[]]; let cell = '', q = false
  const put = () => { all[all.length - 1].push(cell.trim()); cell = '' }
  for (let i = 0; i < s.length; i++) { const ch = s[i]
    if (q) { if (ch !== '"') cell += ch; else if (s[i + 1] === '"') { cell += '"'; i++ } else q = false }
    else if (ch === '"' && !cell.trim()) { q = true; cell = '' }   // a quote inside a cell is just a sign, as in 5"
    else if (ch === sep) put()
    else if (ch === '\n') { put(); all.push([]) } else cell += ch }
  put()
  const [head = [], ...rows] = all.filter(r => r.some(Boolean))
  return { head, rows }
}
/** The text of a chosen file; older exports are not in UTF-8. */
export async function readText(f: File) { const buf = await f.arrayBuffer(); try { return new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { return new TextDecoder('windows-1251').decode(buf) } }

export type ImportKind = 'customers' | 'orders'
const F = {
  phone: { label: 'Phone', words: /phone|mobile|тел|моб/i }, email: { label: 'Email', words: /mail|пошт|почт/i }, city: { label: 'City', words: /city|town|міст|город/i },
  tags: { label: 'Tags', words: /tag|label|міт|мет|тег/i }, name: { label: 'Buyer name', words: /name|customer|buyer|client|contact|піб|ім|клієнт|покуп|фио|имя|клиент/i },
  sku: { label: 'SKU', words: /sku|артикул|код/i }, qty: { label: 'Quantity', words: /qty|quantity|кільк|к-сть|кол/i }, price: { label: 'Price per unit', words: /price|ціна|цена/i },
  pay: { label: 'Payment', words: /pay|оплат|сплат/i }, status: { label: 'Status', words: /status|статус|стан/i }, date: { label: 'Date', words: /date|created|дата|створ|создан/i },
  product: { label: 'Product name', words: /product|item|товар|назва|наимен|позиц/i }, num: { label: 'Order number', words: /^(№|#|id)$|order|number|номер|замовл|заказ/i },
}
type FieldId = keyof typeof F
/** Fields of each kind, in the order they claim a column: narrow names first, so "Order date" goes to the date and "Product price" to the price. */
export const FIELDS: Record<ImportKind, FieldId[]> = { customers: ['phone', 'email', 'city', 'tags', 'name'], orders: ['sku', 'qty', 'price', 'pay', 'status', 'date', 'phone', 'email', 'city', 'product', 'num', 'name'] }
export const fieldLabel = (f: string) => F[f as FieldId].label
export type ColMap = Record<string, number>
export function guessColumns(head: string[], kind: ImportKind): ColMap {
  const taken = new Set<number>(), map: ColMap = {}
  for (const f of FIELDS[kind]) { const i = head.findIndex((h, n) => !taken.has(n) && F[f].words.test(h)); map[f] = i; if (i >= 0) taken.add(i) }
  return map
}

const STATUS: [RegExp, OrderStatus][] = [[/return|поверн|возврат/i, 'returned'], [/cancel|refus|скасов|відмов|отмен|отказ/i, 'cancelled'], [/deliver|complete|done|викон|доставл|заверш|успіш|отриман|получ/i, 'delivered'],
  [/ship|sent|відправ|отправ|дороз/i, 'shipped'], [/pack|комплект|збира|пакує|упаков/i, 'packing'], [/confirm|process|підтвердж|подтвержд|оброб/i, 'confirmed'], [/new|нов/i, 'new']]
const statusOf = (s: string): OrderStatus => STATUS.find(([re]) => re.test(s))?.[1] ?? 'delivered'   // history from another system is mostly finished orders
const payOf = (s: string, st: OrderStatus): PayStatus => /cod|післяплат|наложен|накладен/i.test(s) ? 'cod' : /unpaid|не\s?(оплач|сплач)|очіку|ожида/i.test(s) ? 'unpaid' : /refund/i.test(s) ? 'refunded' : /paid|оплач|сплач/i.test(s) ? 'paid'
  : st === 'delivered' || st === 'shipped' ? 'paid' : st === 'returned' ? 'refunded' : 'unpaid'
const dateOf = (s: string) => { const m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})(?:[ ,T]+(\d{1,2}):(\d{2}))?/)
  const at = m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] ?? 12), +(m[5] ?? 0)).getTime() : Date.parse(s)
  return Number.isFinite(at) ? Math.min(at, NOW) : NOW }
const amount = (s: string) => Number(s.replace(/[^\d.,-]/g, '').replace(',', '.') || NaN)
const hueOf = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7)

export interface ImportResult { customers: Customer[]; orders: Order[]; skipped: { line: number; why: string }[] }
/** Builds what the file would add. Existing buyers are found by phone or email and are not added twice; amounts are in the currency of the interface. */
export function readImport(tb: Table, map: ColMap, kind: ImportKind, channel: ChannelId, existing: Customer[], orders: Order[]): ImportResult {
  const res: ImportResult = { customers: [], orders: [], skipped: [] }
  const cell = (r: string[], f: string) => map[f] >= 0 ? (r[map[f]] ?? '').trim() : ''
  const known = new Map<string, Customer>()
  const keysOf = (phone: string, email: string) => [phoneKey(phone) && 'p:' + phoneKey(phone), email && 'e:' + email.toLowerCase()].filter(Boolean) as string[]
  existing.filter(c => !c.mergedInto).forEach(c => keysOf(c.phone, c.email).forEach(k => { if (!known.has(k)) known.set(k, c) }))
  const buyer = (r: string[]): { c?: Customer; old?: boolean } => {
    const name = cell(r, 'name'), phone = cell(r, 'phone'), email = cell(r, 'email'), ks = keysOf(phone, email)
    const hit = ks.map(k => known.get(k)).find(Boolean) ?? (ks.length ? undefined : res.customers.find(c => name && c.name.toLowerCase() === name.toLowerCase()))
    if (hit) return { c: hit, old: !res.customers.includes(hit) }
    if (!name) return {}
    const c: Customer = { id: 'i' + (existing.length + res.customers.length + 1), name, phone, email, city: cell(r, 'city'), country: '', channel, orders: 0, spent: 0, lastOrder: 0, hue: hueOf(name),
      tags: cell(r, 'tags').split(/[,|]/).map(x => x.trim()).filter(Boolean) }
    res.customers.push(c); ks.forEach(k => known.set(k, c)); return { c }
  }
  if (kind === 'customers') {
    tb.rows.forEach((r, i) => { const b = buyer(r)
      if (!b.c) res.skipped.push({ line: i + 2, why: t('No buyer name') })
      else if (b.old) res.skipped.push({ line: i + 2, why: t('Already in Mirta: {0}', b.c.name) })
      else if (res.customers.indexOf(b.c) !== res.customers.length - 1) res.skipped.push({ line: i + 2, why: t('Repeats a row above: {0}', b.c.name) }) })
    return res
  }
  // one order per order number; rows without a number are separate orders
  const groups = new Map<string, { r: string[]; line: number }[]>()
  tb.rows.forEach((r, i) => { const k = cell(r, 'num') || 'row' + i; groups.set(k, [...(groups.get(k) ?? []), { r, line: i + 2 }]) })
  let num = Math.max(0, ...orders.map(o => o.num))
  const find = (r: string[]) => { const sku = cell(r, 'sku').toLowerCase(), name = cell(r, 'product').toLowerCase()
    return PRODUCTS.find(p => sku && p.sku.toLowerCase() === sku) ?? PRODUCTS.find(p => name && (p.name.toLowerCase() === name || t(p.name).toLowerCase() === name)) }
  for (const [key, rows] of groups) {
    const { r, line } = rows[0], bad = rows.find(x => !find(x.r))
    if (bad) { res.skipped.push({ line: bad.line, why: t('Product not found: {0}', cell(bad.r, 'sku') || cell(bad.r, 'product') || t('empty')) }); continue }
    const b = buyer(r)
    if (!b.c) { res.skipped.push({ line, why: t('No buyer name') }); continue }
    const items = rows.map(x => { const p = find(x.r)!, price = amount(cell(x.r, 'price')), qty = Math.round(amount(cell(x.r, 'qty')))
      return { productId: p.id, qty: qty > 0 ? qty : 1, price: price > 0 ? +fromShown(price).toFixed(4) : p.price } })
    const status = statusOf(cell(r, 'status')), at = dateOf(cell(r, 'date')), total = items.reduce((s, i) => s + i.qty * i.price, 0)
    res.orders.push({ id: 'imp' + (orders.length + res.orders.length + 1), num: ++num, createdAt: at, customerId: b.c.id, channel, status, pay: payOf(cell(r, 'pay'), status), items, shipping: 0, discount: 0, total,
      carrier: '', tracking: '', managerId: ME.id, note: '', events: [{ at, text: key.startsWith('row') ? 'Imported from a file' : `Imported from a file, old number ${key}` }] })
  }
  return res
}
/** Adds the imported orders to the buyers' counts; the store calls it once when the import is confirmed. */
export function countImported(r: ImportResult, all: Customer[]) {
  for (const o of r.orders) { const c = all.find(x => x.id === o.customerId); if (!c) continue
    c.orders++; if (o.status !== 'cancelled' && o.status !== 'returned') c.spent += o.total; c.lastOrder = Math.max(c.lastOrder, o.createdAt) }
}

export const EXAMPLES: Record<ImportKind, string> = {
  customers: 'ПІБ;Телефон;Email;Місто;Мітки\nНаталія Гриценко;+380 50 412 77 90;n.grytsenko@mail.example;Вінниця;VIP\nБогдан Савчук;067 220 15 08;;Тернопіль;\nОлена Шевченко;+380 67 310 20 41;;Київ;\n;+380 93 111 22 33;;Луцьк;',
  orders: 'Номер;Дата;Клієнт;Телефон;Артикул;Кількість;Статус\n7001;12.11.2026;Наталія Гриценко;+380 50 412 77 90;KI-1040;2;Виконано\n7001;12.11.2026;Наталія Гриценко;+380 50 412 77 90;HO-1061;1;Виконано\n7002;03.12.2026 14:20;Олена Шевченко;+380 67 310 20 41;ST-1103;3;Відмова\n7003;20.12.2026;Роман Діденко;+380 63 700 41 12;XX-999;1;Новий',
}
