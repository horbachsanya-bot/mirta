// Demo data and scheduling rules for the clinic workspace. No React here, so checks/clinic.ts can run it in Node.
import { dateLocale, t as tr } from './i18n.ts'
import { DAY, TEAM, clock, median, type Member } from './data.ts'

export const CLINIC = 'Brightside Dental'
/** Same demo day as the shop, but mid-morning: the clinic needs a day in progress. */
export const C_NOW = new Date('2026-12-25T10:40:00').getTime()
export const MIN = 60e3, HOUR = 60 * MIN, SLOT = 30 * MIN

export type VisitStatus = 'booked' | 'confirmed' | 'came' | 'noshow' | 'cancelled'
export const VISIT: Record<VisitStatus, { label: string; tone: string }> = {
  booked: { label: 'Not confirmed', tone: 'amber' },
  confirmed: { label: 'Confirmed', tone: 'violet' },
  came: { label: 'Came', tone: 'green' },
  noshow: { label: 'No-show', tone: 'red' },
  cancelled: { label: 'Cancelled', tone: 'gray' },
}
export type Via = 'sms' | 'telegram' | 'viber'
export const VIA: Record<Via, string> = { sms: 'SMS', telegram: 'Telegram', viber: 'Viber' }
export type Part = 'any' | 'morning' | 'afternoon'
export const PART: Record<Part, string> = { any: 'any time', morning: 'morning', afternoon: 'afternoon' }

/** `days` are weekdays as in Date.getDay() (0 is Sunday); hours are whole; the break lasts one hour. */
export interface Doctor { id: string; name: string; role: string; hue: number; services: string[]; days: number[]; from: number; to: number; breakAt: number | null }
export interface Service { id: string; name: string; mins: number }
/** `note` is for the team only and never goes into a message. */
export interface Patient { id: string; name: string; phone: string; hue: number; consent: boolean; via: Via; note?: string; tags?: string[] }
export interface Msg { from: 'us' | 'them'; at: number; text: string }
export interface Visit { id: string; patientId: string; doctorId: string; serviceId: string; start: number; mins: number; status: VisitStatus; msgs: Msg[]; /** Who booked it. */ by?: string }
export interface Request { id: string; at: number; name: string; phone: string; serviceId: string; day: number; part: Part; consent: boolean; via: Via; status: 'new' | 'booked' | 'waiting' | 'declined'; /** Who handled it and when. */ by?: string; doneAt?: number }
/** Someone who wants a time on a day that has nothing suitable yet. */
export interface Waiting { id: string; at: number; patientId: string; serviceId: string; day: number; part: Part }
/** Everything the clinic changes in Settings. `remindBefore` is in hours. */
export interface Config { doctors: Doctor[]; services: Service[]; remindBefore: number[] }

export const SERVICES: Service[] = [
  { id: 's1', name: 'Check-up', mins: 30 },
  { id: 's2', name: 'Cleaning', mins: 60 },
  { id: 's3', name: 'Filling', mins: 60 },
  { id: 's4', name: 'Consultation', mins: 30 },
  { id: 's5', name: 'Whitening', mins: 90 },
]
export const DEFAULTS: Config = {
  doctors: [
    { id: 'd1', name: 'Dr. Helen Reed', role: 'Dentist', hue: 200, services: ['s1', 's3', 's4'], days: [1, 2, 3, 4, 5], from: 9, to: 17, breakAt: 13 },
    { id: 'd2', name: 'Dr. Marek Novak', role: 'Dental surgeon', hue: 140, services: ['s1', 's3', 's4'], days: [2, 3, 4, 5, 6], from: 10, to: 18, breakAt: 14 },
    { id: 'd3', name: 'Ines Duarte', role: 'Hygienist', hue: 320, services: ['s2', 's5'], days: [1, 2, 3, 4, 5, 6], from: 9, to: 16, breakAt: 12 },
  ],
  services: SERVICES,
  remindBefore: [24, 2],
}

