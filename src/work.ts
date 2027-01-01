// Sections added from the reference menu: tasks, calendar, companies, message sequences, proposals, contracts, invoices, payments, services, forecast, activity.
// Demo data is fixed (no rnd()), so the seeded generators in data.ts do not shift. No React.
import { comingIn, isOverdue, type Incoming, onRoad, type Transfer } from './stock.ts'
import { CUSTOMERS, DEALS, NOW, DAY, TEAM, stageById, PRODUCTS, customer, etaOf, invoiceNo, waitingSince, followUpDue, isLate, restockList, type Chat, type Deal, type Order, type Txn } from './data.ts'
import { usd } from './i18n.ts'

const at = (days: number, hour = 12) => { const d = new Date(NOW + days * DAY); d.setHours(hour, 0, 0, 0); return d.getTime() }

// --- Tasks
export type TaskKind = 'call' | 'message' | 'meeting' | 'todo'
export const TASK_KINDS: Record<TaskKind, string> = { call: 'Call', message: 'Message', meeting: 'Meeting', todo: 'To do' }
export interface Task { id: string; title: string; kind: TaskKind; due: number; managerId: string; customerId?: string; done?: number }
const c = (i: number) => CUSTOMERS[i % CUSTOMERS.length].id
export const TASKS: Task[] = [
  { id: 't1', title: 'Call back about the wholesale price', kind: 'call', due: at(-2, 15), managerId: 'm2', customerId: c(3) },
  { id: 't2', title: 'Send the price list', kind: 'message', due: at(-1, 11), managerId: 'm3', customerId: c(7) },
  { id: 't3', title: 'Check the payment for the invoice', kind: 'todo', due: at(0, 10), managerId: 'm1', customerId: c(11) },
  { id: 't4', title: 'Confirm the delivery date', kind: 'message', due: at(0, 14), managerId: 'm2', customerId: c(5) },
  { id: 't5', title: 'Photos of samples for the buyer', kind: 'todo', due: at(0, 18), managerId: 'm3', customerId: c(14) },
  { id: 't6', title: 'Order boxes from the supplier', kind: 'todo', due: at(0, 19), managerId: 'm1' },
  { id: 't7', title: 'Call about the engraving layout', kind: 'call', due: at(1, 11), managerId: 'm2', customerId: c(18) },
  { id: 't8', title: 'Meeting with the café owner', kind: 'meeting', due: at(1, 15), managerId: 'm1', customerId: c(21) },
  { id: 't9', title: 'Remind about the unpaid order', kind: 'message', due: at(2, 10), managerId: 'm3', customerId: c(9) },
  { id: 't10', title: 'Send the contract for signing', kind: 'todo', due: at(3, 12), managerId: 'm1', customerId: c(25) },
  { id: 't11', title: 'Ask for a review after delivery', kind: 'message', due: at(4, 12), managerId: 'm5', customerId: c(2) },
  { id: 't12', title: 'Stocktake of the seasonal goods', kind: 'todo', due: at(6, 9), managerId: 'm4' },
  { id: 't13', title: 'Thanked the buyer for the third order', kind: 'message', due: at(-1, 16), managerId: 'm5', customerId: c(6), done: at(-1, 17) },
  { id: 't14', title: 'Agreed the logo for the aprons', kind: 'call', due: at(-3, 12), managerId: 'm2', customerId: c(12), done: at(-3, 13) },
]
export type TaskBucket = 'overdue' | 'today' | 'upcoming' | 'done'
const sameDay = (a: number, b: number) => new Date(a).toDateString() === new Date(b).toDateString()
/** Where a task belongs: done, due today, late (before today) or still ahead. */
export const taskBucket = (t: Task, now = NOW): TaskBucket => t.done ? 'done' : sameDay(t.due, now) ? 'today' : t.due < now ? 'overdue' : 'upcoming'

