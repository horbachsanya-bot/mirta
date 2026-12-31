// Rules of the catalogue screen: filters, changes to many products at once, products from a file and into a file. No React.
import { GONE, P_STATUS, lowAt, OPTIONS, PRODUCTS, families, listingSummary, optionsOf, productErrors, productGaps, publishListing, suggestSku, variantName, type ChannelId, type Family, type Listing, type Listings, type Product, type ProductInput } from './data.ts'
import { priceNow, promoFor, type Promo } from './stock.ts'
import { parseTable, type ColMap, type Table } from './importer.ts'
import { cur, fromShown, getLocale, t, toShown } from './i18n.ts'

// --- Filters
export type StockState = 'in' | 'low' | 'out'
export const freeOf = (p: Product) => p.stock - p.reserved
export const stateOf = (p: Product): StockState => freeOf(p) <= 0 ? 'out' : freeOf(p) < lowAt(p) ? 'low' : 'in'
/** What is picked over the catalogue; prices as typed, in the shown currency, margins in percent. */
export interface Pick { q: string; cat: string[]; attr: string[]; stock: string[]; shop: string[]; mark: string[]; supp: string[]; lo: string; hi: string; mlo: string; mhi: string }
export const NO_PICK: Pick = { q: '', cat: [], attr: [], stock: [], shop: [], mark: [], supp: [], lo: '', hi: '', mlo: '', mhi: '' }
/** How many filters are set; the search field is not one of them. */
export const picked = (f: Pick) => [f.cat, f.attr, f.stock, f.shop, f.mark, f.supp].filter(x => x.length).length + (f.lo || f.hi ? 1 : 0) + (f.mlo || f.mhi ? 1 : 0)
export const MARKS: { id: string; label: string; group: string; is: (p: Product, promos: Promo[]) => boolean }[] = [
  { id: 'promo', label: 'On promotion', group: 'Promotion', is: (p, l) => !!promoFor(l, p) }, { id: 'full', label: 'Without a promotion', group: 'Promotion', is: (p, l) => !promoFor(l, p) },
  { id: 'photo', label: 'No photo', group: 'The card lacks', is: p => !p.photos?.length }, { id: 'desc', label: 'No description', group: 'The card lacks', is: p => !p.desc },
  { id: 'barcode', label: 'No barcode', group: 'The card lacks', is: p => !p.barcode }, { id: 'weight', label: 'No weight', group: 'The card lacks', is: p => !p.weight },
  ...(['active', 'waiting', 'draft', 'archived'] as const).map(s => ({ id: 's-' + s, label: P_STATUS[s].label, group: 'Status', is: (p: Product) => (p.status ?? 'active') === s })),
]
export const margin = (l: Product[], promos: Promo[]) => 1 - l.reduce((s, p) => s + p.cost, 0) / l.reduce((s, p) => s + priceNow(promos, p), 0)
const num = (s: string) => { const c = s.replace(/[^\d.,-]/g, ''), last = Math.max(c.lastIndexOf(','), c.lastIndexOf('.')); return c ? Number(last < 0 ? c : c.slice(0, last).replace(/[.,]/g, '') + '.' + c.slice(last + 1)) : NaN }
const between = (v: number, lo: string, hi: string) => !(v < num(lo)) && !(v > num(hi))   // an empty or half-typed limit is NaN and limits nothing
/** Looks at one variant. Values of one filter add up (one attribute counts as one filter), different filters narrow each other. */
export function fits(p: Product, f: Pick, x: { listings: Listings; promos: Promo[]; buffers: Record<string, number>; options: { name: string; values: string[] }[] }): boolean {
  const q = f.q.trim().toLowerCase(), sum = () => listingSummary(p, x.listings, x.buffers[p.id] ?? 3)
  return (!f.cat.length || f.cat.includes(p.category)) && (!f.stock.length || f.stock.includes(stateOf(p))) && (!f.supp.length || f.supp.includes(p.supplier ?? ''))
    && x.options.every(o => { const want = o.values.filter(v => f.attr.includes(o.name + '|' + v)); return !want.length || want.includes(p.opts?.[o.name] ?? '') })
    && (!f.shop.length || f.shop.some(c => { const l = x.listings[p.id]?.[c as ChannelId]; return c === 'attention' ? sum().attention > 0 : c === 'none' ? !sum().listed : !!l && l.state !== 'archived' }))
    && [...new Set(MARKS.map(m => m.group))].every(g => { const want = MARKS.filter(m => m.group === g && f.mark.includes(m.id)); return !want.length || want.some(m => m.is(p, x.promos)) })
    && between(toShown(priceNow(x.promos, p)), f.lo, f.hi) && between(margin([p], x.promos) * 100, f.mlo, f.mhi)
    && (!q || [p.name, t(p.name), p.sku, p.barcode ?? ''].join(' ').toLowerCase().includes(q))
}

