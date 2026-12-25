// Run with `npm run check` (Node 22.18+ runs TypeScript directly).
import { C_NOW, HOUR, MIN, PATIENTS, SERVICES, VISITS, addDays, atHour, bookingError, dayStart, endOf, freeSlots, nextFree, reminderText, scheduled, type Visit } from '../src/clinic.ts'

const ok = (cond: boolean, what: string) => { if (!cond) throw new Error('FAILED: ' + what) }
const tomorrow = addDays(dayStart(C_NOW), 1), ten = atHour(tomorrow, 10)
const v: Visit = { id: 'x', patientId: 'pt0', doctorId: 'd1', serviceId: 's2', start: ten, status: 'booked', msgs: [] }
const at = (start: number, more = {}) => bookingError([v], { doctorId: 'd1', patientId: 'pt9', start, mins: 60, ...more })

ok(at(ten) !== null, 'same time is taken')
ok(at(ten - 30 * MIN) !== null && at(ten + 30 * MIN) !== null, 'partial overlap is taken')
ok(at(ten - HOUR) === null && at(ten + HOUR) === null, 'back to back is allowed')
ok(at(ten, { doctorId: 'd2' }) === null, 'another doctor is free')
ok(at(ten, { doctorId: 'd2', patientId: 'pt0' }) !== null, 'a patient cannot be in two chairs')
ok(at(ten, { ignoreId: 'x' }) === null, 'a visit does not block its own move')
ok(bookingError([{ ...v, status: 'cancelled' }], { doctorId: 'd1', start: ten, mins: 60 }) === null, 'a cancelled visit frees the time')
ok(at(C_NOW - HOUR) !== null, 'the past is closed')
ok(at(atHour(tomorrow, 17)) === null && at(atHour(tomorrow, 17) + 30 * MIN) !== null, 'a visit ends by closing time')
ok(at(atHour(addDays(dayStart(C_NOW), 2), 10)) !== null, 'Sunday is closed')
ok(!freeSlots([v], tomorrow, { doctorId: 'd1', mins: 30 }).includes(ten), 'taken time is not offered')
const offers = nextFree(VISITS, VISITS[VISITS.length - 1])
ok(offers.length === 3 && offers.every(t => t >= C_NOW + 2 * HOUR), 'three times offered for a move, none too soon')

const yes = PATIENTS.find(p => p.consent)!, no = PATIENTS.find(p => !p.consent)!
const later = { ...v, start: atHour(addDays(dayStart(C_NOW), 4), 10) }
ok(scheduled(later, yes).length === 2, 'two reminders ahead of a visit')
ok(scheduled(later, no).length === 0, 'no consent, no reminders')
ok(scheduled({ ...later, status: 'cancelled' }, yes).length === 0, 'no reminders for a cancelled visit')
ok(VISITS.every(x => PATIENTS.find(p => p.id === x.patientId)!.consent || x.msgs.length === 0), 'demo data respects consent')
for (const p of [yes, PATIENTS[1]]) for (const s of SERVICES) ok(!reminderText({ ...v, serviceId: s.id }, p).includes(s.name), 'the service is not in the text')
ok(VISITS.every((a, i) => VISITS.slice(i + 1).every(b => (a.doctorId !== b.doctorId && a.patientId !== b.patientId) || a.start >= endOf(b) || b.start >= endOf(a))), 'demo schedule has no overlaps')
ok(new Set(PATIENTS.map(p => p.name)).size === PATIENTS.length && new Set(PATIENTS.map(p => p.phone)).size === PATIENTS.length, 'demo patients are distinct')
console.log(`Clinic checks passed. ${VISITS.length} demo visits.`)
