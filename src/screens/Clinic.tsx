import { useState } from 'react'
import { AlarmClock, CalendarX, Check, Globe, Hourglass, Inbox, MessageCircle, Phone, Search, Send, UserCheck, X } from 'lucide-react'
import { P_TAG_PRESETS, C_NOW, CLINIC, PART, VIA, dayName, dayStart, endOf, isLive, isUpcoming, misfits, nextDays, nextFree, offerFor, samePhone, scheduled, validPhone, waitsSince, when, wishFromChat, type Part, type Patient, type Via, type Visit } from '../clinic'
import { ME, clock } from '../data'
import { useClinic } from '../clinicStore'
import { useStore, Avatar, Badge, Drawer, Modal, Seg, Tag, TagEditor } from '../ui'
import { ConsentField, IfBookable, VisitBadge } from './ClinicCalendar'

const n = (k: number, one: string, many = one + 's') => `${k} ${k === 1 ? one : many}`
const byStart = (a: Visit, b: Visit) => a.start - b.start

export function ClinicToday() {
  const { cfg, visits, requests, waiting, chats, patient, doctor, service, setOpenVisit, setRequestsTab, mark, remind } = useClinic()
  const { go } = useStore()
  const today = visits.filter(v => dayStart(v.start) === dayStart(C_NOW) && v.status !== 'cancelled').sort(byStart)
  const fresh = requests.filter(r => r.status === 'new')
  const ended = visits.filter(v => isLive(v) && endOf(v) <= C_NOW)
  const soon = visits.filter(v => isUpcoming(v) && v.status === 'booked' && v.start - C_NOW < 48 * 3600e3)
  const canWrite = soon.filter(v => patient(v.patientId).consent && !v.msgs.some(m => m.at === C_NOW)), toCall = soon.filter(v => !patient(v.patientId).consent).sort(byStart)
  const past = visits.filter(v => v.status === 'came' || v.status === 'noshow'), missed = past.filter(v => v.status === 'noshow')
  const asking = chats.filter(c => waitsSince(c) !== null), toBook = asking.filter(c => wishFromChat(cfg, c)).length
  const bad = misfits(cfg, visits), lucky = waiting.filter(w => offerFor(cfg, visits, w))
  const queue = [
    bad.length > 0 && { icon: CalendarX, tone: 'red', text: `Move ${n(bad.length, 'visit')} that no longer ${bad.length === 1 ? 'fits' : 'fit'} the schedule`, sub: 'Doctor hours or services have changed', btn: 'Open the visit', run: () => setOpenVisit(bad[0].id) },
    lucky.length > 0 && { icon: Hourglass, tone: 'teal', text: `Offer a free time to ${n(lucky.length, 'waiting patient')}`, sub: lucky.slice(0, 3).map(w => patient(w.patientId).name).join(', '), btn: 'Open waiting list', run: () => { setRequestsTab('waiting'); go('c-requests') } },
    asking.length > 0 && { icon: MessageCircle, tone: 'violet', text: `Reply to ${n(asking.length, 'patient')} in messages`, sub: toBook ? `${toBook} of them ${toBook === 1 ? 'wants' : 'want'} to book a visit` : 'From Instagram and Telegram', btn: 'Open messages', run: () => go('c-chats') },
    fresh.length > 0 && { icon: Inbox, tone: 'violet', text: `Book ${n(fresh.length, 'new request')}`, sub: `Latest from ${fresh[0].name}`, btn: 'Open requests', run: () => go('c-requests') },
    ended.length > 0 && { icon: UserCheck, tone: 'green', text: `Mark ${n(ended.length, 'finished visit')}`, sub: 'If someone did not come, open the visit and mark a no-show first', btn: 'All came', run: () => mark(ended.map(v => v.id), 'came') },
    canWrite.length > 0 && { icon: AlarmClock, tone: 'amber', text: `${n(canWrite.length, 'visit')} in the next 48 hours not confirmed`, sub: 'Sends one more reminder to each patient', btn: 'Remind all', run: () => remind(canWrite) },
    toCall.length > 0 && { icon: Phone, tone: 'blue', text: `Call ${n(toCall.length, 'patient')} who did not agree to messages`, sub: toCall.slice(0, 3).map(v => patient(v.patientId).name).join(', '), btn: 'Open the first', run: () => setOpenVisit(toCall[0].id) },
  ].filter(Boolean) as { icon: typeof Inbox; tone: string; text: string; sub: string; btn: string; run: () => void }[]
  const ahead = today.filter(v => v.start > C_NOW), next = ahead[0]
  const kpis = [['Visits today', today.length, `${ahead.length} still ahead`], ['Confirmed today', today.filter(v => v.status !== 'booked' && v.status !== 'noshow').length, `of ${today.length}`], ['New requests', fresh.length, 'From the website'], ['No-show rate', Math.round(missed.length / (past.length || 1) * 100) + '%', `${missed.length} of ${past.length} visits`]] as const
  return (
    <div className="pad bento">
      <div className="bento-main">
        <section className="card hero">
          <div className="card-h between wrap"><div style={{ flex: '1 1 200px', minWidth: 0 }}><div className="small muted">Today at the clinic, {clock(C_NOW)} now</div>
            <div className="huge num" style={{ marginTop: 4 }}>{n(today.length, 'visit')}</div>
            <div className="small muted" style={{ marginTop: 2 }}>{next ? `Next: ${clock(next.start)}, ${patient(next.patientId).name}, ${doctor(next.doctorId).name}` : 'No more visits today'}</div></div>
            <button className="btn sm" onClick={() => go('c-calendar')}>Open calendar</button></div>
          <div className="card-b doc-load">
            {cfg.doctors.map(d => { const l = today.filter(v => v.doctorId === d.id), done = l.filter(v => v.start <= C_NOW).length; return (
              <div key={d.id} className="row"><Avatar name={d.name.replace(/^Dr\. /, '')} hue={d.hue} />
                <div className="grow" style={{ minWidth: 0 }}><div className="row between"><span className="ellipsis" style={{ fontWeight: 500 }}>{d.name}</span><span className="small muted num" style={{ flex: 'none' }}>{l.length ? `${done} of ${l.length} started` : 'No visits today'}</span></div>
                  <div className="bar" style={{ marginTop: 6 }}><i style={{ width: (l.length ? done / l.length * 100 : 0) + '%' }} /></div></div></div>) })}
          </div>
        </section>

        <div className="kpi-cards">
          {kpis.map(([l, v, s]) => <div key={l} className="card kpi-card"><div className="small muted">{l}</div><div className="big num" style={{ margin: '8px 0 2px' }}>{v}</div><span className="small faint">{s}</span></div>)}
        </div>

        <section className="card"><div className="card-h between"><h2>Today’s visits</h2><span className="pill">{ahead.length} ahead</span></div>
          <div style={{ marginTop: 8 }}>
            {today.map(v => <button key={v.id} className={'attn' + (v.start <= C_NOW ? ' gone' : '')} onClick={() => setOpenVisit(v.id)}><b className="num" style={{ width: 44, flex: 'none' }}>{clock(v.start)}</b><span className="grow" style={{ minWidth: 0 }}><span className="ellipsis" style={{ display: 'block', fontWeight: 550 }}>{patient(v.patientId).name}</span><span className="small muted ellipsis" style={{ display: 'block' }}>{service(v.serviceId).name}, {doctor(v.doctorId).name}</span></span><VisitBadge s={v.status} /></button>)}
            {today.length === 0 && <div className="empty">No visits today.</div>}
          </div></section>
      </div>

      <div className="bento-rail">
        <section className="card queue" aria-label="What to do now">
          <div className="row between" style={{ padding: '14px 16px 10px' }}><div><h2>What to do now</h2><p className="small muted">Most urgent first.</p></div><span className="pill">{queue.length} left</span></div>
          {queue.map(a => <div key={a.btn} className={'q-row t-' + a.tone}><span className="attn-ic"><a.icon size={16} /></span><span className="grow"><span style={{ display: 'block', fontWeight: 550 }}>{a.text}</span><span className="small muted" style={{ display: 'block' }}>{a.sub}</span>
            <button className="btn sm" style={{ marginTop: 8 }} onClick={a.run}>{a.btn}</button></span></div>)}
          {queue.length === 0 && <div className="q-row muted">Nothing is waiting for you.</div>}
        </section>
      </div>
    </div>
  )
}