// --- Many products at once
export type PriceMove = 'up' | 'down' | 'set'
/** The new price in dollars, counted and rounded in the shown currency; null when it cannot be one. */
export function movePrice(usd: number, move: PriceMove, n: number, whole: boolean): number | null {
  const now = toShown(usd), v = move === 'set' ? n : now * (1 + (move === 'up' ? n : -n) / 100), r = whole ? Math.round(v) : Math.round(v * 100) / 100
  return n > 0 && r > 0 ? +fromShown(r).toFixed(6) : null
}
export type ShopMove = 'draft' | 'publish' | 'pause' | 'resume' | 'archive'
/** What changes when the products are put on sale, paused and so on in these shops; `lack` are those a shop would not take yet. */
export function moveShops(list: Product[], listings: Listings, chs: ChannelId[], move: ShopMove): { set: { id: string; ch: ChannelId; l: Listing }[]; lack: Product[] } {
  const set: { id: string; ch: ChannelId; l: Listing }[] = [], lack = new Set<Product>()
  for (const p of list) for (const ch of chs) { const l = listings[p.id]?.[ch], s = l?.state, go = (state: Listing['state']) => set.push({ id: p.id, ch, l: { ...l, state, reason: undefined } })
    if (move === 'draft') { if (!l || s === 'archived') go('draft') }
    else if (move === 'publish') { if (!l || s === 'draft' || s === 'rejected') { const n = publishListing(p, ch, l); n ? set.push({ id: p.id, ch, l: n }) : lack.add(p) } }
    else if (move === 'pause') { if (s === 'active') go('paused') }
    else if (move === 'resume') { if (s === 'paused') productGaps(p).length ? lack.add(p) : go('active') }
    else if (l && s !== 'archived') go('archived') }
  return { set, lack: [...lack] }
}

// --- Products from a file
const F = { barcode: ['Barcode', /barcode|штрих|ean|gtin/i], supplier: ['Supplier', /supplier|vendor|постач|поставщ/i], category: ['Category', /categor|категор|розділ|раздел/i], cost: ['Cost', /cost|собіварт|себестоим|закуп|вхідн/i],
  weight: ['Weight, g', /weight|вага|вес/i], size: ['Dimensions, cm', /dimension|габарит|розміри|размеры/i], desc: ['Description', /descr|опис/i], stock: ['In stock, pcs', /stock|qty|quantity|залиш|кільк|наявн|остат|колич/i],
  price: ['Price', /price|ціна|цена/i], sku: ['SKU', /sku|артикул|code|^код/i], name: ['Name', /name|title|product|назва|товар|найменув|наимен|назван/i] } as const
type Col = keyof typeof F
export const COLS = Object.keys(F) as Col[]
export const colLabel = (c: Col) => F[c][0]
/** Without a header row the columns come in this order. */
const PLAIN: Col[] = ['name', 'sku', 'category', 'price', 'cost', 'stock']
const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()
/** A word typed the way it is shown is stored under its own name. */
export const keyOf = (list: string[], s: string) => list.find(x => same(t(x), s) || same(x, s)) ?? s.trim()
const attrNames = () => [...new Set([...Object.keys(OPTIONS), ...optionsOf(PRODUCTS).map(o => o.name)])]

