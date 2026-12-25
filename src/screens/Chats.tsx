import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Send, Paperclip, ArrowLeft, Plus, ShoppingBag, Sparkles, Languages, X, AlarmClock, UserRound, StickyNote, Zap } from 'lucide-react'
import { CHANNELS, LANGS, FOLLOW_UPS, LOST_REASONS, MANAGERS, ME, NOW, STAGES, customer, product, money, ago, clock, dayLabel, draftFromChat, suggestReply, etaOf, beforeNewYear,
  chatQueue, fillTemplate, followUpDue, followUpReply, followUpSet, igWindowEnd, isLate, span, stageOf, waitingSince } from '../data'
import { useStore, Avatar, Channel, Seg, StatusBadge } from '../ui'

export default function Chats() {
  const { chats, orders, focusChat, custEdits, templates, setTemplates, sendMessage, readChat, patchChat, openOrder, newOrder, toast } = useStore()
  const [id, setId] = useState<string | null>(() => focusChat ?? (window.matchMedia('(max-width: 860px)').matches ? null : chats[0].id))
  const [owner, setOwner] = useState<'all' | 'mine' | 'none'>('all')
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [q, setQ] = useState('')
  const [text, setText] = useState('')
  const [showEnglish, setShowEnglish] = useState(false)
  const [mode, setMode] = useState<'reply' | 'note'>('reply')
  const [showTpl, setShowTpl] = useState(false)
  const [dismissed, setDismissed] = useState<string[]>([])   // chats where the order draft was closed
  const end = useRef<HTMLDivElement>(null)
  const chat = chats.find(c => c.id === id)
  useEffect(() => { if (id) readChat(id); setShowEnglish(false); setText(''); setMode('reply'); setShowTpl(false) }, [id])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [id, chat?.messages.length, chat?.notes?.length])
  const list = chatQueue(chats).filter(c => (filter === 'all' || c.unread > 0) && (owner === 'all' || (owner === 'mine' ? c.managerId === ME.id : !c.managerId)) && (!q || customer(c.customerId).name.toLowerCase().includes(q.toLowerCase())))
  const send = (t = text, tr?: string) => { if (!chat || !t.trim()) return; sendMessage(chat.id, t.trim(), tr); setText('') }
  const addNote = () => { if (!chat || !text.trim()) return
    patchChat(chat.id, { notes: [...chat.notes ?? [], { id: 'n' + Date.now(), at: NOW, by: ME.id, text: text.trim(), after: chat.messages.length }] }); setText(''); toast('Note saved. The buyer does not see it') }
  const notesAfter = (n: number) => chat?.notes?.filter(x => x.after === n).map(x => <div key={x.id} className="msg note"><div className="msg-t"><StickyNote size={11} /> Note for the team, {MANAGERS.find(m => m.id === x.by)?.name.split(' ')[0]}, {x.at === NOW ? 'now' : clock(x.at)}</div>{x.text}</div>)
  const cu = chat && customer(chat.customerId)
  const theirOrders = cu ? orders.filter(o => o.customerId === cu.id).slice(0, 3) : []

  // Killer features 1 and 6: an order drafted from the conversation, and a reply in the buyer's language
  const draft = useMemo(() => chat && !dismissed.includes(chat.id) ? draftFromChat(chat) : null, [chat, dismissed])
  const sugg = useMemo(() => !chat ? null : followUpDue(chat) ? followUpReply(chat) : suggestReply(chat, orders), [chat, orders])
  const st = chat && stageOf(chat), holder = MANAGERS.find(m => m.id === chat?.managerId)
  const igEnd = chat ? igWindowEnd(chat) : null, tooLate = !!chat && igEnd !== null && followUpSet(chat) && chat.followUpAt! > igEnd
  const foreign = chat ? chat.lang !== 'en' : false

  return (
    <div className={'chats' + (chat ? ' has-open' : '')}>
      <div className="c-list">
        <div className="toolbar">
          <label className="field" style={{ flex: '1 0 100%' }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" /></label>
          <select className="btn sm" style={{ flex: 1, minWidth: 0, paddingRight: 28 }} value={owner} onChange={e => setOwner(e.target.value as typeof owner)} aria-label="Whose chats"><option value="all">All chats</option><option value="mine">Mine</option><option value="none">Unassigned</option></select>
          <Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]} />
        </div>
        <div className="grow" style={{ overflowY: 'auto', borderTop: '1px solid var(--line)' }}>
          {list.map(c => { const u = customer(c.customerId), last = c.messages[c.messages.length - 1], since = waitingSince(c), s = stageOf(c), m = MANAGERS.find(x => x.id === c.managerId); return (
            <button key={c.id} className={'chat-row' + (c.id === id ? ' on' : '')} onClick={() => setId(c.id)}>
              <span style={{ position: 'relative' }}><Avatar name={u.name} hue={u.hue} size="lg" /><span style={{ position: 'absolute', right: -5, bottom: -5, borderRadius: 6, boxShadow: '0 0 0 2px var(--surface)' }}><Channel id={c.channel} label={false} size="xs" /></span></span>
              <span className="grow"><span className="row between"><b style={{ fontWeight: c.unread ? 650 : 500 }} className="ellipsis">{u.name}</b><span className={'small ' + (isLate(c) ? 'late' : 'faint')} style={{ flex: 'none' }}>{since !== null ? `Waits ${span(NOW - since)}` : ago(last.at)}</span></span>
                <span className="row between"><span className={'small ellipsis ' + (c.unread ? '' : 'muted')}>{last.from === 'us' ? 'You: ' : ''}{last.text}</span>{c.unread > 0 && <span className="count hot">{c.unread}</span>}</span>
                <span className="row gap6 small muted" style={{ marginTop: 3 }}><i className="dot" style={{ background: `var(--tone-${s.tone})` }} /><span className="grow ellipsis">{s.label}</span>
                  {!!c.notes?.length && <StickyNote size={13} aria-label="Has notes for the team" />}
                  {followUpDue(c) ? <span className="warn">Write again</span> : followUpSet(c) && <AlarmClock size={13} aria-label="Reminder to write again is set" />}
                  {m ? <Avatar name={m.name} hue={m.hue} size="sm" /> : <span className="tag">Unassigned</span>}</span></span>
            </button>) })}
          {list.length === 0 && <div className="empty">{owner === 'all' && filter === 'all' && !q ? 'Every chat is answered.' : 'No chats match these filters.'}</div>}
        </div>
      </div>

      <div className="c-thread">
        {chat && cu && st ? <>
          <div className="row" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
            <button className="btn ghost icon only-m" onClick={() => setId(null)} aria-label="Back to chats"><ArrowLeft size={18} /></button>
            <Avatar name={cu.name} hue={cu.hue} /><div className="grow"><div style={{ fontWeight: 600 }}>{cu.name}</div><div className="small muted">via {CHANNELS[chat.channel].name}{foreign ? `, writes in ${LANGS[chat.lang]}` : ''}</div></div>
            <button className="btn" onClick={() => newOrder(cu.id)}><Plus size={15} /><span className="only-d">Create order</span></button>
          </div>
          <div className="row wrap gap6" style={{ padding: '8px 16px', borderBottom: '1px solid var(--line)' }}>
            <select className={'badge t-' + st.tone} aria-label="Stage of the sale" value={chat.stage === 'lost' ? 'lost:' + (chat.lostReason ?? 'other') : chat.stage}
              onChange={e => { const [stage, lostReason] = e.target.value.split(':'); patchChat(chat.id, { stage, lostReason }) }}>
              {STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
              {Object.entries(LOST_REASONS).map(([k, l]) => <option key={k} value={'lost:' + k}>Lost: {l}</option>)}
              <option value="none">Not a sale</option>
            </select>
            <select className="btn sm" style={{ paddingRight: 28 }} aria-label="Owner of the chat" value={chat.managerId ?? ''}
              onChange={e => { const to = MANAGERS.find(x => x.id === e.target.value); patchChat(chat.id, { managerId: to?.id }); toast(to ? `Chat passed to ${to.id === ME.id ? 'you' : to.name}` : 'Chat has no owner now') }}>
              <option value="">Unassigned</option>{MANAGERS.map(x => <option key={x.id} value={x.id}>{x.name}{x.id === ME.id ? ' (me)' : ''}</option>)}
            </select>
            <select className="btn sm" style={{ paddingRight: 28 }} aria-label="Reminder to write again" value=""
              onChange={e => { const v = e.target.value; if (!v) return; patchChat(chat.id, { followUpAt: v === 'off' ? undefined : Number(v) }); toast(v === 'off' ? 'Reminder removed' : 'Reminder set') }}>
              <option value="">{chat.followUpAt ? `Write again: ${dayLabel(chat.followUpAt)}, ${clock(chat.followUpAt)}` : 'Write again later'}</option>
              {FOLLOW_UPS.map(([l, at]) => <option key={at} value={at}>{l}</option>)}
              {chat.followUpAt && <option value="off">Remove reminder</option>}
            </select>
            {igEnd !== null && <span className={'small ' + (igEnd <= NOW || tooLate ? 'warn' : 'muted')} style={{ flexBasis: '100%' }}>
              {igEnd <= NOW ? 'The Instagram reply window is closed. A real reply may be blocked.' : `Instagram reply window: ${span(igEnd - NOW)} left.` + (tooLate ? ' The reminder is set for after it closes.' : '')}</span>}
          </div>
          <div className="thread">
            {notesAfter(0)}
            {chat.messages.map((m, i) => [<div key={m.id} className={'msg' + (m.from === 'us' ? ' us' : '')}>{m.text}
              {m.tr && <div className="msg-tr">{m.tr}</div>}<div className="msg-t">{clock(m.at)}</div></div>, notesAfter(i + 1)])}
            <div ref={end} />
          </div>
          <div className="composer">
            {chat.managerId !== ME.id && <div className={'hint' + (holder ? ' t-amber' : '')} data-testid="owner-hint">
              <UserRound size={16} />
              <span className="grow">{holder ? `${holder.name} is handling this chat. Check with them before you reply.` : 'Nobody owns this chat yet. It becomes yours when you reply.'}</span>
              <button className="btn sm" onClick={() => { patchChat(chat.id, { managerId: ME.id }); toast('The chat is yours') }}>{holder ? 'Take over' : 'Take'}</button>
            </div>}
            {draft && !showTpl && <div className="hint" data-testid="order-draft">
              <Sparkles size={16} />
              <span className="grow"><b style={{ fontWeight: 600 }}>Looks like an order:</b> {draft.items.map(it => `${product(it.productId).name} × ${it.qty}`).join(', ')}{draft.address ? `, to ${draft.address}` : draft.place ? `, to ${draft.place}` : ''}
                <span className="muted">, {money(draft.items.reduce((s, i) => s + i.qty * i.price, 0), 2)}. With {draft.carrier} it arrives by {dayLabel(etaOf(draft.carrier))}{beforeNewYear(draft.carrier) ? ', before New Year' : ''}.</span></span>
              <button className="btn primary sm" onClick={() => newOrder(cu.id, { items: draft.items, chatId: chat.id, address: draft.address ?? draft.place, carrier: draft.carrier })}>Create order</button>
              <button className="btn ghost icon sm" onClick={() => setDismissed(d => [...d, chat.id])} aria-label="Dismiss order draft"><X size={14} /></button>
            </div>}
            {sugg && !showTpl && !(draft && sugg.why.startsWith('No order')) && <div className="sugg" data-testid="suggested-reply">
              <div className="row between small muted"><span className="row gap6"><Languages size={14} />Suggested reply{foreign ? ` in ${LANGS[chat.lang]}` : ''}</span><span className="ellipsis only-d">{sugg.why}</span></div>
              <div>{foreign && showEnglish ? sugg.english : sugg.text}</div>
              <div className="row gap6 wrap">
                <button className="btn primary sm" onClick={() => send(sugg.text, foreign ? sugg.english : undefined)}><Send size={13} />Send{foreign ? ` in ${LANGS[chat.lang]}` : ''}</button>
                <button className="btn sm" onClick={() => setText(sugg.text)}>Edit first</button>
                {foreign && <button className="btn sm ghost" onClick={() => setShowEnglish(v => !v)} aria-pressed={showEnglish}>{showEnglish ? `Show ${LANGS[chat.lang]}` : 'Show in English'}</button>}
              </div>
            </div>}
            {showTpl && <div className="card col" data-testid="templates" style={{ padding: 6, gap: 2, maxHeight: 220, flex: 'none', overflowY: 'auto' }}>
              {templates.map(t => <div key={t.id} className="row gap6">
                <button className="btn ghost grow" style={{ justifyContent: 'flex-start', textAlign: 'left', height: 'auto', flex: 1, minWidth: 0, padding: '7px 10px', whiteSpace: 'normal' }} onClick={() => { setText(fillTemplate(t.text, chat)); setMode('reply'); setShowTpl(false) }}>{fillTemplate(t.text, chat)}</button>
                <button className="btn ghost icon sm" aria-label="Delete this template" onClick={() => setTemplates(ts => ts.filter(x => x.id !== t.id))}><X size={14} /></button>
              </div>)}
              {templates.length === 0 && <p className="small muted" style={{ padding: 8 }}>No templates yet. Type an answer below and save it.</p>}
              <button className="btn sm" style={{ alignSelf: 'flex-start', margin: 4 }} disabled={!text.trim() || templates.some(t => t.text === text.trim())}
                onClick={() => { setTemplates(ts => [...ts, { id: 't' + Date.now(), text: text.trim() }]); toast('Saved as a template') }}><Plus size={13} />Save the typed text as a template</button>
            </div>}
            <div className="row gap6">
              <Seg value={mode} onChange={setMode} options={[{ value: 'reply', label: 'Reply' }, { value: 'note', label: <><StickyNote size={13} />Note</> }]} />
              <button type="button" className="btn sm" aria-expanded={showTpl} onClick={() => setShowTpl(v => !v)}><Zap size={13} />Templates</button>
              {mode === 'note' && <span className="small warn ellipsis">Only your team sees notes</span>}
            </div>
            <form className="row" onSubmit={e => { e.preventDefault(); mode === 'note' ? addNote() : send() }}>
              <button type="button" className="btn ghost icon" aria-label="Attach a file"><Paperclip size={17} /></button>
              <label className="field grow"><input value={text} onChange={e => setText(e.target.value)} placeholder={mode === 'note' ? 'Note for your team' : `Reply on ${CHANNELS[chat.channel].name}`} aria-label={mode === 'note' ? 'Note' : 'Message'} /></label>
              <button className={'btn icon' + (mode === 'note' ? '' : ' primary')} aria-label={mode === 'note' ? 'Save note' : 'Send message'}>{mode === 'note' ? <StickyNote size={16} /> : <Send size={16} />}</button>
            </form>
          </div>
        </> : <div className="empty" style={{ margin: 'auto' }}>Select a chat to read it.</div>}
      </div>

      <div className="c-info">
        {cu && <div className="grow" style={{ overflowY: 'auto' }}>
          <div className="sec col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}><Avatar name={cu.name} hue={cu.hue} size="lg" /><div><div style={{ fontWeight: 600 }}>{cu.name}</div><div className="small muted">{cu.city}, {cu.country}</div></div>
            <div className="row wrap gap6" style={{ justifyContent: 'center' }}>{(custEdits[cu.id]?.tags ?? cu.tags).map(t => <span key={t} className="tag">{t}</span>)}</div>{custEdits[cu.id]?.note && <p className="small muted">{custEdits[cu.id]!.note}</p>}</div>
          <div className="sec kv" style={{ gridTemplateColumns: '80px 1fr' }}><span>Phone</span><span className="num">{cu.phone}</span><span>Email</span><span className="ellipsis">{cu.email}</span><span>Orders</span><span className="num">{theirOrders.length ? cu.orders : 0}</span><span>Spent</span><span className="num">{money(cu.spent)}</span></div>
          <div className="sec"><h3 style={{ marginBottom: 10 }}>Recent orders</h3>
            {theirOrders.length ? <div className="col" style={{ gap: 8 }}>{theirOrders.map(o => <button key={o.id} className="card row" style={{ padding: 10, width: '100%' }} onClick={() => openOrder(o.id)}><ShoppingBag size={15} className="faint" /><span className="grow"><b className="num" style={{ fontWeight: 550 }}>#{o.num}</b><span className="small muted" style={{ display: 'block' }}>{money(o.total, 2)}</span></span><StatusBadge s={o.status} /></button>)}</div>
              : <p className="small muted">No orders yet. Create one right from this chat.</p>}</div>
        </div>}
      </div>
    </div>
  )
}
