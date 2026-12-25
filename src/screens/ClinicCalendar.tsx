import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus, Sparkles, X, Send } from 'lucide-react'
import { C_NOW, CLOSE, DOCTORS, MIN, OPEN, PART, SERVICES, SLOT, VIA, VISIT, addDays, atHour, bookingError, dayName, dayStart, doctor, endOf, freeSlots, isLive, isOpenDay, isUpcoming, nextDays, service, validPhone, weekStart, when, type Via, type Visit, type VisitStatus } from '../clinic'
import { clock } from '../data'
import { useClinic } from '../clinicStore'
import { Avatar, Badge, Drawer, Modal, Seg, useIsMobile } from '../ui'

const ROW = 42   // px per half hour, matches .cal-cell
export const VisitBadge = ({ s }: { s: VisitStatus }) => <Badge tone={VISIT[s].tone}>{VISIT[s].label}</Badge>

export default function ClinicCalendar() {
  const { visits, patient, setBooking, setOpenVisit } = useClinic()
  const mobile = useIsMobile()
  const [view, setView] = useState<'day' | 'week'>('day')
  const [day, setDay] = useState(dayStart(C_NOW))
  const [doc, setDoc] = useState('all')
  const docs = DOCTORS.filter(d => doc === 'all' || d.id === doc)
  const shown = visits.filter(v => v.status !== 'cancelled' && docs.some(d => d.id === v.doctorId))
  const on = (d: number) => shown.filter(v => dayStart(v.start) === d).sort((a, b) => a.start - b.start)
  const step = (n: number) => { let d = addDays(day, view === 'week' ? n * 7 : n); if (!isOpenDay(d)) d = addDays(d, n); setDay(d) }
  const week = Array.from({ length: 6 }, (_, i) => addDays(weekStart(day), i))
  const slots = Array.from({ length: (CLOSE - OPEN) * 2 }, (_, i) => atHour(day, OPEN) + i * SLOT)
  const line = (v: Visit) => <button key={v.id} className={'cal-line t-' + VISIT[v.status].tone} onClick={() => setOpenVisit(v.id)}>
    <b>{clock(v.start)}</b><span className="grow"><span className="ellipsis" style={{ display: 'block' }}>{patient(v.patientId).name}</span><span className="small muted ellipsis" style={{ display: 'block' }}>{service(v.serviceId).name}{view === 'day' ? `, ${doctor(v.doctorId).name}` : ''}</span></span>
    {view === 'day' && <VisitBadge s={v.status} />}</button>

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <div className="row gap4">
          <button className="btn icon" onClick={() => step(-1)} aria-label={view === 'day' ? 'Previous day' : 'Previous week'}><ChevronLeft size={16} /></button>
          <button className="btn" onClick={() => setDay(dayStart(C_NOW))}>Today</button>
          <button className="btn icon" onClick={() => step(1)} aria-label={view === 'day' ? 'Next day' : 'Next week'}><ChevronRight size={16} /></button>
        </div>
        <h2 className="grow" style={{ minWidth: 120 }}>{view === 'day' ? dayName(day) : `${dayName(week[0])} – ${dayName(week[5])}`}</h2>
        <select className="btn" value={doc} onChange={e => setDoc(e.target.value)} aria-label="Doctor"><option value="all">All doctors</option>{DOCTORS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <Seg value={view} onChange={setView} options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }]} />
      </div>
      <div className="grow" style={{ overflow: 'auto', borderTop: '1px solid var(--line)' }}>
        {view === 'week' ? <div className="cal-week">{week.map(d => <section key={d}>
          <button className={'cal-day' + (d === dayStart(C_NOW) ? ' on' : '')} onClick={() => { setDay(d); setView('day') }}>{dayName(d)}<span className="count">{on(d).length}</span></button>
          {on(d).map(line)}{on(d).length === 0 && <p className="small faint" style={{ padding: 10 }}>No visits</p>}</section>)}</div>
        : mobile ? <div>{on(day).map(line)}{on(day).length === 0 && <div className="empty">No visits on this day.</div>}</div>
        : <div className="cal" style={{ gridTemplateColumns: `56px repeat(${docs.length}, minmax(170px, 1fr))` }}>
          <div className="cal-h" />{docs.map(d => <div key={d.id} className="cal-h row"><Avatar name={d.name.replace('Dr. ', '')} hue={d.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{d.name}</div><div className="small muted">{d.role}</div></div></div>)}
          <div>{slots.map((t, i) => <div key={t} className="cal-cell cal-time">{i % 2 ? '' : clock(t)}</div>)}</div>
          {docs.map(d => <div key={d.id} className="cal-col">
            {slots.map(t => bookingError(visits, { doctorId: d.id, start: t, mins: 30 })
              ? <div key={t} className="cal-cell" />
              : <button key={t} className="cal-cell free" onClick={() => setBooking({ doctorId: d.id, start: t })} aria-label={`Book ${d.name}, ${when(t)}`}><Plus size={14} />{clock(t)}</button>)}
            {on(day).filter(v => v.doctorId === d.id).map(v => { const mins = service(v.serviceId).mins; return (
              <button key={v.id} className={'cal-v t-' + VISIT[v.status].tone} title={`${VISIT[v.status].label}, ${clock(v.start)}–${clock(endOf(v))}`} style={{ top: (v.start - slots[0]) / SLOT * ROW + 1, height: mins / 30 * ROW - 3 }} onClick={() => setOpenVisit(v.id)}>
                <span className="ellipsis"><b>{patient(v.patientId).name}</b>{mins === 30 && <span className="small muted"> {service(v.serviceId).name}</span>}</span>
                {mins > 30 && <span className="small muted ellipsis">{clock(v.start)}–{clock(endOf(v))}, {service(v.serviceId).name}</span>}
                <span className="small cal-s">{VISIT[v.status].label}</span></button>) })}
            {dayStart(C_NOW) === day && <i className="cal-now" style={{ top: (C_NOW - slots[0]) / SLOT * ROW }} />}
          </div>)}
        </div>}
      </div>
    </div>
  )
}

