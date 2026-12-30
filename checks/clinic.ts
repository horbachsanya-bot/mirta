// Run with `npm run check` (Node 22.18+ runs TypeScript directly).
import { CLINIC, C_TEMPLATES, C_TEMPLATE_GROUPS, P_TAG_PRESETS, fillCTemplate, C_NOW, DEFAULTS, HOUR, MIN, PATIENTS, SERVICES, VISITS, WAITING, addDays, atHour, bookingError, dayStart, endOf, freeSlots, misfits, nextDays, nextFree, offerFor, offerText, reminderText, scheduleError, scheduled, C_CHATS, bookedText, cChatQueue, chatLate, waitText, waitsSince, wishFromChat, wishSlots, ADMINS, clinicTeam, doctorHours, C_PAST, REQUESTS, clinicStats, type CChat, type Config, type Visit } from '../src/clinic.ts'

const ok = (cond: boolean, what: string) => { if (!cond) throw new Error('FAILED: ' + what) }
const day = (n: number) => addDays(dayStart(C_NOW), n)   // 0 is Friday, 1 Saturday, 2 Sunday, 4 Tuesday
const tue = day(4), ten = atHour(tue, 10)
const v: Visit = { id: 'x', patientId: 'pt0', doctorId: 'd1', serviceId: 's3', start: ten, mins: 60, status: 'booked', msgs: [] }
const at = (start: number, more = {}) => bookingError(DEFAULTS, [v], { doctorId: 'd1', patientId: 'pt9', start, mins: 60, ...more })
const without = (id: string, patch: object): Config => ({ ...DEFAULTS, doctors: DEFAULTS.doctors.map(d => d.id === id ? { ...d, ...patch } : d) })

ok(at(ten) !== null, 'same time is taken')
ok(at(ten - 30 * MIN) !== null && at(ten + 30 * MIN) !== null, 'partial overlap is taken')
ok(at(ten - HOUR) === null && at(ten + HOUR) === null, 'back to back is allowed')
ok(at(ten, { doctorId: 'd2' }) === null, 'another doctor is free')
ok(at(ten, { doctorId: 'd2', patientId: 'pt0' }) !== null, 'a patient cannot be in two chairs')
ok(at(ten, { ignoreId: 'x' }) === null, 'a visit does not block its own move')
ok(bookingError(DEFAULTS, [{ ...v, status: 'cancelled' }], { doctorId: 'd1', start: ten, mins: 60 }) === null, 'a cancelled visit frees the time')
ok(at(C_NOW - HOUR) !== null, 'the past is closed')

// working hours, days off, breaks, services
ok(at(atHour(tue, 16)) === null && at(atHour(tue, 16) + 30 * MIN) !== null, 'a visit ends by the end of the shift')
ok(at(atHour(tue, 12)) === null && at(atHour(tue, 12) + 30 * MIN) !== null && at(atHour(tue, 13)) !== null && at(atHour(tue, 14)) === null, 'the break is kept free')
ok(at(atHour(day(1), 10)) !== null && at(atHour(day(1), 10), { doctorId: 'd2' }) === null, 'days off are per doctor')
ok(!nextDays(DEFAULTS).includes(day(2)), 'a day when nobody works is not offered')
ok(at(ten, { doctorId: 'd3', serviceId: 's3' }) !== null && at(ten, { doctorId: 'd3', serviceId: 's2' }) === null, 'a doctor takes only their own services')
ok(!freeSlots(DEFAULTS, [v], tue, { doctorId: 'd1', mins: 30 }).includes(ten), 'taken time is not offered')
ok(misfits(DEFAULTS, VISITS).length === 0 && misfits(without('d1', { days: [] }), VISITS).length > 0, 'visits that stop fitting are found')
const last = VISITS.filter(x => x.start > C_NOW).pop()!, offers = nextFree(DEFAULTS, VISITS, last)
ok(offers.length === 3 && offers.every(t => t >= C_NOW + 2 * HOUR), 'three times offered for a move, none too soon')

// waiting list
const w = { id: 'w', at: 0, patientId: 'pt9', serviceId: 's2', day: tue, part: 'morning' as const }
const full = [9, 10, 11].map((h, i): Visit => ({ ...v, id: 'f' + i, patientId: 'pt' + i, doctorId: 'd3', serviceId: 's2', start: atHour(tue, h) }))
ok(offerFor(DEFAULTS, full, w) === null, 'nothing to offer while the morning is full')
ok(offerFor(DEFAULTS, full.map((x, i) => i === 1 ? { ...x, status: 'cancelled' } : x), w)?.start === ten, 'a cancelled visit is offered')
const stuck = WAITING.filter(x => !offerFor(DEFAULTS, VISITS, x))
ok(stuck.length > 0 && stuck.some(x => VISITS.some(y => y.start > C_NOW && offerFor(DEFAULTS, VISITS.filter(z => z !== y), x))), 'the demo has someone whom one cancellation helps')