// --- Calendar: everything that has a date
export interface CalItem { at: number; kind: 'task' | 'follow' | 'delivery' | 'supply' | 'move'; /** supply: the number of units, move: the number of the transfer */ text: string; /** order id of a delivery, chat id of a reminder */ ref?: string; late?: boolean; done?: boolean }
/** Tasks, reminders to write again in chats and expected deliveries of shipped orders, goods expected from suppliers and from other warehouses. */
export function calendarItems(tasks: Task[], chats: Chat[], orders: Order[], now = NOW, incoming: Incoming[] = [], transfers: Transfer[] = []): CalItem[] {
  return [
    ...tasks.map((t): CalItem => ({ at: t.due, kind: 'task', text: t.title, late: taskBucket(t, now) === 'overdue', done: !!t.done })),
    ...chats.filter(ch => ch.followUpAt !== undefined).map((ch): CalItem => ({ at: ch.followUpAt!, kind: 'follow', text: customer(ch.customerId).name, ref: ch.id, late: ch.followUpAt! < now })),
    ...orders.filter(o => o.status === 'shipped').map((o): CalItem => ({ at: o.eta ?? etaOf(o.carrier, o.createdAt + DAY), kind: 'delivery', text: '#' + o.num, ref: o.id })),
    ...incoming.filter(x => x.due !== undefined).map((x): CalItem => ({ at: x.due!, kind: 'supply', text: String(x.lines.reduce((s, l) => s + l.qty, 0)), late: isOverdue(x, now) })),
    ...onRoad(transfers).filter(x => x.due !== undefined).map((x): CalItem => ({ at: x.due!, kind: 'move', text: String(x.num), late: isOverdue(x, now) })),
  ].sort((a, b) => a.at - b.at)
}

// --- Companies: wholesale buyers and suppliers; their people are buyer cards
export interface Company { id: string; name: string; kind: 'buyer' | 'supplier'; segment: 'Key' | 'Regular' | 'New'; managerId: string; city: string; contacts: string[]; hue: number; fav?: boolean }
export const COMPANIES: Company[] = [
  { id: 'co1', name: 'Kavarnia Svitanok', kind: 'buyer', segment: 'Key', managerId: 'm2', city: 'Lviv, UA', contacts: [c(1), c(15)], hue: 28, fav: true },
  { id: 'co2', name: 'Nordlys Boutique', kind: 'buyer', segment: 'Key', managerId: 'm3', city: 'Oslo, NO', contacts: [c(4)], hue: 200, fav: true },
  { id: 'co3', name: 'Atelier Verde', kind: 'buyer', segment: 'Regular', managerId: 'm2', city: 'Milan, IT', contacts: [c(8), c(22)], hue: 140 },
  { id: 'co4', name: 'Hotel Dnister', kind: 'buyer', segment: 'Regular', managerId: 'm1', city: 'Kyiv, UA', contacts: [c(10)], hue: 255 },
  { id: 'co5', name: 'Studio Lumen', kind: 'buyer', segment: 'New', managerId: 'm3', city: 'Berlin, DE', contacts: [c(13)], hue: 320 },
  { id: 'co6', name: 'Zatyshok gift shop', kind: 'buyer', segment: 'New', managerId: 'm2', city: 'Odesa, UA', contacts: [c(16)], hue: 60 },
  { id: 'co7', name: 'Oak & Grain Co-working', kind: 'buyer', segment: 'Regular', managerId: 'm1', city: 'Leeds, UK', contacts: [c(19), c(27)], hue: 95 },
  { id: 'co8', name: 'Hlyna ceramics workshop', kind: 'supplier', segment: 'Key', managerId: 'm1', city: 'Opishnia, UA', contacts: [], hue: 12 },
  { id: 'co9', name: 'Lin & Loom textile mill', kind: 'supplier', segment: 'Regular', managerId: 'm1', city: 'Zhytomyr, UA', contacts: [], hue: 180 },
  { id: 'co10', name: 'Packwell boxes', kind: 'supplier', segment: 'Regular', managerId: 'm4', city: 'Kraków, PL', contacts: [], hue: 230 },
]
const chance = (d: Deal) => stageById(d.stage)?.prob ?? .1
export const OPEN = (d: Deal) => d.stage !== 'won' && d.stage !== 'lost' && d.stage !== 'none'
/** What a company bought and what is in work with it, through its people. */
export function companyStats(co: Company, orders: Order[], deals: Deal[]) {
  const mine = orders.filter(o => co.contacts.includes(o.customerId) && o.status !== 'cancelled' && o.status !== 'returned'), open = deals.filter(d => co.contacts.includes(d.customerId) && OPEN(d))
  return { orders: mine.length, revenue: mine.reduce((s, o) => s + o.total, 0), openDeals: open.length, pipeline: open.reduce((s, d) => s + d.value, 0), last: Math.max(0, ...mine.map(o => o.createdAt), ...open.map(d => d.createdAt)) }
}

