// The team in the demo: working hours, who is at work now, what each role may open. No React, no server: rights here only shape the screens.
import { ME, NOW, TEAM } from './data.ts'

/** Working hours: days of the week as in Date.getDay() (Sunday is 0), minutes from midnight. */
export interface Hours { days: number[]; from: number; to: number }
const week = [1, 2, 3, 4, 5]
/** Kept while the app is open, changed in Settings, Team. */
export const HOURS: Record<string, Hours> = {
  m1: { days: week, from: 9 * 60, to: 18 * 60 }, m2: { days: week, from: 9 * 60, to: 18 * 60 }, m3: { days: week, from: 8 * 60, to: 17 * 60 },
  m4: { days: week, from: 8 * 60, to: 17 * 60 }, m5: { days: [2, 3, 4, 5, 6], from: 11 * 60, to: 20 * 60 },
}
/** People who stepped away during their hours: a switch, set by hand. */
export const AWAY = new Set<string>()
export type Presence = 'on' | 'away' | 'off'
export function presence(id: string, now = NOW): Presence {
  const h = HOURS[id], d = new Date(now), min = d.getHours() * 60 + d.getMinutes()
  return !h || !h.days.includes(d.getDay()) || min < h.from || min >= h.to ? 'off' : AWAY.has(id) ? 'away' : 'on'
}
export const atWork = (id: string) => presence(id) === 'on'
/** When the next shift starts; null when no working day is picked. */
export function nextShift(id: string, now = NOW): number | null {
  const h = HOURS[id]
  for (let i = 0; h && i <= 7; i++) { const d = new Date(now); d.setDate(d.getDate() + i); d.setHours(0, h.from, 0, 0); if (h.days.includes(d.getDay()) && d.getTime() > now) return d.getTime() }
  return null
}
export const toTime = (min: number) => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0')
/** Minutes of "09:30"; NaN when the field is empty. */
export const fromTime = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }

export const RIGHTS = { sales: 'Chats, deals and customers', stock: 'Warehouses, transfers and counts', promos: 'Promotions and promo codes', money: 'Money, reports, cost and profit', refund: 'Refunds to buyers', export: 'Import and export', settings: 'Settings' } as const
export type Right = keyof typeof RIGHTS
/** What each role may do; the owner may do everything and is not listed. */
export const ROLE_RIGHTS: Record<string, Right[]> = { 'Sales manager': ['sales', 'promos'], Warehouse: ['stock'], Support: ['sales', 'refund'] }
export const can = (r: Right, who = ME) => who.role === 'Owner' || !!ROLE_RIGHTS[who.role]?.includes(r)
/** The right a section asks for; a section that is not here is open to everyone. */
const NEEDS: Record<string, Right> = {
  chats: 'sales', pipeline: 'sales', companies: 'sales', customers: 'sales', sequences: 'sales', proposals: 'sales', contracts: 'sales', invoices: 'sales', services: 'sales',
  warehouses: 'stock', stocktake: 'stock', transfers: 'stock', promos: 'promos', payments: 'money', forecast: 'money', finance: 'money', analytics: 'money', activity: 'money', settings: 'settings',
}
export const canOpen = (route: string, who = ME) => !NEEDS[route] || can(NEEDS[route], who)
export const OWNER = TEAM[0]
