import { useState, type ReactNode } from 'react'
import { AlarmClock, CalendarX, Check, Globe, Hourglass, Inbox, MessageCircle, Phone, Search, Send, UserCheck, UserPlus, X } from 'lucide-react'
import { P_TAG_PRESETS, C_NOW, CLINIC, PART, VIA, dayName, dayStart, endOf, isLive, isUpcoming, misfits, nextDays, nextFree, offerFor, cChatQueue, clinicStats, chatLate, CHAT_VIA, samePhone, scheduled, validPhone, waitsSince, when, wishFromChat, type Part, type Patient, type Via, type Visit } from '../clinic'
import { ME, clock } from '../data'
import { can, canOpen, OWNER } from '../team'
import { useClinic } from '../clinicStore'
import { useQuick, useSort, useStore, Filters, Avatar, Badge, Drawer, Modal, Seg, Tag, TagEditor, tagText } from '../ui'
import { ConsentField, IfBookable, VisitBadge } from './ClinicCalendar'
import { t, tn } from '../i18n'
import { CLINIC_NAV } from '../nav'
import { ListWidget, WidgetScreen, useWidgets, type Line } from './Widgets'

const n = (k: number, one: string, many = one + 's') => `${k} ${tn(k, one, many)}`
const byStart = (a: Visit, b: Visit) => a.start - b.start

type Widget = 'kpi' | 'load' | 'queue' | 'c-calendar' | 'c-chats' | 'c-requests' | 'c-reminders' | 'c-patients' | 'c-analytics'
const GROUPS: { label: string; items: [Widget, string][] }[] = [{ label: 'Today', items: [['kpi', 'Figures of the day'], ['load', 'Doctors today'], ['queue', 'What to do now']] }, { label: 'Sections', items: CLINIC_NAV.slice(1).map(x => [x.id as Widget, x.label]) }]

