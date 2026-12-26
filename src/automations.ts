// Automations that really run in the demo: a switched-on rule reacts to what happens to an order and leaves a line in the log. No React.
import { AUTOMATIONS, NOW, STATUSES, STATUS_IDS, type Order, type OrderStatus } from './data.ts'

/** The switches of the ready-made rules, in the order of AUTOMATIONS; kept while the app is open. */
export const RULES_ON: boolean[] = AUTOMATIONS.map(r => r[3])
/** Rules that act in the demo, by their "when" text. The others wait for time to pass or for something outside (a parcel at the branch, a buyer's message), so they need a server. */
export const RUNS = ['When an order is paid', 'When an order is cancelled', 'When an order is created from a chat', 'When a payment arrives by the pay link', 'When a refund is made', 'When a parcel ships',
  'When a buyer places a third order', 'When a buyer returns an order'] as const
export type RuleId = typeof RUNS[number]
const at = (when: string) => { const i = AUTOMATIONS.findIndex(r => r[1] === when); if (i < 0) throw new Error('No such automation: ' + when); return i }
export const ruleOn = (when: RuleId) => RULES_ON[at(when)]

export interface Run { at: number; when: string; what: string; ref?: string; custom?: { when: string[]; then: string[] } }
export const AUTO_LOG: Run[] = []
/** A rule's turn to act: if it is on, the run is logged and the caller does the step. `what` is an English line shown through t(). */
export function fire(when: RuleId, what: string, ref?: string) { if (!ruleOn(when)) return false; AUTO_LOG.unshift({ at: NOW, when, what, ref }); return true }

/** Rules the user wrote in their own words. `done` keeps the orders a rule has already touched, so it acts on each order once. */
export interface CustomRule { when: string[]; then: string[]; on: boolean; test: (o: Order) => boolean; done: Set<string> }
export const CUSTOM: CustomRule[] = []
/** Runs the user's rules on an order that was just created or changed. Moving to a status is done for real; a message, a tag or a manager is only written to the log, because the sentence does not say which. */
export function runCustom(o: Order): OrderStatus | undefined {
  let status: OrderStatus | undefined
  for (const r of CUSTOM) { if (!r.on || r.done.has(o.id) || !r.test(o)) continue
    r.done.add(o.id)
    const label = r.then.find(x => x.startsWith('move to '))?.slice(8), st = STATUS_IDS.find(id => STATUSES[id].label === label)
    if (st && st !== o.status) status = st
    AUTO_LOG.unshift({ at: NOW, when: '', what: '', ref: '#' + o.num, custom: { when: r.when, then: r.then } }) }
  return status
}
/** The buyer's third order (or a later one) earns the Repeat tag once. */
export const earnsRepeat = (customerId: string, orders: Order[], tags: string[]) => !tags.includes('Repeat') && orders.filter(o => o.customerId === customerId).length >= 3