export function ClinicRequests() {
  const { cfg, visits, waiting, patient, doctor, service, requests, setBooking, declineRequest, offer, stopWaiting, requestsTab: tab, setRequestsTab: setTab } = useClinic()
  const [form, setForm] = useState(false)
  const list = requests.filter(r => (r.status === 'new') === (tab === 'new'))
  return (
    <div className="pad grid">
      <div className="row between wrap"><Seg value={tab} onChange={setTab} options={[{ value: 'new', label: 'New' }, { value: 'waiting', label: `Waiting list ${waiting.length}` }, { value: 'done', label: 'Handled' }]} /><button className="btn" onClick={() => setForm(true)}><Globe size={15} />Open the website form</button></div>
      {tab === 'waiting' ? <section className="queue">{waiting.map(w => { const p = patient(w.patientId), o = offerFor(cfg, visits, w); return <div key={w.id} className={'q-row t-' + (o ? 'teal' : 'gray')}><span className="attn-ic"><Hourglass size={16} /></span>
        <span className="grow" style={{ minWidth: 200 }}><span style={{ display: 'block', fontWeight: 550 }}>{p.name} <span className="small muted">{p.phone}</span></span><span className="small muted" style={{ display: 'block' }}>{service(w.serviceId).name}. Waits for {dayName(w.day)}, {PART[w.part]}. {o ? `Free now: ${clock(o.start)}, ${doctor(o.doctorId).name}` : 'Nothing free yet'}</span></span>
        <span className="row gap6">{o && <button className="btn sm primary" onClick={() => offer(w, o)}>Offer {clock(o.start)}</button>}<button className="btn sm ghost" onClick={() => stopWaiting(w.id)}>Remove</button></span></div> })}
        {waiting.length === 0 && <div className="empty">Nobody is waiting. Add a patient from the booking form when a day is full.</div>}</section>
      : <section className="queue">{list.map(r => <div key={r.id} className="q-row">
        <span className="grow" style={{ minWidth: 200 }}><span style={{ display: 'block', fontWeight: 550 }}>{r.name} <span className="small muted">{r.phone}</span></span>
          <span className="small muted" style={{ display: 'block' }}>{service(r.serviceId).name}. Prefers {dayName(r.day)}, {PART[r.part]}. {r.consent ? `Reminders by ${VIA[r.via]}` : 'No consent for messages'}. Sent {when(r.at)}</span></span>
        {r.status === 'new' ? <span className="row gap6"><button className="btn sm primary" onClick={() => setBooking({ requestId: r.id })}>Book</button><button className="btn sm ghost" onClick={() => declineRequest(r.id)}>Decline</button></span>
          : <Badge tone={r.status === 'booked' ? 'green' : r.status === 'waiting' ? 'teal' : 'gray'}>{r.status === 'booked' ? 'Booked' : r.status === 'waiting' ? 'Waiting list' : 'Declined'}</Badge>}</div>)}
        {list.length === 0 && <div className="empty">{tab === 'new' ? 'No new requests. Send one from the website form.' : 'Handled requests will show up here.'}</div>}</section>}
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
    <Modal onClose={onClose} title={`${CLINIC}: request a visit`}>
      {sent ? <div className="empty"><Check size={28} style={{ color: 'var(--tone-green)' }} /><p style={{ margin: '10px 0 16px' }}>Thank you, {name.trim().split(' ')[0]}. The clinic will confirm the exact time.</p><button className="btn" onClick={onClose}>Back to requests</button></div>
      : <form noValidate onSubmit={e => { e.preventDefault(); setTried(true); if (badName || badPhone) return; addRequest({ name: name.trim(), phone: phone.trim(), serviceId, day, part, consent, via }); setSent(true) }}>
        <div className="sec col gap16">
          <p className="small muted">This is what a patient sees on the clinic’s website.</p>
          <label><span className="label">Your name</span><span className="field"><input value={name} onChange={e => setName(e.target.value)} autoComplete="off" aria-invalid={tried && badName} /></span>{tried && badName && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>Enter your name</span>}</label>
          <label><span className="label">Phone</span><span className="field"><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="off" aria-invalid={tried && badPhone} /></span>{tried && badPhone && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>Enter a phone number with at least 7 digits</span>}</label>
          <label><span className="label">Service</span><select className="btn" style={{ width: '100%' }} value={serviceId} onChange={e => setService(e.target.value)}>{offered.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <div className="row" style={{ alignItems: 'flex-end' }}><label className="grow"><span className="label">Preferred day</span><select className="btn" style={{ width: '100%' }} value={day} onChange={e => setDay(Number(e.target.value))}>{days.map(d => <option key={d} value={d}>{dayName(d)}</option>)}</select></label>
            <label className="grow"><span className="label">Time of day</span><select className="btn" style={{ width: '100%' }} value={part} onChange={e => setPart(e.target.value as Part)}><option value="any">Any time</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option></select></label></div>
          <ConsentField {...{ consent, setConsent, via, setVia }} label="Send me visit reminders" />
        </div>
        <div className="sec row" style={{ justifyContent: 'flex-end' }}><button className="btn primary">Send request</button></div>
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
  const rows = tab === 'sent' ? sent.map(v => ({ v, key: v.id, note: `Visit ${when(v.start)}` })) : next.slice(0, 40).map(r => ({ v: r.v, key: r.v.id + r.hours, note: `Goes out ${when(r.at)}, ${r.hours} h before` }))
  const silent = visits.filter(v => isUpcoming(v) && !patient(v.patientId).consent).length
  const open = visits.find(v => v.id === picked) ?? sent.find(v => v.status === 'booked') ?? sent[0]
  return (
    <div className="pad grid rem">
      <div className="grid" style={{ alignContent: 'start' }}>
        <div className="row between wrap"><Seg value={tab} onChange={setTab} options={[{ value: 'sent', label: `Sent ${sent.length}` }, { value: 'next', label: `Scheduled ${next.length}` }]} /><span className="small muted">{cfg.remindBefore.length ? `${cfg.remindBefore.join(', ')} h before a visit` : 'No automatic reminders'}</span></div>
        <p className="small muted">Demo: nothing is really sent. {silent > 0 && `${n(silent, 'upcoming visit has', 'upcoming visits have')} no reminders because the patient did not agree.`}</p>
        <section className="queue">{rows.map(({ v, key, note }) => { const p = patient(v.patientId); return <button key={key} className={'attn' + (open?.id === v.id ? ' sel' : '')} onClick={() => setPicked(v.id)}><Avatar name={p.name} hue={p.hue} /><span className="grow"><span className="ellipsis" style={{ display: 'block', fontWeight: 550 }}>{p.name}</span><span className="small muted" style={{ display: 'block' }}>{note}, {VIA[p.via]}</span></span><VisitBadge s={v.status} /></button> })}
          {tab === 'next' && next.length > 40 && <p className="small muted" style={{ padding: '10px 16px' }}>and {next.length - 40} more</p>}</section>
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
    <aside className="phone" aria-label={`${p.name}’s phone`}>
      <div className="small faint" style={{ textAlign: 'center' }}>{p.name}’s phone, {VIA[p.via]}</div>
      <div className="phone-s">
        <b style={{ textAlign: 'center' }}>{CLINIC}</b>
        {v.msgs.map((m, i) => <div key={i} className={'msg' + (m.from === 'them' ? ' us' : '')} style={{ maxWidth: '88%' }}>{m.text}<div className="msg-t">{clock(m.at)}</div></div>)}
        {v.msgs.length === 0 && <p className="small muted" style={{ textAlign: 'center' }}>No messages yet. The first reminder is scheduled.</p>}
        {up && v.msgs.length > 0 && !moving && <div className="phone-b">
          {v.status === 'booked' && <button className="btn primary" onClick={() => confirm(v, 'patient')}>Confirm</button>}
          <button className="btn" onClick={() => setMoving(true)}>Move</button><button className="btn" onClick={() => cancel(v, 'patient')}>Cancel</button></div>}
        {up && moving && <div className="phone-b"><span className="small muted">Pick a new time</span>{times.map(t => <button key={t} className="btn" onClick={() => { move(v, t, 'patient'); setMoving(false) }}>{when(t)}</button>)}{times.length === 0 && <span className="small">No free times in the next two weeks. Please call us.</span>}<button className="btn ghost" onClick={() => setMoving(false)}>Back</button></div>}
      </div>
      {up && <button className="btn" onClick={() => remind([v])}><Send size={14} />Send a reminder now</button>}
    </aside>
  )
}

export function ClinicPatients() {
  const { cfg, patients, visits, waiting, chats, doctor, service, setBooking, setOpenVisit, setChatFocus, patchPatient } = useClinic()
  const { go, toast } = useStore()
  const [q, setQ] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const open = patients.find(p => p.id === openId) ?? null, setOpen = (p: Patient | null) => setOpenId(p?.id ?? null)
  const chat = chats.find(c => c.patientId === openId)
  const savePhone = (el: HTMLInputElement) => { if (!open) return
    const v = el.value.trim(), taken = patients.find(p => p.id !== open.id && samePhone(p.phone, v))
    if (v === open.phone) return
    if (!validPhone(v) || taken) { toast(taken ? `This number belongs to ${taken.name}` : 'This does not look like a phone number'); el.value = open.phone; return }
    patchPatient(open.id, { phone: v }); toast('Phone number saved') }
  const info = (p: Patient) => { const l = visits.filter(v => v.patientId === p.id).sort(byStart); return { l, came: l.filter(v => v.status === 'came').length, missed: l.filter(v => v.status === 'noshow').length, next: l.find(isUpcoming) } }
  const [tag, setTag] = useState('')
  const allTags = [...new Set([...P_TAG_PRESETS.map(t => t.name), ...patients.flatMap(p => p.tags ?? [])])]
  const list = patients.filter(p => (!tag || p.tags?.includes(tag)) && (p.name + p.phone).toLowerCase().includes(q.trim().toLowerCase()))
  const sel = open && info(open)
  const missed = (k: number) => k ? <Badge tone="red" dot={false}>{n(k, 'no-show')}</Badge> : null
  return (
    <div>
      <div className="toolbar"><label className="field grow" style={{ maxWidth: 360 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name or phone" aria-label="Search patients" /></label>
        <select className="btn" value={tag} onChange={e => setTag(e.target.value)} aria-label="Tag"><option value="">Any tag</option>{allTags.map(t => <option key={t}>{t}</option>)}</select></div>
      <table className="table"><thead><tr><th>Patient</th><th>Phone</th><th>Reminders</th><th>Came</th><th>No-shows</th><th>Next visit</th></tr></thead>
        <tbody>{list.map(p => { const i = info(p); return <tr key={p.id} onClick={() => setOpen(p)}><td><button className="row"><Avatar name={p.name} hue={p.hue} /><b style={{ fontWeight: 550 }}>{p.name}</b>{p.tags?.map(t => <Tag key={t} t={t} presets={P_TAG_PRESETS} />)}</button></td><td>{p.phone}</td><td>{p.consent ? VIA[p.via] : <span className="faint">No consent</span>}</td><td>{i.came}</td><td>{missed(i.missed) ?? '0'}</td><td>{i.next ? when(i.next.start) : <span className="faint">None</span>}</td></tr> })}</tbody></table>
      <div className="mlist">{list.map(p => { const i = info(p); return <button key={p.id} className="mrow" onClick={() => setOpen(p)}><Avatar name={p.name} hue={p.hue} size="lg" /><span className="grow"><b style={{ fontWeight: 550 }}>{p.name}</b><span className="small muted" style={{ display: 'block' }}>{i.next ? `Next: ${when(i.next.start)}` : 'No upcoming visits'}</span></span>{missed(i.missed)}</button> })}</div>
      {list.length === 0 && <div className="empty">No patient matches “{q}”.</div>}
      {open && sel && <Drawer onClose={() => setOpen(null)}>
        <div className="sec row"><Avatar name={open.name} hue={open.hue} size="lg" /><div className="grow"><h2>{open.name}</h2><div className="small muted">{open.phone}</div></div>{chat && <button className="btn sm" onClick={() => { setOpen(null); setChatFocus(chat.id); go('c-chats') }}><MessageCircle size={14} />Open chat</button>}<button className="btn ghost icon sm" onClick={() => setOpen(null)} aria-label="Close"><X size={16} /></button></div>
        <div className="sec row wrap"><Badge tone="green" dot={false}>{n(sel.came, 'visit')}</Badge>{missed(sel.missed)}<Badge tone={open.consent ? 'violet' : 'gray'} dot={false}>{open.consent ? `Reminders by ${VIA[open.via]}` : 'No consent for messages'}</Badge><span className="grow" /><button className="btn primary sm" onClick={() => { setOpen(null); setBooking({ patientId: open.id }) }}>Book a visit</button></div>
        <div className="grow" style={{ overflowY: 'auto' }}>
          <div className="sec col" style={{ gap: 12 }} key={open.id}>
            {sel.next && <button className="card row" style={{ padding: '10px 12px', textAlign: 'left' }} onClick={() => { setOpen(null); setOpenVisit(sel.next!.id) }}><AlarmClock size={15} className="faint" /><span className="grow"><b style={{ fontWeight: 550 }}>Next visit: {when(sel.next.start)}</b><span className="small muted" style={{ display: 'block' }}>{service(sel.next.serviceId).name}, {doctor(sel.next.doctorId).name}</span></span><VisitBadge s={sel.next.status} /></button>}
            {waiting.filter(w => w.patientId === open.id).map(w => <div key={w.id} className="row small"><Hourglass size={14} className="faint" /><span>On the waiting list: {cfg.services.find(s => s.id === w.serviceId)?.name}, {dayName(w.day)}, {PART[w.part]}</span></div>)}
            <div className="kv" style={{ alignItems: 'center' }}>
              <span>Phone</span><label className="field"><input defaultValue={open.phone} aria-label="Phone" inputMode="tel" onBlur={e => savePhone(e.currentTarget)} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} /></label>
              <span>Reminders</span><select className="btn" aria-label="Reminders" value={open.consent ? open.via : 'none'} onChange={e => { const v = e.target.value; patchPatient(open.id, v === 'none' ? { consent: false } : { consent: true, via: v as Via }); toast(v === 'none' ? 'No more messages to this patient' : `Reminders go by ${VIA[v as Via]}`) }}>
                <option value="none">No consent, call instead</option>{(Object.keys(VIA) as Via[]).map(v => <option key={v} value={v}>Agreed, by {VIA[v]}</option>)}</select>
            </div>
            <div><span className="label">Tags</span><TagEditor tags={open.tags ?? []} presets={P_TAG_PRESETS} onChange={tags => patchPatient(open.id, { tags })} />
              <p className="small muted" style={{ marginTop: 6 }}>The whole team sees tags in the list, so keep health details in the note.</p></div>
            <label><span className="label">Note for the team</span><textarea className="field" defaultValue={open.note ?? ''} placeholder="For example: afraid of injections, book mornings only" aria-label="Note for the team" onBlur={e => { const v = e.target.value.trim(); if (v !== (open.note ?? '')) { patchPatient(open.id, { note: v || undefined }); toast('Note saved') } }} />
              <span className="small faint">Stays inside the CRM. It never goes into a message.</span></label>
          </div>
          {[...sel.l].reverse().map(v => <button key={v.id} className="attn" onClick={() => { setOpen(null); setOpenVisit(v.id) }}><span className="grow"><b style={{ fontWeight: 550 }}>{when(v.start)}</b><span className="small muted" style={{ display: 'block' }}>{service(v.serviceId).name}, {doctor(v.doctorId).name}</span></span><VisitBadge s={v.status} /></button>)}{sel.l.length === 0 && <div className="empty">No visits yet.</div>}</div>
      </Drawer>}
    </div>
  )
}