// ---- dates. Days move with setDate, not + 24 h, so clock changes do not shift the schedule
export const dayStart = (t: number) => new Date(t).setHours(0, 0, 0, 0)
export const addDays = (t: number, n: number) => { const d = new Date(t); return d.setDate(d.getDate() + n) }
export const atHour = (day: number, h: number) => new Date(day).setHours(h, 0, 0, 0)
export const worksOn = (d: Doctor, t: number) => d.days.includes(new Date(t).getDay())
export const isOpenDay = (c: Config, t: number) => c.doctors.some(d => worksOn(d, t))
export const weekStart = (t: number) => addDays(dayStart(t), -((new Date(t).getDay() + 6) % 7))
export const dayName = (t: number) => new Date(t).toLocaleDateString(dateLocale(), { weekday: 'short', day: 'numeric', month: 'short' })
export const when = (t: number) => `${dayName(t)}, ${clock(t)}`
export const endOf = (v: Visit) => v.start + v.mins * MIN
export const isLive = (v: Visit) => v.status === 'booked' || v.status === 'confirmed'
export const isUpcoming = (v: Visit) => isLive(v) && v.start > C_NOW
export const nextDays = (c: Config, n = 14) => Array.from({ length: n }, (_, i) => addDays(dayStart(C_NOW), i)).filter(d => isOpenDay(c, d))

// ---- scheduling
export interface Slot { doctorId: string; serviceId?: string; patientId?: string; start: number; mins: number; ignoreId?: string }
const clash = (visits: Visit[], s: Slot) => visits.some(v => v.id !== s.ignoreId && v.status !== 'cancelled'
  && (v.doctorId === s.doctorId || v.patientId === s.patientId) && v.start < s.start + s.mins * MIN && s.start < endOf(v))
/** Why the doctor cannot take this visit whatever else is booked, or null. */
export function scheduleError(c: Config, s: Slot): string | null {
  const d = c.doctors.find(x => x.id === s.doctorId)!, end = s.start + s.mins * MIN
  if (s.serviceId && !d.services.includes(s.serviceId)) return tr('{0} does not do this service.', d.name)
  if (!worksOn(d, s.start)) return tr('{0} does not work on this day.', d.name)
  if (s.start < atHour(s.start, d.from) || end > atHour(s.start, d.to)) return tr('This is outside the working hours of {0}.', d.name)
  if (d.breakAt !== null && s.start < atHour(s.start, d.breakAt + 1) && end > atHour(s.start, d.breakAt)) return tr('{0} has a break at this time.', d.name)
  return null
}
/** Why this time cannot be booked, or null when it can. */
export function bookingError(c: Config, visits: Visit[], s: Slot): string | null {
  if (s.start <= C_NOW) return tr('This time has already passed.')
  return scheduleError(c, s) ?? (clash(visits, s) ? tr('This time is already taken.') : null)
}
export function freeSlots(c: Config, visits: Visit[], day: number, s: Omit<Slot, 'start'>): number[] {
  const d = c.doctors.find(x => x.id === s.doctorId)!, out: number[] = []
  for (let t = atHour(day, d.from); t < atHour(day, d.to); t += SLOT) if (!bookingError(c, visits, { ...s, start: t })) out.push(t)
  return out
}
/** The nearest free times a patient can move to: same doctor, at least two hours from now. */
export function nextFree(c: Config, visits: Visit[], v: Visit, n = 3): number[] {
  const out: number[] = []
  for (const d of nextDays(c)) for (const t of freeSlots(c, visits, d, { ...v, ignoreId: v.id }))
    if (t !== v.start && t >= C_NOW + 2 * HOUR && out.length < n) out.push(t)
  return out
}
/** Upcoming visits that stopped fitting after the schedule or services changed. */
export const misfits = (c: Config, visits: Visit[]) => visits.filter(v => isUpcoming(v) && scheduleError(c, v))
export const fitsPart = (t: number, part: Part) => part === 'any' || (new Date(t).getHours() < 12) === (part === 'morning')
/** The first free time that suits a waiting patient, with any doctor who does the service. */
export const offerFor = (c: Config, visits: Visit[], w: Waiting): { doctorId: string; start: number } | null => slotsFor(c, visits, w)[0] ?? null
/** Every free time on that day for the service, with any doctor who does it, earliest first. */
export function slotsFor(c: Config, visits: Visit[], w: { serviceId: string; day: number; part: Part; patientId?: string }): { doctorId: string; start: number }[] {
  const mins = c.services.find(s => s.id === w.serviceId)!.mins
  return c.doctors.flatMap(d => freeSlots(c, visits, w.day, { doctorId: d.id, serviceId: w.serviceId, patientId: w.patientId, mins }).filter(t => fitsPart(t, w.part)).map(start => ({ doctorId: d.id, start })))
    .sort((a, b) => a.start - b.start)
}