export interface Sheet { head: string[]; rows: string[][]; /** line of the first row in the text */ from: number; map: ColMap; /** columns with an attribute: Colour, Size and so on */ attrs: { name: string; at: number }[] }
export function readSheet(text: string): Sheet {
  const tb: Table = parseTable(text), taken = new Set<number>(), map: ColMap = {}
  const attrs = attrNames().flatMap(name => { const at = tb.head.findIndex(h => same(h, name) || same(h, t(name))); if (at >= 0) taken.add(at); return at < 0 ? [] : [{ name, at }] })
  for (const c of COLS) { const i = tb.head.findIndex((h, n) => !taken.has(n) && F[c][1].test(h)); map[c] = i; if (i >= 0) taken.add(i) }
  if (COLS.filter(c => map[c] >= 0).length > 1 && (map.name >= 0 || map.sku >= 0) && !(map.price >= 0 && num(tb.head[map.price]) > 0)) return { ...tb, from: 2, map, attrs }
  return { head: tb.head.map((_, i) => t('Column {0}', i + 1)), rows: tb.head.length ? [tb.head, ...tb.rows] : [], from: 1, attrs: [], map: Object.fromEntries(COLS.map(c => [c, PLAIN.indexOf(c) < tb.head.length ? PLAIN.indexOf(c) : -1])) }
}
export interface FileRow { line: number; name: string; sku: string; errors: string[]; /** a new product or variant */ input?: ProductInput; /** what is there already, found by SKU, and what changes on its card */ was?: Product; patch?: Partial<Product> }
/** Reads the rows: a known SKU changes that card (empty cells change nothing, stock and cost never do), the rest are new. Rows with one name and their own attributes are variants of one product. */
export function readProducts(sh: Sheet, map: ColMap = sh.map): FileRow[] {
  const at = (r: string[], c: Col) => map[c] >= 0 ? (r[map[c]] ?? '').trim().replace(/^="(.*)"$/, '$1').replace(/^'(?=[=+@-])/, '') : ''
  const cats = [...new Set(PRODUCTS.map(p => p.category))], options = optionsOf(PRODUCTS), known = families(PRODUCTS), kilo = map.weight >= 0 && /kg|кг/i.test(sh.head[map.weight] ?? '')
  const used = PRODUCTS.map(p => p.sku), codes = PRODUCTS.flatMap(p => p.barcode ?? []), seen = new Set<string>(), groups = new Map<string, { group: string; shape: string; combos: Set<string> }>(), stamp = 'f' + (Math.max(0, ...[...PRODUCTS, ...GONE].map(p => Number(p.group?.match(/^f(\d+)-/)?.[1] ?? 0))) + 1)
  return sh.rows.map((r, i): FileRow => {
    const line = sh.from + i, sku = at(r, 'sku'), name = at(r, 'name'), was = sku ? PRODUCTS.find(p => same(p.sku, sku)) : undefined, errors: string[] = []
    const w = at(r, 'weight'), g = w ? Math.round(num(w) * (kilo || /kg|кг/i.test(w) ? 1000 : 1)) : undefined
    const info: Partial<ProductInput> = { desc: at(r, 'desc') || undefined, barcode: at(r, 'barcode') || undefined, supplier: at(r, 'supplier') || undefined, weight: g, size: at(r, 'size') ? at(r, 'size').split(/[xх×*]/i).map(num) : undefined }
    const cat = at(r, 'category'), category = cat && keyOf(cats, cat), usd = (c: Col) => +fromShown(num(at(r, c))).toFixed(6)
    if (was) {
      if (seen.has(was.sku)) return { line, name: was.name, sku, errors: [`SKU ${sku} is already used`] }
      seen.add(was.sku)
      const next: Partial<Product> = { ...Object.fromEntries(Object.entries(info).filter(([, v]) => v !== undefined)), ...(category ? { category } : {}) }
      if (at(r, 'price') && Math.round(num(at(r, 'price')) * 100) !== Math.round(toShown(was.price) * 100)) next.price = usd('price')
      if (name && !was.opts && !same(name, t(was.name)) && !same(name, was.name)) next.name = name
      if (next.desc && was.desc && same(next.desc, t(was.desc))) delete next.desc
      const patch = Object.fromEntries(Object.entries(next).filter(([k, v]) => String(v) !== String(was[k as keyof Product] ?? ''))) as Partial<Product>
      errors.push(...productErrors({ ...was, stock: 0, ...patch }, [], codes.filter(c => c !== was.barcode)))
      if (patch.barcode && !errors.length) codes.push(patch.barcode)
      return { line, name: was.name, sku: was.sku, was, patch, errors }
    }
    const opts = Object.fromEntries(sh.attrs.flatMap(a => { const v = (r[a.at] ?? '').trim(); return v ? [[a.name, keyOf([...new Set([...(OPTIONS[a.name] ?? []), ...(options.find(o => o.name === a.name)?.values ?? [])])], v)]] : [] })) as Record<string, string>
    const many = Object.keys(opts).length > 0, input: ProductInput = { name: many && name ? variantName(name, opts) : name, sku: sku || suggestSku(category, used), category, price: usd('price'), cost: at(r, 'cost') ? usd('cost') : 0, stock: at(r, 'stock') ? num(at(r, 'stock')) : 0, noPhoto: true, ...info }
    errors.push(...productErrors(input, used, codes))
    if (many && name) { const k = name.toLowerCase(), shape = Object.keys(opts).sort().join('|'), combo = JSON.stringify(Object.entries(opts).sort())
      let gr = groups.get(k)
      if (!gr) { const f = known.find(x => x.list[0].opts && (same(x.name, name) || same(t(x.name), name)))   // the file may bring more variants of a product that is here
        gr = f ? { group: f.key, shape: Object.keys(f.list[0].opts!).sort().join('|'), combos: new Set(f.list.map(p => JSON.stringify(Object.entries(p.opts!).sort()))) } : { group: `${stamp}-${groups.size + 1}`, shape, combos: new Set() }; groups.set(k, gr) }
      if (gr.shape !== shape) errors.push('attributes differ from the other variants'); else if (gr.combos.has(combo)) errors.push('this variant is already there')
      if (!errors.length) gr.combos.add(combo)
      const f = known.find(x => x.key === gr.group); Object.assign(input, { group: gr.group, base: f?.name ?? name, opts, ...(f ? { name: variantName(f.name, opts) } : {}) }) }
    if (!errors.length) { used.push(input.sku); if (input.barcode) codes.push(input.barcode) }
    return { line, name: input.name, sku: input.sku, input, errors }
  })
}
export const FILE_EXAMPLE = {
  en: 'Name;SKU;Category;Price;Cost;In stock;Colour;Size;Weight, g;Supplier\nLinen dress;;Accessories;96;41;6;Sand;S;320;Linen House\nLinen dress;;Accessories;96;41;9;Sand;M;330;Linen House\nLinen dress;;Accessories;96;41;4;Black;M;330;Linen House\nOlive wood spoon;KI-3002;Kitchen;12;4;120;;;60;Polissia Craft\nStoneware mug, 350 ml;KI-1047;Kitchen;26;;;;;;',
  uk: 'Назва;Артикул;Категорія;Ціна;Собівартість;Залишок;Колір;Розмір;Вага, г;Постачальник\nЛляна сукня;;Аксесуари;3990;1720;6;Пісочний;S;320;Linen House\nЛляна сукня;;Аксесуари;3990;1720;9;Пісочний;M;330;Linen House\nЛляна сукня;;Аксесуари;3990;1720;4;Чорний;M;330;Linen House\nЛожка з оливкового дерева;KI-3002;Кухня;490;170;120;;;60;Polissia Craft\nКерамічне горнятко, 350 мл;KI-1047;Кухня;1090;;;;;;',
}

// --- Products into a file: it opens in Excel and comes back through readProducts
export function toCsv(list: Product[], money: boolean): string {
  const dot = getLocale() === 'uk' ? ',' : '.', n = (v?: number) => v === undefined ? '' : String(+v.toFixed(2)).replace('.', dot), attrs = optionsOf(list).map(o => o.name)
  const cell = (s: string) => { const x = /^[=+@-]/.test(s) && !/^="\w+"$/.test(s) ? "'" + s : s; return /[";\r\n]/.test(x) ? `"${x.replace(/"/g, '""')}"` : x }   // a text that starts like a formula must not run in Excel
  const cols: [string, (p: Product) => string][] = [[t('Name'), p => t(p.base ?? p.name)], [t('SKU'), p => p.sku], [t('Barcode'), p => p.barcode ? `="${p.barcode}"` : ''],   // as text, or Excel shows 4,82E+12
    [t('Category'), p => t(p.category)], [`${t('Price')}, ${cur()}`, p => n(toShown(p.price))], ...(money ? [[`${t('Cost')}, ${cur()}`, (p: Product) => n(toShown(p.cost))] as [string, (p: Product) => string]] : []), [t('In stock, pcs'), p => String(p.stock)],
    ...attrs.map(a => [t(a), (p: Product) => p.opts?.[a] ? t(p.opts[a]) : ''] as [string, (p: Product) => string]), [t('Description'), p => p.desc ? t(p.desc) : ''], [t('Weight, g'), p => String(p.weight ?? '')], [t('Dimensions, cm'), p => p.size?.join('×') ?? ''], [t('Supplier'), p => p.supplier ?? '']]
  return '\uFEFF' + [cols.map(c => cell(c[0])), ...list.map(p => cols.map(c => cell(c[1](p))))].map(r => r.join(';')).join('\r\n')
}
/** The variants of the shown products that a change touches: what all variants share goes to all of them, the rest only to those the filters left. */
export const wholeOf = (fams: Family[]) => PRODUCTS.filter(p => fams.some(f => f.key === (p.group ?? p.id)))
