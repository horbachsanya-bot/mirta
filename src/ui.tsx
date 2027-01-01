import type { ImportResult } from './importer'
import { createContext, useContext, useEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { X, Search, Plus, Globe, ArrowUp, ArrowDown, SlidersHorizontal, ChevronDown, Check } from 'lucide-react'
import { LOGOS, BRANDS, type Logo } from './logos'
import { t, getLocale } from './i18n'
import { CHANNELS, SWATCH, STATUSES, STATUS_IDS, subsOf, statusLabel, PAY, initials, sortBy, type ChannelId, type OrderStatus, type PayKey, type Order, type Deal, type Chat, type OrderItem, type Template, type Txn, type Listing, type Listings, type Product, type ProductInput, type Family } from './data'

import type { Task } from './work'
import type { FeedLine } from './feed'
import type { CostChange, Extra, Transfer, Promo, PromoCode, StockCount, Line, CountLine, Incoming } from './stock'
export type Route = 'home' | 'orders' | 'pipeline' | 'chats' | 'customers' | 'products' | 'finance' | 'analytics' | 'settings'
  | 'tasks' | 'calendar' | 'companies' | 'sequences' | 'proposals' | 'contracts' | 'invoices' | 'payments' | 'services' | 'forecast' | 'activity' | 'stock' | 'warehouses' | 'stocktake' | 'transfers' | 'promos'   // src/work.ts
  | 'c-home' | 'c-chats' | 'c-requests' | 'c-calendar' | 'c-reminders' | 'c-patients' | 'c-analytics' | 'c-settings'   // clinic workspace

/** Pre-filled order, e.g. one drafted from a chat. */
/** With `chatId` and no `items` the form is filled from the conversation, when an order can be read in it. */
export interface OrderPreset { items?: OrderItem[]; chatId?: string; note?: string; address?: string; carrier?: string }

export interface Store {
  /** `deals` also holds sales chats as pipeline cards (see chatDeal). */
  orders: Order[]; deals: Deal[]; chats: Chat[]
  /** Tags and the team's note changed on a customer card. */
  custEdits: Record<string, { tags?: string[]; note?: string }>; patchCustomer: (id: string, patch: { tags?: string[]; note?: string }) => void
  /** Merges duplicate cards of one person into `keepId`: their orders, chats, deals, tags and notes move there. */
  mergeCustomers: (keepId: string, otherIds: string[]) => void
  /** Adds buyers and orders read from another system's file. Stock and money are not touched. */
  importData: (r: ImportResult) => void
  templates: Template[]; setTemplates: (fn: (t: Template[]) => Template[]) => void
  /** The chat to show when the Chats screen opens. */
  focusChat: string | null
  /** A cancellation is asked about first, and a parcel that leaves is asked for its tracking number: `done` runs once the orders have moved, `sure` skips the question. */
  setStatus: (ids: string[], s: OrderStatus, sub?: string, done?: () => void, sure?: boolean) => void
  /** `chatId` links the order to the chat it came from and moves that chat's stage. */
  addOrder: (o: Order, chatId?: string, /** how the money came, when the order is already paid or has a prepayment */ method?: string) => void
  /** Change fields of one order and optionally add a line to its history. */
  patchOrder: (id: string, patch: Partial<Order>, event?: string, /** done by the buyer: the line in the history is not signed */ buyer?: boolean) => void
  /** The parcel leaves, or its number is corrected: the number goes to the buyer's chat when that rule is on (true). Null when the warehouse lacks goods. */ ship: (id: string, d: { carrier: string; tracking: string; address?: string; sub?: string }) => boolean | null
  /** Other goods in an order that has not shipped: false when it cannot be done (the reason is shown). */ setItems: (id: string, items: OrderItem[]) => boolean
  /** Status of every product on every channel. */
  listings: Listings
  /** Sets or removes (null) a product's listing on one channel. */
  setListing: (productId: string, ch: ChannelId, l: Listing | null) => void
  /** Adds checked products to the catalogue as drafts on the given channels. */
  addProducts: (list: ProductInput[], channels: ChannelId[]) => void
  /** Saves the card of a product and of its variants; `was` is empty for a variant added now. Stock and cost of what exists do not change here. */
  editProducts: (fam: Family, list: { was?: Product; x: ProductInput }[]) => void
  /** Changes some fields of many cards at once; cost and stock have their own ways. */
  patchCards: (list: { p: Product; patch: Partial<Product> }[]) => void
  /** Out of the catalogue: the reason when it cannot be done. Units left are written off, unless the card was never used (`leaves`: how many and what they cost). */
  dropProducts: (list: Product[]) => string | null; whyStays: (p: Product, leaving?: Product[]) => string; leaves: (list: Product[]) => { units: number; cost: number }
  /** Units kept back per product by the oversell guard, 3 when missing. */
  buffers: Record<string, number>; setBuffer: (id: string, n: number) => void
  /** Prices and stock for the shops (src/feed.ts): what waits, what was sent (newest first); `auto` sends every change at once. */
  feed: { wait: FeedLine[]; log: FeedLine[]; auto: boolean }; sendFeed: () => void; setFeedAuto: (on: boolean) => void
  /** Money in and out: the seeded history plus what happens in the demo. */
  txns: Txn[]; /** Writes a line into the ledger by hand. */ addTxn: (x: Omit<Txn, 'id' | 'at'>) => void
  /** Changes such a line, or deletes it when there is no patch. */ editTxn: (id: string, patch: Partial<Txn> | null) => void
  /** Sends the pay link to the buyer's chat, in the buyer's language. */
  /** `ask`: only a part of what is due. False when the amount does not fit. */ sendPayLink: (order: Order, ask?: number, /** the chat to send it to; the chat of the order or of the buyer without it */ chatId?: string) => boolean
  /** The buyer opened the pay page. */
  openPayLink: (orderId: string) => void
  /** Marks the order paid: by the buyer on the pay page (`byLink`) or by hand. */
  payOrder: (orderId: string, byLink: boolean, method?: string) => void
  /** A part of the money in advance; the whole of what is due makes the order paid. False when the amount does not fit. */ prepay: (orderId: string, amount: number, method: string) => boolean
  /** Sends the invoice to the buyer's chat. */
  sendInvoice: (orderId: string) => void
  /** Gives money back; false when the amount is not allowed. */
  refundOrder: (orderId: string, amount: number, reason: string) => boolean
  moveDeal: (id: string, stage: string) => void
  /** Changes a hand-made deal; a chat deal is changed through its chat. */
  patchDeal: (id: string, patch: Partial<Deal>) => void
  addDeal: (d: Omit<Deal, 'id' | 'createdAt'>) => void
  sendMessage: (chatId: string, text: string, tr?: string) => void
  readChat: (chatId: string) => void
  patchChat: (chatId: string, patch: Partial<Chat>) => void
  /** A new demo chat (the test request in Settings). */
  addChat: (c: Chat) => void
  /** Hand out chats without an owner now, by the rules in Settings. */
  routeNow: () => void
  /** Look at the app as another employee, with the rights of their role; the owner's id goes back. */
  viewAs: (id: string) => void
  /** Team tasks (src/work.ts): tick one off or put it back, add one for today. */
  tasks: Task[]; toggleTask: (id: string) => void; addTask: (title: string) => void
  /** Catalog (src/stock.ts): units outside the main warehouse, the history of transfers and counts. `moveStock` gives the reason when it cannot be done. */
  /** Promotions (src/stock.ts). `addPromo` gives the reason when it cannot be started. */
  promos: Promo[]; addPromo: (x: Omit<Promo, 'id'>) => string | null; endPromo: (id: string) => void
  codes: PromoCode[]; addCode: (x: { code: string; pct: number; to?: number; limit?: number; min?: number }) => string | null; removeCode: (code: string) => void
  extra: Extra; /** newest first */ costLog: CostChange[]; transfers: Transfer[]; stockCounts: StockCount[]; /** `order`: the supplier order that has come */ moveStock: (from: string, to: string, lines: Line[], order?: string) => string | null; /** a transfer that takes time: sent, come (whole or in part), sent back */ sendStock: (from: string, to: string, lines: Line[]) => string | null; arriveStock: (id: string, got: Line[]) => string | null; returnStock: (id: string) => string | null; incoming: Incoming[]; orderGoods: (to: string, lines: Line[]) => string | null; setDue: (id: string, due?: number) => void; dropIncoming: (id: string) => void; undoPurchase: () => string | null; /** cost of a unit typed on the product card, dollars */ setCost: (id: string, cost: number) => void; countStock: (wh: string, lines: CountLine[]) => void
  openChat: (chatId: string) => void
  openOrder: (id: string | null) => void
  newOrder: (customerId?: string, preset?: OrderPreset) => void
  go: (r: Route) => void
  toast: (t: string) => void
}
export const StoreCtx = createContext<Store>(null as unknown as Store)
/** Language and theme: set in App, changed on the Settings screens. */
export const LookCtx = createContext({ theme: 'light', setTheme: (_: 'light' | 'dark') => {}, locale: 'uk', setLocale: (_: 'uk' | 'en') => {} })
export const useStore = () => useContext(StoreCtx)

const h = (hue: number) => ({ '--h': hue } as CSSProperties)
const c = (color: string) => ({ '--c': color } as CSSProperties)

export const Avatar = ({ name, hue, size }: { name: string; hue: number; size?: 'lg' | 'sm' }) =>
  <span className={'ava ' + (size ?? '')} style={h(hue)} title={name}>{initials(name)}</span>

/** The main photo of a product, a letter when there is none. */
export function Thumb({ p, size }: { p: Pick<Product, 'name' | 'hue' | 'photos'>; size?: 'md' | 'lg' }) {
  const src = p.photos?.[0], [at, setAt] = useState<{ left: number; top: number } | null>(null), wait = useRef(0)
  const hide = () => { clearTimeout(wait.current); setAt(null) }
  useEffect(() => () => clearTimeout(wait.current), [])
  useEffect(() => { if (!at) return; window.addEventListener('scroll', hide, true); return () => window.removeEventListener('scroll', hide, true) }, [at])
  if (!src) return <span className={'thumb ' + (size ?? '')} style={h(p.hue)}>{t(p.name)[0]}</span>
  // a finger does not hover, and a large photo needs no larger one
  const show = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse' || e.buttons || size === 'lg') return
    const r = e.currentTarget.getBoundingClientRect(), right = r.right + 10
    clearTimeout(wait.current); wait.current = window.setTimeout(() => setAt({ left: right + ZOOM + 8 > innerWidth ? Math.max(8, r.left - ZOOM - 10) : right, top: Math.max(8, Math.min(r.top + r.height / 2 - ZOOM / 2, innerHeight - ZOOM - 8)) }), 150) }
  return <span className={'thumb ' + (size ?? '')} style={h(p.hue)} onPointerEnter={show} onPointerLeave={hide} onPointerDown={hide}><img src={src} alt="" loading="lazy" draggable={false} />
    {at && createPortal(<img className="zoom" src={src} alt="" style={{ ...at, width: ZOOM, height: ZOOM }} />, document.body)}</span>
}
const ZOOM = 260
/** What makes this variant different: colour, size and so on. Nothing for a product without variants. */
export const Opts = ({ p }: { p: Product }) => p.opts ? <span className="opts">{Object.entries(p.opts).map(([k, v]) => <span key={k} className="opt-c" title={t(k)}>{SWATCH[v] && <i className="sw" style={{ background: SWATCH[v] }} />}{t(v)}</span>)}</span> : null
/** The common name, without the attributes: `Opts` shows them next to it. */
export const baseName = (p: Product) => t(p.base ?? p.name)