// --- Message sequences: a chain of messages that goes out by itself. Demo: switches only, nothing is sent.
export interface Sequence { id: string; name: string; channel: string; goal: string; steps: [day: number, text: string][]; enrolled: number; replied: number; on: boolean }
export const SEQUENCES: Sequence[] = [
  { id: 's1', name: 'Abandoned request', channel: 'Instagram', goal: 'Bring back a buyer who asked the price and went quiet', enrolled: 46, replied: 17, on: true,
    steps: [[1, 'Hi! Still thinking about it? I can hold the item for you until tomorrow.'], [3, 'We have two left in this colour. Shall I reserve one?'], [7, 'Last message from me: here is a small discount if you decide this week.']] },
  { id: 's2', name: 'After the first order', channel: 'Email', goal: 'Turn a first order into a second one', enrolled: 112, replied: 23, on: true,
    steps: [[2, 'Thank you for the order! Here is how to care for it.'], [10, 'How do you like it? A short review helps us a lot.'], [30, 'Something to go with your purchase, picked for you.']] },
  { id: 's3', name: 'Wholesale introduction', channel: 'Email', goal: 'First contact with shops and cafés', enrolled: 28, replied: 6, on: false,
    steps: [[0, 'Hello! We make homeware by hand and work with shops. May I send the wholesale price list?'], [4, 'Here are the terms: minimum order, delivery, payment.'], [9, 'Shall we start with a small trial order?']] },
  { id: 's4', name: 'Unpaid order', channel: 'Viber', goal: 'Remind about the payment without calls', enrolled: 31, replied: 19, on: true,
    steps: [[1, 'Your order is waiting for payment. Here is the link.'], [3, 'We keep the goods reserved for two more days.']] },
  { id: 's5', name: 'Win back after 90 days', channel: 'Telegram', goal: 'Bring back buyers who stopped ordering', enrolled: 64, replied: 9, on: false,
    steps: [[0, 'We miss you! Here is what is new since your last order.'], [7, 'A personal discount, valid for a week.']] },
]

// --- Proposals: a commercial offer for a deal
export type ProposalStatus = 'draft' | 'sent' | 'accepted' | 'declined'
export const PROPOSAL_STATUS: Record<ProposalStatus, [label: string, tone: string]> = { draft: ['Draft', 'gray'], sent: ['Sent', 'amber'], accepted: ['Accepted', 'green'], declined: ['Declined', 'red'] }
export interface Proposal { id: string; num: string; title: string; customerId: string; dealId: string; amount: number; status: ProposalStatus; at: number; validTo: number; managerId: string }
export const PROPOSALS: Proposal[] = DEALS.slice(0, 12).map((d, i): Proposal => ({ id: 'pr' + (i + 1), num: 'P-' + (1041 + i), title: d.title, customerId: d.customerId, dealId: d.id, amount: d.value,
  status: chance(d) >= .85 ? 'accepted' : chance(d) >= .6 ? 'sent' : i % 5 === 4 ? 'declined' : 'draft', at: d.createdAt + DAY, validTo: d.createdAt + 15 * DAY, managerId: d.managerId }))