export function ClinicToday() {
  const { cfg, visits, requests, waiting, chats, patient, doctor, service, setOpenVisit, setRequestsTab, setChatFocus, mark, remind } = useClinic()
  const { go } = useStore(), set = useWidgets<Widget>(ME === OWNER ? 'mirta-c-widgets' : 'mirta-c-widgets-' + ME.id, GROUPS.map(g => ({ ...g, items: g.items.filter(x => canOpen(x[0])) })), (['kpi', 'load', 'queue', 'c-calendar', 'c-chats'] as Widget[]).filter(x => canOpen(x)), ['kpi', 'load', 'c-calendar'])
  const today = visits.filter(v => dayStart(v.start) === dayStart(C_NOW) && v.status !== 'cancelled').sort(byStart)
  const fresh = requests.filter(r => r.status === 'new')
  const ended = visits.filter(v => isLive(v) && endOf(v) <= C_NOW)
  const soon = visits.filter(v => isUpcoming(v) && v.status === 'booked' && v.start - C_NOW < 48 * 3600e3)
  const canWrite = soon.filter(v => patient(v.patientId).consent && !v.msgs.some(m => m.at === C_NOW)), toCall = soon.filter(v => !patient(v.patientId).consent).sort(byStart)
  const past = visits.filter(v => v.status === 'came' || v.status === 'noshow'), missed = past.filter(v => v.status === 'noshow')
  const asking = chats.filter(c => waitsSince(c) !== null), toBook = asking.filter(c => wishFromChat(cfg, c)).length
  const bad = misfits(cfg, visits), lucky = waiting.filter(w => offerFor(cfg, visits, w))
  const queue = [
    can('booking') && bad.length > 0 && { icon: CalendarX, tone: 'red', text: t(bad.length === 1 ? 'Move {0} visit that no longer fits the schedule' : 'Move {0} visits that no longer fit the schedule', bad.length), sub: t('Doctor hours or services have changed'), btn: 'Open the visit', run: () => setOpenVisit(bad[0].id) },
    can('booking') && lucky.length > 0 && { icon: Hourglass, tone: 'teal', text: t(lucky.length === 1 ? 'Offer a free time to {0} waiting patient' : 'Offer a free time to {0} waiting patients', lucky.length), sub: lucky.slice(0, 3).map(w => patient(w.patientId).name).join(', '), btn: 'Open waiting list', run: () => { setRequestsTab('waiting'); go('c-requests') } },
    can('messages') && asking.length > 0 && { icon: MessageCircle, tone: 'violet', text: t(asking.length === 1 ? 'Reply to {0} patient in messages' : 'Reply to {0} patients in messages', asking.length), sub: toBook ? t(toBook === 1 ? '{0} of them wants to book a visit' : '{0} of them want to book a visit', toBook) : t('From Instagram and Telegram'), btn: 'Open messages', run: () => go('c-chats') },
    can('booking') && fresh.length > 0 && { icon: Inbox, tone: 'violet', text: t(fresh.length === 1 ? 'Book {0} new request' : 'Book {0} new requests', fresh.length), sub: t('Latest from {0}', fresh[0].name), btn: 'Open requests', run: () => go('c-requests') },
    ended.length > 0 && { icon: UserCheck, tone: 'green', text: t(ended.length === 1 ? 'Mark {0} finished visit' : 'Mark {0} finished visits', ended.length), sub: t('If someone did not come, open the visit and mark a no-show first'), btn: 'All came', run: () => mark(ended.map(v => v.id), 'came') },
    can('booking') && canWrite.length > 0 && { icon: AlarmClock, tone: 'amber', text: t(canWrite.length === 1 ? '{0} visit in the next 48 hours not confirmed' : '{0} visits in the next 48 hours not confirmed', canWrite.length), sub: t('Sends one more reminder to each patient'), btn: 'Remind all', run: () => remind(canWrite) },
    can('booking') && toCall.length > 0 && { icon: Phone, tone: 'blue', text: t(toCall.length === 1 ? 'Call {0} patient who did not agree to messages' : 'Call {0} patients who did not agree to messages', toCall.length), sub: toCall.slice(0, 3).map(v => patient(v.patientId).name).join(', '), btn: 'Open the first', run: () => setOpenVisit(toCall[0].id) },
  ].filter(Boolean) as { icon: typeof Inbox; tone: string; text: string; sub: string; btn: string; run: () => void }[]
  const ahead = today.filter(v => v.start > C_NOW), next = ahead[0]
  const kpis = [['Visits today', today.length, t('{0} still ahead', ahead.length)], ['Confirmed today', today.filter(v => v.status !== 'booked' && v.status !== 'noshow').length, `${t('of')} ${today.length}`], ['New requests', fresh.length, t('From the website')], ['No-show rate', Math.round(missed.length / (past.length || 1) * 100) + '%', t('{0} of {1} visits', missed.length, past.length)]] as const
  // patients who missed a visit and have no new time
  const lost = [...missed].sort((a, b) => b.start - a.start).filter((v, i, l) => l.findIndex(x => x.patientId === v.patientId) === i && !visits.some(x => x.patientId === v.patientId && isUpcoming(x)))
  const coming = visits.flatMap(v => scheduled(cfg, v, patient(v.patientId)).map(r => ({ v, ...r }))).sort((a, b) => a.at - b.at)
  const list = (id: Widget, sub: string, rows: Line[], open = () => go(id as 'c-chats')) => <ListWidget id={id} title={t(set.names[id] ?? '')} sub={sub} rows={rows} go={open} />
  const cards: Record<Widget, ReactNode> = {
        load: <section className="card hero">
          <div className="card-h between wrap"><div style={{ flex: '1 1 200px', minWidth: 0 }}><div className="small muted">{t('Today at the clinic, {0} now', clock(C_NOW))}</div>
            <div className="huge num" style={{ marginTop: 4 }}>{n(today.length, 'visit')}</div>
            <div className="small muted" style={{ marginTop: 2 }}>{next ? t('Next: {0}, {1}, {2}', clock(next.start), patient(next.patientId).name, doctor(next.doctorId).name) : t('No more visits today')}</div></div>
            <button className="btn sm" onClick={() => go('c-calendar')}>{t('Open calendar')}</button></div>
          <div className="card-b doc-load">
            {cfg.doctors.map(d => { const l = today.filter(v => v.doctorId === d.id), done = l.filter(v => v.start <= C_NOW).length; return (
              <div key={d.id} className="row"><Avatar name={d.name.replace(/^Dr\. /, '')} hue={d.hue} />
                <div className="grow" style={{ minWidth: 0 }}><div className="row between"><span className="ellipsis" style={{ fontWeight: 500 }}>{d.name}</span><span className="small muted num" style={{ flex: 'none' }}>{l.length ? t('{0} of {1} started', done, l.length) : t('No visits today')}</span></div>
                  <div className="bar" style={{ marginTop: 6 }}><i style={{ width: (l.length ? done / l.length * 100 : 0) + '%' }} /></div></div></div>) })}
          </div>
        </section>,

        kpi: <div className="kpi-cards">
          {kpis.map(([l, v, s], i) => { const to = (['c-calendar', 'c-calendar', 'c-requests', 'c-patients'] as const)[i]; return <button key={l} className="card kpi-card" disabled={!canOpen(to)} onClick={() => go(to)}><div className="small muted">{t(l)}</div><div className="big num" style={{ margin: '8px 0 2px' }}>{v}</div><span className="small faint">{s}</span></button> })}
        </div>,

        'c-calendar': <section className="card"><div className="card-h between"><h2>{t('Today’s visits')}</h2><span className="pill">{t('{0} ahead', ahead.length)}</span></div>
          <div style={{ marginTop: 8 }}>
            {today.map(v => <button key={v.id} className={'attn' + (v.start <= C_NOW ? ' gone' : '')} onClick={() => setOpenVisit(v.id)}><b className="num" style={{ width: 44, flex: 'none' }}>{clock(v.start)}</b><span className="grow" style={{ minWidth: 0 }}><span className="ellipsis" style={{ display: 'block', fontWeight: 550 }}>{patient(v.patientId).name}</span><span className="small muted ellipsis" style={{ display: 'block' }}>{t(service(v.serviceId).name)}, {doctor(v.doctorId).name}</span></span><VisitBadge s={v.status} /></button>)}
            {today.length === 0 && <div className="empty">{t('No visits today.')}</div>}
          </div></section>,

        queue: <section className="card queue" aria-label={t('What to do now')}>
          <div className="row between" style={{ padding: '14px 16px 10px' }}><div><h2>{t('What to do now')}</h2><p className="small muted">{t('Most urgent first.')}</p></div><span className="pill">{t('{0} left', queue.length)}</span></div>
          {queue.map(a => <div key={a.btn} className={'q-row t-' + a.tone}><span className="attn-ic"><a.icon size={16} /></span><span className="grow"><span style={{ display: 'block', fontWeight: 550 }}>{a.text}</span><span className="small muted" style={{ display: 'block' }}>{a.sub}</span>
            <button className="btn sm" style={{ marginTop: 8 }} onClick={a.run}>{t(a.btn)}</button></span></div>)}
          {queue.length === 0 && <div className="q-row muted">{t('Nothing is waiting for you.')}</div>}
        </section>,

        'c-chats': list('c-chats', t('Waiting for a reply: {0}', asking.length), cChatQueue(chats).map(c => ({ id: c.id, title: c.name, sub: c.msgs[c.msgs.length - 1].text, right: waitsSince(c) === null ? CHAT_VIA[c.via] : <Badge tone={chatLate(c) ? 'red' : 'amber'}>{CHAT_VIA[c.via]}</Badge>, open: () => { setChatFocus(c.id); go('c-chats') } }))),
        'c-requests': list('c-requests', t('New: {0}, waiting for a time: {1}', fresh.length, waiting.length), fresh.map(r => ({ id: r.id, title: r.name, sub: t(service(r.serviceId).name), right: dayName(r.day) })), () => { setRequestsTab('new'); go('c-requests') }),
        'c-reminders': list('c-reminders', t('Demo: nothing is really sent.'), coming.map(r => ({ id: r.v.id + r.hours, title: patient(r.v.patientId).name, sub: VIA[patient(r.v.patientId).via], right: when(r.at), open: () => setOpenVisit(r.v.id) }))),
        'c-patients': list('c-patients', t('Did not come and have no new time: {0}', lost.length), lost.map(v => ({ id: v.id, title: patient(v.patientId).name, sub: patient(v.patientId).phone, right: dayName(v.start), open: () => setOpenVisit(v.id) }))),
        'c-analytics': list('c-analytics', t('Requests that ended in a visit, 30 days'), clinicStats(cfg, chats, requests, visits, 30).rows.map(r => ({ id: r.m.id, title: r.m.name, sub: t('{0} of {1} requests', r.booked, r.asks), right: r.asks ? Math.round(r.booked / r.asks * 100) + '%' : '—' }))),
  }
  return <WidgetScreen w={set}>{w => cards[w]}</WidgetScreen>
}