const LogoSvg = ({ l }: { l: Logo }) => <svg className={l.wide ? 'wide' : undefined} viewBox={l.vb} fill="currentColor" fillRule={l.eo ? 'evenodd' : undefined} aria-hidden="true"><path d={l.d} /></svg>
/** Mark of a carrier or a payment service; nothing for a name without one ("Bank transfer"). */
export const Mark = ({ name, size }: { name: string; size?: 'lg' | 'xs' }) => { const b = BRANDS[name]; return b ? <span className={'chan-dot mark ' + (size ?? '')} style={{ ...c(b.bg), color: b.fg }} title={name}>{b.logo ? <LogoSvg l={b.logo} /> : b.short}</span> : null }
export const Channel = ({ id, label = true, size }: { id: ChannelId; label?: boolean; size?: 'lg' | 'xs' }) =>
  <span className="chan" title={t(CHANNELS[id].name)}><span className={'chan-dot ' + (size ?? '')} style={c(CHANNELS[id].color)}>{LOGOS[id] ? <LogoSvg l={LOGOS[id]} /> : id === 'site' ? <Globe strokeWidth={2.2} aria-hidden="true" /> : CHANNELS[id].short}</span>{label && <span>{t(CHANNELS[id].name)}</span>}</span>

/** Units free to sell; when more are reserved than there are, the shortage in words instead of a minus. */
export const freeText = (n: number) => n < 0 ? t('{0} short', -n) : n
export const Badge = ({ tone, children, dot = true }: { tone: string; children: ReactNode; dot?: boolean }) =>
  <span className={'badge t-' + tone}>{dot && <i />}{children}</span>
