import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { getLocale, setLocale, dateLocale, t, tn, forBuyer, inText } from './i18n'
import { LayoutGrid, ShoppingBag, Kanban, MessageCircle, Users, Package, Wallet, Settings as Cog, Search, Sun, Moon, Bell, Plus, PanelLeft, Menu, MoreHorizontal, Inbox, CalendarDays, AlarmClock, Store as Shop, Stethoscope, ListChecks, Receipt, CreditCard, Truck } from 'lucide-react'
import { SHOP_NAV, CLINIC_NAV } from './nav'
import { needsTracking, neverLeft, backTxns } from './delivery'
import { ShipOrders } from './screens/Shipment'
import { SHIPPED_TEXT, etaOf, place, draftFromChat, ORDERS, DEALS, CHATS, TEAM, ME, NOW, DAY, CUSTOMERS, PRODUCTS, STATUSES, statusLabel, TEMPLATES, TXNS, LISTINGS, GONE, offSale, SEEDED, nextN, makeProduct, cardInfo, families, PAY_LINK_TEXT, PAID_TEXT, PART_LINK_TEXT, PART_PAID_TEXT, askFor, linkSum, INVOICE_TEXT, chatDeal, mergeInto, phoneMatches, dayLabel, product, REFUND_TEXT, customer, money, agoText, span, canSendPayLink, dueOf, prepayPatch, isFull, paidPatch, payUrl, refundPatch, lossTxns, editLine, setMe, type Chat, type Order, type OrderStatus, type Txn } from './data'
import { StoreCtx, LookCtx, Look, QUICK, Avatar, Modal, Seg, useEsc, type Route, type Store, type OrderPreset } from './ui'
import Dashboard from './screens/Dashboard'
import Orders, { OrderDrawer, NewOrder, CancelOrders } from './screens/Orders'
import Pipeline from './screens/Pipeline'
import Chats from './screens/Chats'
import { Customers, Products } from './screens/Lists'
import { Finance, Analytics } from './screens/Insights'
import Settings from './screens/Settings'
import { CLINIC, C_NOW, clinicTeam, isUpcoming, offerFor, waitsSince } from './clinic'
import { ClinicCtx, useClinicState } from './clinicStore'
import ClinicCalendar, { BookVisit, VisitDrawer } from './screens/ClinicCalendar'
import { ClinicToday, ClinicRequests, ClinicReminders, ClinicPatients } from './screens/Clinic'
import ClinicSettings from './screens/ClinicSettings'
import ClinicAnalytics from './screens/ClinicAnalytics'
import ClinicChats from './screens/ClinicChats'
import { countImported } from './importer'
import { AWAY, OWNER, can, canOpen, canPassChat } from './team'
import { fire, runCustom, earnsRepeat, routeChats, AUTO_LOG } from './automations'
import { TASKS, taskBucket, notifications, groupChats, NOTE_KINDS, SHOP_NOTES, CLINIC_NOTES, type Note, type NoteKind } from './work'
import { Stock, Warehouses, Stocktake, Transfers, Promos } from './screens/Catalog'
import { keepMade, keepCards, keepTypedCost, keepRemoved, keepListings } from './keep'
import { feedAll, toSend, type FeedLine } from './feed'
import { notShipped, whyStays, untouched, writeOff, ROAD, keptForOrders, arriveTransfer, returnTransfer, splitStock, stockFor, withItems, reserveShift, withStatus, moveStock, receiveStock, purchaseTxns, averageCost, keepCost, forgetCost, lastPurchase, undoPurchase, undoneCosts, type CostChange, shortTxns, afterArrival, SOURCES, type Incoming, applyCount, addPromo, endPromo, priceNow, addCode, withUses, TRANSFERS, COUNTS, PROMOS, CODES } from './stock'
import { Tasks, Calendar, Companies, Sequences, Proposals, Contracts, Invoices, Payments, Services, Forecast, Activity } from './screens/Work'
import { isLive, loadLiveChats, patchLiveChat, sendLive, useSession, watchLive } from './live'

const TITLES: Record<Route, string> = { home: 'Today', orders: 'Orders', pipeline: 'Pipeline', chats: 'Chats', customers: 'Customers', products: 'Products', stock: 'Stock levels', warehouses: 'Warehouses', stocktake: 'Stock-taking', transfers: 'Transfers', promos: 'Promotions', finance: 'Money', analytics: 'Analytics', settings: 'Settings', tasks: 'Tasks', calendar: 'Calendar', companies: 'Companies', sequences: 'Message sequences', proposals: 'Proposals', contracts: 'Contracts', invoices: 'Invoices', payments: 'Payments', services: 'Services', forecast: 'Forecast', activity: 'Activity', 'c-home': 'Today', 'c-chats': 'Messages', 'c-requests': 'Requests', 'c-calendar': 'Calendar', 'c-reminders': 'Reminders', 'c-patients': 'Patients', 'c-analytics': 'Analytics', 'c-settings': 'Settings' }

function readTheme(): 'dark' | 'light' {
  // the key changed with the new look, so the light theme is what everyone sees first
  try { const t = localStorage.getItem('mirta-theme-2'); if (t === 'dark' || t === 'light') return t } catch { /* storage may be blocked */ }
  return 'light'
}
// 'settings' is a reserved hash on some hosts, so that view lives at #store-settings
const toHash = (r: Route) => r === 'settings' ? 'store-settings' : r
// The "Create" menu: what to make, its name, its mark and the screen that holds the form.
const MAKE: [string, string, typeof Bell, Route][] = [['order', 'Order', ShoppingBag, 'orders'], ['deal', 'Deal', Kanban, 'pipeline'], ['task', 'Task', ListChecks, 'tasks'], ['customer', 'Customer', Users, 'customers'], ['product', 'Product', Package, 'products'], ['expense', 'Expense', Wallet, 'finance']]
// the same five in the Ctrl K palette, said as actions
const C_MAKE: typeof MAKE = [['visit', 'Visit', CalendarDays, 'c-calendar'], ['patient', 'Patient', Users, 'c-patients']]
const MAKE_SAY: Record<string, string> = { deal: 'New deal', customer: 'New customer', task: 'New task', product: 'New product', expense: 'New expense', patient: 'New patient' }
const initialRoute = (): Route => { const raw = location.hash.slice(1); const h = (raw === 'store-settings' ? 'settings' : raw) as Route; return h in TITLES ? h : 'home' }

