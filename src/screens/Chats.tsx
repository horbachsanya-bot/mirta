import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, Send, Paperclip, ArrowLeft, Plus, ShoppingBag, Sparkles, Languages, X } from 'lucide-react'
import { CHANNELS, LANGS, customer, product, money, ago, clock, dayLabel, draftFromChat, suggestReply, etaOf, beforeNewYear } from '../data'
import { useStore, Avatar, Channel, Seg, StatusBadge } from '../ui'

export default function Chats() {
  const { chats, orders, sendMessage, readChat, openOrder, newOrder } = useStore()
  const [id, setId] = useState<string | null>(() => window.matchMedia('(max-width: 860px)').matches ? null : chats[0].id)
  const [filter, setFilter] = useState<'all' | 'unread'>('all')
  const [q, setQ] = useState('')
  const [text, setText] = useState('')
  const [showEnglish, setShowEnglish] = useState(false)
  const [dismissed, setDismissed] = useState<string[]>([])   // chats where the order draft was closed
  const end = useRef<HTMLDivElement>(null)
  const chat = chats.find(c => c.id === id)
  useEffect(() => { if (id) readChat(id); setShowEnglish(false); setText('') }, [id])
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }) }, [id, chat?.messages.length])
  const list = chats.filter(c => (filter === 'all' || c.unread > 0) && (!q || customer(c.customerId).name.toLowerCase().includes(q.toLowerCase())))
  const send = (t = text, tr?: string) => { if (!chat || !t.trim()) return; sendMessage(chat.id, t.trim(), tr); setText('') }
  const cu = chat && customer(chat.customerId)
  const theirOrders = cu ? orders.filter(o => o.customerId === cu.id).slice(0, 3) : []

  // Killer features 1 and 6: an order drafted from the conversation, and a reply in the buyer's language
  const draft = useMemo(() => chat && !dismissed.includes(chat.id) ? draftFromChat(chat) : null, [chat, dismissed])
  const sugg = useMemo(() => chat ? suggestReply(chat, orders) : null, [chat, orders])
  const foreign = chat ? chat.lang !== 'en' : false

  return (
    <div className={'chats' + (chat ? ' has-open' : '')}>
      <div className="c-list">
        <div className="toolbar" style={{ flexWrap: 'nowrap' }}>
          <label className="field grow"><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" /></label>
          <Seg value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread' }]} />
        </div>
        <div className="grow" style={{ overflowY: 'auto', borderTop: '1px solid var(--line)' }}>
          {list.map(c => { const u = customer(c.customerId), last = c.messages[c.messages.length - 1]; return (
            <button key={c.id} className={'chat-row' + (c.id === id ? ' on' : '')} onClick={() => setId(c.id)}>
              <span style={{ position: 'relative' }}><Avatar name={u.name} hue={u.hue} size="lg" /><span style={{ position: 'absolute', right: -5, bottom: -5, borderRadius: 6, boxShadow: '0 0 0 2px var(--surface)' }}><Channel id={c.channel} label={false} size="xs" /></span></span>
              <span className="grow"><span className="row between"><b style={{ fontWeight: c.unread ? 650 : 500 }} className="ellipsis">{u.name}</b><span className="small faint">{ago(last.at)}</span></span>
                <span className="row between"><span className={'small ellipsis ' + (c.unread ? '' : 'muted')}>{last.from === 'us' ? 'You: ' : ''}{last.text}</span>{c.unread > 0 && <span className="count hot">{c.unread}</span>}</span></span>
            </button>) })}
          {list.length === 0 && <div className="empty">Every chat is answered.</div>}
        </div>
      </div>

      <div className="c-thread">
        {chat && cu ? <>
          <div className="row" style={{ padding: '12px 16px', borderBottom: '1px solid var(--line)' }}>
            <button className="btn ghost icon only-m" onClick={() => setId(null)} aria-label="Back to chats"><ArrowLeft size={18} /></button>
            <Avatar name={cu.name} hue={cu.hue} /><div className="grow"><div style={{ fontWeight: 600 }}>{cu.name}</div><div className="small muted">via {CHANNELS[chat.channel].name}{foreign ? `, writes in ${LANGS[chat.lang]}` : ''}</div></div>
            <button className="btn" onClick={() => newOrder(cu.id)}><Plus size={15} /><span className="only-d">Create order</span></button>
          </div>
          <div className="thread">
            {chat.messages.map(m => <div key={m.id} className={'msg' + (m.from === 'us' ? ' us' : '')}>{m.text}
              {m.tr && <div className="msg-tr">{m.tr}</div>}<div className="msg-t">{clock(m.at)}</div></div>)}
            <div ref={end} />
          </div>
          <div className="composer">
            {draft && <div className="hint" data-testid="order-draft">
              <Sparkles size={16} />
              <span className="grow"><b style={{ fontWeight: 600 }}>Looks like an order:</b> {draft.items.map(it => `${product(it.productId).name} × ${it.qty}`).join(', ')}{draft.address ? `, to ${draft.address}` : draft.place ? `, to ${draft.place}` : ''}
                <span className="muted">, {money(draft.items.reduce((s, i) => s + i.qty * i.price, 0), 2)}. With {draft.carrier} it arrives by {dayLabel(etaOf(draft.carrier))}{beforeNewYear(draft.carrier) ? ', before New Year' : ''}.</span></span>
              <button className="btn primary sm" onClick={() => newOrder(cu.id, { items: draft.items, chatId: chat.id, address: draft.address ?? draft.place, carrier: draft.carrier })}>Create order</button>
              <button className="btn ghost icon sm" onClick={() => setDismissed(d => [...d, chat.id])} aria-label="Dismiss order draft"><X size={14} /></button>
            </div>}
            {sugg && !(draft && sugg.why.startsWith('No order')) && <div className="sugg" data-testid="suggested-reply">
              <div className="row between small muted"><span className="row gap6"><Languages size={14} />Suggested reply{foreign ? ` in ${LANGS[chat.lang]}` : ''}</span><span className="ellipsis only-d">{sugg.why}</span></div>
              <div>{foreign && showEnglish ? sugg.english : sugg.text}</div>
              <div className="row gap6 wrap">
                <button className="btn primary sm" onClick={() => send(sugg.text, foreign ? sugg.english : undefined)}><Send size={13} />Send{foreign ? ` in ${LANGS[chat.lang]}` : ''}</button>
                <button className="btn sm" onClick={() => setText(sugg.text)}>Edit first</button>
                {foreign && <button className="btn sm ghost" onClick={() => setShowEnglish(v => !v)} aria-pressed={showEnglish}>{showEnglish ? `Show ${LANGS[chat.lang]}` : 'Show in English'}</button>}
              </div>
            </div>}
            <form className="row" onSubmit={e => { e.preventDefault(); send() }}>
              <button type="button" className="btn ghost icon" aria-label="Attach a file"><Paperclip size={17} /></button>
              <label className="field grow"><input value={text} onChange={e => setText(e.target.value)} placeholder={`Reply on ${CHANNELS[chat.channel].name}`} aria-label="Message" /></label>
              <button className="btn primary icon" aria-label="Send message"><Send size={16} /></button>
            </form>
          </div>
        </> : <div className="empty" style={{ margin: 'auto' }}>Select a chat to read it.</div>}
      </div>

      <div className="c-info">
        {cu && <div className="grow" style={{ overflowY: 'auto' }}>
          <div className="sec col" style={{ alignItems: 'center', gap: 8, textAlign: 'center' }}><Avatar name={cu.name} hue={cu.hue} size="lg" /><div><div style={{ fontWeight: 600 }}>{cu.name}</div><div className="small muted">{cu.city}, {cu.country}</div></div>
            <div className="row gap6">{cu.tags.map(t => <span key={t} className="tag">{t}</span>)}</div></div>
          <div className="sec kv" style={{ gridTemplateColumns: '80px 1fr' }}><span>Phone</span><span className="num">{cu.phone}</span><span>Email</span><span className="ellipsis">{cu.email}</span><span>Orders</span><span className="num">{theirOrders.length ? cu.orders : 0}</span><span>Spent</span><span className="num">{money(cu.spent)}</span></div>
          <div className="sec"><h3 style={{ marginBottom: 10 }}>Recent orders</h3>
            {theirOrders.length ? <div className="col" style={{ gap: 8 }}>{theirOrders.map(o => <button key={o.id} className="card row" style={{ padding: 10, width: '100%' }} onClick={() => openOrder(o.id)}><ShoppingBag size={15} className="faint" /><span className="grow"><b className="num" style={{ fontWeight: 550 }}>#{o.num}</b><span className="small muted" style={{ display: 'block' }}>{money(o.total, 2)}</span></span><StatusBadge s={o.status} /></button>)}</div>
              : <p className="small muted">No orders yet. Create one right from this chat.</p>}</div>
        </div>}
      </div>
    </div>
  )
}