export const StatusBadge = ({ s, sub }: { s: OrderStatus; sub?: string }) => <Badge tone={STATUSES[s].tone}>{t(statusLabel(s, sub))}</Badge>
export const PayBadge = ({ p }: { p: PayKey }) => <Badge tone={PAY[p].tone} dot={false}>{t(PAY[p].label)}</Badge>

/** Every status as options, by group; read a pick with `readStatus`. */
export const StatusOptions = ({ groups = STATUS_IDS }: { groups?: OrderStatus[] }) => <>{groups.map(g => <optgroup key={g} label={t(STATUSES[g].label)}><option value={g}>{t(STATUSES[g].label)}</option>{subsOf(g).map(x => <option key={x.id} value={g + ':' + x.id}>{t(x.label)}</option>)}</optgroup>)}</>
export const readStatus = (v: string) => v.split(':') as [OrderStatus, string | undefined]
export function StatusSelect({ value, sub, onChange }: { value: OrderStatus; sub?: string; onChange: (s: OrderStatus, sub?: string) => void }) {
  return (
    <select className={'badge t-' + STATUSES[value].tone} value={subsOf(value).some(x => x.id === sub) ? value + ':' + sub : value} title={t(STATUSES[value].label) + (sub ? ': ' + t(statusLabel(value, sub)) : '')} aria-label={t('Order status')}
      onClick={e => e.stopPropagation()} onChange={e => onChange(...readStatus(e.target.value))}>
      <StatusOptions />
    </select>
  )
}