const KEPT = 'Some of these units are kept for orders that ship from that warehouse'
let booked = 0   // ids of the lines written to Money while the app is open
export default function App() {
  const [theme, setTheme] = useState(readTheme)
  const [locale, setLoc] = useState(getLocale)
  const look = useMemo(() => ({ theme, setTheme, locale, setLocale: (l: 'uk' | 'en') => { setLocale(l); setLoc(l) } }), [theme, locale])
  useEffect(() => { document.documentElement.lang = locale }, [locale])
  const [route, setRoute] = useState<Route>(initialRoute)
  const [meId, setMeId] = useState(ME.id)   // ME itself lives in data.ts, this redraws the app
  const [tasks, setTasks] = useState(TASKS)
  const [extra, setExtra] = useState(() => splitStock(SEEDED)), [transfers, setTransfers] = useState(TRANSFERS), [incoming, setIncoming] = useState<Incoming[]>([]), [costLog, setCostLog] = useState<CostChange[]>([]), [stockCounts, setStockCounts] = useState(COUNTS), [promos, setPromos] = useState(PROMOS), [codes, setCodes] = useState(CODES)
  // the bell: what was read lives while the app is open, the switches are kept in the browser
  const [bell, setBell] = useState(false), [bellSetup, setBellSetup] = useState(false), [make, setMake] = useState(false), [seen, setSeen] = useState<string[]>([])
  const [muted, setMuted] = useState<NoteKind[]>(() => { try { return JSON.parse(localStorage.getItem('mirta-notify-off') || '[]') } catch { return [] } })
  const [meOpen, setMeOpen] = useState(false)
  useEsc(() => { setBell(false); setMeOpen(false); setMake(false) })
  const [collapsed, setCollapsed] = useState(true)
  const [menu, setMenu] = useState(false)
  // the menu opens under a mouse and closes when it leaves: the rail over the page (`peek`), the panel of a narrow window by its button. A short wait, so passing by does nothing; touch still taps.
  const [peek, setPeek] = useState(false), hover = useRef<{ timer?: number; menuAt: number }>({ menuAt: 0 })
  const soon = (ms: number, f: () => void) => { clearTimeout(hover.current.timer); hover.current.timer = window.setTimeout(f, ms) }
  const overSide = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') soon(120, () => setPeek(true)) }
  const offSide = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') soon(250, () => { setPeek(false); if (hover.current.menuAt) { hover.current.menuAt = 0; setMenu(false) } }) }
  const tapMenu = () => { clearTimeout(hover.current.timer); hover.current.menuAt = 0; setMenu(true) }
  const [orders, setOrders] = useState(ORDERS)
  const [deals, setDeals] = useState(DEALS)
  const [demoChats, setChats] = useState(CHATS)
  // real chats from connected channels come first; they live in the database and are loaded again on every change
  const session = useSession()
  const [liveChats, setLiveChats] = useState<Chat[]>([])
  const [routeTick, setRouteTick] = useState(0)
  useEffect(() => {
    if (!session) { setLiveChats([]); return }
    let on = true; const load = () => void loadLiveChats().then(l => { if (on) setLiveChats(l) })
    load(); const stop = watchLive(load)
    return () => { on = false; stop() }
  }, [session?.user.id])
  const chats = useMemo(() => [...liveChats, ...demoChats], [liveChats, demoChats])
  const setLive = (id: string, f: (c: Chat) => Chat) => setLiveChats(cs => cs.map(c => c.id === id ? f(c) : c))
  const [focusChat, setFocusChat] = useState<string | null>(null)
  const [templates, setTemplates] = useState(TEMPLATES)
  const [txns, setTxns] = useState(TXNS)
  const [listings, setListings] = useState(LISTINGS)
  useEffect(() => keepListings(listings), [listings])
  useEffect(() => { const f = () => setToast(t('The browser did not save the catalogue: there is no room or storage is off')); window.addEventListener('mirta-not-kept', f); return () => window.removeEventListener('mirta-not-kept', f) }, [])
  // what the shops should show against what they were told last; the products change in place, so the states that change with them are the keys
  const [buffers, setBuffers] = useState<Record<string, number>>({}), [feedAuto, setFeedAuto] = useState(true)
  const wanted = useMemo(() => feedAll(PRODUCTS, listings, promos, buffers), [listings, promos, buffers, orders, extra])
  const [sent, setSent] = useState(wanted), [feedLog, setFeedLog] = useState<FeedLine[]>([]), wait = useMemo(() => toSend(sent, wanted), [sent, wanted])
  const sendFeed = () => { if (!wait.length) return; setSent(wanted); setFeedLog(l => [...wait, ...l].slice(0, 200)) }
  useEffect(() => { if (feedAuto) sendFeed() }, [feedAuto, wait])
  const [custEdits, setCustEdits] = useState<Store['custEdits']>({})
  const [openId, setOpenId] = useState<string | null>(null)
  const [creating, setCreating] = useState<{ customerId?: string; preset?: OrderPreset } | null>(null)
  const [leaving, setLeaving] = useState<{ ids: string[]; sub?: string; done?: () => void } | null>(null)   // orders that need a tracking number to be shipped
  const [cancelling, setCancelling] = useState<{ ids: string[]; sub?: string; done?: () => void; unsent?: boolean } | null>(null)   // orders that wait for a yes
  const [palette, setPalette] = useState(false)
  const [toast, setToast] = useState('')
  const clinic = useClinicState(setToast)
  // the route alone decides the workspace, so links and reloads land in the right one
  const inClinic = route.startsWith('c-')
  const NAV = (inClinic ? CLINIC_NAV : SHOP_NAV).filter(n => canOpen(n.id)), makes = (inClinic ? C_MAKE : MAKE).filter(m => canOpen(m[3]) && (m[0] !== 'visit' || can('booking')))
  const createLabel = t(inClinic ? 'New visit' : 'New order'), shopName = t('Hearth & Loom store')
  const isHome = route === 'home' || route === 'c-home', hour = new Date(inClinic ? C_NOW : NOW).getHours(), greeting = hour < 12 ? 'Good morning, {0}' : hour < 18 ? 'Good afternoon, {0}' : 'Good evening, {0}'
  const canCreate = inClinic ? can('booking') : route === 'orders'   // the shop's "New order" lives on Orders only
  const create = () => inClinic ? clinic.setBooking({}) : setCreating({})
  // the screen opens its own form: see useQuick in ui.tsx
  const quick = (kind: string, to: Route, id = '') => { if (kind === 'order' || kind === 'visit') return create(); QUICK.open = kind; QUICK.id = id; go(to); window.dispatchEvent(new Event('mirta-quick')) }

  useEffect(() => { document.documentElement.dataset.theme = theme; try { localStorage.setItem('mirta-theme-2', theme) } catch { /* ignore */ } }, [theme])
  useEffect(() => { const f = () => setRoute(initialRoute()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f) }, [])
  // the menu is longer than a low window: a section opened by a link must still be seen in it
  useEffect(() => { document.querySelector('.nav .on')?.scrollIntoView({ block: 'nearest' }) }, [route, collapsed])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2400); return () => clearTimeout(t) }, [toast])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette(p => !p) } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [])

  const go = useCallback((r: Route) => { setRoute(r); setFocusChat(null); setMenu(false); try { history.replaceState(null, '', '#' + toHash(r)) } catch { /* sandboxed */ } }, [])

  // chat distribution: runs when a chat appears and when the rules in Settings change
  useEffect(() => { const a = routeChats(chats); a.forEach(x => store.patchChat(x.id, { managerId: x.to }))
    if (a.length) setToast(a.length === 1 ? t('Chat with {0} assigned to {1}', customer(chats.find(c => c.id === a[0].id)!.customerId).name, TEAM.find(m => m.id === a[0].to)!.name) : t('Chats handed out: {0}', a.length))
  }, [chats, routeTick])   // eslint-disable-line react-hooks/exhaustive-deps

  // sales chats sit in the pipeline next to the hand-made deals
  const allDeals = useMemo(() => [...chats.flatMap(c => chatDeal(c, orders, p => priceNow(promos, p)) ?? []), ...deals], [chats, orders, deals, promos])
  const store: Store = useMemo(() => {
    const say = (c: Chat, text: (l: Chat['lang']) => string) => store.sendMessage(c.id, forBuyer(() => text(c.lang), c.lang), c.lang === 'en' ? undefined : forBuyer(() => text('en')))
    // the user's own rules look at an order after every change; a status they ask for is set here
    let map = extra   // several orders may move in one go
    // goods of a removed product may come back with an order: then it is in the catalogue again, off sale in the shops until somebody puts it back
    const came: string[] = []
    const revive = (lines: { productId: string }[]) => { const ids = lines.map(i => i.productId), back = GONE.filter(p => ids.includes(p.id)); if (!back.length) return
      PRODUCTS.push(...back); for (const p of back) GONE.splice(GONE.indexOf(p), 1); keepRemoved(back.map(p => p.id), false); came.push(...back.map(p => t(p.name)))
      setListings(l => ({ ...l, ...Object.fromEntries(back.filter(p => l[p.id]).map(p => [p.id, offSale(l[p.id])])) })) }
    const stock = (o: Order, to: OrderStatus) => { if (to !== o.status && to !== 'delivered' && to !== 'returned' && !(to === 'cancelled' && !notShipped(o))) revive(o.items); const r = stockFor(o, to, PRODUCTS, map); if (typeof r === 'string') return false; if (r !== map) { map = r; setExtra(r) } return true }
    const custom = (next: Order) => { let moved = true; const home = (x: OrderStatus) => x === 'returned' && neverLeft(next), bare = (x: OrderStatus) => x === 'shipped' && needsTracking(next), st = runCustom(next, x => moved = !bare(x) && !home(x) && stock(next, x)); if (!st) return
      setOrders(os => os.map(x => x.id === next.id ? { ...(moved ? withStatus(x, st) : x), events: [...x.events, { at: NOW, text: moved ? `Automation: status changed to ${STATUSES[st].label}` : bare(st) ? 'Automation: status not changed, there is no tracking number' : home(st) ? 'Automation: status not changed, the order was never shipped' : 'Automation: status not changed, the warehouse lacks goods' }] } : x)) }
    const chatOf = (o: Order) => chats.find(c => c.id === o.payLink?.chatId) ?? chats.find(c => c.saleOrderId === o.id) ?? chats.find(c => c.customerId === o.customerId)
    const book = (t: Omit<Txn, 'id' | 'at'>) => { const id = 'x' + ++booked; setTxns(l => [{ ...t, id, at: NOW }, ...l]) }
    const store: Store = {
    orders, deals: allDeals, chats, focusChat, templates, setTemplates, custEdits, txns: [...lossTxns(orders), ...backTxns(orders), ...shortTxns(stockCounts), ...txns], addTxn: x => book({ ...x, hand: true }), editTxn: (id, patch) => setTxns(l => editLine(l, id, patch)), listings,
    setListing: (pid, ch, l) => setListings(all => { const row = { ...all[pid] }; if (l) row[ch] = l; else delete row[ch]; return { ...all, [pid]: row } }),
    addProducts: (list, channels) => {
      const made = list.map((x, i) => makeProduct(x, nextN() + i))
      keepMade(made); PRODUCTS.push(...made)   // demo data is mutable, as with reserved stock; the listings change below redraws the screens
      setListings(all => ({ ...all, ...Object.fromEntries(made.map(p => [p.id, Object.fromEntries(channels.map(c => [c, { state: 'draft' as const }]))])) }))
      setToast(families(made).length === 1 ? t('{0} added as a draft', t(made[0].base ?? made[0].name)) : t('{0} {1} added as drafts', made.length, tn(made.length, 'product', 'products')))
    },
    editProducts: (fam, list) => {
      const fresh = list.filter(l => !l.was).map((l, i) => makeProduct({ ...l.x, group: fam.key }, nextN() + i))
      for (const { was, x } of list) if (was) Object.assign(was, { name: x.name.trim(), sku: x.sku.trim(), category: x.category.trim(), price: x.price, photos: x.photos, noPhoto: x.noPhoto, base: x.base ?? was.base, opts: x.opts ?? was.opts, group: x.opts ? fam.key : was.group, ...cardInfo(x) })
      keepCards(list.flatMap(l => l.was ?? [])); keepMade(fresh); PRODUCTS.push(...fresh)
      setListings(all => ({ ...all, ...Object.fromEntries(fresh.map(p => [p.id, Object.fromEntries(Object.keys(all[fam.list[0].id] ?? {}).map(c => [c, { state: 'draft' as const }]))])) }))
      setToast(t('Product saved'))
    },
    patchCards: list => { for (const { p, patch } of list) Object.assign(p, patch); keepCards(list.map(x => x.p)); setListings(l => ({ ...l })) },
    whyStays: (p, leaving) => whyStays(p, { orders, transfers, incoming, promos }, NOW, leaving),
    leaves: list => list.filter(p => !untouched(p, { orders, transfers, counts: stockCounts })).reduce((s, p) => ({ units: s.units + p.stock, cost: s.cost + p.stock * p.cost }), { units: 0, cost: 0 }),
    dropProducts: list => {
      const no = list.map(p => store.whyStays(p, list)).find(Boolean); if (no) return no
      const cs = writeOff(list.filter(p => !untouched(p, { orders, transfers, counts: stockCounts })), extra), ids = list.map(p => p.id)
      setExtra(cs.reduce((m, c) => applyCount(PRODUCTS, m, c.wh, c.lines), extra))
      if (cs.length) setStockCounts(l => [...cs.map((c, i) => ({ id: 'sc' + (l.length + 1 + i), num: l.length + 1 + i, at: NOW, by: ME.name, ...c })).reverse(), ...l])
      for (const p of list) { PRODUCTS.splice(PRODUCTS.indexOf(p), 1); GONE.push(p) }
      keepRemoved(ids, true); setListings(l => ({ ...l })); return null
    },
    buffers, setBuffer: (id, n) => setBuffers(b => ({ ...b, [id]: n })), feed: { wait, log: feedLog, auto: feedAuto }, sendFeed, setFeedAuto,
    sendPayLink: (o, amount, chatId) => {   // takes the order itself: a new one is not in `orders` yet
      const ask = askFor(o, amount); if (ask === null) return false
      const chat = chats.find(c => c.id === chatId) ?? chatOf(o), left = ask === undefined ? 0 : dueOf({ ...o, ...prepayPatch(o, ask) })
      store.patchOrder(o.id, { payLink: { sentAt: NOW, ask, chatId: chat?.id } }, ask === undefined ? (chat ? 'Pay link sent in the chat' : 'Pay link created') : `${chat ? 'Prepayment link sent in the chat' : 'Prepayment link created'}: ${inText(ask)}`)
      if (chat) say(chat, l => ask === undefined ? PAY_LINK_TEXT[l](o.num, money(dueOf(o), 2), payUrl(o)) : PART_LINK_TEXT[l](o.num, money(ask, 2), money(left, 2), payUrl(o), o.pay === 'cod'))
      setToast(chat ? t('Pay link sent to {0}', customer(o.customerId).name.split(' ')[0]) : t('Pay link created. This buyer has no chat: copy the link')); return true
    },
    openPayLink: id => setOrders(os => os.map(o => o.id === id && o.payLink && !o.payLink.openedAt ? { ...o, payLink: { ...o.payLink, openedAt: NOW }, events: [...o.events, { at: NOW, text: 'The buyer opened the pay link' }] } : o)),
    prepay: (id, amount, method) => {
      const o = orders.find(x => x.id === id); if (!o) return false
      if (isFull(o, amount)) { store.payOrder(id, false, method); return true }
      const patch = prepayPatch(o, amount); if (!patch) return false
      store.patchOrder(id, { ...patch, ...(o.payLink?.ask && !o.payLink.paidAt ? { payLink: undefined } : {}) }, `Prepayment received: ${inText(amount)}, ${method}`)
      book({ kind: 'income', category: 'Prepayment', amount, method, ref: '#' + o.num })
      setToast(t('Prepayment written down, {0} left to pay', money(dueOf({ ...o, ...patch }), 2))); return true
    },
    payOrder: (id, byLink, method) => {
      const o = orders.find(x => x.id === id); if (!o || (o.pay !== 'unpaid' && o.pay !== 'cod') || (byLink && (!o.payLink || o.payLink.paidAt))) return
      const due = dueOf(o), sum = byLink ? linkSum(o) : due, part = sum < due && prepayPatch(o, sum)
      if (part) {   // the link asked for a part: the order waits for the rest
        const how = method ?? 'Pay link', left = dueOf({ ...o, ...part }), chat = chatOf(o)
        store.patchOrder(id, { ...part, payLink: { ...o.payLink!, paidAt: NOW } }, `Prepayment received by the pay link: ${inText(sum)}, ${how}`, true)
        book({ kind: 'income', category: 'Prepayment', amount: sum, method: how, ref: '#' + o.num })
        if (chat && fire('When a payment arrives by the pay link', `Receipt for order #${o.num} sent to the buyer`, '#' + o.num)) say(chat, l => PART_PAID_TEXT[l](o.num, money(sum, 2), money(left, 2)))
        setToast(t('Prepayment received, {0} left to pay', money(left, 2))); return
      }
      const ref = '#' + o.num, auto = o.status === 'new' && fire('When an order is paid', `Order #${o.num} confirmed after payment`, ref)
      store.patchOrder(id, { ...paidPatch(o), ...(auto ? {} : { status: o.status }), payLink: byLink && o.payLink ? { ...o.payLink, paidAt: NOW, ask: undefined } : o.payLink }, (byLink ? 'Paid by the pay link' + (method ? ', ' + method : '') : o.prepaid ? `Rest of the payment received: ${inText(due)}` : 'Payment received') + (auto ? ', confirmed automatically' : ''), byLink)
      book({ kind: 'income', category: 'Order payment', amount: due, method: method ?? (byLink ? 'Pay link' : o.pay === 'cod' ? 'Cash on delivery' : 'Marked by hand'), ref: '#' + o.num })
      const chat = byLink ? chatOf(o) : undefined
      if (chat && fire('When a payment arrives by the pay link', `Receipt for order #${o.num} sent to the buyer`, ref)) say(chat, l => PAID_TEXT[l](o.num))
      custom({ ...o, ...paidPatch(o), ...(auto ? {} : { status: o.status }) })
      setToast(t(auto ? 'Paid and confirmed automatically' : byLink ? 'Paid by the pay link' : 'Marked as paid'))
    },
    sendInvoice: id => {
      const o = orders.find(x => x.id === id), chat = o && chatOf(o); if (!o || !chat) return
      say(chat, l => INVOICE_TEXT[l](o.num, `mirta.example/invoice/${o.num}`)); setToast(t('Invoice sent in the chat'))
    },
    refundOrder: (id, amount, reason) => {
      const o = orders.find(x => x.id === id), patch = o && refundPatch(o, amount); if (!o || !patch) return false
      store.patchOrder(id, patch, `Refunded ${inText(amount)}: ${reason}`)
      book({ kind: 'expense', category: 'Refund', amount, method: 'Card', ref: '#' + o.num })
      const chat = chatOf(o)
      if (chat && fire('When a refund is made', `Refund message for order #${o.num} sent to the buyer`, '#' + o.num)) say(chat, l => REFUND_TEXT[l](o.num, money(amount, 2)))
      custom({ ...o, ...patch })
      setToast(t('{0} refunded', money(amount, 2))); return true
    },
    importData: r => {
      CUSTOMERS.push(...r.customers); countImported(r, CUSTOMERS)   // demo data is mutable, as with new products; the orders change below redraws the screens
      setOrders(os => [...r.orders, ...os])
      setToast(t('Imported: {0} and {1}', `${r.customers.length} ${tn(r.customers.length, 'buyer', 'buyers')}`, `${r.orders.length} ${tn(r.orders.length, 'order', 'orders')}`))
    },
    mergeCustomers: (keepId, otherIds) => {
      const keep = customer(keepId), others = otherIds.map(customer), to = (id: string) => otherIds.includes(id) ? keepId : id
      const tags = [...new Set([keep, ...others].flatMap(c => custEdits[c.id]?.tags ?? c.tags))], note = [keep, ...others].map(c => custEdits[c.id]?.note).filter(Boolean).join('\n')
      mergeInto(keep, others)
      setOrders(os => os.map(o => otherIds.includes(o.customerId) ? { ...o, customerId: keepId } : o))
      setChats(cs => cs.map(c => otherIds.includes(c.customerId) ? { ...c, customerId: keepId } : c))
      setDeals(ds => ds.map(d => ({ ...d, customerId: to(d.customerId) })))
      setCustEdits(e => ({ ...e, [keepId]: { tags, note } }))
      setToast(t('Merged into the card of {0}', keep.name))
    },
    patchCustomer: (id, patch) => setCustEdits(e => ({ ...e, [id]: { ...e[id], ...patch } })), go, toast: setToast,
    setStatus: (ids, s: OrderStatus, sub, done, sure) => {
      ids = orders.filter(o => ids.includes(o.id) && (o.status !== s || o.sub !== sub)).map(o => o.id); if (!ids.length) return done?.()
      if (s === 'returned') { const home = orders.filter(o => ids.includes(o.id) && o.status !== s && neverLeft(o)); if (home.length) {
        const rest = ids.filter(id => !home.some(o => o.id === id)), open = home.filter(o => o.status !== 'cancelled')
        if (rest.length) store.setStatus(rest, s, sub)
        return open.length ? setCancelling({ ids: open.map(o => o.id), done, unsent: true }) : setToast(t('Cancelled before shipping, there is nothing to return: {0}', home.map(o => '#' + o.num).join(', '))) } }
      if (s === 'cancelled' && !sure && orders.some(o => ids.includes(o.id) && o.status !== s)) return setCancelling({ ids, sub, done })
      if (s === 'shipped' && !sure && orders.some(o => ids.includes(o.id) && needsTracking(o))) return setLeaving({ ids, sub, done })
      const name = statusLabel(s, sub)
      // rules that react to the new status; each adds its own line to the order history
      const auto: Record<string, string> = {}, short: Order[] = []
      for (const o of orders) { if (!ids.includes(o.id) || o.status === s) continue
        const ref = '#' + o.num, c = customer(o.customerId)
        if (s === 'cancelled' && notShipped(o) && fire('When an order is cancelled', `Goods of order #${o.num} returned to stock`, ref)) { stock(o, s); auto[o.id] = 'Automation: goods returned to stock' }
        if (s !== 'cancelled' && !stock(o, s)) { short.push(o); continue }
        if (s === 'returned' && fire('When a buyer returns an order', `Note about the return of order #${o.num} added to the card of ${c.name}`, ref)) {
          setCustEdits(e => ({ ...e, [c.id]: { ...e[c.id], note: [e[c.id]?.note, t('Returned order #{0}, {1}', o.num, dayLabel(NOW))].filter(Boolean).join('\n') } })); auto[o.id] = 'Automation: note added to the buyer card' }
      }
      ids = ids.filter(id => !short.some(o => o.id === id))
      const moved = (o: Order): Order => ({ ...withStatus(o, s), sub, ...(s === 'cancelled' && o.status !== s && !auto[o.id] && notShipped(o) ? { held: o.status } : {}) })
      setOrders(os => os.map(o => ids.includes(o.id) ? { ...moved(o), events: [...o.events, { at: NOW, text: `Status changed to ${name}`, by: ME.name }, ...(auto[o.id] ? [{ at: NOW, text: auto[o.id] }] : [])] } : o))
      orders.filter(o => ids.includes(o.id)).forEach(o => custom(moved(o)))
      setToast(short.length ? t('Not enough goods in the warehouse: {0}', short.map(o => '#' + o.num).join(', ')) : ids.length > 1 ? t('{0} {1} moved to {2}', ids.length, tn(ids.length, 'order', 'orders'), t(name)) : t('Moved to {0}', t(name)) + (came.length ? '. ' + t('Back in the catalogue: {0}', came.join(', ')) : ''))
      done?.()
    },
    ship: (id, d) => {
      const o = orders.find(x => x.id === id); if (!o) return null
      if (!stock(o, 'shipped')) { setToast(t('Not enough goods in the warehouse: {0}', '#' + o.num)); return null }
      const was = o.status === 'shipped', own = !d.tracking, c = customer(o.customerId), chat = chats.find(x => x.customerId === o.customerId)
      const next: Order = { ...withStatus(o, 'shipped'), ...(was ? {} : { sub: d.sub }), carrier: d.carrier, tracking: d.tracking, eta: own ? undefined : etaOf(d.carrier), delivery: { name: o.delivery?.name ?? c.name, phone: o.delivery?.phone ?? c.phone, address: d.address ?? o.delivery?.address ?? place(c) } }
      setOrders(os => os.map(x => x.id === id ? { ...next, events: [...x.events, { at: NOW, text: own ? 'Handed over without a carrier' : `${was ? 'Tracking number changed' : 'Shipped'}: ${d.carrier}, ${d.tracking}`, by: ME.name }] } : x))
      const told = !own && !!chat && fire('When a parcel ships', `Tracking number for order #${o.num} sent to the buyer`, '#' + o.num)
      if (chat && told) say(chat, l => SHIPPED_TEXT[l](String(o.num), d.carrier, d.tracking, dayLabel(next.eta!)))
      if (!was) custom(next)
      return told
    },
    addOrder: (o: Order, chatId, method) => {
      const got = o.pay === 'paid' ? o.total : o.prepaid ?? 0
      if (got) book({ kind: 'income', category: o.pay === 'paid' ? 'Order payment' : 'Prepayment', amount: got, method: method ?? 'Marked by hand', ref: '#' + o.num })
      setOrders(os => [o, ...os]); setToast(t('Order #{0} created', o.num))
      const c = customer(o.customerId), tags = custEdits[c.id]?.tags ?? c.tags
      if (earnsRepeat(c.id, [o, ...orders], tags) && fire('When a buyer places a third order', `Repeat tag added to ${c.name}`, '#' + o.num)) setCustEdits(e => ({ ...e, [c.id]: { ...e[c.id], tags: [...tags, 'Repeat'] } }))
      custom(o)
      if (chatId) setChats(cs => cs.map(c => c.id === chatId ? { ...c, saleOrderId: o.id, stage: o.pay === 'paid' ? 'won' : 'invoice', lostReason: undefined } : c))
    },
    setItems: (id, items) => {
      const o = orders.find(x => x.id === id); if (!o) return false
      const next = withItems(o, items, codes); if (typeof next === 'string') { setToast(t(next)); return false }
      reserveShift(o, items).forEach(l => { const p = product(l.productId); p.reserved = Math.max(0, p.reserved + l.qty) })
      store.patchOrder(id, next, `Goods changed, total ${inText(o.total)} → ${inText(next.total)}`); setToast(t('The goods are changed')); return true
    },
    patchOrder: (id, patch, event, buyer) => {
      const o = orders.find(x => x.id === id); if (o && patch.status && !stock(o, patch.status)) return setToast(t('Not enough goods in the warehouse: {0}', '#' + o.num))
      setOrders(os => os.map(o => o.id === id ? { ...withStatus(o, patch.status ?? o.status), ...((patch.pay === 'paid' && (o.sub === 'prepay' || o.sub === 'codwait')) || (patch.prepaid && o.sub === 'prepay') ? { sub: undefined } : {}), ...patch, events: event ? [...o.events, { at: NOW, text: event, by: buyer ? undefined : ME.name }] : o.events } : o))
      if (patch.pay === 'paid') setChats(cs => cs.map(c => c.saleOrderId === id ? { ...c, stage: 'won' } : c))   // the sale from that chat is closed
    },
    // the id is either a deal or a chat shown as a card
    moveDeal: (id, stage) => { const d = [...chats, ...deals].find(x => x.id === id); if (!canPassChat(d?.managerId)) { setToast(t('This deal has its own manager')); return }
      if (isLive(id)) { setLive(id, c => ({ ...c, stage, lostReason: undefined })); patchLiveChat(id, { stage }); return }
      setDeals(ds => ds.map(d => d.id === id ? { ...d, stage, lostReason: undefined } : d)); setChats(cs => cs.map(c => c.id === id ? { ...c, stage, lostReason: undefined } : c)) },
    // a reply makes an unowned chat mine, starts the conversation stage and settles the reminder to write again
    sendMessage: (chatId, text, tr) => isLive(chatId) ? void (() => {
      const c = chats.find(x => x.id === chatId); if (!c) return
      const stage = c.stage === 'new' ? 'talk' : c.stage, managerId = c.managerId ?? ME.id
      setLive(chatId, x => ({ ...x, unread: 0, stage, managerId, messages: [...x.messages, { id: 'n' + x.messages.length, from: 'us', text, at: NOW }] }))   // shown at once, the saved copy replaces it
      patchLiveChat(chatId, { stage, manager_id: managerId })
      void sendLive(chatId, text).then(r => { if (r.error) { setToast(t('Not sent: {0}', t(r.error === 'telegram' ? 'Telegram refused the message' : r.error === 'sign_in' ? 'sign in again' : 'no connection'))); void loadLiveChats().then(setLiveChats) } })
    })() : setChats(cs => cs.map(c => c.id === chatId ? { ...c, unread: 0, managerId: c.managerId ?? ME.id, stage: c.stage === 'new' ? 'talk' : c.stage, followUpAt: undefined, messages: [...c.messages, { id: 'n' + c.messages.length, from: 'us', text, tr, at: NOW }] } : c)),
    readChat: id => { if (isLive(id)) { if (chats.find(c => c.id === id)?.unread) { setLive(id, c => ({ ...c, unread: 0 })); patchLiveChat(id, { unread: 0 }) } return }
      setChats(cs => cs.map(c => c.id === id && c.unread ? { ...c, unread: 0 } : c)) },
    // stage and owner of a live chat are saved; reminders, notes and lost reasons stay in memory for now
    addChat: c => setChats(cs => [c, ...cs]), routeNow: () => setRouteTick(n => n + 1),
    viewAs: id => { setMe([...TEAM, ...clinicTeam(clinic.cfg)].find(m => m.id === id) ?? OWNER); setMeId(ME.id); clinic.setBooking(null); clinic.setOpenVisit(null); setMeOpen(false); setOpenId(null); setCreating(null); setSeen([]); if (!canOpen(initialRoute())) go(canOpen('home') ? 'home' : 'c-home') },
    tasks, toggleTask: id => setTasks(l => l.map(x => x.id === id ? { ...x, done: x.done ? undefined : NOW } : x)),
    addTask: title => setTasks(l => [{ id: 'tn' + l.length, title, kind: 'todo', due: NOW + 20 * 60e3, managerId: ME.id }, ...l]),
    patchDeal: (id, patch) => !canPassChat(deals.find(d => d.id === id)?.managerId) ? setToast(t('This deal has its own manager')) : setDeals(ds => ds.map(d => d.id === id ? { ...d, ...patch } : d)),
    addDeal: d => setDeals(ds => [{ ...d, id: 'h' + ds.length, createdAt: NOW }, ...ds]),
    patchChat: (id, patch) => { if (Object.keys(patch).some(k => k !== 'notes') && !canPassChat(chats.find(c => c.id === id)?.managerId)) { setToast(t('This chat has its own manager')); return }
      if (isLive(id)) { setLive(id, c => ({ ...c, ...patch })); if ('stage' in patch || 'managerId' in patch) patchLiveChat(id, { ...('stage' in patch ? { stage: patch.stage } : {}), ...('managerId' in patch ? { manager_id: patch.managerId ?? null } : {}) }); return }
      setChats(cs => cs.map(c => c.id === id ? { ...c, ...patch } : c)) },
    openChat: id => { go('chats'); setFocusChat(id) },
    openOrder: setOpenId,
    extra, transfers, stockCounts, promos,
    addPromo: x => { const r = addPromo(promos, x); if (typeof r === 'string') return r; setPromos(r); return null },
    endPromo: id => setPromos(l => endPromo(l, id)),
    codes: withUses(codes, orders), addCode: x => { const r = addCode(codes, x); if (typeof r === 'string') return r; setCodes(r); return null },
    removeCode: code => setCodes(l => l.filter(c => c.code !== code)),
    moveStock: (from, to, lines, order) => { if (from === 'return') revive(lines)
      const costs = from === 'purchase' ? lines.flatMap(l => { const p = PRODUCTS.find(x => x.id === l.productId); return p ? [{ p, was: p.cost, now: averageCost(p, l.qty, l.cost ?? p.cost) }] : [] }) : []
      const r = from in SOURCES ? receiveStock(PRODUCTS, extra, to, lines) : moveStock(PRODUCTS, extra, from, to, lines); if (typeof r === 'string') return r
      if (!(from in SOURCES) && keptForOrders(lines, from, PRODUCTS, extra, orders)) return KEPT
      if (from === 'purchase') purchaseTxns(PRODUCTS, transfers.length + 1, lines).forEach(x => book({ ...x, transfer: 'tr' + (transfers.length + 1) }))
      const moved = costs.filter(c => c.now !== c.was); moved.forEach(({ p, was, now }) => { setOrders(os => keepCost(os, { id: p.id, cost: was })); p.cost = now })
      if (moved.length) setCostLog(l => [...moved.map(({ p, was, now }) => ({ productId: p.id, at: NOW, by: ME.name, was, now, why: 'purchase' as const, num: transfers.length + 1 })), ...l])
      setExtra(r); setTransfers(l => [{ id: 'tr' + (l.length + 1), num: l.length + 1, at: NOW, from, to, lines: costs.length ? lines.map((x, i) => ({ ...x, was: costs[i]?.was })) : lines, by: ME.name, order: incoming.find(x => x.id === order) }, ...l])
      if (order) setIncoming(l => l.flatMap(x => x.id === order ? afterArrival(x, lines) ?? [] : [x])); return null },
    sendStock: (from, to, lines) => { if (from === to) return 'Pick two different warehouses'
      const r = moveStock(PRODUCTS, extra, from, ROAD, lines); if (typeof r === 'string') return r
      if (keptForOrders(lines, from, PRODUCTS, extra, orders)) return KEPT
      setExtra(r); setTransfers(l => [{ id: 'tr' + (l.length + 1), num: l.length + 1, at: NOW, due: new Date(NOW + 2 * DAY).setHours(23, 59, 59, 999), from, to, lines, road: lines, by: ME.name }, ...l]); return null },
    arriveStock: (id, got) => { const x = transfers.find(y => y.id === id), r = x ? arriveTransfer(PRODUCTS, extra, x, got) : 'Enter what has come, not more than was on the way'; if (typeof r === 'string') return r
      setExtra(r.extra); setTransfers(l => l.map(y => y.id === id ? r.transfer : y)); return null },
    returnStock: id => { const x = transfers.find(y => y.id === id), r = x && returnTransfer(PRODUCTS, extra, x); if (!r || typeof r === 'string') return r || null
      setExtra(r.extra); setTransfers(l => l.map(y => y.id === id ? r.transfer : y)); return null },
    incoming, setDue: (id, due) => { const set = <T extends { id: string }>(l: T[]) => l.map(x => x.id === id ? { ...x, due } : x); setIncoming(set); setTransfers(set) }, dropIncoming: id => setIncoming(l => l.filter(x => x.id !== id)),
    orderGoods: (to, lines) => { if (!lines.length || lines.some(l => !Number.isInteger(l.qty) || l.qty <= 0)) return 'Enter a whole number of units'
      const id = 'in' + ++booked; setIncoming(l => [{ id, at: NOW, due: new Date(NOW + 14 * DAY).setHours(23, 59, 59, 999), to, lines, by: ME.name }, ...l]); return null },
    undoPurchase: () => { const x = lastPurchase(transfers); if (!x) return 'There is no purchase to undo'
      const undone = undoneCosts(PRODUCTS, x, ME.name), r = undoPurchase(PRODUCTS, extra, x); if (typeof r === 'string') return r
      setCostLog(l => [...undone, ...l])
      setExtra(r); setTransfers(l => l.map(y => y.id === x.id ? { ...y, undone: true } : y)); setTxns(l => l.filter(y => y.transfer !== x.id))
      const back = x.order; if (back) setIncoming(l => [back, ...l.filter(y => y.id !== back.id)]); return null },
    setCost: (id, cost) => { const p = PRODUCTS.find(x => x.id === id); if (!p || !(cost > 0) || cost === p.cost) return
      const was = p.cost; setOrders(os => keepCost(os, { id, cost: was })); p.cost = cost; keepTypedCost(p); setTransfers(l => forgetCost(l, id))
      setCostLog(l => [{ productId: id, at: NOW, by: ME.name, was, now: cost, why: 'hand' }, ...l]) }, costLog,
    countStock: (wh, lines) => { setExtra(applyCount(PRODUCTS, extra, wh, lines)); setStockCounts(l => [{ id: 'sc' + (l.length + 1), num: l.length + 1, at: NOW, wh, lines, by: ME.name }, ...l]) },
    newOrder: (customerId, preset) => {
      const c = preset && !preset.items && chats.find(x => x.id === preset.chatId), d = c && draftFromChat(c, p => priceNow(promos, p), true)
      setCreating({ customerId, preset: d ? { ...preset, items: d.items, address: d.address ?? d.place, carrier: d.carrier } : preset })
    },
    }
    return store
  }, [orders, allDeals, chats, focusChat, templates, custEdits, txns, listings, go, tasks, extra, transfers, incoming, stockCounts, promos, codes, costLog, buffers, wait, feedLog, feedAuto])

  const counts: Partial<Record<Route, number>> = {
    orders: orders.filter(o => o.status === 'new').length,
    chats: chats.reduce((s, c) => s + c.unread, 0),
    pipeline: allDeals.filter(d => d.stage !== 'won').length,
    tasks: tasks.filter(x => ['today', 'overdue'].includes(taskBucket(x))).length,
    'c-chats': clinic.chats.filter(c => waitsSince(c) !== null).length,
    'c-requests': clinic.requests.filter(r => r.status === 'new').length + clinic.waiting.filter(w => offerFor(clinic.cfg, clinic.visits, w)).length,
    'c-reminders': clinic.visits.filter(v => isUpcoming(v) && v.status === 'booked' && v.msgs.length > 0).length,
  }
  const NOTE_ICON: Record<NoteKind, typeof Bell> = { order: ShoppingBag, chat: MessageCircle, follow: AlarmClock, paid: CreditCard, task: ListChecks, stock: Package, supply: Truck, auto: Cog, request: Inbox }
  const noteKinds = inClinic ? CLINIC_NOTES : SHOP_NOTES, clock0 = inClinic ? C_NOW : NOW
  const notes = (inClinic ? [
    ...clinic.requests.filter(r => r.status === 'new').map((r): Note => ({ id: 'req:' + r.id, kind: 'request', at: r.at, text: 'New request from {0}', args: [r.name], open: { route: 'c-requests' } })),
    ...groupChats(clinic.chats.filter(c => waitsSince(c) !== null).map((c): Note => ({ id: 'cchat:' + c.id + ':' + c.msgs.length, kind: 'chat', at: waitsSince(c)!, text: 'Message from {0}', args: [c.name], open: { route: 'c-chats' } })), 'Patients waiting for a reply: {0}', 'c-chats'),
  ].sort((a, b) => b.at - a.at) : notifications(orders, chats, tasks, AUTO_LOG, NOW, incoming, transfers)).filter(n => !muted.includes(n.kind) && (!!n.open.order || canOpen(n.open.chat ? 'chats' : n.open.route ?? '')))
  const unread = notes.filter(n => !seen.includes(n.id)).length
  const openNote = (n: Note) => { setSeen(s => [...s, n.id]); setBell(false); if (n.open.order) setOpenId(n.open.order); else if (n.open.chat) store.openChat(n.open.chat); else go(n.open.route as Route) }
  const mute = (k: NoteKind) => setMuted(m => { const next = m.includes(k) ? m.filter(x => x !== k) : [...m, k]; try { localStorage.setItem('mirta-notify-off', JSON.stringify(next)) } catch { /* storage may be blocked */ } return next })
  const visit = clinic.visits.find(v => v.id === clinic.openVisit)
  const open = openId ? orders.find(o => o.id === openId) : null
  const Screen = { home: Dashboard, orders: Orders, pipeline: Pipeline, chats: Chats, customers: Customers, products: Products, finance: Finance, analytics: Analytics, settings: Settings, tasks: Tasks, calendar: Calendar, companies: Companies, sequences: Sequences, proposals: Proposals, contracts: Contracts, invoices: Invoices, payments: Payments, services: Services, forecast: Forecast, activity: Activity, stock: Stock, warehouses: Warehouses, stocktake: Stocktake, transfers: Transfers, promos: Promos, 'c-home': ClinicToday, 'c-chats': ClinicChats, 'c-requests': ClinicRequests, 'c-calendar': ClinicCalendar, 'c-reminders': ClinicReminders, 'c-patients': ClinicPatients, 'c-analytics': ClinicAnalytics, 'c-settings': ClinicSettings }[route]
  const settings: Route = inClinic ? 'c-settings' : 'settings'

  return (
    <LookCtx.Provider value={look}><StoreCtx.Provider value={store}><ClinicCtx.Provider value={clinic}>
      <div className={'app' + (!collapsed ? '' : peek ? ' peek' : ' collapsed')}>
        {/* a click meant for the button may land here while the panel slides in */}
        {menu && <div className="scrim" onClick={() => { if (Date.now() - hover.current.menuAt > 400) setMenu(false) }} onPointerMove={() => { const at = hover.current.menuAt; if (at && Date.now() - at > 400) { hover.current.menuAt = 0; setMenu(false) } }} />}
        <aside className={'side' + (menu ? ' open' : '')} onPointerEnter={overSide} onPointerLeave={offSide}>
          <div className="brand">
            <span className="brand-mark" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 14V5l6 6 6-6v9" /></svg></span>
            <div className="grow hide-c"><b>Mirta</b><span className="small faint">{inClinic ? CLINIC : shopName}</span></div>
          </div>
          {ME === OWNER && <><div className="ws hide-c"><Seg value={inClinic ? 'clinic' : 'shop'} onChange={w => { if ((w === 'clinic') !== inClinic) go(w === 'clinic' ? 'c-home' : 'home') }} options={[{ value: 'shop', label: t('Shop') }, { value: 'clinic', label: t('Clinic') }]} /></div>
          <button className="nav-item only-c" onClick={() => go(inClinic ? 'home' : 'c-home')} title={t(inClinic ? 'Switch to the shop' : 'Switch to the clinic')} aria-label={t(inClinic ? 'Switch to the shop' : 'Switch to the clinic')}>{inClinic ? <Shop size={17} strokeWidth={1.8} /> : <Stethoscope size={17} strokeWidth={1.8} />}</button></>}
          <button className="side-search" onClick={() => setPalette(true)} aria-label={t('Search')}><Search size={15} /><span className="grow hide-c">{t('Search')}</span><kbd className="hide-c">Ctrl K</kbd></button>
          <nav className="nav">
            {NAV.map(n => <div key={n.id}>
              {n.group && <div className="nav-label">{t(n.group)}</div>}
              <button className={'nav-item' + (route === n.id ? ' on' : '')} onClick={() => go(n.id)} title={t(n.label)} aria-current={route === n.id ? 'page' : undefined}>
                <n.icon size={17} strokeWidth={1.8} /><span className="hide-c">{t(n.label)}</span>
                {counts[n.id] ? <span className={'count hide-c' + (n.id !== 'pipeline' && n.id !== 'c-reminders' ? ' hot' : '')}>{counts[n.id]}</span> : null}
              </button></div>)}
          </nav>
          <div className="side-foot" role="button" tabIndex={0} aria-haspopup="dialog" aria-expanded={meOpen} aria-label={t('Profile menu')} title={t('Profile menu')} onClick={() => setMeOpen(v => !v)} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setMeOpen(v => !v) } }}>
            <Avatar name={ME.name} hue={ME.hue} />
            <div className="grow hide-c"><div className="ellipsis" style={{ fontWeight: 550 }}>{ME.name}</div><div className="small faint">{t(ME.role)}</div></div>
          </div>
          {meOpen && <><div className="bell-back" onClick={() => { setMeOpen(false); setPeek(false) }} /><div className="me-pop" role="dialog" aria-label={t('Profile menu')} data-testid="me-pop">
            <div className="row" style={{ gap: 10 }}><Avatar name={ME.name} hue={ME.hue} /><div style={{ minWidth: 0 }}><div className="ellipsis" style={{ fontWeight: 550 }}>{ME.name}</div><div className="small faint">{t(ME.role)}</div></div></div>
            <Look compact />
            <div className="row between"><div><div>{t('I am away')}</div><div className="small muted">{t(inClinic ? 'The team sees it in Settings, Team' : 'New chats go to other managers meanwhile')}</div></div><button className={'switch' + (AWAY.has(ME.id) ? ' on' : '')} role="switch" aria-checked={AWAY.has(ME.id)} aria-label={t('I am away')} onClick={() => { if (!AWAY.delete(ME.id)) AWAY.add(ME.id); store.routeNow() }} /></div>
            {canOpen(settings) && <button className="btn" onClick={() => { setMeOpen(false); go(settings) }}><Cog size={15} />{t('Settings')}</button>}</div></>}
          {/* the same three marks in the same places whether the menu is wide or narrow */}
          {canOpen(settings) && <button className={'nav-item foot-item' + (route === settings ? ' on' : '')} onClick={() => go(settings)} title={t('Settings')} aria-label={t('Settings')}><Cog size={17} strokeWidth={1.8} /><span className="hide-c">{t('Settings')}</span></button>}
          <button className="nav-item foot-item only-d" onClick={() => { clearTimeout(hover.current.timer); setPeek(false); setCollapsed(c => !c) }} title={t(collapsed ? 'Expand sidebar' : 'Collapse sidebar')} aria-label={t(collapsed ? 'Expand sidebar' : 'Collapse sidebar')}><PanelLeft size={17} /><span className="hide-c">{t(collapsed ? 'Keep the menu open' : 'Collapse menu')}</span></button>
        </aside>

        <div className="main">
          <div className="sheet">
            {ME !== OWNER && <div className="as-bar" role="status"><span className="grow">{t('You see the app as {0}, {1}', ME.name, t(ME.role).toLowerCase())}</span><button className="btn sm" onClick={() => store.viewAs(OWNER.id)}>{t('Back to {0}', OWNER.name.split(' ')[0])}</button></div>}
            <header className={'top' + (route === 'chats' || route === 'c-chats' ? ' slim' : '')}>
              <button className="btn ghost icon only-m" onClick={tapMenu} onPointerEnter={e => { if (e.pointerType === 'mouse') soon(120, () => { hover.current.menuAt = Date.now(); setMenu(true) }) }} onPointerLeave={() => { if (!menu) clearTimeout(hover.current.timer) }} aria-label={t('Menu')}><Menu size={18} /></button>
              <div className="grow" style={{ minWidth: 0 }}><h1 className="ellipsis">{isHome ? t(greeting, ME.name.split(' ')[0]) : t(TITLES[route])}</h1>
                {isHome && <div className="top-sub ellipsis">{inClinic ? CLINIC : shopName} · {new Date(inClinic ? C_NOW : NOW).toLocaleDateString(dateLocale(), { weekday: 'long', day: 'numeric', month: 'long' })}</div>}</div>
              <button className="top-search only-d" onClick={() => setPalette(true)} aria-label={t('Search')}><Search size={15} /><span className="grow">{t(inClinic ? 'Search patients, screens' : 'Search orders, customers')}</span><kbd>Ctrl K</kbd></button>
              {isHome && <button className="btn ghost icon" aria-haspopup="dialog" onClick={() => quick('widgets', route)} aria-label={t('Set up the widgets')} title={t('Set up the widgets')}><Cog size={17} /></button>}
              <span className="bell">
                <button className={'btn ghost icon' + (make ? ' on' : '')} onClick={() => { setMake(m => !m); setBell(false) }} aria-label={t('Create')} title={t('Create')} aria-expanded={make}><Plus size={18} /></button>
                {make && <><div className="bell-back" onClick={() => setMake(false)} />
                  <div className="make-menu" role="menu" aria-label={t('Create')} data-testid="make-menu">{makes.map(([kind, label, Icon, to]) =>
                    <button key={kind} role="menuitem" onClick={() => { setMake(false); quick(kind, to) }}><Icon size={16} />{t(label)}</button>)}</div></>}
              </span>
              <span className="bell">
                <button className={'btn ghost icon' + (bell ? ' on' : '')} onClick={() => { setBell(b => !b); setBellSetup(false) }} aria-label={t('Notifications')} aria-expanded={bell}><Bell size={17} />{unread > 0 && <span className="bell-n">{unread > 9 ? '9+' : unread}</span>}</button>
                {bell && <><div className="bell-back" onClick={() => setBell(false)} />
                  <div className="notif" role="dialog" aria-label={t('Notifications')} data-testid="notif">
                    <div className="notif-h"><b className="grow">{bellSetup ? t('What to notify about') : t('Notifications')}</b>
                      {!bellSetup && <button className="btn ghost" disabled={!unread} onClick={() => setSeen(s => [...s, ...notes.map(n => n.id)])}>{t('Mark all as read')}</button>}
                      <button className={'btn ghost icon' + (bellSetup ? ' on' : '')} onClick={() => setBellSetup(x => !x)} aria-label={t('What to notify about')} aria-pressed={bellSetup}><Cog size={15} /></button></div>
                    {bellSetup ? <div className="notif-set">{noteKinds.map(k => { const label = t(inClinic && k === 'chat' ? 'Messages from patients' : NOTE_KINDS[k][0]); return <div key={k} className="row between"><span>{label}</span>
                        <button className={'switch' + (muted.includes(k) ? '' : ' on')} role="switch" aria-checked={!muted.includes(k)} aria-label={label} onClick={() => mute(k)} /></div> })}
                        <p className="small muted" style={{ margin: '4px 0 0' }}>{t('Demo: notifications show only here, nothing goes to a phone or by email.')}</p></div>
                      : notes.length ? <div className="notif-list">{notes.map(n => { const Icon = NOTE_ICON[n.kind], fresh = !seen.includes(n.id)
                        return <button key={n.id} className={'notif-row' + (fresh ? ' new' : '')} onClick={() => openNote(n)}><span className={'attn-ic t-' + NOTE_KINDS[n.kind][1]}><Icon size={15} /></span>
                          <span className="grow" style={{ minWidth: 0 }}><span className="notif-t">{t(n.text, ...n.args.map(a => t(a)))}</span>
                            <span className="small muted">{n.kind === 'stock' ? t('Order more now') : n.kind === 'chat' ? (n.since ? t('Longest wait: {0}', span(clock0 - n.since)) : t('Waiting for {0}', span(clock0 - n.at))) + (n.late ? ', ' + t('past the reply time') : '') : agoText(n.at)}</span></span>
                          {fresh && <i className="notif-dot" />}</button> })}</div>
                      : <div className="empty">{t('No new notifications')}</div>}
                  </div></>}
              </span>
              {canCreate && <button className="btn primary only-d" onClick={create}><Plus size={16} />{createLabel}</button>}
            </header>
            <div className="body">{canOpen(route) ? <Screen key={locale + meId} /> : <div className="empty"><h2>{t('This section is closed for you')}</h2><p style={{ marginTop: 6 }}>{t('The owner opens sections for each role in Settings, Team.')}</p></div>}</div>
            <nav className="tabbar" aria-label={t('Main')}>
              {(inClinic ? NAV.slice(0, 4) : (can('sales') ? ['home', 'orders', 'chats', 'pipeline'] : ['home', 'orders', 'products', 'tasks']).map(id => SHOP_NAV.find(x => x.id === id)!)).map(({ id, label, icon: Icon }) =>
                <button key={id} className={route === id ? 'on' : ''} onClick={() => go(id)}><Icon size={21} strokeWidth={1.8} />{t(label)}{(id === 'orders' || id === 'chats' || id === 'c-chats' || id === 'c-requests') && counts[id] ? <span className="pip">{counts[id]}</span> : null}</button>)}
              <button className={menu ? 'on' : ''} onClick={tapMenu}><MoreHorizontal size={21} strokeWidth={1.8} />{t('More')}</button>
            </nav>
          </div>
        </div>
        {canCreate && route !== 'c-chats' && route !== 'c-settings' && <button className="fab" onClick={create} aria-label={createLabel}><Plus size={24} /></button>}

        {open && <OrderDrawer key={open.id} order={open} onClose={() => setOpenId(null)} />}
        {creating && <NewOrder customerId={creating.customerId} preset={creating.preset} onClose={() => setCreating(null)} />}
        {leaving && <ShipOrders ids={leaving.ids} sub={leaving.sub} onClose={() => setLeaving(null)} onDone={rest => { if (rest.length) store.setStatus(rest, 'shipped', leaving.sub, undefined, true); leaving.done?.(); setLeaving(null) }} />}
        {cancelling && <CancelOrders ids={cancelling.ids} unsent={cancelling.unsent} onClose={() => setCancelling(null)} onYes={() => { store.setStatus(cancelling.ids, 'cancelled', cancelling.sub, cancelling.done, true); setCancelling(null) }} />}
        {visit && <VisitDrawer visit={visit} />}
        {clinic.booking && <BookVisit />}
        {palette && <Palette onClose={() => setPalette(false)} />}
        {toast && <div className="toast" role="status">{toast}</div>}
      </div>
    </ClinicCtx.Provider></StoreCtx.Provider></LookCtx.Provider>
  )

  function Palette({ onClose }: { onClose: () => void }) {
    const [q, setQ] = useState(''); const [i, setI] = useState(0); const [only, setOnly] = useState('')
    const s = q.trim().toLowerCase()
    type Item = { key: string; group: string; label: string; hint: string; icon: typeof Search; run: () => void }
    const themeLabel = t(theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme')
    const all: Item[] = [
      ...NAV.filter(n => !s || t(n.label).toLowerCase().includes(s)).map(n => ({ key: n.id, group: 'Pages', label: t(n.label), hint: t('Go to'), icon: n.icon, run: () => go(n.id) })),
      ...(s && inClinic && can('patients') && can('booking') ? clinic.patients.filter(p => p.name.toLowerCase().includes(s) || phoneMatches(p.phone, s)).slice(0, 6).map(p => ({ key: p.id, group: 'Patients', label: p.name, hint: phoneMatches(p.phone, s) ? p.phone : t('Book a visit'), icon: Users, run: () => clinic.setBooking({ patientId: p.id }) })) : []),
      ...(s && !inClinic ? orders.filter(o => String(o.num).includes(s) || customer(o.customerId).name.toLowerCase().includes(s) || phoneMatches(customer(o.customerId).phone, s)).sort((a, b) => +String(b.num).includes(s) - +String(a.num).includes(s)).slice(0, 5).map(o => ({ key: o.id, group: 'Orders', label: t('Order #{0} — {1}', o.num, customer(o.customerId).name), hint: money(o.total, 2), icon: ShoppingBag, run: () => { go('orders'); setOpenId(o.id) } })) : []),
      ...(s && !inClinic && canOpen('customers') ? CUSTOMERS.filter(c => !c.mergedInto && (c.name.toLowerCase().includes(s) || phoneMatches(c.phone, s))).slice(0, 4).map(c => ({ key: c.id, group: 'Customers', label: c.name, hint: phoneMatches(c.phone, s) ? c.phone : t('Customer'), icon: Users, run: () => quick('customer-card', 'customers', c.id) })) : []),
      ...(s && !inClinic ? PRODUCTS.filter(p => p.name.toLowerCase().includes(s) || t(p.name).toLowerCase().includes(s) || p.sku.toLowerCase().includes(s)).slice(0, 4).map(p => ({ key: p.id, group: 'Products', label: t(p.name), hint: p.sku, icon: Package, run: () => quick('product-card', 'products', p.id) })) : []),
      ...((!inClinic || can('booking')) && (!s || createLabel.toLowerCase().includes(s)) ? [{ key: 'new', group: 'Actions', label: t(inClinic ? 'Book a new visit' : 'Create a new order'), hint: '', icon: Plus, run: create }] : []),
      ...makes.filter(m => MAKE_SAY[m[0]] && (!s || t(MAKE_SAY[m[0]]).toLowerCase().includes(s))).map(([kind, , icon, to]) => ({ key: 'make-' + kind, group: 'Actions', label: t(MAKE_SAY[kind]), hint: '', icon, run: () => quick(kind, to) })),
      ...(!s || themeLabel.toLowerCase().includes(s) ? [{ key: 'theme', group: 'Actions', label: themeLabel, hint: '', icon: theme === 'dark' ? Sun : Moon, run: () => setTheme(theme === 'dark' ? 'light' : 'dark') }] : []),
    ]
    const groups = [...new Set(all.map(x => x.group))]
    const scope = groups.includes(only) ? only : ''   // a chip whose group has no results any more stops filtering
    const items = scope ? all.filter(x => x.group === scope) : all
    const sel = Math.min(i, items.length - 1)
    return (
      <Modal onClose={onClose} className="palette">
        <div className="row sec" style={{ padding: '12px 16px' }}><Search size={17} className="faint" />
          <input type="search" name="search" autoComplete="off" autoFocus value={q} placeholder={t(inClinic ? 'Find a patient or page' : 'Find an order, customer, product or page')} aria-label={t('Search everything')} style={{ flex: 1, border: 0, outline: 0, background: 'none', fontSize: 15 }}
            onChange={e => { setQ(e.target.value); setI(0) }}
            onKeyDown={e => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(sel + 1, items.length - 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(sel - 1, 0)) } if (e.key === 'Enter' && items[sel]) { items[sel].run(); onClose() } }} />
          <kbd>Esc</kbd></div>
        {groups.length > 1 && <div className="pal-chips" role="group" aria-label={t('Show only')}>
          {['', ...groups].map(g => <button key={g} className={'pal-chip' + (scope === g ? ' on' : '')} aria-pressed={scope === g} onClick={() => { setOnly(g); setI(0) }}>{t(g || 'All')}</button>)}</div>}
        <div className="pal-list">
          {items.length ? items.map((it, n) => <Fragment key={it.key}>
            {(n === 0 || items[n - 1].group !== it.group) && <div className="pal-group">{t(it.group)}</div>}
            <button className={'pal-item' + (n === sel ? ' on' : '')} onMouseEnter={() => setI(n)} onClick={() => { it.run(); onClose() }}><span className="pal-ic"><it.icon size={15} strokeWidth={1.8} /></span><span className="grow ellipsis">{it.label}</span><span className="small faint">{it.hint}</span>{n === sel && <kbd className="only-d">Enter</kbd>}</button></Fragment>)
            : <div className="empty">{t('Nothing matches “{0}”.', q)} {t(inClinic ? 'Try a patient’s name.' : 'Try an order number or a name.')}</div>}
        </div>
        <div className="pal-foot only-d"><span><kbd>↑</kbd><kbd>↓</kbd> {t('move')}</span><span><kbd>Enter</kbd> {t('open')}</span><span><kbd>Esc</kbd> {t('close')}</span><span className="grow" /><span><kbd>Ctrl K</kbd> {t('opens this search from any screen')}</span></div>
      </Modal>
    )
  }
}