export function ClinicRequests() {
  const { cfg, visits, waiting, patient, doctor, service, requests, setBooking, declineRequest, offer, stopWaiting, requestsTab: tab, setRequestsTab: setTab } = useClinic()
  const [form, setForm] = useState(false)
  const list = requests.filter(r => (r.status === 'new') === (tab === 'new'))
  return (
    <div className="pad grid">
      <div className="row between wrap"><Seg value={tab} onChange={setTab} options={[{ value: 'new', label: t('New requests') }, { value: 'waiting', label: `${t('Waiting list')} ${waiting.length}` }, { value: 'done', label: t('Handled') }]} /><button className="btn" onClick={() => setForm(true)}><Globe size={15} />{t('Open the website form')}</button></div>
      {tab === 'waiting' ? <section className="queue">{waiting.map(w => { const p = patient(w.patientId), o = offerFor(cfg, visits, w); return <div key={w.id} className={'q-row t-' + (o ? 'teal' : 'gray')}><span className="attn-ic"><Hourglass size={16} /></span>
        <span className="grow" style={{ minWidth: 200 }}><span style={{ display: 'block', fontWeight: 550 }}>{p.name} <span className="small muted">{p.phone}</span></span><span className="small muted" style={{ display: 'block' }}>{t(service(w.serviceId).name)}. {t('Waits for {0}, {1}', dayName(w.day), t(PART[w.part]))}. {o ? t('Free now: {0}, {1}', clock(o.start), doctor(o.doctorId).name) : t('Nothing free yet')}</span></span>
        <span className="row gap6">{o && <button className="btn sm primary" onClick={() => offer(w, o)}>{t('Offer')} {clock(o.start)}</button>}<button className="btn sm ghost" onClick={() => stopWaiting(w.id)}>{t('Remove')}</button></span></div> })}
        {waiting.length === 0 && <div className="empty">{t('Nobody is waiting. Add a patient from the booking form when a day is full.')}</div>}</section>
      : <section className="queue">{list.map(r => <div key={r.id} className="q-row">
        <span className="grow" style={{ minWidth: 200 }}><span style={{ display: 'block', fontWeight: 550 }}>{r.name} <span className="small muted">{r.phone}</span></span>
          <span className="small muted" style={{ display: 'block' }}>{t(service(r.serviceId).name)}. {t('Prefers {0}, {1}', dayName(r.day), t(PART[r.part]))}. {r.consent ? t('Reminders by {0}', VIA[r.via]) : t('No consent for messages')}. {t('Sent')} {when(r.at)}</span></span>
        {r.status === 'new' ? <span className="row gap6"><button className="btn sm primary" onClick={() => setBooking({ requestId: r.id })}>{t('Book')}</button><button className="btn sm ghost" onClick={() => declineRequest(r.id)}>{t('Decline')}</button></span>
          : <Badge tone={r.status === 'booked' ? 'green' : r.status === 'waiting' ? 'teal' : 'gray'}>{t(r.status === 'booked' ? 'Booked' : r.status === 'waiting' ? 'Waiting list' : 'Declined')}</Badge>}</div>)}
        {list.length === 0 && <div className="empty">{t(tab === 'new' ? 'No new requests. Send one from the website form.' : 'Handled requests will show up here.')}</div>}</section>}
      {form && <IfBookable onClose={() => setForm(false)}><SiteForm onClose={() => setForm(false)} /></IfBookable>}
    </div>
  )
}