/** Sorting for a table: `th` draws a header that sorts on a click (up, down, off), `sorted` puts the rows in that order. */
export function useSort<T>(by: Record<string, (r: T) => number | string>) {
  const [s, set] = useState<{ key: string; dir: 1 | -1 } | null>(null)
  const sorted = (rows: T[]) => s && by[s.key] ? sortBy(rows, by[s.key], s.dir, getLocale()) : rows
  const th = (key: string, label: ReactNode, right = false, style?: CSSProperties) => <th key={key} style={style} className={'sort' + (right ? ' right' : '')} title={t('Sort')} onClick={() => set(v => v?.key !== key ? { key, dir: 1 } : v.dir === 1 ? { key, dir: -1 } : null)} aria-sort={s?.key === key ? (s.dir === 1 ? 'ascending' : 'descending') : undefined}>
    {label} {s?.key === key && (s.dir === 1 ? <ArrowUp size={12} style={{ verticalAlign: -1 }} /> : <ArrowDown size={12} style={{ verticalAlign: -1 }} />)}</th>
  return { sorted, th }
}

export function Look({ compact }: { compact?: boolean }) {
  const { theme, setTheme, locale, setLocale } = useContext(LookCtx)
  if (compact) return <div className="grid" style={{ gap: 10 }} data-testid="look">
    <div className="row between"><span className="small muted">{t('Language')}</span><Seg value={locale} onChange={l => setLocale(l as 'uk' | 'en')} options={[{ value: 'uk', label: 'Українська, ₴' }, { value: 'en', label: 'English, $' }]} /></div>
    <div className="row between"><span className="small muted">{t('Theme')}</span><Seg value={theme} onChange={v => setTheme(v as 'light' | 'dark')} options={[{ value: 'light', label: t('Light') }, { value: 'dark', label: t('Dark') }]} /></div></div>
  return <div className="grid" style={{ maxWidth: 560, gap: 22 }} data-testid="look"><div><h2>{t('Language and theme')}</h2><p className="muted" style={{ marginTop: 4 }}>{t('Kept in this browser.')}</p></div>
    <div className="row between"><div><h3>{t('Language and currency')}</h3><p className="small muted" style={{ marginTop: 4 }}>{t('Ukrainian shows hryvnias, English shows dollars.')}</p></div>
      <Seg value={locale} onChange={l => setLocale(l as 'uk' | 'en')} options={[{ value: 'uk', label: 'Українська, ₴' }, { value: 'en', label: 'English, $' }]} /></div>
    <div className="row between"><div><h3>{t('Theme')}</h3><p className="small muted" style={{ marginTop: 4 }}>{t('Also in the Ctrl K search: type “theme”.')}</p></div>
      <Seg value={theme} onChange={v => setTheme(v as 'light' | 'dark')} options={[{ value: 'light', label: t('Light') }, { value: 'dark', label: t('Dark') }]} /></div>
  </div>
}