// --- Contracts with companies
export type ContractStatus = 'draft' | 'sent' | 'signed' | 'ended'
export const CONTRACT_STATUS: Record<ContractStatus, [label: string, tone: string]> = { draft: ['Draft', 'gray'], sent: ['Waiting for signature', 'amber'], signed: ['Signed', 'green'], ended: ['Ended', 'gray'] }
export interface Contract { id: string; num: string; companyId: string; title: string; amount: number; status: ContractStatus; from: number; to: number }
export const CONTRACTS: Contract[] = [
  { id: 'ct1', num: 'C-2026/14', companyId: 'co1', title: 'Supply of mugs and plates', amount: usd(4200), status: 'signed', from: at(-140), to: at(225) },
  { id: 'ct2', num: 'C-2026/17', companyId: 'co2', title: 'Wholesale supply, quarterly', amount: usd(6800), status: 'signed', from: at(-80), to: at(285) },
  { id: 'ct3', num: 'C-2026/21', companyId: 'co4', title: 'Room sets for the hotel', amount: usd(9500), status: 'sent', from: at(5), to: at(370) },
  { id: 'ct4', num: 'C-2026/22', companyId: 'co7', title: 'Welcome kits for residents', amount: usd(2100), status: 'draft', from: at(10), to: at(190) },
  { id: 'ct5', num: 'C-2025/08', companyId: 'co8', title: 'Purchase of ceramics', amount: usd(12000), status: 'signed', from: at(-300), to: at(20) },
  { id: 'ct6', num: 'C-2025/03', companyId: 'co10', title: 'Packaging supply', amount: usd(1800), status: 'ended', from: at(-420), to: at(-55) },
]
/** A signed contract that ends within 30 days needs renewing. */
export const endsSoon = (ct: Contract, now = NOW) => ct.status === 'signed' && ct.to - now < 30 * DAY && ct.to > now

// --- Services sold next to goods
export interface Service { id: string; name: string; price: number; unit: 'per order' | 'per item' | 'per hour'; note: string; on: boolean }
export const SERVICES: Service[] = [
  { id: 'sv1', name: 'Gift wrapping', price: usd(4), unit: 'per order', note: 'Kraft paper, ribbon and a card', on: true },
  { id: 'sv2', name: 'Engraving', price: usd(6), unit: 'per item', note: 'Name or logo, up to 20 characters', on: true },
  { id: 'sv3', name: 'Logo print on textile', price: usd(3.5), unit: 'per item', note: 'From 10 pieces', on: true },
  { id: 'sv4', name: 'Express packing', price: usd(5), unit: 'per order', note: 'Shipped the same day when ordered before 14:00', on: true },
  { id: 'sv5', name: 'Photo of the parcel before shipping', price: 0, unit: 'per order', note: 'Free, on request', on: true },
  { id: 'sv6', name: 'Design of a corporate set', price: usd(25), unit: 'per hour', note: 'Selection of goods and a layout of the box', on: false },
]

// --- Invoices and payments: read from what the orders and the money journal already hold
export type InvoiceStatus = 'paid' | 'unpaid' | 'cod' | 'refunded'
export const INVOICE_STATUS: Record<InvoiceStatus, [label: string, tone: string]> = { paid: ['Paid', 'green'], unpaid: ['Waiting for payment', 'amber'], cod: ['Cash on delivery', 'gray'], refunded: ['Refunded', 'red'] }
/** One invoice per order that is not cancelled; an unpaid one older than 3 days is overdue. */
export const invoices = (orders: Order[], now = NOW) => orders.filter(o => o.status !== 'cancelled').map(o => ({ o, no: invoiceNo(o), status: o.pay as InvoiceStatus, overdue: o.pay === 'unpaid' && now - o.createdAt > 3 * DAY }))
export const payments = (txns: Txn[]) => txns.filter(x => x.kind === 'income' || x.category === 'Refund').sort((a, b) => b.at - a.at)