// reminders and privacy
const yes = PATIENTS.find(p => p.consent)!, no = PATIENTS.find(p => !p.consent)!
ok(scheduled(DEFAULTS, v, yes).length === 2 && scheduled({ ...DEFAULTS, remindBefore: [] }, v, yes).length === 0, 'reminders follow the settings')
ok(scheduled(DEFAULTS, v, no).length === 0, 'no consent, no reminders')
ok(scheduled(DEFAULTS, { ...v, status: 'cancelled' }, yes).length === 0, 'no reminders for a cancelled visit')
ok(VISITS.every(x => PATIENTS.find(p => p.id === x.patientId)!.consent || x.msgs.length === 0), 'demo data respects consent')
for (const p of [yes, PATIENTS[1]]) for (const s of SERVICES) for (const text of [reminderText, offerText]) ok(!text({ ...v, serviceId: s.id }, p).includes(s.name), 'the service is not in the text')

ok(VISITS.every(x => !scheduleError(DEFAULTS, x)), 'demo visits fit the schedule')
ok(VISITS.every((a, i) => VISITS.slice(i + 1).every(b => (a.doctorId !== b.doctorId && a.patientId !== b.patientId) || a.start >= endOf(b) || b.start >= endOf(a))), 'demo schedule has no overlaps')
ok(new Set(PATIENTS.map(p => p.name)).size === PATIENTS.length && new Set(PATIENTS.map(p => p.phone)).size === PATIENTS.length, 'demo patients are distinct')
// messages
{
  const C = DEFAULTS, day0 = dayStart(C_NOW), msg = (from: 'us' | 'them', minsAgo: number, text: string) => ({ from, at: C_NOW - minsAgo * MIN, text })
  const ch = (...msgs: ReturnType<typeof msg>[]): CChat => ({ id: 'x', via: 'telegram', name: 'X', unread: 0, msgs })
  const w = (text: string) => wishFromChat(C, ch(msg('them', 5, text)))
  ok(w('Can I come for a cleaning tomorrow morning?')?.serviceId === 's2' && w('cleaning tomorrow morning')?.day === addDays(day0, 1) && w('cleaning tomorrow morning')?.part === 'morning', 'a wish names the service, the day and the part of the day')
  ok(w('I need a check up')?.serviceId === 's1' && w('I need a check up')?.day === undefined && w('I need a check up')?.part === 'any', 'a service without a day is still a wish')
  ok(new Date(w('whitening on Monday afternoon')!.day!).getDay() === 1 && w('whitening on Monday afternoon')!.day! > day0, 'a weekday means the nearest such day')
  ok(w('filling today pm')?.day === day0 && w('filling today pm')?.part === 'afternoon', 'today is today')
  ok(w('Good morning. Do you have anything for a check-up today?')?.part === 'any', 'a greeting is not a part of the day')
  ok(w('Is there parking near the clinic?') === null, 'a question without a service is not a wish')
  ok(w('I have to cancel my cleaning tomorrow') === null, 'a cancellation is not a wish to book')
  ok(wishFromChat(C, ch(msg('them', 9, 'cleaning tomorrow'), msg('us', 5, 'Sure'))) === null, 'no wish while the last word is ours')
  ok(wishFromChat(C, ch(msg('them', 9, 'Can I get a cleaning?'), msg('us', 8, 'Which day?'), msg('them', 5, 'Saturday morning')))?.serviceId === 's2', 'the service may come from an earlier message')
  const late = ch(msg('them', 40, 'a'), msg('them', 30, 'b')), fresh = ch(msg('them', 5, 'a')), done = ch(msg('them', 9, 'a'), msg('us', 2, 'b'))
  ok(waitsSince(late) === C_NOW - 40 * MIN && waitsSince(done) === null && chatLate(late) && !chatLate(fresh), 'waiting starts at the first unanswered message, late after 15 minutes')
  ok(cChatQueue([done, fresh, late])[0] === late && cChatQueue([done, fresh, late])[2] === done, 'the longest wait comes first')
  const sat = wishSlots(C, [], { serviceId: 's2', day: addDays(day0, 1), part: 'morning' })
  ok(sat.slots.length === 3 && sat.slots.every(x => x.doctorId === 'd3' && new Date(x.start).getHours() < 12), 'slots suit the service and the part of the day')
  ok(wishSlots(C, [], { serviceId: 's1', day: addDays(day0, 2), part: 'any' }).slots.length === 0, 'nobody works on Sunday, so nothing is offered')
  const near = wishSlots(C, [], { serviceId: 's1', part: 'any' })
  ok(near.day === day0 && near.slots.every(x => x.start > C_NOW), 'without a day the nearest free day is used, never the past')
  ok(!/clean|whiten|check|fill|consult/i.test(bookedText(C_NOW) + waitText(C_NOW)), 'chat texts do not name the service')
  const demo = (i: number) => wishSlots(C, VISITS, wishFromChat(C, C_CHATS[i])!, C_CHATS[i].patientId).slots.length
  ok(C_CHATS.filter(c => wishFromChat(C, c)).length === 3 && demo(0) === 0 && demo(1) > 0 && demo(2) > 0, 'the demo has three booking requests: one for a full day, two that can be booked')
  ok(C_CHATS.some(c => !c.patientId) && C_CHATS.every(c => !c.patientId || PATIENTS.some(p => p.id === c.patientId)), 'the demo has a person who is not a patient yet')
}
// labels and ready answers
{
  const words = DEFAULTS.services.map(x => x.name.toLowerCase())
  ok(C_TEMPLATES.length >= 20 && C_TEMPLATES.every(t => C_TEMPLATE_GROUPS.includes(t.group)) && new Set(C_TEMPLATES.map(t => t.id)).size === C_TEMPLATES.length, 'clinic templates have unique ids and known groups')
  ok(C_TEMPLATES.every(t => !words.some(w => new RegExp('\\b' + w + '\\b').test(t.text.toLowerCase()))), 'no clinic template names a service')
  ok(C_TEMPLATES.every(t => (t.text.match(/\{(\w+)\}/g) ?? []).every(f => ['{name}', '{clinic}', '{address}', '{time}'].includes(f))), 'clinic templates use only known fields')
  ok(fillCTemplate('{name}, {clinic}, {time}', 'Maya Shah') === `Maya, ${CLINIC}, {time}` && !fillCTemplate('{time}', 'A', C_NOW).includes('{'), 'a clinic template fills the visit time only when there is a visit')
  ok(new Set(P_TAG_PRESETS.map(t => t.name)).size === P_TAG_PRESETS.length && PATIENTS.some(p => p.tags?.length) && PATIENTS.every(p => (p.tags ?? []).every(t => P_TAG_PRESETS.some(x => x.name === t))), 'patient labels are unique and the demo uses ready ones')
}
// administrator figures
{
  const C = DEFAULTS, ch = (more: Partial<CChat>, ...msgs: [from: 'us' | 'them', minsAgo: number, text: string][]): CChat => ({ id: 'x', via: 'telegram', name: 'X', unread: 0, msgs: msgs.map(([from, a, text]) => ({ from, at: C_NOW - a * MIN, text })), ...more })
  const chats = [ch({ by: 'a1', end: 'booked' }, ['them', 30, 'a cleaning tomorrow?'], ['us', 26, 'Yes']), ch({ by: 'a1' }, ['them', 40, 'Is there parking?'], ['us', 20, 'Yes']), ch({}, ['them', 50, 'a check-up please'])]
  const site = { ...REQUESTS[0], at: C_NOW - 50 * MIN }
  const s = clinicStats(C, chats, [{ ...site, status: 'declined', by: 'a1', doneAt: C_NOW }, site], [{ ...v, start: C_NOW - HOUR, status: 'noshow', by: 'a1' }, { ...v, by: 'a1' }], 30, []), a1 = s.rows[0]
  ok(s.rows.length === 1 && a1.n === 3 && a1.asks === 2 && a1.booked === 1, 'a question is not a lost booking, an unanswered request is in nobody’s row')
  ok(a1.late === 1 && a1.replyMin === 20, 'a website request may wait an hour, a messenger 15 minutes')
  ok(a1.over === 1 && a1.missed === 1 && s.all.n === 5 && s.all.late === 2, 'only visits that are over count for no-shows; the totals keep what nobody took')
  const d = clinicStats(C, C_CHATS, REQUESTS, VISITS, 30), w = clinicStats(C, C_CHATS, REQUESTS, VISITS, 7)
  ok(d.rows.length === ADMINS.length && d.all.over === VISITS.filter(x => x.status === 'came' || x.status === 'noshow').length && w.all.n < d.all.n, 'the demo has figures for every administrator, and every visit has its author')
  ok(d.sources.reduce((n, x) => n + x.n, 0) === d.all.n && d.all.n === C_PAST.length + C_CHATS.length + REQUESTS.length, 'sources add up to all requests')
}
// clinic team: hours and access
{
  const { presence, nextShift, can, canOpen } = await import('../src/team.ts'), team = clinicTeam(DEFAULTS), a = team.find(m => m.id === 'a1')!, d = team.find(m => m.id === 'd1')!, h = doctorHours(DEFAULTS.doctors[0])
  ok(presence('a1', C_NOW) === 'on' && presence('a2', C_NOW) === 'off' && nextShift('a2', C_NOW) === day(0) + 12 * HOUR, 'one administrator is at work, the other starts at noon')
  ok(presence('d1', C_NOW, h) === 'on' && presence('d1', day(0) + 13 * HOUR, h) === 'away' && presence('d1', day(1) + 10 * HOUR, h) === 'off', 'a doctor is at work by the hours of the clinic, a break is a break')
  ok(canOpen('c-requests', a) && !canOpen('c-settings', a) && !canOpen('c-analytics', a) && !canOpen('home', a), 'an administrator books, but has no settings, reports or shop')
  ok(canOpen('c-calendar', d) && canOpen('c-patients', d) && !canOpen('c-chats', d) && !can('booking', d), 'a doctor sees the calendar and the patients only')
}
console.log(`Clinic checks passed. ${VISITS.length} demo visits.`)