/** Filters of a toolbar: in the row on a wide screen, behind one button on a phone. `n`: how many are set. */
export function Filters({ n, children }: { n: number; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <><button className="btn only-m" aria-expanded={open} onClick={() => setOpen(v => !v)}><SlidersHorizontal size={15} />{t('Filters')}{n > 0 && <span className="pill num">{n}</span>}</button>
    <div className={'fold' + (open ? ' open' : '')}>{children}</div></>
}
export interface Choice { value: string; label: string; color?: string; /** Heading over the first option of a group. */ group?: string }
/** A list where several options may be on. `locked` ones cannot be switched off, `onAdd` lets a new one be typed. */
export function MultiSelect({ label, value, options, onChange, onAdd, locked = [] }: { label: string; value: string[]; options: Choice[]; onChange: (v: string[]) => void; onAdd?: (s: string) => void; locked?: string[] }) {
  return <Pop label={label} n={value.length}><MultiList {...{ value, options, onChange, onAdd, locked }} /></Pop>
}
/** A button that opens a small panel under itself; `n` is how many things are set in it. */
export function Pop({ label, n = 0, icon, children }: { label: string; n?: number; /** an icon in place of the text */ icon?: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false), [right, setRight] = useState(false), box = useRef<HTMLSpanElement>(null)
  const show = () => { const r = box.current!.getBoundingClientRect(); setRight(r.left + 250 > window.innerWidth); setOpen(v => !v) }
  return <span className="ms" ref={box}><button type="button" className={'btn' + (icon ? ' icon' : '') + (n ? ' ms-on' : '')} aria-haspopup="true" aria-expanded={open} onClick={show} title={icon ? label : undefined} aria-label={icon ? label : undefined}>{icon ?? <>{label}{n > 0 && <span className="pill num">{n}</span>}<ChevronDown size={14} /></>}</button>
    {open && <PopBody label={label} right={right} onClose={() => setOpen(false)}>{children}</PopBody>}</span>
}
function PopBody({ label, right, onClose, children }: { label: string; right: boolean; onClose: () => void; children: ReactNode }) {
  useEsc(onClose)
  return <><span className="ms-back" onClick={onClose} /><div className={'ms-pop' + (right ? ' right' : '')} role="group" aria-label={label}>{children}</div></>
}
function MultiList({ value, options, onChange, onAdd, locked }: { value: string[]; options: Choice[]; onChange: (v: string[]) => void; onAdd?: (s: string) => void; locked: string[] }) {
  const [text, setText] = useState('')
  const add = () => { if (text.trim()) onAdd!(text.trim()); setText('') }
  return <><div className="ms-list">{options.map((o, i) => { const on = value.includes(o.value), fixed = locked.includes(o.value); return <div key={o.value} style={{ display: 'contents' }}>{o.group && o.group !== options[i - 1]?.group && <span className="ms-g small muted">{o.group}</span>}
      <button type="button" className="ms-i" role="checkbox" aria-checked={on} disabled={fixed} onClick={() => onChange(on ? value.filter(v => v !== o.value) : [...value, o.value])}><span className={'check' + (on ? ' on' : '')}><Check size={11} strokeWidth={3} /></span>{o.color && <i className="sw" style={{ background: o.color }} />}<span className="grow">{o.label}</span></button></div> })}</div>
    {onAdd && <span className="field"><input value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }} placeholder={t('Your own value')} aria-label={t('Your own value')} /><button type="button" className="btn ghost icon sm" disabled={!text.trim()} onClick={add} aria-label={t('Add')}><Plus size={14} /></button></span>}
    {!onAdd && value.length > locked.length && <button type="button" className="btn sm ghost" onClick={() => onChange(locked)}>{t('Clear')}</button>}</>
}
export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; title?: string }[] }) {
  return <div className="seg" role="tablist">{options.map(o => <button key={o.value} type="button" role="tab" aria-selected={o.value === value} title={o.title} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>
}

export function Drawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEsc(onClose)
  return <><div className="scrim" onClick={onClose} /><aside className="drawer" role="dialog" aria-modal="true">{children}</aside></>
}
export function Modal({ onClose, children, title, className = '', top = false }: { onClose: () => void; children: ReactNode; title?: string; className?: string; top?: boolean }) {
  useEsc(onClose)
  return <><div className={'scrim' + (top ? ' over' : '')} onClick={onClose} /><div className={'modal ' + className + (top ? ' over' : '')} role="dialog" aria-modal="true" aria-label={title}>
    {title && <div className="row between sec"><h2>{title}</h2><button className="btn ghost icon sm" onClick={onClose} aria-label={t('Close')}><X size={16} /></button></div>}
    {children}</div></>
}
// what Escape closes, the newest last: one press takes only the top one, so a question over a card leaves the card open
const ESC: { current: () => void }[] = []
window.addEventListener('keydown', e => { if (e.key === 'Escape') ESC[ESC.length - 1]?.current() })
export function useEsc(fn: () => void) {
  const ref = useRef(fn); ref.current = fn
  useEffect(() => { ESC.push(ref); return () => { ESC.splice(ESC.indexOf(ref), 1) } }, [])
}
/** Change against the period before; `unit` is points for a share. */
export const Delta = ({ v, unit = '%', title }: { v: number; unit?: string; title?: string }) => <span className={'delta ' + (v >= 0 ? 'up' : 'down')} title={title}>{v >= 0 ? '+' : '−'}{Math.abs(v)}{unit}</span>
export function useIsMobile() {
  const q = '(max-width: 860px)'
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => { const mm = window.matchMedia(q); const f = () => setM(mm.matches); mm.addEventListener('change', f); return () => mm.removeEventListener('change', f) }, [])
  return m
}