function SiteForm({ onClose }: { onClose: () => void }) {
  const { cfg, addRequest } = useClinic()
  const days = nextDays(cfg), offered = cfg.services.filter(s => cfg.doctors.some(d => d.services.includes(s.id)))
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [serviceId, setService] = useState(offered[0].id)
  const [day, setDay] = useState(days[1] ?? days[0]), [part, setPart] = useState<Part>('any'), [consent, setConsent] = useState(false), [via, setVia] = useState<Via>('sms')
  const [tried, setTried] = useState(false), [sent, setSent] = useState(false)
  const badName = !name.trim(), badPhone = !validPhone(phone)
  return (
    <Modal onClose={onClose} title={t('{0}: request a visit', CLINIC)}>
      {sent ? <div className="empty"><Check size={28} style={{ color: 'var(--tone-green)' }} /><p style={{ margin: '10px 0 16px' }}>{t('Thank you, {0}. The clinic will confirm the exact time.', name.trim().split(' ')[0])}</p><button className="btn" onClick={onClose}>{t('Back to requests')}</button></div>
      : <form noValidate onSubmit={e => { e.preventDefault(); setTried(true); if (badName || badPhone) return; addRequest({ name: name.trim(), phone: phone.trim(), serviceId, day, part, consent, via }); setSent(true) }}>
        <div className="sec col gap16">
          <p className="small muted">{t('This is what a patient sees on the clinic’s website.')}</p>
          <label><span className="label">{t('Your name')}</span><span className="field"><input value={name} onChange={e => setName(e.target.value)} autoComplete="off" aria-invalid={tried && badName} /></span>{tried && badName && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('Enter your name')}</span>}</label>
          <label><span className="label">{t('Phone')}</span><span className="field"><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="off" aria-invalid={tried && badPhone} /></span>{tried && badPhone && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('Enter a phone number with at least 7 digits')}</span>}</label>
          <label><span className="label">{t('Service')}</span><select className="btn" style={{ width: '100%' }} value={serviceId} onChange={e => setService(e.target.value)}>{offered.map(s => <option key={s.id} value={s.id}>{t(s.name)}</option>)}</select></label>
          <div className="row" style={{ alignItems: 'flex-end' }}><label className="grow"><span className="label">{t('Preferred day')}</span><select className="btn" style={{ width: '100%' }} value={day} onChange={e => setDay(Number(e.target.value))}>{days.map(d => <option key={d} value={d}>{dayName(d)}</option>)}</select></label>
            <label className="grow"><span className="label">{t('Time of day')}</span><select className="btn" style={{ width: '100%' }} value={part} onChange={e => setPart(e.target.value as Part)}><option value="any">{t('Any time')}</option><option value="morning">{t('Morning')}</option><option value="afternoon">{t('Afternoon')}</option></select></label></div>
          <ConsentField {...{ consent, setConsent, via, setVia }} label={t('Send me visit reminders')} />
        </div>
        <div className="sec row" style={{ justifyContent: 'flex-end' }}><button className="btn primary">{t('Send request')}</button></div>
      </form>}
    </Modal>
  )
}

