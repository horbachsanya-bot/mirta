import { createContext, useContext, useState } from 'react'
import { C_CHATS, C_NOW, DEFAULTS, PATIENTS, REQUESTS, VISITS, WAITING, CANCELLED_TEXT, bookingError, confirmedText, isUpcoming, movedText, offerText, askedToBook, reminderText, samePhone, type Msg, type Patient, type Request, type Via, type Visit, type VisitStatus, type Waiting } from './clinic'
import { ME } from './data'
import { t, tn } from './i18n'

export interface NewPatient { name: string; phone: string; consent: boolean; via: Via }
/** What the booking form opens with. `visitId` means an existing visit is being moved. */
export interface BookingPreset { visitId?: string; requestId?: string; patientId?: string; doctorId?: string; start?: number }
type By = 'patient' | 'clinic'
type Who = { id: string } | NewPatient

export function useClinicState(toast: (text: string) => void) {
  const [patients, setPatients] = useState(PATIENTS)
  const [visits, setVisits] = useState(VISITS)
  const [requests, setRequests] = useState(REQUESTS)
  const [waiting, setWaiting] = useState(WAITING)
  const [cfg, setCfg] = useState(DEFAULTS)
  const [booking, setBooking] = useState<BookingPreset | null>(null)
  const [requestsTab, setRequestsTab] = useState<'new' | 'waiting' | 'done'>('new')
  const [openVisit, setOpenVisit] = useState<string | null>(null)
  const [chats, setChats] = useState(C_CHATS)
  const [chatFocus, setChatFocus] = useState<string | null>(null)   // the chat to show when Messages opens

  const patient = (id: string) => patients.find(p => p.id === id)!
  const doctor = (id: string) => cfg.doctors.find(d => d.id === id)!
  const service = (id: string) => cfg.services.find(s => s.id === id)!
  const patch = (id: string, f: (v: Visit) => Partial<Visit>) => setVisits(vs => vs.map(v => v.id === id ? { ...v, ...f(v) } : v))
  const say = (from: Msg['from'], text: string): Msg => ({ from, text, at: C_NOW })
  // the clinic writes only to patients who agreed to messages
  const notify = (v: Visit, by: By, reply: string, text: string) => !patient(v.patientId).consent ? v.msgs
    : [...v.msgs, ...(by === 'patient' ? [say('them', reply)] : []), say('us', text)]

  // the same phone number is the same patient; the latest answer about messages wins
  const resolve = (who: Who): Patient => {
    if ('id' in who) return patient(who.id)
    const known = patients.find(p => samePhone(p.phone, who.phone))
    return known ? { ...known, consent: who.consent, via: who.via } : { ...who, id: 'pt' + Date.now(), hue: (patients.length * 47) % 360 }
  }
  const savePatient = (p: Patient) => setPatients(ps => ps.some(x => x.id === p.id) ? ps.map(x => x.id === p.id ? p : x) : [...ps, p])
  const closeRequest = (id: string | undefined, status: Request['status']) => { if (id) setRequests(rs => rs.map(r => r.id === id ? { ...r, status, by: ME.id, doneAt: C_NOW } : r)) }
  // the patient's own chat about booking ends with this too, whichever form was used
  const closeChat = (patientId: string, end: 'booked' | 'waiting') => setChats(cs => cs.map(c => c.patientId === patientId && c.end !== 'booked' && askedToBook(cfg, c) ? { ...c, end, by: c.by ?? ME.id } : c))

  return {
    cfg, setCfg, doctor, service, waiting, requestsTab, setRequestsTab,
    chats, chatFocus, setChatFocus,
    sayInChat: (id: string, text: string) => setChats(cs => cs.map(c => c.id === id ? { ...c, unread: 0, by: c.by ?? ME.id, msgs: [...c.msgs, say('us', text)] } : c)),
    readChat: (id: string) => setChats(cs => cs.map(c => c.id === id && c.unread ? { ...c, unread: 0 } : c)),
    /** Saves the person who wrote as a patient, or finds one by phone, and ties the chat to them. */
    linkChat: (id: string, who: NewPatient) => {
      const p = resolve(who)
      savePatient(p)
      setChats(cs => cs.map(c => c.id === id ? { ...c, patientId: p.id, name: p.name } : c))
      toast(t('{0} is in the patient list', p.name))
    },
    /** A patient without a visit yet. Returns the reason as text when the phone is already on another card. */
    addPatient: (who: NewPatient): string | null => {
      const known = patients.find(p => samePhone(p.phone, who.phone))
      if (known) return t('This number belongs to {0}', known.name)
      savePatient(resolve(who)); toast(t('{0} is in the patient list', who.name)); return null
    },
    patchPatient: (id: string, patch: Partial<Patient>) => setPatients(ps => ps.map(p => p.id === id ? { ...p, ...patch } : p)),
    patients, visits, requests, patient, booking, setBooking, openVisit, setOpenVisit,
    /** Returns an error text, or null when the visit is booked. */
    book: (who: Who, b: { doctorId: string; serviceId: string; start: number; requestId?: string }): string | null => {
      const p = resolve(who), slot = { doctorId: b.doctorId, serviceId: b.serviceId, patientId: p.id, start: b.start, mins: service(b.serviceId).mins }
      const err = bookingError(cfg, visits, slot)
      if (err) return err
      savePatient(p)
      setVisits(vs => [...vs, { ...slot, id: 'v' + Date.now(), status: 'booked', msgs: [], by: ME.id }])
      closeRequest(b.requestId, 'booked'); closeChat(p.id, 'booked')
      toast(t('{0} is booked', p.name))
      return null
    },
    wait: (who: Who, w: Pick<Waiting, 'serviceId' | 'day' | 'part'>, requestId?: string) => {
      const p = resolve(who)
      savePatient(p)
      setWaiting(ws => [...ws, { ...w, id: 'w' + Date.now(), at: C_NOW, patientId: p.id }])
      closeRequest(requestId, 'waiting'); closeChat(p.id, 'waiting')
      toast(t('{0} is on the waiting list', p.name))
    },
    /** Holds a free time for someone from the waiting list: an unconfirmed visit plus a message. */
    offer: (w: Waiting, at: { doctorId: string; start: number }) => {
      const p = patient(w.patientId), slot = { ...at, serviceId: w.serviceId, patientId: p.id, mins: service(w.serviceId).mins }
      const err = bookingError(cfg, visits, slot)
      if (err) { toast(err); return }
      const v: Visit = { ...slot, id: 'v' + Date.now(), status: 'booked', msgs: [], by: ME.id }
      setVisits(vs => [...vs, p.consent ? { ...v, msgs: [say('us', offerText(v, p))] } : v])
      setWaiting(ws => ws.filter(x => x.id !== w.id)); closeChat(p.id, 'booked')
      setRequests(rs => rs.map(r => r.status === 'waiting' && r.serviceId === w.serviceId && samePhone(r.phone, p.phone) ? { ...r, status: 'booked' } : r))
      toast(p.consent ? t('Offered to {0} (demo)', p.name) : t('Time held. Call {0}: no consent for messages', p.name))
    },
    stopWaiting: (id: string) => { setWaiting(ws => ws.filter(w => w.id !== id)); toast(t('Removed from the waiting list')) },
    move: (v: Visit, start: number, by: By, doctorId = v.doctorId): string | null => {
      const err = bookingError(cfg, visits, { ...v, doctorId, start, ignoreId: v.id })
      if (err) return err
      // a patient who picked the time has confirmed it; a time picked by the clinic still needs an answer
      patch(v.id, x => ({ start, doctorId, status: by === 'patient' ? 'confirmed' : 'booked', msgs: notify(x, by, t('Move'), movedText(start)) }))
      toast(t('Visit moved'))
      return null
    },
    cancel: (v: Visit, by: By) => { patch(v.id, x => ({ status: 'cancelled', msgs: notify(x, by, t('Cancel'), t(CANCELLED_TEXT)) })); toast(t('Visit cancelled, the time is free again')) },
    confirm: (v: Visit, by: By) => { patch(v.id, x => ({ status: 'confirmed', msgs: by === 'patient' ? notify(x, by, t('Confirm'), confirmedText(x.start)) : x.msgs })); toast(t('Visit confirmed')) },
    mark: (ids: string[], status: VisitStatus) => { setVisits(vs => vs.map(v => ids.includes(v.id) ? { ...v, status } : v)); toast(ids.length > 1 ? t('{0} visits updated', ids.length) : t('Visit updated')) },
    remind: (list: Visit[]) => {
      const ids = list.filter(v => isUpcoming(v) && patient(v.patientId).consent).map(v => v.id)
      setVisits(vs => vs.map(v => ids.includes(v.id) ? { ...v, msgs: [...v.msgs, say('us', reminderText(v, patient(v.patientId)))] } : v))
      toast(t('{0} {1} sent (demo)', ids.length, tn(ids.length, 'reminder', 'reminders')))
    },
    addRequest: (r: Omit<Request, 'id' | 'at' | 'status'>) => setRequests(rs => [{ ...r, id: 'r' + Date.now(), at: C_NOW, status: 'new' }, ...rs]),
    declineRequest: (id: string) => { closeRequest(id, 'declined'); toast(t('Request declined')) },
  }
}
export type ClinicStore = ReturnType<typeof useClinicState>
export const ClinicCtx = createContext<ClinicStore>(null as unknown as ClinicStore)
export const useClinic = () => useContext(ClinicCtx)