// ---- charts (plain SVG, no library)
/** `mark` pins a short note to one point, for example the best day. */
export function AreaChart({ data, labels, height = 190, fmt, mark }: { data: number[]; labels: string[]; height?: number; fmt: (n: number) => string; mark?: { i: number; text: string } }) {
  const [hover, setHover] = useState<number | null>(null)
  // drawn at the real width of its box, so the height and the text stay the same size on a wide screen instead of growing with it
  const [W, setW] = useState(640), [box, setBox] = useState<HTMLDivElement | null>(null)
  useEffect(() => { if (!box) return; const ro = new ResizeObserver(e => setW(Math.max(Math.round(e[0].contentRect.width), 240))); ro.observe(box); return () => ro.disconnect() }, [box])
  const P = { l: getLocale() === 'uk' ? 66 : 44, r: 10, t: 12, b: 24 }   // «65 тис. ₴» is wider than $1.6k
  const max = Math.max(...data) * 1.15 || 1
  const x = (i: number) => P.l + (i / (data.length - 1)) * (W - P.l - P.r)
  const y = (v: number) => P.t + (1 - v / max) * (height - P.t - P.b)
  // a smooth curve with flat tangents at the points, so it never dips below a real value
  const line = data.map((v, i) => { const X = x(i).toFixed(1), Y = y(v).toFixed(1); if (!i) return `M${X},${Y}`; const mid = ((x(i - 1) + x(i)) / 2).toFixed(1); return `C${mid},${y(data[i - 1]).toFixed(1)} ${mid},${Y} ${X},${Y}` }).join('')
  const ticks = [0, .33, .66, 1].map(f => f * max)
  const step = Math.ceil(data.length / Math.min(7, (W - P.l - P.r) / 52))   // a date takes about 45 px
  return (
    <div ref={setBox}><svg viewBox={`0 0 ${W} ${height}`} width="100%" height={height} style={{ display: 'block' }} onMouseLeave={() => setHover(null)}
      onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (data.length - 1))))) }}>
      <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".28" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((v, i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(v)} y2={y(v)} stroke="var(--line)" strokeDasharray={i ? '3 4' : undefined} /><text x={P.l - 8} y={y(v) + 4} fontSize="11" fill="var(--text-3)" textAnchor="end">{fmt(v)}</text></g>)}
      <path d={`${line}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#ag)" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
      {labels.map((l, i) => i % step === 0 && <text key={i} x={x(i)} y={height - 6} fontSize="11" fill="var(--text-3)" textAnchor="middle">{l}</text>)}
      {mark && hover === null && data[mark.i] !== undefined && <g transform={`translate(${Math.min(Math.max(x(mark.i) - mark.text.length * 3.1 - 8, P.l), W - mark.text.length * 6.2 - 20)},${Math.max(y(data[mark.i]) - 30, 0)})`}>
        <rect width={mark.text.length * 6.2 + 16} height="20" rx="10" fill="var(--surface)" stroke="var(--line-strong)" /><text x="8" y="14" fontSize="11" fontWeight="550" fill="var(--text-2)">{mark.text}</text></g>}
      {mark && hover === null && data[mark.i] !== undefined && <circle cx={x(mark.i)} cy={y(data[mark.i])} r="3.5" fill="var(--accent)" />}
      {hover !== null && <g>
        <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={y(0)} stroke="var(--line-strong)" />
        <circle cx={x(hover)} cy={y(data[hover])} r="4.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
        <g transform={`translate(${Math.min(Math.max(x(hover) - 46, P.l), W - 100)},${Math.max(y(data[hover]) - 44, 0)})`}>
          <rect width="92" height="38" rx="10" fill="var(--cta)" />
          <text x="10" y="15" fontSize="10.5" fill="var(--on-cta)" opacity=".65">{labels[hover]}</text><text x="10" y="30" fontSize="12.5" fontWeight="600" fill="var(--on-cta)">{fmt(data[hover])}</text>
        </g></g>}
    </svg></div>
  )
}

export function Bars({ a, b, labels, height = 190, fmt }: { a: number[]; b: number[]; labels: string[]; height?: number; fmt: (n: number) => string }) {
  const W = 640, P = { l: 44, r: 6, t: 10, b: 24 }
  const max = Math.max(...a, ...b) * 1.12 || 1
  const bw = (W - P.l - P.r) / a.length
  const y = (v: number) => P.t + (1 - v / max) * (height - P.t - P.b)
  const [hover, setHover] = useState<number | null>(null)
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block' }} onMouseLeave={() => setHover(null)}>
      {[0, .5, 1].map((f, i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(f * max)} y2={y(f * max)} stroke="var(--line)" strokeDasharray={i ? '3 4' : undefined} /><text x={P.l - 8} y={y(f * max) + 4} fontSize="11" fill="var(--text-3)" textAnchor="end">{fmt(f * max)}</text></g>)}
      {a.map((v, i) => { const w = Math.min(bw * 0.3, 22), cx = P.l + bw * i + bw / 2; return <g key={i} onMouseEnter={() => setHover(i)} opacity={hover === null || hover === i ? 1 : .45}>
        <rect x={P.l + bw * i} y={P.t} width={bw} height={height - P.t - P.b} fill="transparent" />
        <rect x={cx - w - 2} y={y(v)} width={w} height={y(0) - y(v)} rx="4" fill="var(--accent)"><title>{labels[i]}: {fmt(v)} {t('In').toLowerCase()}</title></rect>
        <rect x={cx + 2} y={y(b[i])} width={w} height={y(0) - y(b[i])} rx="4" fill="var(--line-strong)"><title>{labels[i]}: {fmt(b[i])} {t('Out').toLowerCase()}</title></rect>
        <text x={cx} y={height - 6} fontSize="11" fill="var(--text-3)" textAnchor="middle">{labels[i]}</text></g> })}
      {hover !== null && <g transform={`translate(${Math.min(Math.max(P.l + bw * hover + bw / 2 - 59, P.l), W - 120)},${Math.max(y(Math.max(a[hover], b[hover])) - 56, 0)})`} pointerEvents="none">
        <rect width="118" height="52" rx="10" fill="var(--cta)" /><text x="10" y="15" fontSize="10.5" fill="var(--on-cta)" opacity=".65">{t('Week of {0}', labels[hover])}</text>
        <text x="10" y="30" fontSize="12" fontWeight="600" fill="var(--on-cta)">{t('In')} {fmt(a[hover])}</text><text x="10" y="44" fontSize="12" fill="var(--on-cta)" opacity=".8">{t('Out')} {fmt(b[hover])}</text></g>}
    </svg>
  )
}

export const Spark = ({ data, color = 'var(--accent)' }: { data: number[]; color?: string }) => {
  const max = Math.max(...data) || 1, w = 72, hh = 22
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${(i / (data.length - 1)) * w},${hh - 2 - (v / max) * (hh - 4)}`).join('')
  return <svg width={w} height={hh} aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>
}