export function ClinicReminders() {
  const { cfg, visits, patient } = useClinic()
  const [tab, setTab] = useState<'sent' | 'next'>('sent')
  const [picked, setPicked] = useState<string | null>(null)
  // the picked visit stays on the phone after the patient answers, so cancelled ones are kept here too
  const sent = visits.filter(v => v.msgs.length > 0 && v.start > C_NOW).sort((a, b) => b.msgs[b.msgs.length - 1].at - a.msgs[a.msgs.length - 1].at || a.start - b.start)
  const next = visits.flatMap(v => scheduled(cfg, v, patient(v.patientId)).map(r => ({ v, ...r }))).sort((a, b) => a.at - b.at)
  const rows = tab === 'sent' ? sent.map(v => ({ v, key: v.id, note: `${t('Visit')} ${when(v.start)}` })) : next.slice(0, 40).map(r => ({ v: r.v, key: r.v.id + r.hours, note: t('Goes out {0}, {1} h before', when(r.at), r.hours) }))
  const silent = visits.filter(v => isUpcoming(v) && !patient(v.patientId).consent).length
  const open = visits.find(v => v.id === picked) ?? sent.find(v => v.status === 'booked') ?? sent[0]
  return (
    <div className="pad grid rem">
      <div className="grid" style={{ alignContent: 'start' }}>
        <div className="row between wrap"><Seg value={tab} onChange={setTab} options={[{ value: 'sent', label: `${t('Sent')} ${sent.length}` }, { value: 'next', label: `${t('Scheduled')} ${next.length}` }]} /><span className="small muted">{cfg.remindBefore.length ? t('{0} h before a visit', cfg.remindBefore.join(', ')) : t('No automatic reminders')}</span></div>
        <p className="small muted">{t('Demo: nothing is really sent.')} {silent > 0 && t(silent === 1 ? '{0} upcoming visit has no reminders because the patient did not agree.' : '{0} upcoming visits have no reminders because the patient did not agree.', silent)}</p>
        <section className="queue">{rows.map(({ v, key, note }) => { const p = patient(v.patientId); return <button key={key} className={'attn' + (open?.id === v.id ? ' sel' : '')} onClick={() => setPicked(v.id)}><Avatar name={p.name} hue={p.hue} /><span className="grow"><span className="ellipsis" style={{ display: 'block', fontWeight: 550 }}>{p.name}</span><span className="small muted" style={{ display: 'block' }}>{note}, {VIA[p.via]}</span></span><VisitBadge s={v.status} /></button> })}
          {tab === 'next' && next.length > 40 && <p className="small muted" style={{ padding: '10px 16px' }}>{t('and {0} more', next.length - 40)}</p>}</section>
      </div>
      {open && <PatientPhone key={open.id} v={open} />}
    </div>
  )
}