// --- Forecast: what the open deals should bring
const cycle = (prob: number) => Math.round(26 - 24 * prob)   // days from the first contact to the money: 24 on the first stage, 6 on the last
export interface ForecastRow { d: Deal; prob: number; weighted: number; close: number; pastDue: boolean; risk: boolean }
/** Open deals that have an amount (a chat without one brings nothing yet), with the chance of their stage, the weighted amount and the expected day of payment. At risk: a low chance or a day already passed. */
export function forecast(deals: Deal[], now = NOW) {
  const rows: ForecastRow[] = deals.filter(d => OPEN(d) && d.value > 0).map(d => { const prob = chance(d), close = d.createdAt + cycle(prob) * DAY, pastDue = close < now
    return { d, prob, weighted: d.value * prob, close, pastDue, risk: pastDue || prob < .3 } }).sort((a, b) => a.close - b.close)
  const sum = (l: ForecastRow[], f: (r: ForecastRow) => number) => l.reduce((s, r) => s + f(r), 0)
  const weeks = [0, 1, 2, 3].map(i => { const l = rows.filter(r => { const w = Math.floor((Math.max(r.close, now) - now) / (7 * DAY)); return Math.min(w, 3) === i }); return { i, count: l.length, pipeline: sum(l, r => r.d.value), weighted: sum(l, r => r.weighted) } })
  return { rows, weeks, weighted: sum(rows, r => r.weighted), pipeline: sum(rows, r => r.d.value), atRisk: rows.filter(r => r.risk), pastDue: rows.filter(r => r.pastDue) }
}
export const stageLabel = (id: string) => stageById(id)?.label ?? id

// --- Activity: who did what, newest first
export interface Act { at: number; who: string; text: string; ref: string; kind: 'order' | 'chat' | 'auto' | 'task' }
export function activity(orders: Order[], chats: Chat[], tasks: Task[], auto: { at: number; when: string; what: string; ref?: string }[], limit = 120, now = NOW): Act[] {
  const name = (id?: string) => TEAM.find(m => m.id === id)?.name ?? ''
  return [
    ...orders.flatMap(o => o.events.map((e): Act => ({ at: e.at, who: e.by ?? '', text: e.text, ref: '#' + o.num, kind: e.by ? 'order' : 'auto' }))),
    ...chats.flatMap(ch => ch.messages.filter(m => m.from === 'us').map((m): Act => ({ at: m.at, who: name(ch.managerId), text: 'Replied in the chat', ref: customer(ch.customerId).name, kind: 'chat' }))),
    ...tasks.filter(t => t.done).map((t): Act => ({ at: t.done!, who: name(t.managerId), text: t.title, ref: t.customerId ? customer(t.customerId).name : '', kind: 'task' })),
    ...auto.filter(a => a.what).map((a): Act => ({ at: a.at, who: '', text: a.what, ref: a.ref ?? '', kind: 'auto' })),
  ].filter(a => a.at <= now).sort((a, b) => b.at - a.at).slice(0, limit)
}

// --- Notifications under the bell: built from what is on the screens now, nothing is stored or sent
export type NoteKind = 'order' | 'chat' | 'follow' | 'paid' | 'task' | 'stock' | 'supply' | 'auto' | 'request'
/** Kind: the name of its switch and the colour of its mark. `request` is the clinic's. */
export const NOTE_KINDS: Record<NoteKind, [label: string, tone: string]> = {
  order: ['New orders', 'blue'], chat: ['Messages from buyers', 'violet'], follow: ['Reminders to write again', 'amber'], paid: ['Payments by the pay link', 'green'],
  task: ['Overdue tasks', 'red'], stock: ['Goods running out', 'red'], supply: ['Late deliveries and transfers', 'amber'], auto: ['Automations that ran', 'teal'], request: ['New requests', 'blue'],
}
export const SHOP_NOTES: NoteKind[] = ['order', 'chat', 'follow', 'paid', 'task', 'stock', 'supply', 'auto'], CLINIC_NOTES: NoteKind[] = ['request', 'chat']
/** `text` is a pattern for t() with `args`; `open` says where a click leads; `late` marks a buyer who waits past the reply time. */
export interface Note { id: string; kind: NoteKind; at: number; text: string; args: string[]; open: { order?: string; chat?: string; route?: string }; late?: boolean; since?: number }
// several waiting chats are one line: placed by the newest message, `since` is the longest wait
export function groupChats(ns: Note[], text: string, route: string): Note[] {
  if (ns.length < 2) return ns
  const at = ns.map(n => n.at)
  return [{ id: 'chats:' + ns.map(n => n.id).sort().join(), kind: 'chat', at: Math.max(...at), since: Math.min(...at), text, args: [String(ns.length)], open: { route }, late: ns.some(n => n.late) }]
}