// --- Labels: a ready set with colours plus any text of your own
export type TagPreset = { name: string; tone: string }
const sameTag = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()
/** A tag preset may read differently from the same word elsewhere ("New" buyer, "New" order): `tag:` keys win. */
export const tagText = (s: string) => { const k = t('tag:' + s); return k === 'tag:' + s ? t(s) : k }
export function Tag({ t: tag, presets, children }: { t: string; presets: TagPreset[]; children?: ReactNode }) {
  const tone = presets.find(p => sameTag(p.name, tag))?.tone
  return <span className={'tag row gap6' + (tone ? ' t-' + tone : '')}>{tagText(tag)}{children}</span>
}
export function TagEditor({ tags, presets, onChange }: { tags: string[]; presets: TagPreset[]; onChange: (tags: string[]) => void }) {
  const add = (v: string) => { v = v.trim(); v = presets.find(p => sameTag(p.name, v) || sameTag(tagText(p.name), v))?.name ?? v; if (v && !tags.some(x => sameTag(x, v))) onChange([...tags, v]) }
  const rest = presets.filter(p => !tags.some(x => sameTag(x, p.name)))
  return (
    <span className="col" style={{ gap: 8 }} data-testid="tags">
      <span className="row wrap gap6">{tags.map(g => <Tag key={g} t={g} presets={presets}><button aria-label={t('Remove tag {0}', t(g))} onClick={() => onChange(tags.filter(x => x !== g))}><X size={11} /></button></Tag>)}
        <input className="tag" style={{ width: 96, background: 'none', outline: 0 }} placeholder={t('Add a tag')} aria-label={t('Add a tag')} onKeyDown={e => { if (e.key !== 'Enter') return; add(e.currentTarget.value); e.currentTarget.value = '' }} /></span>
      {rest.length > 0 && <span className="row wrap gap6">{rest.map(p => <button key={p.name} className={'tag sug t-' + p.tone} aria-label={t('Add tag {0}', t(p.name))} onClick={() => add(p.name)}>+ {tagText(p.name)}</button>)}</span>}
    </span>
  )
}