function PatientPhone({ v }: { v: Visit }) {
  const { cfg, patient, visits, confirm, move, cancel, remind } = useClinic()
  const [moving, setMoving] = useState(false)
  const p = patient(v.patientId), up = isUpcoming(v)
  const times = moving ? nextFree(cfg, visits, v) : []
  return (
    <aside className="phone" aria-label={t('{0}’s phone', p.name)}>
      <div className="small faint" style={{ textAlign: 'center' }}>{t('{0}’s phone', p.name)}, {VIA[p.via]}</div>
      <div className="phone-s">
        <b style={{ textAlign: 'center' }}>{CLINIC}</b>
        {v.msgs.map((m, i) => <div key={i} className={'msg' + (m.from === 'them' ? ' us' : '')} style={{ maxWidth: '88%' }}>{t(m.text)}<div className="msg-t">{clock(m.at)}</div></div>)}
        {v.msgs.length === 0 && <p className="small muted" style={{ textAlign: 'center' }}>{t('No messages yet. The first reminder is scheduled.')}</p>}
        {up && v.msgs.length > 0 && !moving && <div className="phone-b">
          {v.status === 'booked' && <button className="btn primary" onClick={() => confirm(v, 'patient')}>{t('Confirm')}</button>}
          <button className="btn" onClick={() => setMoving(true)}>{t('Move')}</button><button className="btn" onClick={() => cancel(v, 'patient')}>{t('Cancel')}</button></div>}
        {up && moving && <div className="phone-b"><span className="small muted">{t('Pick a new time')}</span>{times.map(x => <button key={x} className="btn" onClick={() => { move(v, x, 'patient'); setMoving(false) }}>{when(x)}</button>)}{times.length === 0 && <span className="small">{t('No free times in the next two weeks. Please call us.')}</span>}<button className="btn ghost" onClick={() => setMoving(false)}>{t('Back')}</button></div>}
      </div>
      {up && <button className="btn" onClick={() => remind([v])}><Send size={14} />{t('Send a reminder now')}</button>}
    </aside>
  )
}

function NewPatientForm({ onClose }: { onClose: () => void }) {
  const { addPatient } = useClinic()
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [consent, setConsent] = useState(false), [via, setVia] = useState<Via>('sms'), [err, setErr] = useState('')
  const save = () => { const e = !name.trim() ? t('Enter the name') : !validPhone(phone) ? t('This does not look like a phone number') : addPatient({ name: name.trim(), phone: phone.trim(), consent, via }); if (e) setErr(e); else onClose() }
  return <Modal onClose={onClose} title={t('New patient')}>
    <form noValidate onSubmit={e => { e.preventDefault(); save() }} data-testid="patient-form">
      <div className="sec col gap16">
        <label><span className="label">{t('Full name')}</span><span className="field"><input autoFocus value={name} onChange={e => setName(e.target.value)} autoComplete="off" /></span></label>
        <label><span className="label">{t('Phone')}</span><span className="field"><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="off" /></span></label>
        <ConsentField {...{ consent, setConsent, via, setVia }} label={t('Patient agreed to visit reminders')} />
        {err && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{err}</span>}
      </div>
      <div className="sec row gap6" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn ghost" onClick={onClose}>{t('Cancel')}</button><button className="btn primary">{t('Save the patient')}</button></div>
    </form>
  </Modal>
}

