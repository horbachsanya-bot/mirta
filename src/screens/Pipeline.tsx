import { useState } from 'react'
import { Kanban, List, Search, CalendarClock, MessageCircle } from 'lucide-react'
import { STAGES, TEAM, customer, money, agoText } from '../data'
import { useStore, Seg, Channel, Avatar, Badge } from '../ui'

export default function Pipeline() {
  const { deals, moveDeal, openChat, toast } = useStore()
  const member = (id: string) => TEAM.find(m => m.id === id)   // a chat card may have no owner yet
  const [view, setView] = useState<'board' | 'list'>('board')
  const [q, setQ] = useState('')
  const [mgr, setMgr] = useState('')
  const [drag, setDrag] = useState<string | null>(null)
  const [over, setOver] = useState<string | null>(null)
  const list = deals.filter(d => (!mgr || d.managerId === mgr) && (!q || (d.title + customer(d.customerId).name).toLowerCase().includes(q.toLowerCase())))
  const open = list.filter(d => d.stage !== 'won')
  const drop = (stage: string) => { if (drag) { const d = deals.find(x => x.id === drag); if (d && d.stage !== stage) { moveDeal(drag, stage); toast(`Moved to ${STAGES.find(s => s.id === stage)!.label}`) } } setDrag(null); setOver(null) }

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 300, minWidth: 160 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Search requests" aria-label="Search requests" /></label>
        <select className="btn" value={mgr} onChange={e => setMgr(e.target.value)} aria-label="Manager"><option value="">All managers</option>{TEAM.slice(0, 3).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <span className="grow" />
        <span className="small muted only-d num">{open.length} open, {money(open.reduce((s, d) => s + d.value, 0))} expected</span>
        <Seg value={view} onChange={setView} options={[{ value: 'board', label: <><Kanban size={14} />Board</> }, { value: 'list', label: <><List size={14} />List</> }]} />
      </div>
      {view === 'board' ? (
        <div className="grow" style={{ minHeight: 0 }}><div className="board">
          {STAGES.map(st => { const ds = list.filter(d => d.stage === st.id); return (
            <section key={st.id} className={'stage' + (over === st.id ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(st.id) }} onDragLeave={() => setOver(o => o === st.id ? null : o)} onDrop={() => drop(st.id)}>
              <div className="stage-h"><Badge tone={st.tone}>{st.label}</Badge><span className="small muted num">{ds.length}</span><span className="grow" /><span className="small num" style={{ fontWeight: 550 }}>{money(ds.reduce((s, d) => s + d.value, 0))}</span></div>
              <div className="stage-b">
                {ds.map(d => { const c = customer(d.customerId), m = member(d.managerId); return (
                  <article key={d.id} className={'deal' + (drag === d.id ? ' drag' : '')} draggable onDragStart={e => { setDrag(d.id); e.dataTransfer.effectAllowed = 'move' }} onDragEnd={() => { setDrag(null); setOver(null) }}>
                    <div className="row between" style={{ alignItems: 'flex-start' }}><b style={{ fontWeight: 550 }}>{d.title}</b><Channel id={d.channel} label={false} /></div>
                    <div className="small muted">{c.name}, {agoText(d.createdAt)}</div>
                    <div className="row small muted gap6"><CalendarClock size={13} /><span className="ellipsis">{d.next}</span></div>
                    <div className="row between"><span className="num" style={{ fontWeight: 600 }}>{money(d.value)}</span>
                      <span className="row gap6"><select className="btn sm only-m" value={d.stage} onChange={e => moveDeal(d.id, e.target.value)} aria-label="Stage">{STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select>{d.chatId && <button className="btn sm ghost" onClick={() => openChat(d.chatId!)}><MessageCircle size={13} />Chat</button>}{m ? <Avatar name={m.name} hue={m.hue} size="sm" /> : <span className="tag">Unassigned</span>}</span></div>
                  </article>) })}
                {ds.length === 0 && <p className="small faint" style={{ padding: '18px 8px', textAlign: 'center' }}>Drag a request here</p>}
              </div>
            </section>) })}
        </div></div>
      ) : (
        <div className="grow" style={{ overflow: 'auto' }}>
          <table className="table"><thead><tr><th>Request</th><th>Customer</th><th>Channel</th><th>Stage</th><th>Next step</th><th className="right">Value</th><th>Manager</th></tr></thead>
            <tbody>{list.map(d => { const m = member(d.managerId); return <tr key={d.id} onClick={() => d.chatId && openChat(d.chatId)}><td style={{ fontWeight: 550 }}>{d.title}{d.chatId && <span className="tag" style={{ marginLeft: 8 }}>Chat</span>}</td><td>{customer(d.customerId).name}</td><td><Channel id={d.channel} /></td>
              <td><select className={'badge t-' + STAGES.find(s => s.id === d.stage)!.tone} value={d.stage} onClick={e => e.stopPropagation()} onChange={e => moveDeal(d.id, e.target.value)} aria-label="Stage">{STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></td>
              <td className="muted">{d.next}</td><td className="num right" style={{ fontWeight: 550 }}>{money(d.value)}</td><td><span className="row gap6 muted">{m ? <><Avatar name={m.name} hue={m.hue} size="sm" />{m.name.split(' ')[0]}</> : 'Unassigned'}</span></td></tr> })}</tbody></table>
          <div className="mlist">{list.map(d => <div key={d.id} className="mrow"><Channel id={d.channel} label={false} size="lg" /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{d.title}</b><b className="num">{money(d.value)}</b></span><span className="small muted">{customer(d.customerId).name}</span>
            <span><select className={'badge t-' + STAGES.find(s => s.id === d.stage)!.tone} value={d.stage} onChange={e => moveDeal(d.id, e.target.value)} aria-label="Stage">{STAGES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}</select></span></span></div>)}</div>
        </div>
      )}
    </div>
  )
}
