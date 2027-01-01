import { canPassChat } from '../team'
import { useState } from 'react'
import { priceNow } from '../stock'
import { Kanban, List, Search, CalendarClock, MessageCircle, X, Plus } from 'lucide-react'
import { PIPELINES, MAIN_PIPE, pipeOf, TEAM, MANAGERS, CUSTOMERS, CHANNELS, CHANNEL_IDS, ME, LOST_REASONS, customer, place, money, agoText, dayLabel, chatDeal, type Deal, type ChannelId } from '../data'
import { useStore, useSort, useQuick, Seg, Channel, Avatar, Badge, Drawer, Modal } from '../ui'
import { t, cur, toShown, fromField } from '../i18n'

// A chat card's title is an order number, product names ("Glass ornament × 2, …") or the buyer's own words: only the first two are translated.
const dealTitle = (d: { title: string; chatId?: string }) => !d.chatId || d.title.startsWith('Order #') ? t(d.title) : d.title.replace(/(.+?)( × \d+)(, |$)/g, (_, n, q, s) => t(n) + q + s)   // a product name may hold a comma itself

export default function Pipeline() {
  const store = useStore(), { moveDeal, patchDeal, addDeal, patchChat, openChat, newOrder, toast, chats, orders } = store
  // Lost chats are not deals for the forecast, but the board shows them in their own column so nothing disappears when a sale falls through.
  const lostChats = chats.filter(c => c.stage === 'lost').flatMap(c => { const d = chatDeal({ ...c, stage: 'new' }, orders, p => priceNow(store.promos, p)); return d ? [{ ...d, stage: 'lost', next: c.lostReason ? 'Lost: ' + LOST_REASONS[c.lostReason] : 'Lost' }] : [] })
  const deals: Deal[] = [...store.deals.map(d => d.stage === 'lost' && !d.chatId && d.lostReason ? { ...d, next: 'Lost: ' + LOST_REASONS[d.lostReason] } : d), ...lostChats]
  const amount = (v: string, was = 0) => { const n = fromField(Number(v.replace(/\s/g, '').replace(',', '.')), was); return n >= 0 ? n : NaN }   // typed in the shown currency
  const [pipeId, choose] = useState(() => localStorage.getItem('mirta-pipe') ?? MAIN_PIPE), pipe = pipeOf({ pipe: pipeId })
  const setPipe = (id: string) => { choose(id); localStorage.setItem('mirta-pipe', id) }
  const blank = { pipe: pipe.id, title: '', customerId: CUSTOMERS.find(c => !c.mergedInto)!.id, channel: 'instagram' as ChannelId, value: '', managerId: ME.id, next: '' }
  const [form, setForm] = useState<typeof blank | null>(null)
  useQuick('deal', () => setForm(blank))
  const saveNew = () => { if (!form) return; const v = form.value.trim() ? amount(form.value) : 0
    if (!form.title.trim()) return toast(t('Give the deal a name')); if (Number.isNaN(v)) return toast(t('Enter the amount as a number'))
    addDeal({ title: form.title.trim(), customerId: form.customerId, channel: form.channel, value: v, pipe: form.pipe, stage: pipeOf(form).stages[0].id, managerId: form.managerId, next: form.next.trim() || 'Agree on the next step' }); setForm(null); setPipe(form.pipe); toast(t('The deal is added to “{0}”', t(pipeOf(form).stages[0].label))) }
  const colsOf = (d: Pick<Deal, 'pipe'>) => [...pipeOf(d).stages, { id: 'lost', label: 'Lost', tone: 'red' }], COLS = colsOf({ pipe: pipe.id }), col = (id: string) => COLS.find(x => x.id === id) ?? COLS[0]
  const [openId, setOpenId] = useState<string | null>(null), shown = deals.find(d => d.id === openId)
  const member = (id: string) => TEAM.find(m => m.id === id)   // a chat card may have no owner yet
  const [view, setView] = useState<'board' | 'list'>('board')
  const [q, setQ] = useState('')
  const [mgr, setMgr] = useState('')
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const sort = useSort<typeof deals[0]>({ title: dealTitle, buyer: d => customer(d.customerId).name, channel: d => d.channel, stage: d => COLS.findIndex(s => s.id === d.stage), value: d => d.value, mgr: d => member(d.managerId)?.name ?? '' })
  const found = deals.filter(d => (!mgr || d.managerId === mgr) && (!q || (d.title + dealTitle(d) + customer(d.customerId).name).toLowerCase().includes(q.toLowerCase()))), list = sort.sorted(found.filter(d => pipeOf(d) === pipe))
  const open = list.filter(d => d.stage !== 'won' && d.stage !== 'lost')
  // Losing a deal asks why first; nothing moves until a reason is picked, so closing the question leaves the deal where it was.
  const [losing, setLosing] = useState<string | null>(null)
  const move = (id: string, stage: string, say = false) => { if (stage === 'lost') return setLosing(id); moveDeal(id, stage); if (say) toast(t('Moved to {0}', t(col(stage).label))) }
  const lose = (reason?: string) => { const d = deals.find(x => x.id === losing); setLosing(null); if (!d) return
    if (d.chatId) patchChat(d.chatId, { stage: 'lost', lostReason: reason }); else { moveDeal(d.id, 'lost'); if (reason) patchDeal(d.id, { lostReason: reason }) }
    toast(t('Moved to {0}', t(reason ? 'Lost: ' + LOST_REASONS[reason] : 'Lost'))) }
  const locked = (d: Deal) => !canPassChat(d.managerId)   // a deal moves, changes and becomes an order only in the hands of its manager or the owner
  const drop = (stage: string) => { if (drag) { const d = deals.find(x => x.id === drag); if (d && d.stage !== stage) move(drag, stage, true) } setDrag(null); setOver(null) }

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="tabs" role="tablist" aria-label={t('Pipelines')} data-testid="pipes">{PIPELINES.map(p => <button key={p.id} role="tab" aria-selected={p === pipe} className={'tab' + (p === pipe ? ' on' : '')} onClick={() => setPipe(p.id)}>{t(p.name)}<span className="count">{found.filter(d => pipeOf(d) === p && d.stage !== 'won' && d.stage !== 'lost').length}</span></button>)}</div>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 300, minWidth: 160 }}><Search size={15} /><input type="search" name="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search requests')} aria-label={t('Search requests')} /></label>
        <select className="btn" value={mgr} onChange={e => setMgr(e.target.value)} aria-label={t('Manager')}><option value="">{t('All managers')}</option>{TEAM.slice(0, 3).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <button className="btn" onClick={() => setForm(blank)}><Plus size={15} />{t('New deal')}</button>
        <span className="grow" />
        <span className="small muted only-d num">{t('{0} open, {1} expected', open.length, money(open.reduce((s, d) => s + d.value, 0)))}</span>
        <Seg value={view} onChange={setView} options={[{ value: 'board', label: <><Kanban size={14} />{t('Board')}</> }, { value: 'list', label: <><List size={14} />{t('List')}</> }]} />
      </div>
      {view === 'board' ? (
        <div className="grow" style={{ minHeight: 0 }}><div className="board six">
          {COLS.map(st => { const ds = list.filter(d => d.stage === st.id); return (
            <section key={st.id} className={'stage' + (over === st.id ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(st.id) }} onDragLeave={() => setOver(o => o === st.id ? null : o)} onDrop={() => drop(st.id)}>
              <div className="stage-h"><Badge tone={st.tone}>{t(st.label)}</Badge><span className="small muted num">{ds.length}</span><span className="grow" /><span className="small num" style={{ fontWeight: 550, whiteSpace: 'nowrap' }}>{money(ds.reduce((s, d) => s + d.value, 0))}</span></div>
              <div className="stage-b">
                {ds.map(d => { const c = customer(d.customerId), m = member(d.managerId); return (
                  <article key={d.id} className={'deal' + (drag === d.id ? ' drag' : '')} onClick={() => setOpenId(d.id)} draggable={!locked(d)} onDragStart={e => { setDrag(d.id); e.dataTransfer.effectAllowed = 'move' }} onDragEnd={() => { setDrag(null); setOver(null) }}>
                    <div className="row between" style={{ alignItems: 'flex-start' }}><b style={{ fontWeight: 550 }}>{dealTitle(d)}</b><Channel id={d.channel} label={false} /></div>
                    <div className="small muted">{c.name}, {agoText(d.createdAt)}</div>
                    <div className="row small muted gap6"><CalendarClock size={13} /><span className="ellipsis">{t(d.next)}</span></div>
                    <div className="row between deal-foot">{d.value ? <span className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{money(d.value)}</span> : <span className="small faint ellipsis" style={{ minWidth: 0 }} title={t('No amount yet')}>{t('No amount yet')}</span>}
                      <span className="row gap6"><select className="btn sm only-m" value={d.stage} disabled={locked(d)} onClick={e => e.stopPropagation()} onChange={e => move(d.id, e.target.value)} aria-label={t('Stage')}>{COLS.map(s => <option key={s.id} value={s.id}>{t(s.label)}</option>)}</select>{d.chatId && <button className="btn sm ghost icon" title={t('Open chat')} aria-label={t('Open chat')} onClick={e => { e.stopPropagation(); openChat(d.chatId!) }}><MessageCircle size={14} /></button>}{m ? <span title={m.name}><Avatar name={m.name} hue={m.hue} size="sm" /></span> : <span className="no-owner" title={t('Unassigned')} aria-label={t('Unassigned')}>?</span>}</span></div>
                  </article>) })}
                {ds.length === 0 && <p className="small faint" style={{ padding: '18px 8px', textAlign: 'center' }}>{t('Drag a request here')}</p>}
              </div>
            </section>) })}
        </div></div>
      ) : (
        <div className="grow" style={{ overflow: 'auto' }}>
          <table className="table"><thead><tr>{sort.th('title', t('Request'))}{sort.th('buyer', t('Customer'))}{sort.th('channel', t('Channel'))}{sort.th('stage', t('Stage'))}<th>{t('Next step')}</th>{sort.th('value', t('Value'), true)}{sort.th('mgr', t('Manager'))}</tr></thead>
            <tbody>{list.map(d => { const m = member(d.managerId); return <tr key={d.id} onClick={() => setOpenId(d.id)}><td style={{ fontWeight: 550 }}>{dealTitle(d)}{d.chatId && <span className="tag" style={{ marginLeft: 8 }}>{t('Chat')}</span>}</td><td>{customer(d.customerId).name}</td><td><Channel id={d.channel} /></td>
              <td><select className={'badge t-' + col(d.stage).tone} value={d.stage} disabled={locked(d)} onClick={e => e.stopPropagation()} onChange={e => move(d.id, e.target.value)} aria-label={t('Stage')}>{COLS.map(s => <option key={s.id} value={s.id}>{t(s.label)}</option>)}</select></td>
              <td className="muted">{t(d.next)}</td><td className="num right" style={{ fontWeight: 550 }}>{money(d.value)}</td><td><span className="row gap6 muted">{m ? <><Avatar name={m.name} hue={m.hue} size="sm" />{m.name.split(' ')[0]}</> : t('Unassigned')}</span></td></tr> })}</tbody></table>
          <div className="mlist">{list.map(d => <div key={d.id} className="mrow" onClick={() => setOpenId(d.id)}><Channel id={d.channel} label={false} size="lg" /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{dealTitle(d)}</b><b className="num">{money(d.value)}</b></span><span className="small muted">{customer(d.customerId).name}</span>
            <span><select className={'badge t-' + col(d.stage).tone} value={d.stage} disabled={locked(d)} onClick={e => e.stopPropagation()} onChange={e => move(d.id, e.target.value)} aria-label={t('Stage')}>{COLS.map(s => <option key={s.id} value={s.id}>{t(s.label)}</option>)}</select></span></span></div>)}</div>
        </div>
      )}
      {shown && (() => { const d = shown, c = customer(d.customerId), m = member(d.managerId); return (
        <Drawer onClose={() => setOpenId(null)}>
          <div className="sec row deal-head" style={{ alignItems: 'flex-start' }}>
            <div className="grow" style={{ minWidth: 0 }}><h1 style={{ overflowWrap: 'anywhere' }}>{dealTitle(d)}</h1><div className="small muted row gap6" style={{ marginTop: 4 }}><Channel id={d.channel} /><span>{t('created {0}', agoText(d.createdAt))}</span></div></div>
            <select className={'badge t-' + col(d.stage).tone} value={d.stage} disabled={locked(d)} onChange={e => move(d.id, e.target.value)} aria-label={t('Stage')}>{COLS.map(x => <option key={x.id} value={x.id}>{t(x.label)}</option>)}</select>
            <button className="btn ghost icon" onClick={() => setOpenId(null)} aria-label={t('Close')}><X size={18} /></button>
          </div>
          <div className="sec kv" data-testid="deal-card" style={{ gridTemplateColumns: '130px 1fr', alignItems: 'center' }}>
            <span>{t('Value')}</span>{d.chatId ? <span><b className="num" style={{ fontWeight: 600 }}>{d.value ? money(d.value) : t('No amount yet')}</b> <span className="small muted">{t('counted from the chat')}</span></span>
              : <label className="field" style={{ maxWidth: 200 }}><input key={d.id + d.value} disabled={locked(d)} inputMode="decimal" defaultValue={d.value ? String(Math.round(toShown(d.value) * 100) / 100) : ''} placeholder={t('Amount, {0}', cur())} aria-label={t('Amount, {0}', cur())}
                  onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} onBlur={e => { const v = e.target.value.trim() ? amount(e.target.value, d.value) : 0; if (Number.isNaN(v)) { toast(t('Enter the amount as a number')); e.target.value = d.value ? String(toShown(d.value)) : '' } else if (Math.abs(v - d.value) > 1e-6) patchDeal(d.id, { value: v }) }} /></label>}
            <span>{t('Pipeline')}</span>{d.chatId ? <span>{t(pipeOf(d).name)} <span className="small muted">{t('chats sell through the main one')}</span></span>
              : <select className="btn" style={{ justifySelf: 'start' }} disabled={locked(d)} aria-label={t('Pipeline')} value={pipeOf(d).id} onChange={e => { const p = pipeOf({ pipe: e.target.value }); patchDeal(d.id, { pipe: p.id, ...(d.stage === 'won' || d.stage === 'lost' ? {} : { stage: p.stages[0].id }) }); setPipe(p.id); toast(t('Moved to {0}', t(p.name))) }}>{PIPELINES.map(p => <option key={p.id} value={p.id}>{t(p.name)}</option>)}</select>}
            <span>{t('Next step')}</span>{d.chatId || d.stage === 'lost' ? <span>{t(d.next)}</span>
              : <label className="field"><input key={d.id} disabled={locked(d)} defaultValue={t(d.next)} aria-label={t('Next step')} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} onBlur={e => { const v = e.target.value.trim(); if (v && v !== t(d.next)) patchDeal(d.id, { next: v }) }} /></label>}
            {d.stage === 'lost' && <><span>{t('Why it was lost')}</span><select className="btn" style={{ justifySelf: 'start' }} disabled={locked(d)} aria-label={t('Why it was lost')} value={(d.chatId ? chats.find(c => c.id === d.chatId)?.lostReason : d.lostReason) ?? ''}
              onChange={e => d.chatId ? patchChat(d.chatId, { lostReason: e.target.value || undefined }) : patchDeal(d.id, { lostReason: e.target.value || undefined })}><option value="">{t('Not stated')}</option>{Object.entries(LOST_REASONS).map(([k, v]) => <option key={k} value={k}>{t(v)}</option>)}</select></>}
            <span>{t('Manager')}</span><select className="btn" style={{ justifySelf: 'start' }} aria-label={t('Manager')} value={d.managerId} disabled={locked(d)} title={locked(d) ? t('Only the manager of this deal or the owner can hand it over') : undefined} onChange={e => d.chatId ? patchChat(d.chatId, { managerId: e.target.value || undefined }) : patchDeal(d.id, { managerId: e.target.value })}>
              {(d.chatId || !m) && <option value="">{t('Unassigned')}</option>}{MANAGERS.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            <span>{t('Customer')}</span><span><span className="row gap6"><Avatar name={c.name} hue={c.hue} size="sm" />{c.name}</span></span>
            <span>{t('City')}</span><span>{place(c) || '—'}</span>
            <span>{t('Phone')}</span><span className="num">{c.phone || '—'}</span>
            <span>{t('Created')}</span><span className="num">{dayLabel(d.createdAt)}</span>
          </div>
          <div className="sec row gap6 wrap">
            {d.chatId && <button className="btn" onClick={() => { setOpenId(null); openChat(d.chatId!) }}><MessageCircle size={15} />{t('Open chat')}</button>}
            {!locked(d) && <button className="btn primary" onClick={() => { setOpenId(null); newOrder(d.customerId, d.chatId ? { chatId: d.chatId } : undefined) }}><Plus size={15} />{t('Create order')}</button>}
            {locked(d) && <span className="small muted" data-testid="deal-locked">{t('{0} works on this deal. Only they or the owner can change it or create an order from it.', m?.name ?? '')}</span>}
          </div>
          {!d.chatId && <p className="sec small muted">{t('This deal was added by hand: it has no chat.')}</p>}
        </Drawer>) })()}
      {losing && <Modal top onClose={() => setLosing(null)} title={t('Why was the deal lost?')}>
        <div className="sec col" style={{ gap: 6 }} data-testid="lost-why">{Object.entries(LOST_REASONS).map(([k, v]) => <button key={k} className="btn" style={{ justifyContent: 'flex-start' }} onClick={() => lose(k)}>{t(v).replace(/^./, c => c.toUpperCase())}</button>)}</div>
        <div className="sec row gap6" style={{ justifyContent: 'flex-end' }}><button className="btn ghost" onClick={() => setLosing(null)}>{t('Cancel')}</button><button className="btn" onClick={() => lose()}>{t('Without a reason')}</button></div>
      </Modal>}
      {form && <Modal onClose={() => setForm(null)} title={t('New deal')}>
        <div className="sec col" style={{ gap: 10 }} data-testid="deal-form">
          <label><span className="label">{t('Pipeline')}</span><select className="btn" style={{ width: '100%' }} value={form.pipe} onChange={e => setForm({ ...form, pipe: e.target.value })}>{PIPELINES.map(p => <option key={p.id} value={p.id}>{t(p.name)}</option>)}</select></label>
          <label className="field"><input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder={t('Name, for example: 40 mugs')} aria-label={t('Name')} /></label>
          <div className="row gap6 wrap"><select className="btn grow" value={form.customerId} onChange={e => setForm({ ...form, customerId: e.target.value })} aria-label={t('Customer')}>{CUSTOMERS.filter(c => !c.mergedInto).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            <select className="btn" value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value as ChannelId })} aria-label={t('Channel')}>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select></div>
          <div className="row gap6 wrap"><label className="field" style={{ width: 170 }}><input inputMode="decimal" value={form.value} onChange={e => setForm({ ...form, value: e.target.value })} placeholder={t('Amount, {0}', cur())} aria-label={t('Amount, {0}', cur())} /></label>
            <select className="btn" value={form.managerId} onChange={e => setForm({ ...form, managerId: e.target.value })} aria-label={t('Manager')}>{MANAGERS.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
          <label className="field"><input value={form.next} onChange={e => setForm({ ...form, next: e.target.value })} onKeyDown={e => e.key === 'Enter' && saveNew()} placeholder={t('Next step, for example: send the price list')} aria-label={t('Next step')} /></label>
        </div>
        <div className="sec row gap6" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={() => setForm(null)}>{t('Cancel')}</button><button className="btn primary" onClick={saveNew}>{t('Add the deal')}</button></div>
      </Modal>}
    </div>
  )
}
