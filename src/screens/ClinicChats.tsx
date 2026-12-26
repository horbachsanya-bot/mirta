import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, CalendarPlus, Hourglass, Search, Send, Sparkles, UserPlus, Zap } from 'lucide-react'
import { C_TEMPLATES, C_TEMPLATE_GROUPS, P_TAG_PRESETS, fillCTemplate, C_NOW, CHAT_VIA, PART, VIA, bookedText, cChatQueue, chatLate, dayName, isUpcoming, validPhone, waitText, waitsSince, when, wishFromChat, wishSlots, type Via } from '../clinic'
import { clock, span } from '../data'
import { useClinic } from '../clinicStore'
import { useStore, Avatar, Badge, Channel, Tag, TemplatePanel } from '../ui'
import { ConsentField } from './ClinicCalendar'

/** Messages from Instagram and Telegram. A request to book turns into free times right under the conversation. */
export default function ClinicChats() {
  const { cfg, chats, chatFocus, setChatFocus, visits, waiting, patients, doctor, service, book, wait, sayInChat, readChat, linkChat, setBooking, setOpenVisit } = useClinic()
  const { toast } = useStore()
  const [id, setId] = useState<string | null>(() => chatFocus ?? (window.matchMedia('(max-width: 860px)').matches ? null : cChatQueue(chats)[0]?.id ?? null))
  const [q, setQ] = useState('')
  const [text, setText] = useState(''); const [showTpl, setShowTpl] = useState(false)
  const [phone, setPhone] = useState(''); const [consent, setConsent] = useState(false); const [via, setVia] = useState<Via>('sms')
  const end = useRef<HTMLDivElement>(null)
  const chat = chats.find(c => c.id === id)
  useEffect(() => { setChatFocus(null) }, [])
  useEffect(() => { if (id) readChat(id); setText(''); setPhone(''); setConsent(false); setVia(chat?.via === 'telegram' || chat?.via === 'viber' ? chat.via : 'sms') }, [id])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [id, chat?.msgs.length])
  const list = cChatQueue(chats).filter(c => !q || c.name.toLowerCase().includes(q.toLowerCase()))
  const p = patients.find(x => x.id === chat?.patientId)
  const wish = chat ? wishFromChat(cfg, chat) : null, found = wish ? wishSlots(cfg, visits, wish, p?.id) : null
  const wishLine = wish && service(wish.serviceId).name + (wish.day !== undefined ? `, ${dayName(wish.day)}` : '') + (wish.part !== 'any' ? `, ${PART[wish.part]}` : '')
  const mine = p ? visits.filter(v => v.patientId === p.id) : [], next = mine.filter(isUpcoming).sort((a, b) => a.start - b.start)[0]
  const queued = !!p && !!wish && waiting.some(w => w.patientId === p.id && w.serviceId === wish.serviceId)
  const send = () => { if (!chat || !text.trim()) return; sayInChat(chat.id, text.trim()); setText('') }
  const take = (s: { doctorId: string; start: number }) => { if (!chat || !p || !wish) return
    const err = book({ id: p.id }, { ...s, serviceId: wish.serviceId })
    if (err) toast(err); else sayInChat(chat.id, bookedText(s.start)) }

  return (
    <div className={'chats' + (chat ? ' has-open' : '')}>
      <div className="c-list">
        <div className="toolbar"><label className="field grow"><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name" aria-label="Search messages" /></label></div>
        <div className="grow" style={{ overflowY: 'auto', borderTop: '1px solid var(--line)' }}>
          {list.map(c => { const last = c.msgs[c.msgs.length - 1], since = waitsSince(c); return (
            <button key={c.id} className={'chat-row' + (c.id === id ? ' on' : '')} onClick={() => setId(c.id)}>
              <Avatar name={c.name} hue={patients.find(x => x.id === c.patientId)?.hue ?? 210} size="lg" />
              <span className="grow"><span className="row between"><b style={{ fontWeight: c.unread ? 650 : 500 }} className="ellipsis">{c.name}</b><span className={'small ' + (chatLate(c) ? 'late' : 'faint')} style={{ flex: 'none' }}>{since !== null ? `Waits ${span(C_NOW - since)}` : clock(last.at)}</span></span>
                <span className="row between"><span className={'small ellipsis ' + (c.unread ? '' : 'muted')}>{last.from === 'us' ? 'You: ' : ''}{last.text}</span>{c.unread > 0 && <span className="count hot">{c.unread}</span>}</span>
                <span className="row gap6 small muted" style={{ marginTop: 3 }}><Channel id={c.via} label={false} size="xs" /><span className="grow">{CHAT_VIA[c.via]}</span>{!c.patientId && <span className="tag">New person</span>}{wishFromChat(cfg, c) && <span className="tag">Wants to book</span>}</span></span>
            </button>) })}
          {list.length === 0 && <div className="empty">No messages match “{q}”.</div>}
        </div>
      </div>

      <div className="c-thread">
        {chat ? <>
          <div className="row" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
            <button className="btn ghost icon only-m" onClick={() => setId(null)} aria-label="Back to messages"><ArrowLeft size={18} /></button>
            <Avatar name={chat.name} hue={p?.hue ?? 210} /><div className="grow"><div style={{ fontWeight: 600 }}>{chat.name}</div><div className="small muted">via {CHAT_VIA[chat.via]}{p ? `, ${p.phone}` : ', not a patient yet'}</div></div>
            {p && <button className="btn" onClick={() => setBooking({ patientId: p.id })}><CalendarPlus size={15} /><span className="only-d">Book a visit</span></button>}
          </div>
          <div className="thread">
            {chat.msgs.map((m, i) => <div key={i} className={'msg' + (m.from === 'us' ? ' us' : '')}>{m.text}<div className="msg-t">{m.at === C_NOW ? 'now' : clock(m.at)}</div></div>)}
            <div ref={end} />
          </div>
          <div className="composer">
            {!p && <div className="hint" data-testid="new-person">
              <UserPlus size={16} />
              <span className="grow">{wishLine && <><b style={{ fontWeight: 600 }}>Looks like a booking request:</b> {wishLine}. </>}{chat.name} is not a patient yet. Save a phone number to book a visit.</span>
              <div className="col" style={{ gap: 8, flexBasis: '100%' }}>
                <div className="row wrap"><label className="field grow" style={{ minWidth: 150 }}><input value={phone} onChange={e => setPhone(e.target.value)} placeholder="Phone number" aria-label="Phone number" inputMode="tel" /></label>
                  <button className="btn primary" disabled={!validPhone(phone)} onClick={() => linkChat(chat.id, { name: chat.name, phone: phone.trim(), consent, via })}>Save patient</button></div>
                <ConsentField consent={consent} setConsent={setConsent} via={via} setVia={setVia} label="Agreed to visit reminders" />
              </div>
            </div>}
            {p && wish && found && <div className="hint" data-testid="booking-wish">
              {found.slots.length ? <Sparkles size={16} /> : <Hourglass size={16} />}
              <span className="grow"><b style={{ fontWeight: 600 }}>Looks like a booking request:</b> {wishLine}.
                <span className="muted"> {found.slots.length ? (wish.day === undefined ? `The nearest free day is ${dayName(found.day)}. ` : '') + 'Pick a time to book it and confirm in the chat.' : wish.day === undefined ? 'Nothing is free in the next two weeks.' : queued ? `Nothing is free on ${dayName(found.day)}. Already on the waiting list.` : `Nothing is free on ${dayName(found.day)}.`}</span></span>
              <div className="row wrap gap6" style={{ flexBasis: '100%' }}>
                {found.slots.map(s => <button key={s.doctorId + s.start} className="btn primary sm" onClick={() => take(s)}>{clock(s.start)}, {doctor(s.doctorId).name}</button>)}
                {!found.slots.length && wish.day !== undefined && !queued && <button className="btn primary sm" onClick={() => { wait({ id: p.id }, { serviceId: wish.serviceId, day: found.day, part: wish.part }); sayInChat(chat.id, waitText(found.day)) }}>Add to waiting list</button>}
                <button className="btn sm" onClick={() => setBooking({ patientId: p.id })}>Other time</button>
              </div>
            </div>}
            {showTpl && <TemplatePanel items={C_TEMPLATES} groups={C_TEMPLATE_GROUPS} fill={t => fillCTemplate(t, chat.name, next?.start)} onPick={t => { setText(t); setShowTpl(false) }} />}
            <form className="row" onSubmit={e => { e.preventDefault(); send() }}>
              <button type="button" className="btn" aria-expanded={showTpl} onClick={() => setShowTpl(v => !v)}><Zap size={14} /><span className="only-d">Templates</span></button>
              <label className="field grow"><input value={text} onChange={e => setText(e.target.value)} placeholder={`Reply on ${CHAT_VIA[chat.via]}`} aria-label="Message" /></label>
              <button className="btn primary icon" aria-label="Send message"><Send size={16} /></button>
            </form>
          </div>
        </> : <div className="empty" style={{ margin: 'auto' }}>Select a conversation to read it.</div>}
      </div>

      <div className="c-info">
        {chat && <div className="grow" style={{ overflowY: 'auto' }}>
          <div className="sec col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}><Avatar name={chat.name} hue={p?.hue ?? 210} size="lg" /><div><div style={{ fontWeight: 600 }}>{chat.name}</div><div className="small muted">{p ? p.phone : 'Not a patient yet'}</div></div>
            {p && <div className="row wrap gap6" style={{ justifyContent: 'center' }}><Badge tone="green" dot={false}>{mine.filter(v => v.status === 'came').length} visits</Badge>{mine.some(v => v.status === 'noshow') && <Badge tone="red" dot={false}>{mine.filter(v => v.status === 'noshow').length} no-shows</Badge>}
              <Badge tone={p.consent ? 'violet' : 'gray'} dot={false}>{p.consent ? `Reminders by ${VIA[p.via]}` : 'No consent for reminders'}</Badge>{p.tags?.map(t => <Tag key={t} t={t} presets={P_TAG_PRESETS} />)}</div>}</div>
          {p && <div className="sec"><h3 style={{ marginBottom: 10 }}>Next visit</h3>
            {next ? <button className="card row" style={{ padding: 10, width: '100%', textAlign: 'left' }} onClick={() => setOpenVisit(next.id)}><span className="grow"><b style={{ fontWeight: 550 }}>{when(next.start)}</b><span className="small muted" style={{ display: 'block' }}>{service(next.serviceId).name}, {doctor(next.doctorId).name}</span></span></button>
              : <p className="small muted">No upcoming visits.</p>}</div>}
          {p?.note && <div className="sec"><h3 style={{ marginBottom: 6 }}>Note for the team</h3><p className="small">{p.note}</p></div>}
        </div>}
      </div>
    </div>
  )
}