export function ClinicPatients() {
  const [adding, setAdding] = useState(false)
  useQuick('patient', () => setAdding(true))
  const { cfg, patients, visits, waiting, chats, doctor, service, setBooking, setOpenVisit, setChatFocus, patchPatient } = useClinic()
  const { go, toast } = useStore()
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const open = patients.find(p => p.id === openId) ?? null, setOpen = (p: Patient | null) => setOpenId(p?.id ?? null)
  const chat = chats.find(c => c.patientId === openId)
  const savePhone = (el: HTMLInputElement) => { if (!open) return
    const v = el.value.trim(), taken = patients.find(p => p.id !== open.id && samePhone(p.phone, v))
    if (v === open.phone) return
    if (!validPhone(v) || taken) { toast(taken ? t('This number belongs to {0}', taken.name) : t('This does not look like a phone number')); el.value = open.phone; return }
    patchPatient(open.id, { phone: v }); toast(t('Phone number saved')) }
  const info = (p: Patient) => { const l = visits.filter(v => v.patientId === p.id).sort(byStart); return { l, came: l.filter(v => v.status === 'came').length, missed: l.filter(v => v.status === 'noshow').length, next: l.find(isUpcoming) } }
  const [tag, setTag] = useState('')
  const allTags = [...new Set([...P_TAG_PRESETS.map(x => x.name), ...patients.flatMap(p => p.tags ?? [])])]
  const sort = useSort<Patient>({ name: p => p.name, came: p => info(p).came, missed: p => info(p).missed, next: p => info(p).next?.start ?? Infinity })
  const list = sort.sorted(patients.filter(p => (!tag || p.tags?.includes(tag)) && (p.name + p.phone).toLowerCase().includes(q.trim().toLowerCase())))
  const sel = open && info(open)
  const missed = (k: number) => k ? <Badge tone="red" dot={false}>{n(k, 'no-show')}</Badge> : null
  return (
    <div>
      <div className="toolbar"><label className="field grow" style={{ maxWidth: 360 }}><Search size={15} /><input type="search" name="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search patients')} title={t('Search by name or phone')} aria-label={t('Search by name or phone')} /></label>
        <Filters n={+!!tag}><select className="btn" value={tag} onChange={e => setTag(e.target.value)} aria-label={t('Tag')}><option value="">{t('Any tag')}</option>{allTags.map(x => <option key={x} value={x}>{tagText(x)}</option>)}</select></Filters>
        <span className="grow only-d" /><button className="btn m-icon" onClick={() => setAdding(true)} aria-label={t('New patient')}><UserPlus size={15} /><span>{t('New patient')}</span></button></div>
      {adding && <NewPatientForm onClose={() => setAdding(false)} />}
      <table className="table"><thead><tr>{sort.th('name', t('Patient'))}<th>{t('Phone')}</th><th>{t('Reminders')}</th>{sort.th('came', t('Came'))}{sort.th('missed', t('No-shows'))}{sort.th('next', t('Next visit'))}</tr></thead>
        <tbody>{list.map(p => { const i = info(p); return <tr key={p.id} onClick={() => setOpen(p)}><td><button className="row"><Avatar name={p.name} hue={p.hue} /><b style={{ fontWeight: 550 }}>{p.name}</b>{p.tags?.map(x => <Tag key={x} t={x} presets={P_TAG_PRESETS} />)}</button></td><td>{p.phone}</td><td>{p.consent ? VIA[p.via] : <span className="faint">{t('No consent')}</span>}</td><td>{i.came}</td><td>{missed(i.missed) ?? '0'}</td><td>{i.next ? when(i.next.start) : <span className="faint">{t('None')}</span>}</td></tr> })}</tbody></table>
      <div className="mlist">{list.map(p => { const i = info(p); return <button key={p.id} className="mrow" onClick={() => setOpen(p)}><Avatar name={p.name} hue={p.hue} size="lg" /><span className="grow"><b style={{ fontWeight: 550 }}>{p.name}</b><span className="small muted" style={{ display: 'block' }}>{i.next ? t('Next: {0}', when(i.next.start)) : t('No upcoming visits')}</span></span>{missed(i.missed)}</button> })}</div>
      {list.length === 0 && <div className="empty">{t('No patient matches “{0}”.', q)}</div>}
      {open && sel && <Drawer onClose={() => setOpen(null)}>
        <div className="sec row"><Avatar name={open.name} hue={open.hue} size="lg" /><div className="grow"><h2>{open.name}</h2><div className="small muted">{open.phone}</div></div>{chat && can('messages') && <button className="btn sm" onClick={() => { setOpen(null); setChatFocus(chat.id); go('c-chats') }}><MessageCircle size={14} />{t('Open chat')}</button>}<button className="btn ghost icon sm" onClick={() => setOpen(null)} aria-label={t('Close')}><X size={16} /></button></div>
        <div className="sec row wrap"><Badge tone="green" dot={false}>{n(sel.came, 'visit')}</Badge>{missed(sel.missed)}<Badge tone={open.consent ? 'violet' : 'gray'} dot={false}>{open.consent ? t('Reminders by {0}', VIA[open.via]) : t('No consent for messages')}</Badge><span className="grow" />{can('booking') && <button className="btn primary sm" onClick={() => { setOpen(null); setBooking({ patientId: open.id }) }}>{t('Book a visit')}</button>}</div>
        <div className="grow" style={{ overflowY: 'auto' }}>
          <div className="sec col" style={{ gap: 12 }} key={open.id}>
            {sel.next && <button className="card row" style={{ padding: '10px 12px', textAlign: 'left' }} onClick={() => { setOpen(null); setOpenVisit(sel.next!.id) }}><AlarmClock size={15} className="faint" /><span className="grow"><b style={{ fontWeight: 550 }}>{t('Next visit: {0}', when(sel.next.start))}</b><span className="small muted" style={{ display: 'block' }}>{t(service(sel.next.serviceId).name)}, {doctor(sel.next.doctorId).name}</span></span><VisitBadge s={sel.next.status} /></button>}
            {waiting.filter(w => w.patientId === open.id).map(w => <div key={w.id} className="row small"><Hourglass size={14} className="faint" /><span>{t('On the waiting list: {0}, {1}, {2}', t(cfg.services.find(s => s.id === w.serviceId)?.name ?? ''), dayName(w.day), t(PART[w.part]))}</span></div>)}
            <div className="kv" style={{ alignItems: 'center' }}>
              <span>{t('Phone')}</span><label className="field"><input defaultValue={open.phone} aria-label={t('Phone')} inputMode="tel" onBlur={e => savePhone(e.currentTarget)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} /></label>
              <span>{t('Reminders')}</span><select className="btn" aria-label={t('Reminders')} value={open.consent ? open.via : 'none'} onChange={e => { const v = e.target.value; patchPatient(open.id, v === 'none' ? { consent: false } : { consent: true, via: v as Via }); toast(v === 'none' ? t('No more messages to this patient') : t('Reminders go by {0}', VIA[v as Via])) }}>
                <option value="none">{t('No consent, call instead')}</option>{(Object.keys(VIA) as Via[]).map(v => <option key={v} value={v}>{t('Agreed, by {0}', VIA[v])}</option>)}</select>
            </div>
            <div><span className="label">{t('Tags')}</span><TagEditor tags={open.tags ?? []} presets={P_TAG_PRESETS} onChange={tags => patchPatient(open.id, { tags })} />
              <p className="small muted" style={{ marginTop: 6 }}>{t('The whole team sees tags in the list, so keep health details in the note.')}</p></div>
            <label><span className="label">{t('Note for the team')}</span><textarea className="field" defaultValue={open.note ?? ''} placeholder={t('For example: afraid of injections, book mornings only')} aria-label={t('Note for the team')} onBlur={e => { const v = e.target.value.trim(); if (v !== (open.note ?? '')) { patchPatient(open.id, { note: v || undefined }); toast(t('Note saved')) } }} />
              <span className="small faint">{t('Stays inside the CRM. It never goes into a message.')}</span></label>
          </div>
          {[...sel.l].reverse().map(v => <button key={v.id} className="attn" onClick={() => { setOpen(null); setOpenVisit(v.id) }}><span className="grow"><b style={{ fontWeight: 550 }}>{when(v.start)}</b><span className="small muted" style={{ display: 'block' }}>{t(service(v.serviceId).name)}, {doctor(v.doctorId).name}</span></span><VisitBadge s={v.status} /></button>)}{sel.l.length === 0 && <div className="empty">{t('No visits yet.')}</div>}</div>
      </Drawer>}
    </div>
  )
}
