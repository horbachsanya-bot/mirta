// Automations that really run in the demo: a switched-on rule reacts to what happens to an order and leaves a line in the log. No React.
import { AUTOMATIONS, NOW, STATUSES, STATUS_IDS, TEAM, customer, type Chat, type ChannelId, type Order, type OrderStatus } from './data.ts'
import { atWork } from './team.ts'

/** The switches of the ready-made rules, in the order of AUTOMATIONS; kept while the app is open. */
export const RULES_ON: boolean[] = AUTOMATIONS.map(r => r[3])
/** Rules that act in the demo, by their "when" text. The others wait for time to pass or for something outside (a parcel at the branch, a buyer's message), so they need a server. */
export const RUNS = ['When an order is paid', 'When an order is cancelled', 'When an order is created from a chat', 'When a payment arrives by the pay link', 'When a refund is made', 'When a parcel ships',
  'When a buyer places a third order', 'When a buyer returns an order'] as const
export type RuleId = typeof RUNS[number]
const at = (when: string) => { const i = AUTOMATIONS.findIndex(r => r[1] === when); if (i < 0) throw new Error('No such automation: ' + when); return i }
export const ruleOn = (when: RuleId) => RULES_ON[at(when)]

export interface Run { at: number; when: string; what: string; ref?: string; custom?: { when: string[]; then: string[] }; blocked?: boolean }
export const AUTO_LOG: Run[] = []
/** A rule's turn to act: if it is on, the run is logged and the caller does the step. `what` is an English line shown through t(). */
export function fire(when: RuleId, what: string, ref?: string) { if (!ruleOn(when)) return false; AUTO_LOG.unshift({ at: NOW, when, what, ref }); return true }

/** Rules the user wrote in their own words. `done` keeps the orders a rule has already touched, so it acts on each order once. */
export interface CustomRule { when: string[]; then: string[]; on: boolean; test: (o: Order) => boolean; done: Set<string> }
export const CUSTOM: CustomRule[] = []
/** Runs the user's rules on an order that was just created or changed. Moving to a status is done for real; a message, a tag or a manager is only written to the log, because the sentence does not say which.
 *  `move` tries the status and says no when the warehouse lacks goods: the run is then logged as stopped, and the rule may try again after the next change of the order. */
export function runCustom(o: Order, move: (s: OrderStatus) => boolean = () => true): OrderStatus | undefined {
  let status: OrderStatus | undefined, asked: { r: CustomRule; run: Run } | undefined
  for (const r of CUSTOM) { if (!r.on || r.done.has(o.id) || !r.test(o)) continue
    r.done.add(o.id)
    const label = r.then.find(x => x.startsWith('move to '))?.slice(8), st = STATUS_IDS.find(id => STATUSES[id].label === label)
    const run: Run = { at: NOW, when: '', what: '', ref: '#' + o.num, custom: { when: r.when, then: r.then } }
    if (st && st !== o.status) { status = st; asked = { r, run } }
    AUTO_LOG.unshift(run) }
  if (status && asked && !move(status)) { asked.run.blocked = true; asked.r.done.delete(o.id) }
  return status
}
/** The buyer's third order (or a later one) earns the Repeat tag once. */
export const earnsRepeat = (customerId: string, orders: Order[], tags: string[]) => !tags.includes('Repeat') && orders.filter(o => o.customerId === customerId).length >= 3

// Chat distribution: a chat nobody owns goes to a manager on its own.
export type RouteMode = 'round' | 'load' | 'channel'
export interface Routing { on: boolean; hours?: boolean; mode: RouteMode; who: string[]; byChannel: Partial<Record<ChannelId, string>>; next: number; done: Set<string> }
/** `who` takes chats, in this order; `byChannel` names one manager for a channel (mode 'channel'); `done` keeps chats already handed out, so a chat a person freed later stays free; `hours`: only to people at work now. */
export const ROUTING: Routing = { on: false, hours: true, mode: 'round', who: ['m2', 'm3', 'm5'], byChannel: {}, next: 0, done: new Set() }
/** Open chats of a manager: everything that is not won or lost. */
export const openChats = (m: string, chats: Chat[]) => chats.filter(c => c.managerId === m && c.stage !== 'won' && c.stage !== 'lost').length
/** Who gets each chat without an owner. In turn: the next in `who`. Least busy: fewest open chats, earlier in `who` on a tie. By channel: the manager of that channel, in turn when the channel has none. With `hours` people who are not at work are passed over; when nobody is, the chat waits and is handed out later. */
export function routeChats(chats: Chat[], r = ROUTING, working = atWork): { id: string; to: string }[] {
  const out: { id: string; to: string }[] = []
  if (!r.on || !r.who.length) return out
  const free = r.hours ? r.who.filter(working) : r.who
  const inTurn = () => { for (let i = 0; free.length && i < r.who.length; i++) { const m = r.who[r.next++ % r.who.length]; if (free.includes(m)) return m } }
  const load = (m: string) => openChats(m, chats) + out.filter(x => x.to === m).length
  for (const c of chats) { if (c.managerId || r.done.has(c.id)) continue
    const own = r.mode === 'channel' ? r.byChannel[c.channel] : undefined
    const to = own && (!r.hours || working(own)) ? own : r.mode === 'load' ? [...free].sort((a, b) => load(a) - load(b))[0] : inTurn()
    if (!to) continue
    r.done.add(c.id)
    out.push({ id: c.id, to })
    AUTO_LOG.unshift({ at: NOW, when: 'A chat without an owner', what: `Chat with ${customer(c.customerId).name} assigned to ${TEAM.find(m => m.id === to)?.name}` }) }
  return out
}
