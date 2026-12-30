// The team in the demo: working hours, who is at work now, what each role may open. No React, no server: rights here only shape the screens.
import { ME, NOW, TEAM } from './data.ts'

/** Working hours: days of the week as in Date.getDay() (Sunday is 0), minutes from midnight. */
export interface Hours { days: number[]; from: number; to: number; /** Start of a one-hour break. */ rest?: number }
const week = [1, 2, 3, 4, 5]
/** Kept while the app is open, changed in Settings, Team. */
export const HOURS: Record<string, Hours> = {
  m1: { days: week, from: 9 * 60, to: 18 * 60 }, m2: { days: week, from: 9 * 60, to: 18 * 60 }, m3: { days: week, from: 8 * 60, to: 17 * 60 },
  m4: { days: week, from: 8 * 60, to: 17 * 60 }, m5: { days: [2, 3, 4, 5, 6], from: 11 * 60, to: 20 * 60 },
  a1: { days: week, from: 8 * 60 + 30, to: 15 * 60 }, a2: { days: [2, 3, 4, 5, 6], from: 12 * 60, to: 18 * 60 },   // clinic administrators; doctors keep theirs in the clinic settings, booking depends on them
}
/** People who stepped away during their hours: a switch, set by hand. */
export const AWAY = new Set<string>()
export type Presence = 'on' | 'away' | 'off'
export function presence(id: string, now = NOW, h: Hours | undefined = HOURS[id]): Presence {
  const d = new Date(now), min = d.getHours() * 60 + d.getMinutes()
  return !h || !h.days.includes(d.getDay()) || min < h.from || min >= h.to ? 'off' : AWAY.has(id) || (h.rest !== undefined && min >= h.rest && min < h.rest + 60) ? 'away' : 'on'
}
export const atWork = (id: string) => presence(id) === 'on'
/** When the next shift starts; null when no working day is picked. */
export function nextShift(id: string, now = NOW, h: Hours | undefined = HOURS[id]): number | null {
  for (let i = 0; h && i <= 7; i++) { const d = new Date(now); d.setDate(d.getDate() + i); d.setHours(0, h.from, 0, 0); if (h.days.includes(d.getDay()) && d.getTime() > now) return d.getTime() }
  return null
}
export const toTime = (min: number) => String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0')
/** Minutes of "09:30"; NaN when the field is empty. */
export const fromTime = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + m }

export const RIGHTS = { sales: 'Chats, deals and customers', stock: 'Warehouses, transfers and counts', promos: 'Promotions and promo codes', money: 'Money, reports, cost and profit', refund: 'Refunds to buyers', export: 'Import and export', settings: 'Settings' } as const
/** The clinic has its own rights and roles; nobody but the owner works in both. */
export const C_RIGHTS = { booking: 'Booking, requests and reminders', messages: 'Messages with patients', patients: 'Patient cards and phone numbers', reports: 'Analytics', settings: 'Settings' } as const
export type Right = keyof typeof RIGHTS | keyof typeof C_RIGHTS
/** What each role may do; the owner may do everything and is not listed. */
export const ROLE_RIGHTS: Record<string, Right[]> = { 'Sales manager': ['sales', 'promos'], Warehouse: ['stock'], Support: ['sales', 'refund'] }
export const C_ROLE_RIGHTS: Record<string, Right[]> = { Administrator: ['booking', 'messages', 'patients'], Doctor: ['patients'] }
export const can = (r: Right, who = ME) => who.role === 'Owner' || !!(ROLE_RIGHTS[who.role] ?? C_ROLE_RIGHTS[who.role])?.includes(r)
/** The right a section asks for; a section that is not here is open to everyone. */
const NEEDS: Record<string, Right> = {
  chats: 'sales', pipeline: 'sales', companies: 'sales', customers: 'sales', sequences: 'sales', proposals: 'sales', contracts: 'sales', invoices: 'sales', services: 'sales',
  warehouses: 'stock', stocktake: 'stock', transfers: 'stock', promos: 'promos', payments: 'money', forecast: 'money', finance: 'money', analytics: 'money', activity: 'money', settings: 'settings',
  'c-chats': 'messages', 'c-requests': 'booking', 'c-reminders': 'booking', 'c-patients': 'patients', 'c-analytics': 'reports', 'c-settings': 'settings',
}
export const canOpen = (route: string, who = ME) => who.role === 'Owner' || (route.startsWith('c-') === who.role in C_ROLE_RIGHTS && (!NEEDS[route] || can(NEEDS[route], who)))
export const OWNER = TEAM[0]
/** A free chat may be taken by anyone; somebody else's only its manager or the owner may answer, change or hand over; the rest read it and leave notes. */
export const canPassChat = (managerId: string | undefined, who = ME) => !managerId || managerId === who.id || who.role === 'Owner'