// ---- reminders. Texts carry only the clinic, date and time: never the service or anything medical
export const scheduled = (c: Config, v: Visit, p: Patient) => p.consent && isUpcoming(v)
  ? c.remindBefore.map(h => ({ at: v.start - h * HOUR, hours: h })).filter(r => r.at > C_NOW) : []
// sent to the patient, so written in the language of the interface; English stays as it was
const ASK = (p: Patient) => p.via === 'sms' ? 'Reply 1 to confirm, 2 to move, 3 to cancel.' : 'Will you come?'
export const reminderText = (v: Visit, p: Patient) => tr('{0}: your visit is on {1}. ' + ASK(p), CLINIC, when(v.start))
export const offerText = (v: Visit, p: Patient) => tr('{0}: a time has opened up on {1}. We are holding it for you. ' + ASK(p), CLINIC, when(v.start))
export const confirmedText = (start: number) => tr('Thank you! See you on {0}.', when(start))
export const movedText = (start: number) => tr('{0}: your visit is moved to {1}.', CLINIC, when(start))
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
  id: 'pt' + i, name, phone: `+44 7700 900${String(100 + i * 4)}`, hue: (i * 47) % 360, consent: i % 8 !== 5, via: i % 3 === 1 ? 'telegram' : i % 6 === 2 ? 'viber' : 'sms',
}))
export const VISITS: Visit[] = []
for (let i = -7; i <= 7; i++) {
  const day = addDays(dayStart(C_NOW), i)
  for (const d of DEFAULTS.doctors) for (let t = atHour(day, d.from); t < atHour(day, d.to);) {
    const s = pick(SERVICES.filter(x => d.services.includes(x.id)))
    const p = pick(PATIENTS), busy = rnd() < (i > 2 ? .35 : .7), end = t + s.mins * MIN
    if (!busy || scheduleError(DEFAULTS, { doctorId: d.id, start: t, mins: s.mins }) || VISITS.some(v => v.patientId === p.id && dayStart(v.start) === day)) { t += SLOT; continue }
    const v: Visit = { id: 'v' + VISITS.length, patientId: p.id, doctorId: d.id, serviceId: s.id, start: t, mins: s.mins, status: 'booked', msgs: [] }
    const sent = p.consent && t - 24 * HOUR <= C_NOW, yes = rnd() < .6
    // visits that ended this morning stay unmarked: marking them is part of the demo
    if (i < 0) v.status = rnd() < .88 ? 'came' : 'noshow'
    else if (t <= C_NOW || (sent && yes)) v.status = 'confirmed'
    if (sent) {
      v.msgs.push({ from: 'us', at: t - 24 * HOUR, text: reminderText(v, p) })
      if (v.status === 'confirmed') v.msgs.push({ from: 'them', at: t - 24 * HOUR + 6 * MIN, text: tr('Confirm') }, { from: 'us', at: t - 24 * HOUR + 6 * MIN, text: confirmedText(t) })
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
const idle = PATIENTS.filter(p => !VISITS.some(v => v.patientId === p.id && isUpcoming(v)))
export const WAITING: Waiting[] = [
  { id: 'w1', at: C_NOW - 20 * HOUR, patientId: idle[0].id, serviceId: 's2', day: dayStart(C_NOW), part: 'afternoon' },
  { id: 'w2', at: C_NOW - 5 * HOUR, patientId: idle[1].id, serviceId: 's5', day: addDays(dayStart(C_NOW), 1), part: 'any' },
]

// ---------------------------------------------------------------------------
// Messages from social networks and messengers. The "reading" of a message is a rule over its words, not a model.
export type ChatVia = 'instagram' | 'telegram' | 'viber' | 'whatsapp' | 'facebook'
export const CHAT_VIA: Record<ChatVia, string> = { instagram: 'Instagram', telegram: 'Telegram', viber: 'Viber', whatsapp: 'WhatsApp', facebook: 'Facebook' }
/** `patientId` is missing while the person is not in the patient list yet. */
export interface CChat { id: string; via: ChatVia; name: string; patientId?: string; unread: number; msgs: Msg[]; /** Who answers it: the first to reply or to book. */ by?: string; /** What the request ended with. */ end?: 'booked' | 'waiting' }
/** When the person started waiting for an answer, or null when the last word is ours. */
export function waitsSince(ch: CChat): number | null {
  let since: number | null = null
  for (let i = ch.msgs.length - 1; i >= 0 && ch.msgs[i].from === 'them'; i--) since = ch.msgs[i].at
  return since
}
export const chatLate = (ch: CChat) => { const s = waitsSince(ch); return s !== null && C_NOW - s > 15 * MIN }
/** Those who wait longest come first, then answered chats, newest first. */
export const cChatQueue = (chats: CChat[]) => [...chats].sort((a, b) => {
  const x = waitsSince(a), y = waitsSince(b), last = (c: CChat) => c.msgs[c.msgs.length - 1].at
  return x !== null && y !== null ? x - y : x !== null ? -1 : y !== null ? 1 : last(b) - last(a)
})
export interface Wish { serviceId: string; day?: number; part: Part }
const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat']
/** What the person asks to book: a service they named, and the day and part of the day if they said so. */
export function wishFromChat(c: Config, ch: CChat): Wish | null {
  if (waitsSince(ch) === null) return null
  const text = ch.msgs.filter(m => m.from === 'them').map(m => m.text).join(' ').toLowerCase()
  if (/cancel|can.?t (come|make)|resched|move my/.test(text)) return null
  const letters = text.replace(/[^a-z]/g, '')
  const service = c.services.find(s => letters.includes(s.name.toLowerCase().replace(/[^a-z]/g, '')))
  if (!service) return null
  const today = dayStart(C_NOW), wd = text.match(/\b(sun|mon|tue|wed|thu|fri|sat)(?:s|r|rs|n|nes|ur)?(?:day)?\b/)
  const day = /\btoday\b/.test(text) ? today : /\btomorrow\b/.test(text) ? addDays(today, 1)
    : wd ? addDays(today, (WEEKDAYS.indexOf(wd[1]) - new Date(today).getDay() + 7) % 7) : undefined
  return { serviceId: service.id, day, part: /(?<!good )morning|before noon|\bam\b/.test(text) ? 'morning' : /afternoon|evening|after (lunch|work)|\bpm\b/.test(text) ? 'afternoon' : 'any' }
}
/** Up to `n` free times for a wish: on the day they named, or on the nearest day that has any. */
export function wishSlots(c: Config, visits: Visit[], w: Wish, patientId?: string, n = 3): { day: number; slots: { doctorId: string; start: number }[] } {
  if (w.day !== undefined) return { day: w.day, slots: slotsFor(c, visits, { ...w, day: w.day, patientId }).slice(0, n) }
  for (const day of nextDays(c)) { const slots = slotsFor(c, visits, { ...w, day, patientId }).slice(0, n); if (slots.length) return { day, slots } }
  return { day: dayStart(C_NOW), slots: [] }
}
// like the reminders, these never name the service
export const bookedText = (start: number) => tr('You are booked for {0} at {1}. If your plans change, just write here.', when(start), CLINIC)
export const waitText = (day: number) => tr('Nothing is free on {0} yet. You are on our waiting list: we will write as soon as a time opens up.', dayName(day))

const them = (minsAgo: number, text: string): Msg => ({ from: 'them', at: C_NOW - minsAgo * MIN, text }), us = (minsAgo: number, text: string): Msg => ({ from: 'us', at: C_NOW - minsAgo * MIN, text })
const booked = VISITS.find(v => isUpcoming(v) && v.status === 'confirmed')!
export const C_CHATS: CChat[] = [
  { id: 'cc1', via: 'telegram', name: idle[2].name, patientId: idle[2].id, unread: 1, msgs: [them(6, 'Hi! Can I come for a cleaning tomorrow morning?')] },
  { id: 'cc2', via: 'instagram', name: 'Mila Sorensen', unread: 2, msgs: [them(38, 'Hello! I saw your whitening offer.'), them(37, 'Could I come on Monday afternoon?')] },
  { id: 'cc3', via: 'viber', name: idle[3].name, patientId: idle[3].id, unread: 1, msgs: [them(52, 'Good morning. Do you have anything for a check-up today?')] },
  { id: 'cc4', via: 'whatsapp', name: 'Jon Albrecht', unread: 1, msgs: [them(125, 'Is there parking near the clinic?')] },
  { id: 'cc5', via: 'telegram', name: PATIENTS.find(p => p.id === booked.patientId)!.name, patientId: booked.patientId, unread: 0, msgs: [them(190, 'Do I need to bring anything with me?'), us(180, 'Only your ID. See you soon!'), them(178, 'Thanks!'), us(177, 'You are welcome.')] },
]

// Labels for patients. None of them describes health: a label is seen by the whole team in the list.
export const P_TAG_PRESETS: { name: string; tone: string }[] = [
  { name: 'VIP', tone: 'violet' }, { name: 'Family', tone: 'teal' }, { name: 'Child', tone: 'teal' }, { name: 'Anxious', tone: 'amber' },
  { name: 'Needs reminder call', tone: 'blue' }, { name: 'Often late', tone: 'amber' }, { name: 'No-shows', tone: 'red' }, { name: 'Owes payment', tone: 'red' },
  { name: 'Insurance', tone: 'blue' }, { name: 'Treatment plan', tone: 'green' },
]
;[['Family', 'Insurance'], ['Anxious'], [], ['VIP'], ['Often late'], ['Child', 'Family'], [], ['Needs reminder call'], ['Treatment plan'], ['Owes payment']].forEach((t, i) => { if (t.length && PATIENTS[i]) PATIENTS[i].tags = t })

// Ready answers for the clinic's messages. They never name a service: the chat may be read on a shared phone.
export interface CTemplate { id: string; group: string; text: string }
export const C_TEMPLATE_GROUPS = ['Hello', 'Booking', 'Before the visit', 'Finding us', 'After the visit', 'Money', 'Sorry']
export const CLINIC_ADDRESS = '8 Orchard Street, 2nd floor'
const ct = (group: string, ...texts: string[]): CTemplate[] => texts.map((text, i) => ({ id: 'c' + group.slice(0, 3).toLowerCase() + i, group, text }))
export const C_TEMPLATES: CTemplate[] = [
  ...ct('Hello',
    'Hello {name}! This is {clinic}. How can we help?',
    'Hello {name}! We are closed now and will answer in the morning, from 9:00. If you are in pain, call us: the phone is answered until 20:00.',
    'Hello! To find a time for you, could you tell me your name and a phone number?'),
  ...ct('Booking',
    'We have free times this week. Which suits you better: morning or afternoon?',
    'You are booked for {time} at {clinic}. If your plans change, just write here.',
    'Could you confirm that you are coming on {time}? A short "yes" is enough.',
    'No problem, let us move it. Which day suits you, and is morning or afternoon better?',
    'Your visit on {time} is cancelled. Write here when you want a new time.',
    'That day is full. I have put you on the waiting list and will write as soon as a time opens up.'),
  ...ct('Before the visit',
    'Please come 10 minutes early and bring an ID. If you have earlier X-rays, bring them too.',
    'A reminder: we are waiting for you on {time}. Reply here if you need another time.',
    'If you feel unwell on the day, write to us and we will find another time. There is no charge for moving a visit.'),
  ...ct('Finding us',
    'Our address: {address}. The entrance is from the courtyard, the door with the blue sign.',
    'There is free parking behind the building, and the tram stop is two minutes away.',
    'We are open Monday to Friday 9:00–19:00 and Saturday 10:00–15:00.'),
  ...ct('After the visit',
    'Hello {name}! How do you feel after the visit? If anything worries you, write here or call us.',
    'Thank you for visiting {clinic}! If you have a minute, a short review would mean a lot to us.',
    'It has been a while since your last visit. Shall I find a time for you?'),
  ...ct('Money',
    'You can pay by card or cash at the reception. We give a receipt for your insurance.',
    'The doctor will tell you the exact price after the examination. The examination itself has a fixed price, the reception will tell you.',
    'A reminder about the unpaid balance from your last visit. You can pay at the reception or we can send a link.'),
  ...ct('Sorry',
    'We are sorry, the doctor is running late today. Could you come 20 minutes later, or shall I find another time?',
    'We are sorry, the doctor is away on {time}. Can I offer you another time this week?',
    'Sorry for the slow answer, {name}. I am here now.'),
]
/** Puts the text into the language of the interface and fills the first name, the clinic, its address and the patient's next visit. An unknown field stays as {field}. */
export function fillCTemplate(text: string, name: string, next?: number) {
  const known: Record<string, string | undefined> = { name: name.split(' ')[0], clinic: CLINIC, address: tr(CLINIC_ADDRESS), time: next === undefined ? undefined : when(next) }
  return tr(text).replace(/\{(\w+)\}/g, (m, k: string) => known[k] ?? m)
}

// ---------------------------------------------------------------------------
// Administrator figures: how fast requests are answered, how many end in a visit, how many patients then come.
/** The owner is in the list because what is done in the demo is signed by whoever uses the app. */
export const ADMINS: Member[] = [TEAM[0], { id: 'a1', name: 'Olena Marsh', role: 'Administrator', hue: 145 }, { id: 'a2', name: 'Kate Ruiz', role: 'Administrator', hue: 35 }]
/** Everyone who works in the clinic. A doctor's role here is about access, their speciality stays in the settings. */
export const clinicTeam = (c: Config): Member[] => [...ADMINS, ...c.doctors.map(d => ({ id: d.id, name: d.name.replace(/^Dr\. /, ''), role: 'Doctor', hue: d.hue }))]
export const doctorHours = (d: Doctor) => ({ days: d.days, from: d.from * 60, to: d.to * 60, rest: d.breakAt === null ? undefined : d.breakAt * 60 })
export type LeadVia = ChatVia | 'site'
/** One request, reduced to what the figures need. A `question` is not about booking, so it counts for speed only. */
export interface CRecord { by?: string; at: number; via: LeadVia; replyMin?: number; late: boolean; end: 'booked' | 'waiting' | 'lost' | 'open' | 'question' }
/** Minutes a person may wait: a messenger is a conversation, a website form is not. */
export const lateAfter = (via: LeadVia) => via === 'site' ? 60 : 15
VISITS.forEach((v, i) => { v.by = ['a1', 'a2', 'a1', 'm1', 'a2', 'a1'][i % 6] })
C_CHATS.find(c => c.id === 'cc5')!.by = 'a1'
const C_PROFILE: [by: string, requests: number, replyMin: number, win: number][] = [['m1', 21, 9, .5], ['a1', 74, 4, .66], ['a2', 58, 8, .54]]
export const C_PAST: CRecord[] = C_PROFILE.flatMap(([by, n, reply, win]) => Array.from({ length: n }, (): CRecord => {
  const via = pick<LeadVia>(['site', 'site', 'site', 'instagram', 'instagram', 'instagram', 'telegram', 'telegram', 'viber', 'whatsapp', 'facebook']), r = rnd()
  const replyMin = Math.max(1, Math.round(reply * (via === 'site' ? 3 : 1) * (.3 + 2 * r * r) + (rnd() < .07 ? 20 + rnd() * 80 : 0))), end = rnd()
  return { by, via, at: C_NOW - (.5 + rnd() * 29.5) * DAY, replyMin, late: replyMin > lateAfter(via), end: rnd() < .2 ? 'question' : end < win ? 'booked' : end < win + .08 ? 'waiting' : 'lost' }
}))
/** Whether the person asked to book, answered or not. */
export const askedToBook = (c: Config, ch: CChat) => !!wishFromChat(c, { ...ch, msgs: ch.msgs.filter(m => m.from === 'them') })
export function cRecords(c: Config, chats: CChat[], requests: Request[]): CRecord[] {
  const rec = (via: LeadVia, at: number, reply: number | undefined, by: string | undefined, end: CRecord['end']): CRecord => { const replyMin = reply === undefined ? undefined : Math.round((reply - at) / MIN)
    return { by, via, at, replyMin, late: (replyMin ?? (C_NOW - at) / MIN) > lateAfter(via), end } }
  return [
    ...requests.map(r => rec('site', r.at, r.doneAt, r.by, r.status === 'new' ? 'open' : r.status === 'declined' ? 'lost' : r.status)),
    ...chats.flatMap(ch => { const i = ch.msgs.findIndex(m => m.from === 'them'); return i < 0 ? [] : [rec(ch.via, ch.msgs[i].at, ch.msgs.slice(i).find(m => m.from === 'us')?.at, ch.by, ch.end ?? (askedToBook(c, ch) ? 'open' : 'question'))] }),
  ]
}
const share = (l: CRecord[]) => ({ n: l.length, asks: l.filter(r => r.end !== 'question').length, booked: l.filter(r => r.end === 'booked').length })
/** Figures over the last `days`. Unanswered requests belong to no administrator, but count in the totals and the sources. */
export function clinicStats(c: Config, chats: CChat[], requests: Request[], visits: Visit[], days: number, past: CRecord[] = C_PAST) {
  const recs = [...past, ...cRecords(c, chats, requests)].filter(r => C_NOW - r.at < days * DAY)
  const over = visits.filter(v => (v.status === 'came' || v.status === 'noshow') && C_NOW - v.start < days * DAY)
  const sum = (l: CRecord[], vs: Visit[]) => ({ ...share(l), replyMin: median(l.flatMap(r => r.replyMin ?? [])), late: l.filter(r => r.late).length, over: vs.length, missed: vs.filter(v => v.status === 'noshow').length })
  return {
    all: sum(recs, over),
    rows: clinicTeam(c).map(m => ({ m, ...sum(recs.filter(r => r.by === m.id), over.filter(v => v.by === m.id)) })).filter(r => r.n || r.over).sort((a, b) => b.booked - a.booked),
    sources: (['site', ...Object.keys(CHAT_VIA)] as LeadVia[]).map(via => ({ via, ...share(recs.filter(r => r.via === via)) })).filter(r => r.n).sort((a, b) => b.n - a.n),
  }
}
