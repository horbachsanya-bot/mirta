import { useState } from 'react'
import { Kanban, List, Search, CalendarClock, MessageCircle } from 'lucide-react'
import { STAGES, TEAM, customer, money, agoText } from '../data'
import { useStore, useSort, Seg, Channel, Avatar, Badge } from '../ui'
import { t } from '../i18n'

// A chat card's title is an order number, product names ("Glass ornament × 2, …") or the buyer's own words: only the first two are translated.
const dealTitle = (d: { title: string; chatId?: string }) => !d.chatId || d.title.startsWith('Order #') ? t(d.title) : d.title.replace(/(.+?)( × \d+)(, |$)/g, (_, n, q, s) => t(n) + q + s)   // a product name may hold a comma itself

export default function Pipeline() {
  const { deals, moveDeal, openChat, toast } = useStore()
  const member = (id: string) => TEAM.find(m => m.id === id)   // a chat card may have no owner yet
  const [view, setView] = useState<'board' | 'list'>('board')
  const [q, setQ] = useState('')
  const [mgr, setMgr] = useState('')
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const sort = useSort<typeof deals[0]>({ title: dealTitle, buyer: d => customer(d.customerId).name, channel: d => d.channel, stage: d => STAGES.findIndex(s => s.id === d.stage), value: d => d.value, mgr: d => member(d.managerId)?.name ?? '' })
  const list = sort.sorted(deals.filter(d => (!mgr || d.managerId === mgr) && (!q || (d.title + dealTitle(d) + customer(d.customerId).name).toLowerCase().includes(q.toLowerCase()))))
  const open = list.filter(d => d.stage !== 'won')
  const drop = (stage: string) => { if (drag) { const d = deals.find(x => x.id === drag); if (d && d.stage !== stage) { moveDeal(drag, stage); toast(t('Moved to {0}', t(STAGES.find(s => s.id === stage)!.label))) } } setDrag(null); setOver(null) }

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 300, minWidth: 160 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search requests')} aria-label={t('Search requests')} /></label>
        <select className="btn" value={mgr} onChange={e => setMgr(e.target.value)} aria-label={t('Manager')}><option value="">{t('All managers')}</option>{TEAM.slice(0, 3).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <span className="grow" />
        <span className="small muted only-d num">{t('{0} open, {1} expected', open.length, money(open.reduce((s, d) => s + d.value, 0)))}</span>
        <Seg value={view} onChange={setView} options={[{ value: 'board', label: <><Kanban size={14} />{t('Board')}</> }, { value: 'list', label: <><List size={14} />{t('List')}</> }]} />
      </div>
      {view === 'board' ? (
        <div className="grow" style={{ minHeight: 0 }}><div className="board">
          {STAGES.map(st => { const ds = list.filter(d => d.stage === st.id); return (
            <section key={st.id} className={'stage' + (over === st.id ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(st.id) }} onDragLeave={() => setOver(o => o === st.id ? null : o)} onDrop={() => drop(st.id)}>
              <div className="stage-h"><span className="ellipsis" style={{ minWidth: 0 }}><Badge tone={st.tone}>{t(st.label)}</Badge></span><span className="small muted num">{ds.length}</span><span className="grow" /><span className="small num" style={{ fontWeight: 550, whiteSpace: 'nowrap' }}>{money(ds.reduce((s, d) => s + d.value, 0))}</span></div>
              <div className="stage-b">
                {ds.map(d => { const c = customer(d.customerId), m = member(d.managerId); return (
                  <article key={d.id} className={'deal' + (drag === d.id ? ' drag' : '')} draggable onDragStart={e => { setDrag(d.id); e.dataTransfer.effectAllowed = 'move' }} onDragEnd={() => { setDrag(null); setOver(null) }}>
                    <div className="row between" style={{ alignItems: 'flex-start' }}><b style={{ fontWeight: 550 }}>{dealTitle(d)}</b><Channel id={d.channel} label={false} /></div>
                    <div className="small muted">{c.name}, {agoText(d.createdAt)}</div>
                    <div className="row small muted gap6"><CalendarClock size={13} /><span className="ellipsis">{t(d.next)}</span></div>
                    <div className="row between deal-foot">{d.value ? <span className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{money(d.value)}</span> : <span className="small faint">{t('No amount yet')}</span>}
                      <span className="row gap6"><select className="btn sm only-m" value={d.stage} onChange={e => moveDeal(d.id, e.target.value)} aria-label={t('Stage')}>{STAGES.map(s => <option key={s.id} value={s.id}>{t(s.label)}</option>)}</select>{d.chatId && <button className="btn sm ghost" onClick={() => openChat(d.chatId!)}><MessageCircle size={13} />{t('Chat')}</button>}{m ? <span title={m.name}><Avatar name={m.name} hue={m.hue} size="sm" /></span> : <span className="no-owner" title={t('Unassigned')} aria-label={t('Unassigned')}>?</span>}</span></div>
                  </article>) })}
                {ds.length === 0 && <p className="small faint" style={{ padding: '18px 8px', textAlign: 'center' }}>{t('Drag a request here')}</p>}
              </div>
            </section>) })}
        </div></div>
      ) : (
        <div className="grow" style={{ overflow: 'auto' }}>
          <table className="table"><thead><tr>{sort.th('title', t('Request'))}{sort.th('buyer', t('Customer'))}{sort.th('channel', t('Channel'))}{sort.th('stage', t('Stage'))}<th>{t('Next step')}</th>{sort.th('value', t('Value'), true)}{sort.th('mgr', t('Manager'))}</tr></thead>
            <tbody>{list.map(d => { const m = member(d.managerId); return <tr key={d.id} onClick={() => d.chatId && openChat(d.chatId)}><td style={{ fontWeight: 550 }}>{dealTitle(d)}{d.chatId && <span className="tag" style={{ marginLeft: 8 }}>{t('Chat')}</span>}</td><td>{customer(d.customerId).name}</td><td><Channel id={d.channel} /></td>
              <td><select className={'badge t-' + STAGES.find(s => s.id === d.stage)!.tone} value={d.stage} onClick={e => e.stopPropagation()} onChange={e => moveDeal(d.id, e.target.value)} aria-label={t('Stage')}>{STAGES.map(s => <option key={s.id} value={s.id}>{t(s.label)}</option>)}</select></td>
              <td className="muted">{t(d.next)}</td><td className="num right" style={{ fontWeight: 550 }}>{money(d.value)}</td><td><span className="row gap6 muted">{m ? <><Avatar name={m.name} hue={m.hue} size="sm" />{m.name.split(' ')[0]}</> : t('Unassigned')}</span></td></tr> })}</tbody></table>
          <div className="mlist">{list.map(d => <div key={d.id} className="mrow"><Channel id={d.channel} label={false} size="lg" /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{dealTitle(d)}</b><b className="num">{money(d.value)}</b></span><span className="small muted">{customer(d.customerId).name}</span>
            <span><select className={'badge t-' + STAGES.find(s => s.id === d.stage)!.tone} value={d.stage} onChange={e => moveDeal(d.id, e.target.value)} aria-label={t('Stage')}>{STAGES.map(s => <option key={s.id} value={s.id}>{t(s.label)}</option>)}</select></span></span></div>)}</div>
        </div>
      )}
    </div>
  )
}
