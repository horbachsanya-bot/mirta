import { atWork, canPassChat } from '../team'
import { useEffect, useMemo, useRef, useState } from 'react'
import { priceNow } from '../stock'
import { Search, Send, Paperclip, ArrowLeft, Plus, ShoppingBag, Sparkles, Languages, X, AlarmClock, UserRound, StickyNote, Zap, Coins } from 'lucide-react'
import { canSendPayLink, canAskPart, linkSum, type Order, TAG_PRESETS, TEMPLATE_GROUPS, CHANNELS, LANGS, FOLLOW_UPS, LEAD_SOURCES, sourceOf, LOST_REASONS, MANAGERS, ME, NOW, STAGES, stageById, pipeOf, customer, product, money, ago, agoText, clock, dayLabel, draftFromChat, suggestReply, etaOf, beforeNewYear,
  chatQueue, fillTemplate, followUpDue, followUpReply, followUpSet, igWindowEnd, isLate, span, stageOf, waitingSince, place } from '../data'
import { useStore, Avatar, Badge, Channel, Seg, StatusBadge, Tag, TemplatePanel } from '../ui'
import { PrepayForm } from './OrderMoney'
import { t, getLocale, forBuyer } from '../i18n'

export default function Chats() {
  const { chats, orders, deals, go, focusChat, custEdits, promos, templates, setTemplates, sendMessage, readChat, patchChat, openOrder, newOrder, toast, sendPayLink } = useStore()
  const [asking, setAsking] = useState<Order | null>(null)   // a pay link for a part of this order
  const [info, setInfo] = useState(false)   // the buyer panel on a screen too narrow for the third column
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
  const may = canPassChat(chat?.managerId), noting = mode === 'note' || !may   // somebody else's chat: read it and leave notes, it stays unread for its manager
  useEffect(() => { if (id && may) readChat(id); setShowEnglish(false); setText(''); setMode('reply'); setShowTpl(false) }, [id])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [id, chat?.messages.length, chat?.notes?.length])
  const list = chatQueue(chats).filter(c => (filter === 'all' || c.unread > 0) && (owner === 'all' || (owner === 'mine' ? c.managerId === ME.id : !c.managerId)) && (!q || customer(c.customerId).name.toLowerCase().includes(q.toLowerCase())))
  const send = (msg = text, tr?: string) => { if (!chat || !may || !msg.trim()) return; sendMessage(chat.id, msg.trim(), tr); setText('') }
  const addNote = () => { if (!chat || !text.trim()) return
    patchChat(chat.id, { notes: [...chat.notes ?? [], { id: 'n' + Date.now(), at: NOW, by: ME.id, text: text.trim(), after: chat.messages.length }] }); setText(''); toast(t('Note saved. The buyer does not see it')) }
  const notesAfter = (n: number) => chat?.notes?.filter(x => x.after === n).map(x => <div key={x.id} className="msg note"><div className="msg-t"><StickyNote size={11} /> {t('Note for the team')}, {MANAGERS.find(m => m.id === x.by)?.name.split(' ')[0]}, {x.at === NOW ? t('now') : clock(x.at)}</div>{x.text}</div>)
  const cu = chat && customer(chat.customerId)
  const theirDeals = cu ? deals.filter(d => d.customerId === cu.id) : [], otherChats = cu ? chats.filter(c => c.customerId === cu.id && c.id !== chat!.id) : []
  const stageName = (st: string) => stageById(st)?.label ?? (st === 'lost' ? 'Lost' : st), stageTone = (st: string) => stageById(st)?.tone ?? (st === 'lost' ? 'red' : 'gray')
  const theirOrders = cu ? orders.filter(o => o.customerId === cu.id).slice(0, 3) : []
  // the order to ask money for: first one without a link that waits for the buyer, then the one with it
  const askable = theirOrders.filter(canAskPart), waitsLink = (o: Order) => !!o.payLink && !o.payLink.paidAt, toPay = askable.find(o => !waitsLink(o)) ?? askable[0]

  // Killer features 1 and 6: an order drafted from the conversation, and a reply in the buyer's language
  const draft = useMemo(() => chat && !dismissed.includes(chat.id) ? draftFromChat(chat, p => priceNow(promos, p)) : null, [chat, dismissed, promos])
  const sugg = useMemo(() => !chat ? null : followUpDue(chat) ? followUpReply(chat) : suggestReply(chat, orders), [chat, orders])
  const st = chat && stageOf(chat), holder = MANAGERS.find(m => m.id === chat?.managerId)
  const igEnd = chat ? igWindowEnd(chat) : null, tooLate = !!chat && igEnd !== null && followUpSet(chat) && chat.followUpAt! > igEnd
  const foreign = chat ? chat.lang !== 'en' && chat.lang !== getLocale() : false   // a Ukrainian chat needs no translation in the Ukrainian interface

  return (
    <div className={'chats' + (chat ? ' has-open' : '') + (info ? ' info-open' : '')}>
      <div className="c-list">
        <div className="toolbar">
          <label className="field" style={{ flex: '1 0 100%' }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search chats')} aria-label={t('Search chats')} /></label>
          <select className="btn sm" style={{ flex: 1, minWidth: 0, paddingRight: 28 }} value={owner} onChange={e => setOwner(e.target.value as typeof owner)} aria-label={t('Whose chats')}><option value="all">{t('All chats')}</option><option value="mine">{t('Mine')}</option><option value="none">{t('Unassigned')}</option></select>
          <Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: t('All') }, { value: 'unread', label: t('Unread') }]} />
        </div>
        <div className="grow" style={{ overflowY: 'auto', borderTop: '1px solid var(--line)' }}>
          {list.map(c => { const u = customer(c.customerId), last = c.messages[c.messages.length - 1], since = waitingSince(c), s = stageOf(c), m = MANAGERS.find(x => x.id === c.managerId); return (
            <button key={c.id} className={'chat-row' + (c.id === id ? ' on' : '')} onClick={() => setId(c.id)}>
              <span style={{ position: 'relative', alignSelf: 'flex-start', flex: 'none' }}><Avatar name={u.name} hue={u.hue} size="lg" /><span style={{ position: 'absolute', right: -5, bottom: -5, borderRadius: 6, boxShadow: '0 0 0 2px var(--surface)' }}><Channel id={c.channel} label={false} size="xs" /></span></span>
              <span className="grow"><span className="row between"><b style={{ fontWeight: c.unread ? 650 : 500 }} className="ellipsis">{u.name}</b>{c.live && <span className="small ok-text" style={{ flex: 'none', marginRight: 'auto', paddingLeft: 6 }}>{t('live')}</span>}<span className={'small ' + (isLate(c) ? 'late' : 'faint')} style={{ flex: 'none' }}>{since !== null ? t('Waits {0}', span(NOW - since)) : ago(last.at)}</span></span>
                <span className="row between"><span className={'small ellipsis ' + (c.unread ? '' : 'muted')}>{last.from === 'us' ? t('You: ') : ''}{last.text}</span>{c.unread > 0 && <span className="count hot">{c.unread}</span>}</span>
                <span className="row gap6 small muted" style={{ marginTop: 3 }}><i className="dot" style={{ background: `var(--tone-${s.tone})` }} /><span className="ellipsis" style={{ minWidth: 0 }}>{t(s.label)}</span><span className="grow" />
                  {!!c.notes?.length && <StickyNote size={13} aria-label={t('Has notes for the team')} />}
                  {followUpDue(c) ? <span className="warn">{t('Write again')}</span> : followUpSet(c) && <AlarmClock size={13} aria-label={t('Reminder to write again is set')} />}
                  {m ? <Avatar name={m.name} hue={m.hue} size="sm" /> : <span className="ava sm" style={{ background: 'none', border: '1px dashed var(--line-strong)', color: 'var(--text-3)' }} title={t('Unassigned')} aria-label={t('Unassigned')}>?</span>}</span></span>
            </button>) })}
          {list.length === 0 && <div className="empty">{owner === 'all' && filter === 'all' && !q ? t('Every chat is answered.') : t('No chats match these filters.')}</div>}
        </div>
      </div>

      <div className="c-thread">
        {chat && cu && st ? <>
          <div className="row" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
            <button className="btn ghost icon only-m" onClick={() => setId(null)} aria-label={t('Back to chats')}><ArrowLeft size={18} /></button>
            <Avatar name={cu.name} hue={cu.hue} /><div className="grow"><div style={{ fontWeight: 600 }}>{cu.name}</div><div className="small muted">{foreign ? t('via {0}, writes in {1}', t(CHANNELS[chat.channel].name), LANGS[chat.lang]) : t('via {0}', t(CHANNELS[chat.channel].name))}</div></div>
            <button className="btn icon only-narrow" onClick={() => setInfo(v => !v)} aria-pressed={info} aria-label={t('About the buyer')} title={t('About the buyer')}><UserRound size={16} /></button>
            {may && <button className="btn" onClick={() => newOrder(cu.id)}><Plus size={15} /><span className="only-d">{t('Create order')}</span></button>}
          </div>
          <div className="row wrap gap6" style={{ padding: '8px 16px', borderBottom: '1px solid var(--line)' }}>
            <select className={'badge t-' + st.tone} disabled={!may} aria-label={t('Stage of the sale')} value={chat.stage === 'lost' ? 'lost:' + (chat.lostReason ?? 'other') : chat.stage}
              onChange={e => { const [stage, lostReason] = e.target.value.split(':'); patchChat(chat.id, { stage, lostReason }) }}>
              {STAGES.map(s => <option key={s.id} value={s.id}>{t(s.label)}</option>)}
              {Object.entries(LOST_REASONS).map(([k, l]) => <option key={k} value={'lost:' + k}>{t('Lost: {0}', t(l))}</option>)}
              <option value="none">{t('Not a sale')}</option>
            </select>
            <select className="btn sm" style={{ paddingRight: 28 }} aria-label={t('Owner of the chat')} value={chat.managerId ?? ''} disabled={!may} title={may ? undefined : t('Only the manager of this chat or the owner can hand it over')}
              onChange={e => { const to = MANAGERS.find(x => x.id === e.target.value); patchChat(chat.id, { managerId: to?.id }); toast(!to ? t('Chat has no owner now') : to.id === ME.id ? t('Chat passed to you') : t('Chat passed to {0}', to.name) + (atWork(to.id) ? '' : '. ' + t('Not at work now'))) }}>
              <option value="">{t('Unassigned')}</option>{MANAGERS.map(x => <option key={x.id} value={x.id}>{x.name}{x.id === ME.id ? t(' (me)') : atWork(x.id) ? '' : ', ' + t('not at work')}</option>)}
            </select>
            <select className="btn sm" style={{ paddingRight: 28 }} disabled={!may} aria-label={t('Reminder to write again')} value=""
              onChange={e => { const v = e.target.value; if (!v) return; patchChat(chat.id, { followUpAt: v === 'off' ? undefined : Number(v) }); toast(v === 'off' ? t('Reminder removed') : t('Reminder set')) }}>
              <option value="">{chat.followUpAt ? t('Write again: {0}, {1}', dayLabel(chat.followUpAt), clock(chat.followUpAt)) : t('Write again later')}</option>
              {FOLLOW_UPS.map(([l, at]) => <option key={at} value={at}>{t(l)}</option>)}
              {chat.followUpAt && <option value="off">{t('Remove reminder')}</option>}
            </select>
            {igEnd !== null && <span className={'small ' + (igEnd <= NOW || tooLate ? 'warn' : 'muted')} style={{ flexBasis: '100%' }}>
              {igEnd <= NOW ? t('The {0} reply window is closed. A real reply may be blocked.', CHANNELS[chat.channel].name) : t('{0} reply window: {1} left.', CHANNELS[chat.channel].name, span(igEnd - NOW)) + (tooLate ? t(' The reminder is set for after it closes.') : '')}</span>}
          </div>
          <div className="thread">
            {notesAfter(0)}
            {chat.messages.map((m, i) => [<div key={m.id} className={'msg' + (m.from === 'us' ? ' us' : '')}>{m.text}
              {foreign && m.tr && <div className="msg-tr">{m.tr}</div>}<div className="msg-t">{clock(m.at)}</div></div>, notesAfter(i + 1)])}
            <div ref={end} />
          </div>
          <div className="composer">
            {chat.managerId !== ME.id && <div className={'hint' + (holder ? ' t-amber' : '')} data-testid="owner-hint">
              <UserRound size={16} />
              <span className="grow">{holder ? t(may ? '{0} is handling this chat. You can hand it over in the field at the top.' : '{0} is handling this chat. You can read it and leave notes for the team.', holder.name) : t('Nobody owns this chat yet. It becomes yours when you reply.')}</span>
              {!holder && <button className="btn sm" onClick={() => { patchChat(chat.id, { managerId: ME.id }); toast(t('The chat is yours')) }}>{t('Take')}</button>}
            </div>}
            {draft && may && !showTpl && <div className="hint" data-testid="order-draft">
              <Sparkles size={16} />
              <span className="grow"><b style={{ fontWeight: 600 }}>{t('Looks like an order:')}</b> {draft.items.map(it => `${t(product(it.productId).name)} × ${it.qty}`).join(', ')}{draft.address || draft.place ? t(', to {0}', draft.address || draft.place) : ''}
                <span className="muted">, {money(draft.items.reduce((s, i) => s + i.qty * i.price, 0), 2)}{draft.items.some(i => i.price < product(i.productId).price) ? ' ' + t('at the promo price') : ''}. {t('With {0} it arrives by {1}', draft.carrier, dayLabel(etaOf(draft.carrier)))}{beforeNewYear(draft.carrier) ? t(', before New Year') : ''}.</span></span>
              <button className="btn primary sm" onClick={() => newOrder(cu.id, { items: draft.items, chatId: chat.id, address: draft.address ?? draft.place, carrier: draft.carrier })}>{t('Create order')}</button>
              <button className="btn ghost icon sm" onClick={() => setDismissed(d => [...d, chat.id])} aria-label={t('Dismiss order draft')}><X size={14} /></button>
            </div>}
            {sugg && may && !showTpl && !(draft && sugg.why.startsWith('No order')) && <div className="sugg" data-testid="suggested-reply">
              <div className="row between small muted"><span className="row gap6"><Languages size={14} />{foreign ? t('Suggested reply in {0}', LANGS[chat.lang]) : t('Suggested reply')}</span><span className="ellipsis only-d">{t(sugg.why)}</span></div>
              <div>{foreign && showEnglish ? sugg.english : sugg.text}</div>
              <div className="row gap6 wrap">
                <button className="btn primary sm" onClick={() => send(sugg.text, foreign ? sugg.english : undefined)}><Send size={13} />{foreign ? t('Send in {0}', LANGS[chat.lang]) : t('Send')}</button>
                <button className="btn sm" onClick={() => setText(sugg.text)}>{t('Edit first')}</button>
                {foreign && <button className="btn sm ghost" onClick={() => setShowEnglish(v => !v)} aria-pressed={showEnglish}>{showEnglish ? t('Show {0}', LANGS[chat.lang]) : t('Show in English')}</button>}
              </div>
            </div>}
            {showTpl && may && <TemplatePanel items={templates} groups={TEMPLATE_GROUPS} asIs fill={x => chat.lang === 'uk' ? forBuyer(() => fillTemplate(t(x), chat, orders), 'uk') : fillTemplate(x, chat, orders)} onPick={x => { setText(x); setMode('reply'); setShowTpl(false) }}
              onDelete={id => setTemplates(ts => ts.filter(x => x.id !== id))} canSave={!!text.trim() && !templates.some(x => x.text === text.trim())}
              onSave={() => { setTemplates(ts => [...ts, { id: 't' + Date.now(), text: text.trim() }]); toast(t('Saved as a template')) }} />}
            <div className="row gap6">
              {may && <Seg value={mode} onChange={setMode} options={[{ value: 'reply', label: t('Reply') }, { value: 'note', label: <><StickyNote size={13} />{t('Note')}</> }]} />}
              {may && <button type="button" className="btn sm" aria-expanded={showTpl} onClick={() => setShowTpl(v => !v)}><Zap size={13} />{t('Templates')}</button>}
              {noting && <span className="small warn ellipsis">{t('Only your team sees notes')}</span>}
            </div>
            <form className="row" onSubmit={e => { e.preventDefault(); noting ? addNote() : send() }}>
              {may && <button type="button" className="btn ghost icon" aria-label={t('Attach a file')}><Paperclip size={17} /></button>}
              <label className="field grow"><input value={text} onChange={e => setText(e.target.value)} placeholder={noting ? t('Note for your team') : t('Reply on {0}', t(CHANNELS[chat.channel].name))} aria-label={noting ? t('Note') : t('Message')} /></label>
              <button className={'btn icon' + (noting ? '' : ' primary')} aria-label={noting ? t('Save note') : t('Send message')}>{noting ? <StickyNote size={16} /> : <Send size={16} />}</button>
            </form>
          </div>
        </> : <div className="empty" style={{ margin: 'auto' }}>{t('Select a chat to read it.')}</div>}
      </div>

      <div className="c-info">
        {cu && <div className="grow" style={{ overflowY: 'auto' }}>
          <div className="row between only-narrow" style={{ padding: '10px 12px 0 16px' }}><b>{t('About the buyer')}</b><button className="btn ghost icon sm" onClick={() => setInfo(false)} aria-label={t('Close')}><X size={16} /></button></div>
          <div className="sec col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}><Avatar name={cu.name} hue={cu.hue} size="lg" /><div><div style={{ fontWeight: 600 }}>{cu.name}</div><div className="small muted">{place(cu)}</div></div>
            <div className="row wrap gap6" style={{ justifyContent: 'center' }}>{(custEdits[cu.id]?.tags ?? cu.tags).map(x => <Tag key={x} t={x} presets={TAG_PRESETS} />)}</div>{custEdits[cu.id]?.note && <p className="small muted">{custEdits[cu.id]!.note}</p>}</div>
          <div className="sec kv" style={{ gridTemplateColumns: '80px 1fr', alignItems: 'center' }}><span>{t('Source')}</span><select className="btn sm" style={{ minWidth: 0 }} disabled={!may} value={sourceOf(chat!)} onChange={e => patchChat(chat!.id, { source: e.target.value })} aria-label={t('Where the buyer came from')} title={t('Where the buyer came from')}><option value="">{t('Not set')}</option>{Object.entries(LEAD_SOURCES).map(([k, l]) => <option key={k} value={k}>{t(l)}</option>)}</select><span>{t('Phone')}</span><span className="num">{cu.phone}</span><span>{t('Email')}</span><span className="ellipsis">{cu.email}</span><span>{t('Orders')}</span><span className="num">{theirOrders.length ? cu.orders : 0}</span><span>{t('Spent')}</span><span className="num">{money(cu.spent)}</span></div>
          <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('Recent orders')}</h3>
            {theirOrders.length ? <div className="col" style={{ gap: 8 }}>{theirOrders.map(o => <button key={o.id} className="card row" style={{ padding: 10, width: '100%' }} onClick={() => openOrder(o.id)}><ShoppingBag size={15} className="faint" /><span className="grow"><b className="num" style={{ fontWeight: 550 }}>#{o.num}</b><span className="small muted" style={{ display: 'block' }}>{money(o.total, 2)}</span></span><StatusBadge s={o.status} sub={o.sub} /></button>)}</div>
              : <p className="small muted">{t('No orders yet. Create one right from this chat.')}</p>}
            {may && toPay && <div className="col" style={{ gap: 6, marginTop: 10 }} data-testid="c-pay">
              {waitsLink(toPay) ? <p className="small muted">{t('The link for #{0} asks for {1}, not paid yet.', toPay.num, money(linkSum(toPay), 2))}</p>
                : canSendPayLink(toPay) && <button className="btn sm" style={{ width: '100%' }} onClick={() => sendPayLink(toPay, undefined, chat!.id)}><Send size={14} />{t('Send pay link for #{0}', toPay.num)}</button>}
              <button className="btn sm" style={{ width: '100%' }} onClick={() => setAsking(toPay)}><Coins size={14} />{waitsLink(toPay) ? t('Change the amount') : t('Ask for a part for #{0}', toPay.num)}</button></div>}</div>
          <div className="sec" data-testid="c-deals"><h3 style={{ marginBottom: 10 }}>{t('In the pipeline')}</h3>
            {theirDeals.length ? <div className="col" style={{ gap: 8 }}>{theirDeals.map(d => <button key={d.id} className="card row" style={{ padding: 10, width: '100%' }} onClick={() => { localStorage.setItem('mirta-pipe', pipeOf(d).id); go('pipeline') }}><span className="grow" style={{ minWidth: 0 }}><b className="ellipsis" style={{ fontWeight: 550, display: 'block' }}>{t(d.title)}</b><span className="small muted num">{d.value ? money(d.value) : t('No amount yet')}, {agoText(d.createdAt)}</span></span><Badge tone={stageTone(d.stage)} dot={false}>{t(stageName(d.stage))}</Badge></button>)}</div>
              : <p className="small muted">{t('This buyer has no deals.')}</p>}</div>
          <div className="sec" data-testid="c-history"><h3 style={{ marginBottom: 10 }}>{t('Earlier requests')}</h3>
            {otherChats.length ? <div className="col" style={{ gap: 8 }}>{otherChats.map(c => { const m = c.messages[c.messages.length - 1]; return <button key={c.id} className="card row" style={{ padding: 10, width: '100%' }} onClick={() => setId(c.id)}><Channel id={c.channel} label={false} /><span className="grow" style={{ minWidth: 0 }}><span className="small muted" style={{ display: 'block' }}>{m ? agoText(m.at) : ''}, {t(stageOf(c).label)}</span><span className="ellipsis" style={{ display: 'block' }}>{m?.text ?? ''}</span></span></button> })}</div>
              : <p className="small muted">{t('This is the buyer’s only chat.')}</p>}</div>
        </div>}
      </div>
      {asking && <PrepayForm order={asking} byLink chatId={chat?.id} onClose={() => setAsking(null)} />}
    </div>
  )
}
