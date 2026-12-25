// Run with `npm run check` (Node 22.18+ runs TypeScript directly).
import { C_NOW, DEFAULTS, HOUR, MIN, PATIENTS, SERVICES, VISITS, WAITING, addDays, atHour, bookingError, dayStart, endOf, freeSlots, misfits, nextDays, nextFree, offerFor, offerText, reminderText, scheduleError, scheduled, type Config, type Visit } from '../src/clinic.ts'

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
console.log(`Clinic checks passed. ${VISITS.length} demo visits.`)