export function notifications(orders: Order[], chats: Chat[], tasks: Task[], auto: { at: number; what: string; ref?: string }[], now = NOW, incoming: Incoming[] = [], transfers: Transfer[] = []): Note[] {
  const name = (id: string) => customer(id).name
  return [
    ...orders.filter(o => o.status === 'new').map((o): Note => ({ id: 'order:' + o.id, kind: 'order', at: o.createdAt, text: 'New order #{0} from {1}', args: [String(o.num), name(o.customerId)], open: { order: o.id } })),
    ...orders.filter(o => o.payLink?.paidAt).map((o): Note => ({ id: (o.payLink!.ask ? 'part:' : 'paid:') + o.id, kind: 'paid', at: o.payLink!.paidAt!, text: o.payLink!.ask ? 'Prepayment for order #{0} came by the link' : 'Order #{0} is paid by the link', args: [String(o.num)], open: { order: o.id } })),
    ...groupChats(chats.filter(c => waitingSince(c) !== null).map((c): Note => ({ id: 'chat:' + c.id + ':' + c.messages.length, kind: 'chat', at: waitingSince(c)!, text: 'Message from {0}', args: [name(c.customerId)], open: { chat: c.id }, late: isLate(c) })), 'Buyers waiting for a reply: {0}', 'chats'),
    ...chats.filter(followUpDue).map((c): Note => ({ id: 'follow:' + c.id, kind: 'follow', at: c.followUpAt!, text: 'Time to write again to {0}', args: [name(c.customerId)], open: { chat: c.id } })),
    ...tasks.filter(x => taskBucket(x, now) === 'overdue').map((x): Note => ({ id: 'task:' + x.id, kind: 'task', at: x.due, text: 'Task is overdue: {0}', args: [x.title], open: { route: 'tasks' } })),
    ...restockList(PRODUCTS, undefined, undefined, comingIn(incoming)).filter(x => x.r.level !== 'soon').slice(0, 3).map((x): Note => ({ id: 'stock:' + x.p.id, kind: 'stock', at: now, text: x.r.level === 'out' ? 'Out of stock: {0}' : 'Running out: {0}', args: [x.p.name], open: { route: 'products' } })),
    ...incoming.filter(x => isOverdue(x, now)).map((x): Note => ({ id: 'supply:' + x.id + ':' + x.due, kind: 'supply', at: x.due!, text: 'Goods from the supplier are late: {0} units', args: [String(x.lines.reduce((s, l) => s + l.qty, 0))], open: { route: 'transfers' } })),
    ...onRoad(transfers).filter(x => isOverdue(x, now)).map((x): Note => ({ id: 'move:' + x.id + ':' + x.due, kind: 'supply', at: x.due!, text: 'Transfer No. {0} is late', args: [String(x.num)], open: { route: 'transfers' } })),
    ...auto.filter(a => a.what).map((a, i): Note => ({ id: 'auto:' + (auto.length - i), kind: 'auto', at: a.at, text: a.what, args: [], open: { route: 'settings' } })),
  ].sort((a, b) => b.at - a.at).slice(0, 40)
}
