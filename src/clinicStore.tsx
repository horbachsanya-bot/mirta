import { createContext, useContext, useState } from 'react'
import { C_NOW, PATIENTS, REQUESTS, VISITS, CANCELLED_TEXT, bookingError, confirmedText, isUpcoming, movedText, reminderText, samePhone, service, type Msg, type Patient, type Request, type Via, type Visit, type VisitStatus } from './clinic'

export interface NewPatient { name: string; phone: string; consent: boolean; via: Via }
/** What the booking form opens with. `visitId` means an existing visit is being moved. */
export interface BookingPreset { visitId?: string; requestId?: string; patientId?: string; doctorId?: string; start?: number }
type By = 'patient' | 'clinic'

export function useClinicState(toast: (t: string) => void) {
  const [patients, setPatients] = useState(PATIENTS)
  const [visits, setVisits] = useState(VISITS)
  const [requests, setRequests] = useState(REQUESTS)
  const [booking, setBooking] = useState<BookingPreset | null>(null)
  const [openVisit, setOpenVisit] = useState<string | null>(null)

  const patient = (id: string) => patients.find(p => p.id === id)!
  const patch = (id: string, f: (v: Visit) => Partial<Visit>) => setVisits(vs => vs.map(v => v.id === id ? { ...v, ...f(v) } : v))
  const say = (from: Msg['from'], text: string): Msg => ({ from, text, at: C_NOW })
  // the clinic writes only to patients who agreed to messages
  const notify = (v: Visit, by: By, reply: string, text: string) => !patient(v.patientId).consent ? v.msgs
    : [...v.msgs, ...(by === 'patient' ? [say('them', reply)] : []), say('us', text)]

  return {
    patients, visits, requests, patient, booking, setBooking, openVisit, setOpenVisit,
    /** Returns an error text, or null when the visit is booked. */
    book: (who: { id: string } | NewPatient, b: { doctorId: string; serviceId: string; start: number; requestId?: string }): string | null => {
      // the same phone number is the same patient; the latest answer about messages wins
      const known = 'id' in who ? patient(who.id) : patients.find(p => samePhone(p.phone, who.phone))
      const p: Patient = !known ? { ...(who as NewPatient), id: 'pt' + Date.now(), hue: (patients.length * 47) % 360 }
        : 'id' in who ? known : { ...known, consent: who.consent, via: who.via }
      const err = bookingError(visits, { doctorId: b.doctorId, patientId: p.id, start: b.start, mins: service(b.serviceId).mins })
      if (err) return err
      setPatients(ps => known ? ps.map(x => x.id === p.id ? p : x) : [...ps, p])
      setVisits(vs => [...vs, { id: 'v' + Date.now(), patientId: p.id, doctorId: b.doctorId, serviceId: b.serviceId, start: b.start, status: 'booked', msgs: [] }])
      if (b.requestId) setRequests(rs => rs.map(r => r.id === b.requestId ? { ...r, status: 'booked' } : r))
      toast(`${p.name} is booked`)
      return null
    },
    move: (v: Visit, start: number, by: By, doctorId = v.doctorId): string | null => {
      const err = bookingError(visits, { doctorId, patientId: v.patientId, start, mins: service(v.serviceId).mins, ignoreId: v.id })
      if (err) return err
      // a patient who picked the time has confirmed it; a time picked by the clinic still needs an answer
      patch(v.id, x => ({ start, doctorId, status: by === 'patient' ? 'confirmed' : 'booked', msgs: notify(x, by, 'Move', movedText(start)) }))
      toast('Visit moved')
      return null
    },
    cancel: (v: Visit, by: By) => { patch(v.id, x => ({ status: 'cancelled', msgs: notify(x, by, 'Cancel', CANCELLED_TEXT) })); toast('Visit cancelled, the time is free again') },
    confirm: (v: Visit, by: By) => { patch(v.id, x => ({ status: 'confirmed', msgs: by === 'patient' ? notify(x, by, 'Confirm', confirmedText(x.start)) : x.msgs })); toast('Visit confirmed') },
    mark: (ids: string[], status: VisitStatus) => { setVisits(vs => vs.map(v => ids.includes(v.id) ? { ...v, status } : v)); toast(ids.length > 1 ? `${ids.length} visits updated` : 'Visit updated') },
    remind: (list: Visit[]) => {
      const ids = list.filter(v => isUpcoming(v) && patient(v.patientId).consent).map(v => v.id)
      setVisits(vs => vs.map(v => ids.includes(v.id) ? { ...v, msgs: [...v.msgs, say('us', reminderText(v, patient(v.patientId)))] } : v))
      toast(`${ids.length} ${ids.length === 1 ? 'reminder' : 'reminders'} sent (demo)`)
    },
    addRequest: (r: Omit<Request, 'id' | 'at' | 'status'>) => setRequests(rs => [{ ...r, id: 'r' + Date.now(), at: C_NOW, status: 'new' }, ...rs]),
    declineRequest: (id: string) => { setRequests(rs => rs.map(r => r.id === id ? { ...r, status: 'declined' } : r)); toast('Request declined') },
  }
}
export type ClinicStore = ReturnType<typeof useClinicState>
export const ClinicCtx = createContext<ClinicStore>(null as unknown as ClinicStore)
export const useClinic = () => useContext(ClinicCtx)
