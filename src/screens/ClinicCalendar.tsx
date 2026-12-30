import { useState, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, Plus, Sparkles, Hourglass, AlarmClock, X, Send } from 'lucide-react'
import { C_NOW, HOUR, PART, SLOT, VIA, VISIT, addDays, atHour, bookingError, dayName, dayStart, endOf, fitsPart, freeSlots, isLive, isOpenDay, isUpcoming, nextDays, scheduleError, validPhone, weekStart, when, worksOn, type Part, type Via, type Visit, type VisitStatus } from '../clinic'
import { ME, clock } from '../data'
import { can } from '../team'
import { useClinic } from '../clinicStore'
import { Avatar, Badge, Drawer, Modal, Seg, useIsMobile } from '../ui'
import { t } from '../i18n'

const ROW = 42   // px per half hour, matches .cal-cell
export const VisitBadge = ({ s }: { s: VisitStatus }) => <Badge tone={VISIT[s].tone}>{t(VISIT[s].label)}</Badge>

export default function ClinicCalendar() {
  const { cfg, visits, patient, doctor, service, setBooking, setOpenVisit } = useClinic()
  const mobile = useIsMobile()
  const [view, setView] = useState<'day' | 'week'>('day')
  const [day, setDay] = useState(dayStart(C_NOW))
  const [doc, setDoc] = useState(() => cfg.doctors.some(d => d.id === ME.id) ? ME.id : 'all')   // a doctor starts with their own visits
  const docs = cfg.doctors.filter(d => doc === 'all' || d.id === doc)
  const shown = visits.filter(v => v.status !== 'cancelled' && docs.some(d => d.id === v.doctorId))
  const on = (d: number) => shown.filter(v => dayStart(v.start) === d).sort((a, b) => a.start - b.start)
  const step = (n: number) => { let d = addDays(day, view === 'week' ? n * 7 : n); for (let i = 0; view === 'day' && i < 6 && !isOpenDay(cfg, d) && !on(d).length; i++) d = addDays(d, n); setDay(d) }
  const all = Array.from({ length: 7 }, (_, i) => addDays(weekStart(day), i)), open = all.filter(d => isOpenDay(cfg, d) || on(d).length)
  const week = open.length ? open : all
  // columns: whoever works this day or still has visits on it; rows: from the first start to the last end
  const cols = docs.filter(d => worksOn(d, day) || on(day).some(v => v.doctorId === d.id))
  const lo = Math.min(...cols.map(d => d.from), ...on(day).map(v => new Date(v.start).getHours()))
  const hi = Math.max(...cols.map(d => d.to), ...on(day).map(v => Math.ceil((endOf(v) - day) / HOUR)))
  const slots = cols.length ? Array.from({ length: (hi - lo) * 2 }, (_, i) => atHour(day, lo) + i * SLOT) : []
  const line = (v: Visit) => <button key={v.id} className={'cal-line t-' + VISIT[v.status].tone} onClick={() => setOpenVisit(v.id)}>
    <b>{clock(v.start)}</b><span className="grow"><span className="ellipsis" style={{ display: 'block' }}>{patient(v.patientId).name}</span><span className="small muted ellipsis" style={{ display: 'block' }}>{t(service(v.serviceId).name)}{view === 'day' ? `, ${doctor(v.doctorId).name}` : ''}</span></span>
    {view === 'day' && <VisitBadge s={v.status} />}</button>

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <div className="row gap4">
          <button className="btn icon" onClick={() => step(-1)} aria-label={t(view === 'day' ? 'Previous day' : 'Previous week')}><ChevronLeft size={16} /></button>
          <button className="btn" onClick={() => setDay(dayStart(C_NOW))}>{t('Today')}</button>
          <button className="btn icon" onClick={() => step(1)} aria-label={t(view === 'day' ? 'Next day' : 'Next week')}><ChevronRight size={16} /></button>
        </div>
        <h2 className="grow" style={{ minWidth: 120 }}>{view === 'day' ? dayName(day) : `${dayName(week[0])} – ${dayName(week[week.length - 1])}`}</h2>
        <select className="btn" value={doc} onChange={e => setDoc(e.target.value)} aria-label={t('Doctor')}><option value="all">{t('All doctors')}</option>{cfg.doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select>
        <Seg value={view} onChange={setView} options={[{ value: 'day', label: t('Day') }, { value: 'week', label: t('Week') }]} />
      </div>
      <div className="grow" style={{ overflow: 'auto', borderTop: '1px solid var(--line)' }}>
        {view === 'week' ? <div className="cal-week" style={mobile ? undefined : { gridTemplateColumns: `repeat(${week.length}, minmax(140px, 1fr))` }}>{week.map(d => <section key={d}>
          <button className={'cal-day' + (d === dayStart(C_NOW) ? ' on' : '')} onClick={() => { setDay(d); setView('day') }}>{dayName(d)}<span className="count">{on(d).length}</span></button>
          {on(d).map(line)}{on(d).length === 0 && <p className="small faint" style={{ padding: 10 }}>{t('No visits')}</p>}</section>)}</div>
        : mobile ? <div>{on(day).map(line)}{on(day).length === 0 && <div className="empty">{t('No visits on this day.')}</div>}</div>
        : cols.length === 0 ? <div className="empty">{t('Nobody works on this day.')}</div>
        : <div className="cal" style={{ gridTemplateColumns: `56px repeat(${cols.length}, minmax(170px, 1fr))` }}>
          <div className="cal-h" />{cols.map(d => <div key={d.id} className="cal-h row"><Avatar name={d.name.replace('Dr. ', '')} hue={d.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 600 }}>{d.name}</div><div className="small muted">{t(d.role)}</div></div></div>)}
          <div>{slots.map((t, i) => <div key={t} className="cal-cell cal-time">{i % 2 ? '' : clock(t)}</div>)}</div>
          {cols.map(d => <div key={d.id} className="cal-col">
            {slots.map(s => !can('booking') || bookingError(cfg, visits, { doctorId: d.id, start: s, mins: 30 })
              ? <div key={s} className={'cal-cell' + (scheduleError(cfg, { doctorId: d.id, start: s, mins: 30 }) ? ' off' : '')}>{d.breakAt !== null && worksOn(d, day) && s === atHour(day, d.breakAt) ? t('Break') : ''}</div>
              : <button key={s} className="cal-cell free" onClick={() => setBooking({ doctorId: d.id, start: s })} aria-label={t('Book {0}, {1}', d.name, when(s))}><Plus size={14} />{clock(s)}</button>)}
            {on(day).filter(v => v.doctorId === d.id).map(v => { const mins = v.mins; return (
              <button key={v.id} className={'cal-v t-' + VISIT[v.status].tone} title={`${t(VISIT[v.status].label)}, ${clock(v.start)}–${clock(endOf(v))}`} style={{ top: (v.start - slots[0]) / SLOT * ROW + 1, height: mins / 30 * ROW - 3 }} onClick={() => setOpenVisit(v.id)}>
                <span className="ellipsis"><b>{patient(v.patientId).name}</b>{mins === 30 && <span className="small muted"> {t(service(v.serviceId).name)}</span>}</span>
                {mins > 30 && <span className="small muted ellipsis">{clock(v.start)}–{clock(endOf(v))}, {t(service(v.serviceId).name)}</span>}
                <span className="small cal-s">{t(VISIT[v.status].label)}</span></button>) })}
            {dayStart(C_NOW) === day && C_NOW > slots[0] && C_NOW < slots[slots.length - 1] + SLOT && <i className="cal-now" style={{ top: (C_NOW - slots[0]) / SLOT * ROW }} />}
          </div>)}
        </div>}
      </div>
    </div>
  )
}