export function BookVisit() {
  const { booking, setBooking, patients, visits, requests, patient, book, move } = useClinic()
  const old = visits.find(v => v.id === booking?.visitId)
  const req = requests.find(r => r.id === booking?.requestId)
  const start0 = booking?.start ?? old?.start
  const days = nextDays()
  const [who, setWho] = useState(booking?.patientId ?? 'new')
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [consent, setConsent] = useState(false), [via, setVia] = useState<Via>('sms')
  const [serviceId, setService] = useState(old?.serviceId ?? req?.serviceId ?? SERVICES[0].id)
  const [doctorId, setDoctor] = useState(booking?.doctorId ?? old?.doctorId ?? (serviceId === 's2' || serviceId === 's5' ? 'd3' : 'd1'))
  const [day, setDay] = useState(() => { const d = start0 ? dayStart(start0) : req?.day ?? days[0]; return days.includes(d) ? d : days[0] })
  const [start, setStart] = useState<number | null>(booking?.start ?? null)
  const [err, setErr] = useState('')
  const patientId = old?.patientId ?? (req || who === 'new' ? undefined : who)
  const free = freeSlots(visits, day, { doctorId, patientId, mins: service(serviceId).mins, ignoreId: old?.id }).filter(t => t !== old?.start || doctorId !== old?.doctorId)
  const fits = (t: number) => !req || req.part === 'any' || (new Date(t).getHours() < 12) === (req.part === 'morning')
  const ready = start !== null && free.includes(start) && (old || req || who !== 'new' || (name.trim() !== '' && validPhone(phone)))
  const close = () => setBooking(null)
  const save = () => {
    if (start === null) return
    const e = old ? move(old, start, 'clinic', doctorId)
      : book(req ? { name: req.name, phone: req.phone, consent: req.consent, via: req.via } : who === 'new' ? { name: name.trim(), phone: phone.trim(), consent, via } : { id: who }, { doctorId, serviceId, start, requestId: req?.id })
    if (e) setErr(e); else close()
  }
  return (
    <Modal onClose={close} title={old ? 'Move visit' : req ? 'Book from a request' : 'New visit'}>
      <div className="sec col gap16">
        {old && <div><b>{patient(old.patientId).name}</b><div className="small muted">Now: {when(old.start)}, {service(old.serviceId).name}</div></div>}
        {req && <div className="hint"><Sparkles size={15} /><span><b style={{ fontWeight: 600 }}>{req.name}</b> asked for {dayName(req.day)}, {PART[req.part]}. {req.phone}</span></div>}
        {!old && !req && <label><span className="label">Patient</span><select className="btn" style={{ width: '100%' }} value={who} onChange={e => setWho(e.target.value)}><option value="new">New patient</option>{patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        {!old && !req && who === 'new' && <div className="col" style={{ gap: 10 }}>
          <div className="row"><label className="field grow"><input value={name} onChange={e => setName(e.target.value)} placeholder="Full name" aria-label="Full name" /></label><label className="field grow"><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone" aria-label="Phone" /></label></div>
          <ConsentField {...{ consent, setConsent, via, setVia }} label="Patient agreed to visit reminders" /></div>}
        <div className="row" style={{ alignItems: 'flex-end' }}>
          {!old && <label className="grow"><span className="label">Service</span><select className="btn" style={{ width: '100%' }} value={serviceId} onChange={e => setService(e.target.value)}>{SERVICES.map(s => <option key={s.id} value={s.id}>{s.name}, {s.mins} min</option>)}</select></label>}
          <label className="grow"><span className="label">Doctor</span><select className="btn" style={{ width: '100%' }} value={doctorId} onChange={e => setDoctor(e.target.value)}>{DOCTORS.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        </div>
        <label><span className="label">Day</span><select className="btn" style={{ width: '100%' }} value={day} onChange={e => { setDay(Number(e.target.value)); setStart(null) }}>{days.map(d => <option key={d} value={d}>{dayName(d)}</option>)}</select></label>
        <div><span className="label">Free times{req && req.part !== 'any' ? `, ${PART[req.part]} is highlighted` : ''}</span>
          <div className="slots">{free.map(t => <button key={t} className={'btn sm' + (t === start ? ' primary' : req && req.part !== 'any' && fits(t) ? ' fits' : '')} aria-pressed={t === start} onClick={() => { setStart(t); setErr('') }}>{clock(t)}</button>)}</div>
          {free.length === 0 && <p className="small muted">No free time for this length. Try another day or doctor.</p>}
          {start !== null && !free.includes(start) && free.length > 0 && <p className="small" style={{ color: 'var(--tone-red)', marginTop: 8 }}>{clock(start)} is too short for this visit. Pick another time.</p>}
          {err && <p className="small" role="alert" style={{ color: 'var(--tone-red)', marginTop: 8 }}>{err}</p>}</div>
      </div>
      <div className="sec row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={close}>Close</button><button className="btn primary" disabled={!ready} onClick={save}>{old ? 'Move visit' : 'Book visit'}</button></div>
    </Modal>
  )
}

export function ConsentField({ consent, setConsent, via, setVia, label }: { consent: boolean; setConsent: (v: boolean) => void; via: Via; setVia: (v: Via) => void; label: string }) {
  return <div className="row wrap"><label className="row grow" style={{ minWidth: 200, cursor: 'pointer' }}><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />{label}</label>
    {consent && <Seg value={via} onChange={setVia} options={(Object.keys(VIA) as Via[]).map(v => ({ value: v, label: VIA[v] }))} />}</div>
}

export function VisitDrawer({ visit: v }: { visit: Visit }) {
  const { patient, setOpenVisit, setBooking, cancel, confirm, mark, remind } = useClinic()
  const p = patient(v.patientId), up = isUpcoming(v)
  const close = () => setOpenVisit(null)
  return (
    <Drawer onClose={close}>
      <div className="sec row"><Avatar name={p.name} hue={p.hue} size="lg" /><div className="grow"><h2>{p.name}</h2><div className="small muted">{p.phone}</div></div><VisitBadge s={v.status} /><button className="btn ghost icon sm" onClick={close} aria-label="Close"><X size={16} /></button></div>
      <div className="grow" style={{ overflowY: 'auto' }}>
        <div className="sec kv"><span>When</span><span>{when(v.start)}–{clock(endOf(v))}</span><span>Service</span><span>{service(v.serviceId).name}, {(endOf(v) - v.start) / MIN} min</span><span>Doctor</span><span>{doctor(v.doctorId).name}</span><span>Reminders</span><span>{p.consent ? VIA[p.via] : 'No consent, call instead'}</span></div>
        {up && <div className="sec row wrap">
          {v.status === 'booked' && <button className="btn primary" onClick={() => confirm(v, 'clinic')}>Confirm</button>}
          <button className="btn" onClick={() => { close(); setBooking({ visitId: v.id }) }}>Move</button>
          {p.consent && <button className="btn" onClick={() => remind([v])}><Send size={14} />Remind now</button>}
          <button className="btn ghost" onClick={() => cancel(v, 'clinic')}>Cancel visit</button></div>}
        {!up && v.status !== 'cancelled' && <div className="sec row wrap"><span className="muted">{isLive(v) ? 'Did the patient come?' : 'Change the mark:'}</span>
          {v.status !== 'came' && <button className={'btn' + (isLive(v) ? ' primary' : '')} onClick={() => mark([v.id], 'came')}>Came</button>}{v.status !== 'noshow' && <button className="btn" onClick={() => mark([v.id], 'noshow')}>No-show</button>}</div>}
        <div className="sec"><h3 style={{ marginBottom: 12 }}>Messages</h3>
          {v.msgs.length ? <div className="tl">{v.msgs.map((m, i) => <div key={i} className="tl-i"><div>{m.text}</div><div className="small faint">{m.from === 'us' ? 'Clinic' : 'Patient'}, {when(m.at)}</div></div>)}</div> : <p className="small muted">{p.consent ? 'No messages yet.' : 'This patient did not agree to messages.'}</p>}</div>
      </div>
    </Drawer>
  )
}
