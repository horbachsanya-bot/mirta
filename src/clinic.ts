// Demo data and scheduling rules for the clinic workspace. No React here, so checks/clinic.ts can run it in Node.
import { DAY, clock } from './data.ts'

export const CLINIC = 'Brightside Dental'
/** Same demo day as the shop, but mid-morning: the clinic needs a day in progress. */
export const C_NOW = new Date('2026-12-25T10:40:00').getTime()
export const MIN = 60e3, HOUR = 60 * MIN, SLOT = 30 * MIN
export const OPEN = 9, CLOSE = 18   // Monday to Saturday
export const REMIND_BEFORE = [24, 2]   // hours

export type VisitStatus = 'booked' | 'confirmed' | 'came' | 'noshow' | 'cancelled'
export const VISIT: Record<VisitStatus, { label: string; tone: string }> = {
  booked: { label: 'Not confirmed', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'violet' },
  came: { label: 'Came', tone: 'green' },
  noshow: { label: 'No-show', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
}
export type Via = 'sms' | 'telegram'
export const VIA: Record<Via, string> = { sms: 'SMS', telegram: 'Telegram' }
export type Part = 'any' | 'morning' | 'afternoon'
export const PART: Record<Part, string> = { any: 'any time', morning: 'morning', afternoon: 'afternoon' }

export interface Doctor { id: string; name: string; role: string; hue: number }
export interface Service { id: string; name: string; mins: number }
export interface Patient { id: string; name: string; phone: string; hue: number; consent: boolean; via: Via }
export interface Msg { from: 'us' | 'them'; at: number; text: string }
export interface Visit { id: string; patientId: string; doctorId: string; serviceId: string; start: number; status: VisitStatus; msgs: Msg[] }
export interface Request { id: string; at: number; name: string; phone: string; serviceId: string; day: number; part: Part; consent: boolean; via: Via; status: 'new' | 'booked' | 'declined' }

export const DOCTORS: Doctor[] = [
  { id: 'd1', name: 'Dr. Helen Reed', role: 'Dentist', hue: 200 },
  { id: 'd2', name: 'Dr. Marek Novak', role: 'Dental surgeon', hue: 140 },
  { id: 'd3', name: 'Ines Duarte', role: 'Hygienist', hue: 320 },
]
export const SERVICES: Service[] = [
  { id: 's1', name: 'Check-up', mins: 30 },
  { id: 's2', name: 'Cleaning', mins: 60 },
  { id: 's3', name: 'Filling', mins: 60 },
  { id: 's4', name: 'Consultation', mins: 30 },
  { id: 's5', name: 'Whitening', mins: 90 },
]
export const doctor = (id: string) => DOCTORS.find(d => d.id === id)!
export const service = (id: string) => SERVICES.find(s => s.id === id)!

// ---- dates. Days move with setDate, not + 24 h, so clock changes do not shift the schedule
export const dayStart = (t: number) => new Date(t).setHours(0, 0, 0, 0)
export const addDays = (t: number, n: number) => { const d = new Date(t); return d.setDate(d.getDate() + n) }
export const atHour = (day: number, h: number) => new Date(day).setHours(h, 0, 0, 0)
export const isOpenDay = (t: number) => new Date(t).getDay() !== 0
export const weekStart = (t: number) => addDays(dayStart(t), -((new Date(t).getDay() + 6) % 7))
export const dayName = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
export const when = (t: number) => `${dayName(t)}, ${clock(t)}`
export const endOf = (v: Visit) => v.start + service(v.serviceId).mins * MIN
export const isLive = (v: Visit) => v.status === 'booked' || v.status === 'confirmed'
export const isUpcoming = (v: Visit) => isLive(v) && v.start > C_NOW
export const nextDays = (n = 14) => Array.from({ length: n }, (_, i) => addDays(dayStart(C_NOW), i)).filter(isOpenDay)

// ---- scheduling
export interface Slot { doctorId: string; patientId?: string; start: number; mins: number; ignoreId?: string }
const clash = (visits: Visit[], s: Slot) => visits.some(v => v.id !== s.ignoreId && v.status !== 'cancelled'
  && (v.doctorId === s.doctorId || v.patientId === s.patientId) && v.start < s.start + s.mins * MIN && s.start < endOf(v))
/** Why this time cannot be booked, or null when it can. */
export function bookingError(visits: Visit[], s: Slot): string | null {
  if (s.start <= C_NOW) return 'This time has already passed.'
  if (!isOpenDay(s.start) || s.start < atHour(s.start, OPEN) || s.start + s.mins * MIN > atHour(s.start, CLOSE)) return 'The clinic is closed at this time.'
  return clash(visits, s) ? 'This time is already taken.' : null
}
export function freeSlots(visits: Visit[], day: number, s: Omit<Slot, 'start'>): number[] {
  const out: number[] = []
  for (let t = atHour(day, OPEN); t < atHour(day, CLOSE); t += SLOT) if (!bookingError(visits, { ...s, start: t })) out.push(t)
  return out
}
/** The nearest free times a patient can move to: same doctor, at least two hours from now. */
export function nextFree(visits: Visit[], v: Visit, n = 3): number[] {
  const out: number[] = []
  for (const d of nextDays()) for (const t of freeSlots(visits, d, { doctorId: v.doctorId, patientId: v.patientId, mins: service(v.serviceId).mins, ignoreId: v.id }))
    if (t !== v.start && t >= C_NOW + 2 * HOUR && out.length < n) out.push(t)
  return out
}

// ---- reminders. Texts carry only the clinic, date and time: never the service or anything medical
export const scheduled = (v: Visit, p: Patient) => p.consent && isUpcoming(v)
  ? REMIND_BEFORE.map(h => ({ at: v.start - h * HOUR, hours: h })).filter(r => r.at > C_NOW) : []
export const reminderText = (v: Visit, p: Patient) => `${CLINIC}: your visit is on ${when(v.start)}. ` + (p.via === 'sms' ? 'Reply 1 to confirm, 2 to move, 3 to cancel.' : 'Will you come?')
export const confirmedText = (start: number) => `Thank you! See you on ${when(start)}.`
export const movedText = (start: number) => `${CLINIC}: your visit is moved to ${when(start)}.`
export const CANCELLED_TEXT = `${CLINIC}: your visit is cancelled. You can book a new time on our website.`
export const samePhone = (a: string, b: string) => a.replace(/\D/g, '') === b.replace(/\D/g, '')
export const validPhone = (p: string) => p.replace(/\D/g, '').length >= 7

// ---- demo data. Own seed: the shop generators in data.ts must not shift
let seed = 41
const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296 }
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]
const NAMES = ['Anna Keller', 'Tom Barker', 'Lucia Romano', 'Peter Lindqvist', 'Maya Shah', 'Oliver Grant', 'Elena Petrova', 'Noah Fischer', 'Clara Dubois', 'Ivan Horvat', 'Sofia Mendes', 'James Whelan', 'Nora Jansen', 'Adam Kowal', 'Isla Murray', 'Hugo Martin', 'Leila Haddad', 'Erik Dahl', 'Rosa Vidal', 'Ben Carter', 'Julia Weiss', 'Omar Aziz', 'Freya Olsen', 'Daniel Price']
// every first name meets four last names: 96 people, so nobody visits several times a day
export const PATIENTS: Patient[] = [0, 5, 11, 17].flatMap(k => NAMES.map((x, i) => `${x.split(' ')[0]} ${NAMES[(i + k) % NAMES.length].split(' ')[1]}`)).map((name, i) => ({
  id: 'pt' + i, name, phone: `+44 7700 900${String(100 + i * 4)}`, hue: (i * 47) % 360, consent: i % 8 !== 5, via: i % 3 === 1 ? 'telegram' : 'sms',
}))
export const VISITS: Visit[] = []
for (let i = -7; i <= 7; i++) {
  const day = addDays(dayStart(C_NOW), i)
  if (!isOpenDay(day)) continue
  for (const d of DOCTORS) for (let t = atHour(day, OPEN); t < atHour(day, CLOSE);) {
    const s = pick(d.id === 'd3' ? [SERVICES[1], SERVICES[1], SERVICES[4]] : [SERVICES[0], SERVICES[2], SERVICES[3]])
    const p = pick(PATIENTS), busy = rnd() < (i > 2 ? .3 : .55), end = t + s.mins * MIN
    if (!busy || end > atHour(day, CLOSE) || VISITS.some(v => v.patientId === p.id && dayStart(v.start) === day)) { t += SLOT; continue }
    const v: Visit = { id: 'v' + VISITS.length, patientId: p.id, doctorId: d.id, serviceId: s.id, start: t, status: 'booked', msgs: [] }
    const sent = p.consent && t - 24 * HOUR <= C_NOW, yes = rnd() < .6
    // visits that ended this morning stay unmarked: marking them is part of the demo
    if (i < 0) v.status = rnd() < .88 ? 'came' : 'noshow'
    else if (t <= C_NOW || (sent && yes)) v.status = 'confirmed'
    if (sent) {
      v.msgs.push({ from: 'us', at: t - 24 * HOUR, text: reminderText(v, p) })
      if (v.status === 'confirmed') v.msgs.push({ from: 'them', at: t - 24 * HOUR + 6 * MIN, text: 'Confirm' }, { from: 'us', at: t - 24 * HOUR + 6 * MIN, text: confirmedText(t) })
    }
    VISITS.push(v); t = end
  }
}
export const REQUESTS: Request[] = [
  { id: 'r1', at: C_NOW - 12 * MIN, name: 'Grace Bennett', phone: '+44 7700 900555', serviceId: 's1', day: addDays(dayStart(C_NOW), 1), part: 'morning', consent: true, via: 'telegram', status: 'new' },
  { id: 'r2', at: C_NOW - 55 * MIN, name: 'Tom Barker', phone: PATIENTS[1].phone, serviceId: 's2', day: addDays(dayStart(C_NOW), 3), part: 'afternoon', consent: true, via: 'telegram', status: 'new' },
  { id: 'r3', at: C_NOW - 3 * HOUR, name: 'Victor Lang', phone: '+44 7700 900556', serviceId: 's4', day: addDays(dayStart(C_NOW), 4), part: 'any', consent: false, via: 'sms', status: 'new' },
  { id: 'r4', at: C_NOW - DAY, name: 'Amelie Roux', phone: '+44 7700 900557', serviceId: 's5', day: addDays(dayStart(C_NOW), 5), part: 'afternoon', consent: true, via: 'sms', status: 'new' },
]