/** Shown instead of a form while Settings leave nothing to book. */
export function IfBookable({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  const { cfg } = useClinic()
  return nextDays(cfg).length && cfg.doctors.some(d => d.services.length) ? <>{children}</> : <Modal onClose={onClose} title={t('Nothing to book yet')}><div className="empty">{t('Set working days and services for at least one doctor in Settings.')}</div></Modal>
}
export function BookVisit() {
  const { setBooking } = useClinic()
  return <IfBookable onClose={() => setBooking(null)}><BookForm /></IfBookable>
}
function BookForm() {
  const { cfg, booking, setBooking, patients, visits, requests, patient, service, doctor, book, move, wait } = useClinic()
  const old = visits.find(v => v.id === booking?.visitId)
  const req = requests.find(r => r.id === booking?.requestId)
  const start0 = booking?.start ?? old?.start
  const days = nextDays(cfg)
  const doing = (id: string) => cfg.doctors.filter(d => d.services.includes(id))
  const offered = cfg.services.filter(s => doing(s.id).length)
  const [who, setWho] = useState(booking?.patientId ?? 'new')
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [consent, setConsent] = useState(false), [via, setVia] = useState<Via>('sms')
  const [serviceId, setService] = useState(() => old?.serviceId ?? (offered.find(s => s.id === req?.serviceId) ?? offered.find(s => !booking?.doctorId || doing(s.id).some(d => d.id === booking.doctorId)) ?? offered[0]).id)
  const [doctorId, setDoctor] = useState(() => { const want = booking?.doctorId ?? old?.doctorId, l = doing(serviceId); return (l.find(d => d.id === want) ?? l[0] ?? cfg.doctors[0]).id })
  const [day, setDay] = useState(() => { const d = start0 ? dayStart(start0) : req?.day ?? days[0]; return days.includes(d) ? d : days[0] })
  const [start, setStart] = useState<number | null>(booking?.start ?? null)
  const [err, setErr] = useState('')
  const [part, setPart] = useState<Part>(req?.part ?? 'any')
  // a visit booked before the services changed may have nobody left who does it
  const docs = doing(serviceId).length ? doing(serviceId) : cfg.doctors
  const mins = old?.mins ?? service(serviceId).mins
  const patientId = old?.patientId ?? (req || who === 'new' ? undefined : who)
  const free = freeSlots(cfg, visits, day, { doctorId, serviceId, patientId, mins, ignoreId: old?.id }).filter(t => t !== old?.start || doctorId !== old?.doctorId)
  const known = !!old || !!req || who !== 'new' || (name.trim() !== '' && validPhone(phone))
  const ready = start !== null && free.includes(start) && known
  const person = req ? { name: req.name, phone: req.phone, consent: req.consent, via: req.via } : who === 'new' ? { name: name.trim(), phone: phone.trim(), consent, via } : { id: who }
  const pickService = (id: string) => { setService(id); if (!doing(id).some(d => d.id === doctorId)) setDoctor(doing(id)[0].id) }
  const close = () => setBooking(null)
  const save = () => {
    if (start === null) return
    const e = old ? move(old, start, 'clinic', doctorId)
      : book(person, { doctorId, serviceId, start, requestId: req?.id })
    if (e) setErr(e); else close()
  }
  return (
    <Modal onClose={close} title={t(old ? 'Move visit' : req ? 'Book from a request' : 'New visit')}>
      <div className="sec col gap16">
        {old && <div><b>{patient(old.patientId).name}</b><div className="small muted">{t('Now: {0}, {1}', when(old.start), t(service(old.serviceId).name))}</div></div>}
        {req && <div className="hint"><Sparkles size={15} /><span><b style={{ fontWeight: 600 }}>{req.name}</b> {t('asked for {0}, {1}.', dayName(req.day), t(PART[req.part]))} {req.phone}</span></div>}
        {!old && !req && <label><span className="label">{t('Patient')}</span><select className="btn" style={{ width: '100%' }} value={who} onChange={e => setWho(e.target.value)}><option value="new">{t('New patient')}</option>{patients.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
        {!old && !req && who === 'new' && <div className="col" style={{ gap: 10 }}>
          <div className="row"><label className="field grow"><input value={name} onChange={e => setName(e.target.value)} placeholder={t('Full name')} aria-label={t('Full name')} /></label><label className="field grow"><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder={t('Phone')} aria-label={t('Phone')} /></label></div>
          <ConsentField {...{ consent, setConsent, via, setVia }} label={t('Patient agreed to visit reminders')} /></div>}
        <div className="row wrap" style={{ alignItems: 'flex-end' }}>
          {!old && <label className="grow" style={{ flexBasis: 170 }}><span className="label">{t('Service')}</span><select className="btn" style={{ width: '100%' }} value={serviceId} onChange={e => pickService(e.target.value)}>{offered.map(s => <option key={s.id} value={s.id}>{t(s.name)}, {s.mins} {t('min')}</option>)}</select></label>}
          <label className="grow" style={{ flexBasis: 140 }}><span className="label">{t('Doctor')}</span><select className="btn" style={{ width: '100%' }} value={doctorId} onChange={e => setDoctor(e.target.value)}>{docs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        </div>
        <label><span className="label">{t('Day')}</span><select className="btn" style={{ width: '100%' }} value={day} onChange={e => { setDay(Number(e.target.value)); setStart(null) }}>{days.map(d => <option key={d} value={d}>{dayName(d)}</option>)}</select></label>
        <div><span className="label">{req && req.part !== 'any' ? t('Free times, {0} is highlighted', t(PART[req.part])) : t('Free times')}</span>
          <div className="slots">{free.map(t => <button key={t} className={'btn sm' + (t === start ? ' primary' : req && req.part !== 'any' && fitsPart(t, req.part) ? ' fits' : '')} aria-pressed={t === start} onClick={() => { setStart(t); setErr('') }}>{clock(t)}</button>)}</div>
          {free.length === 0 && <p className="small muted">{worksOn(doctor(doctorId), day) ? t('No free time for this length.') : t('{0} does not work on this day.', doctor(doctorId).name)} {t('Try another day or doctor.')}</p>}
          {start !== null && !free.includes(start) && free.length > 0 && <p className="small" style={{ color: 'var(--tone-red)', marginTop: 8 }}>{t('{0} does not fit this visit. Pick another time.', clock(start))}</p>}
          {err && <p className="small" role="alert" style={{ color: 'var(--tone-red)', marginTop: 8 }}>{t(err)}</p>}</div>
        {!old && <div className="row wrap"><span className="small muted grow" style={{ minWidth: 150 }}>{t('Nothing suitable on {0}?', dayName(day))}</span>
          <select className="btn sm" style={{ paddingRight: 28 }} value={part} onChange={e => setPart(e.target.value as Part)} aria-label={t('Time of day to wait for')}>{(Object.keys(PART) as Part[]).map(p => <option key={p} value={p}>{t(PART[p])}</option>)}</select>
          <button className="btn sm" disabled={!known} onClick={() => { wait(person, { serviceId, day, part }, req?.id); close() }}><Hourglass size={13} />{t('Add to waiting list')}</button></div>}
      </div>
      <div className="sec row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={close}>{t('Close')}</button><button className="btn primary" disabled={!ready} onClick={save}>{t(old ? 'Move visit' : 'Book visit')}</button></div>
    </Modal>
  )
}

export function ConsentField({ consent, setConsent, via, setVia, label }: { consent: boolean; setConsent: (v: boolean) => void; via: Via; setVia: (v: Via) => void; label: string }) {
  return <div className="row wrap"><label className="row grow" style={{ minWidth: 200, cursor: 'pointer' }}><input type="checkbox" checked={consent} onChange={e => setConsent(e.target.checked)} />{label}</label>
    {consent && <Seg value={via} onChange={setVia} options={(Object.keys(VIA) as Via[]).map(v => ({ value: v, label: VIA[v] }))} />}</div>
}

export function VisitDrawer({ visit: v }: { visit: Visit }) {
  const { cfg, patient, doctor, service, setOpenVisit, setBooking, cancel, confirm, mark, remind } = useClinic()
  const p = patient(v.patientId), up = isUpcoming(v)
  const close = () => setOpenVisit(null)
  const misfit = up && scheduleError(cfg, v)
  return (
    <Drawer onClose={close}>
      <div className="sec row"><Avatar name={p.name} hue={p.hue} size="lg" /><div className="grow"><h2>{p.name}</h2>{can('patients') && <div className="small muted">{p.phone}</div>}</div><VisitBadge s={v.status} /><button className="btn ghost icon sm" onClick={close} aria-label={t('Close')}><X size={16} /></button></div>
      <div className="grow" style={{ overflowY: 'auto' }}>
        <div className="sec kv"><span>{t('When')}</span><span>{when(v.start)}–{clock(endOf(v))}</span><span>{t('Service')}</span><span>{t(service(v.serviceId).name)}, {v.mins} {t('min')}</span><span>{t('Doctor')}</span><span>{doctor(v.doctorId).name}</span><span>{t('Reminders')}</span><span>{p.consent ? VIA[p.via] : t('No consent, call instead')}</span></div>
        {misfit && <div className="sec"><div className="hint t-amber"><AlarmClock size={15} /><span>{t(misfit)} {t('Move the visit or change Settings.')}</span></div></div>}
        {up && can('booking') && <div className="sec row wrap">
          {v.status === 'booked' && <button className="btn primary" onClick={() => confirm(v, 'clinic')}>{t('Confirm')}</button>}
          <button className="btn" onClick={() => { close(); setBooking({ visitId: v.id }) }}>{t('Move')}</button>
          {p.consent && <button className="btn" onClick={() => remind([v])}><Send size={14} />{t('Remind now')}</button>}
          <button className="btn ghost" onClick={() => cancel(v, 'clinic')}>{t('Cancel visit')}</button></div>}
        {!up && v.status !== 'cancelled' && <div className="sec row wrap"><span className="muted">{t(isLive(v) ? 'Did the patient come?' : 'Change the mark:')}</span>
          {v.status !== 'came' && <button className={'btn' + (isLive(v) ? ' primary' : '')} onClick={() => mark([v.id], 'came')}>{t('Came')}</button>}{v.status !== 'noshow' && <button className="btn" onClick={() => mark([v.id], 'noshow')}>{t('No-show')}</button>}</div>}
        <div className="sec"><h3 style={{ marginBottom: 12 }}>{t('Messages')}</h3>
          {v.msgs.length ? <div className="tl">{v.msgs.map((m, i) => <div key={i} className="tl-i"><div>{m.text}</div><div className="small faint">{t(m.from === 'us' ? 'Clinic' : 'Patient')}, {when(m.at)}</div></div>)}</div> : <p className="small muted">{t(p.consent ? 'No messages yet.' : 'This patient did not agree to messages.')}</p>}</div>
      </div>
    </Drawer>
  )
}