/** Ready answers with search and groups. A template without a group is one the team saved ("Mine"). */
export function TemplatePanel({ items, groups, fill, onPick, onDelete, onSave, canSave, asIs }: {
  items: { id: string; text: string; group?: string }[]; groups: string[]; fill: (text: string) => string; onPick: (text: string) => void
  onDelete?: (id: string) => void; onSave?: () => void; canSave?: boolean; asIs?: boolean }) {
  const [q, setQ] = useState(''), [g, setG] = useState('')
  const groupOf = (x: { group?: string }) => x.group ?? 'Mine'
  const shown = (text: string) => fill(asIs ? text : t(text))   // translate the template first, then put the names in; asIs keeps the buyer's language
  const all = [...groups, ...(items.some(x => !x.group) ? ['Mine'] : [])]
  const list = items.filter(x => (!g || groupOf(x) === g) && (!q || shown(x.text).toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => all.indexOf(groupOf(a)) - all.indexOf(groupOf(b)))
  return (
    <div className="card col" data-testid="templates" style={{ padding: 6, gap: 2, maxHeight: 280, flex: 'none', overflowY: 'auto' }}>
      <div className="row gap6 tpl-head">
        <label className="field grow" style={{ minWidth: 0 }}><Search size={14} /><input type="search" name="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search templates')} aria-label={t('Search templates')} /></label>
        <select className="btn sm" value={g} onChange={e => setG(e.target.value)} aria-label={t('Template group')}><option value="">{t('All, {0}', items.length)}</option>{all.map(x => <option key={x} value={x}>{t(x)}</option>)}</select>
      </div>
      {list.map((x, i) => <div key={x.id}>
        {(i === 0 || groupOf(list[i - 1]) !== groupOf(x)) && <div className="small faint" style={{ padding: '6px 10px 2px' }}>{t(groupOf(x))}</div>}
        <div className="row gap6">
          <button className="btn ghost grow" style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', flex: 1, minWidth: 0, padding: '7px 10px', whiteSpace: 'normal' }} onClick={() => onPick(shown(x.text))}>{shown(x.text)}</button>
          {onDelete && <button className="btn ghost icon sm" aria-label={t('Delete this template')} onClick={() => onDelete(x.id)}><X size={14} /></button>}
        </div></div>)}
      {list.length === 0 && <p className="small muted" style={{ padding: 8 }}>{t(items.length ? 'Nothing matches. Try another word or group.' : 'No templates yet. Type an answer below and save it.')}</p>}
      {onSave && <button className="btn sm" style={{ alignSelf: 'flex-start', margin: 4 }} disabled={!canSave} onClick={onSave}><Plus size={13} />{t('Save the typed text as a template')}</button>}
    </div>
  )
}

// The "Create" menu in the top bar: it names a form, goes to its screen, and the screen opens the form when it mounts or, if it is already on, hears the event.
export const QUICK = { open: '', /** which card, for kinds that open one */ id: '', /** goods to put into the form for receiving */ lines: [] as Line[] }
export function useQuick(kind: string, run: () => void) {
  useEffect(() => { const go = () => { if (QUICK.open === kind) { QUICK.open = ''; run() } }; go(); window.addEventListener('mirta-quick', go); return () => window.removeEventListener('mirta-quick', go) }, [])   // eslint-disable-line react-hooks/exhaustive-deps
}
