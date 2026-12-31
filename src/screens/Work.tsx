// Sections taken from the reference menu. Data and rules: src/work.ts. Demo only: nothing is sent, signed or charged.
import { useRef, useState, type ReactNode } from 'react'
import { Search, Star, ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { t, tn, dateLocale } from '../i18n'
import { payKey, dueOf, PIPELINES, pipeOf, NOW, DAY, TEAM, MANAGERS, customer, money, dayLabel, clock, ago } from '../data'
import { Filters, useSort, Avatar, Badge, Seg, Mark, useStore, useQuick } from '../ui'
import { AUTO_LOG } from '../automations'
import { TASK_KINDS, taskBucket, calendarItems, COMPANIES, companyStats, SEQUENCES, PROPOSALS, PROPOSAL_STATUS, CONTRACTS, CONTRACT_STATUS, endsSoon, SERVICES, INVOICE_STATUS, invoices, payments, forecast, stageLabel, activity,
  type Task, type TaskBucket, type Company, type Proposal, type Contract, type Service, type ForecastRow, type Act } from '../work'

type Col<T> = { h: string; c: (r: T) => ReactNode; right?: boolean; lab?: boolean; s?: (r: T) => number | string }   // s: the value the column sorts by; lab: a bare number that needs its column name on a phone
/** One list, drawn as a table on a wide screen and as rows on a phone: first column is the title, the last one sits on the right. */
export function Rows<T>({ rows, cols, id, onOpen, none }: { rows: T[]; cols: Col<T>[]; id: (r: T) => string; onOpen?: (r: T) => void; none: string }) {
  const sort = useSort<T>(Object.fromEntries(cols.flatMap((c, i) => c.s ? [[String(i), c.s]] : [])))
  if (!rows.length) return <div className="empty">{t(none)}</div>
  rows = sort.sorted(rows)
  const mid = cols.slice(1, -1), last = cols[cols.length - 1]
  return <>
    <table className="table"><thead><tr>{cols.map((c, i) => c.s ? sort.th(String(i), t(c.h), c.right) : <th key={i} className={c.right ? 'right' : ''}>{t(c.h)}</th>)}</tr></thead>
      <tbody>{rows.map(r => <tr key={id(r)} onClick={onOpen && (() => onOpen(r))} style={onOpen ? undefined : { cursor: 'default' }}>{cols.map((c, i) => <td key={i} className={c.right ? 'num right' : ''}>{c.c(r)}</td>)}</tr>)}</tbody></table>
    <div className="mlist">{rows.map(r => <div key={id(r)} className="mrow" onClick={onOpen && (() => onOpen(r))}><span className="grow col gap4" style={{ minWidth: 0 }}>
      <span className="row between" style={{ gap: 10 }}><span style={{ fontWeight: 550, minWidth: 0 }}>{cols[0].c(r)}</span><span className="num" style={{ flex: 'none' }}>{last.lab && <span className="small muted" style={{ fontWeight: 400 }}>{t(last.h)}: </span>}{last.c(r)}</span></span>
      <span className="row small muted" style={{ flexWrap: 'wrap', gap: '4px 12px' }}>{mid.map((c, i) => <span key={i}>{c.lab && t(c.h) + ': '}{c.c(r)}</span>)}</span></span></div>)}</div>
  </>
}
function Tabs<T extends string>({ value, onChange, items }: { value: T; onChange: (v: T) => void; items: [T, string, number][] }) {
  return <div className="tabs" role="tablist">{items.map(([v, l, n]) => <button key={v} role="tab" aria-selected={value === v} className={'tab' + (value === v ? ' on' : '')} onClick={() => onChange(v)}>{t(l)}<span className="count">{n}</span></button>)}</div>
}
export const Page = ({ children }: { children: ReactNode }) => <div className="col" style={{ height: '100%' }}>{children}</div>
export const Body = ({ children }: { children: ReactNode }) => <div className="grow" style={{ overflow: 'auto' }}>{children}</div>
export const Find = ({ q, set, hint, short = hint }: { q: string; set: (s: string) => void; hint: string; short?: string }) => <label className="field grow" style={{ maxWidth: 320, minWidth: 180 }}><Search size={15} /><input type="search" name="search" autoComplete="off" value={q} onChange={e => set(e.target.value)} placeholder={t(short)} title={t(hint)} aria-label={t(hint)} /></label>
const Owners = ({ v, set }: { v: string; set: (s: string) => void }) => <select className="btn" value={v} onChange={e => set(e.target.value)} aria-label={t('Manager')}><option value="">{t('All owners')}</option>{MANAGERS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
const Who = ({ id }: { id: string }) => { const m = TEAM.find(x => x.id === id); return m ? <span className="row gap6"><Avatar name={m.name} hue={m.hue} size="sm" /><span className="ellipsis">{m.name}</span></span> : null }
const whoName = (id: string) => TEAM.find(x => x.id === id)?.name ?? ''
export const has = (text: string, q: string) => !q || text.toLowerCase().includes(q.toLowerCase())
export const Demo = ({ children }: { children: string }) => <span className="small muted only-d">{t(children)}</span>
const Kpi = ({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: ReactNode; tone?: string }) => <div className="card kpi-card"><span className="small muted">{t(label)}</span><div className="big num" style={{ margin: '8px 0 2px', color: tone }}>{value}</div><span className="small muted">{sub}</span></div>

export function Tasks() {
  const { tasks, toggleTask, addTask } = useStore()
  const [tab, setTab] = useState<TaskBucket | 'open'>('open'), [who, setWho] = useState(''), [q, setQ] = useState(''), [title, setTitle] = useState('')
  const mine = tasks.filter(x => (!who || x.managerId === who) && has(t(x.title), q)), n = (b: TaskBucket) => mine.filter(x => taskBucket(x) === b).length
  const list = mine.filter(x => tab === 'open' ? !x.done : taskBucket(x) === tab).sort((a, b) => a.due - b.due)
  const add = () => { if (title.trim()) { addTask(title.trim()); setTitle(''); setTab('today') } }
  const newTask = useRef<HTMLInputElement>(null); useQuick('task', () => newTask.current?.focus())
  return <Page>
    <Tabs value={tab} onChange={setTab} items={[['open', 'Open', mine.length - n('done')], ['today', 'Today', n('today')], ['overdue', 'Overdue', n('overdue')], ['upcoming', 'Upcoming', n('upcoming')], ['done', 'Done', n('done')]]} />
    <div className="toolbar"><Find q={q} set={setQ} hint="Search tasks" /><Owners v={who} set={setWho} /><span className="grow" />
      <label className="field" style={{ minWidth: 220 }}><input ref={newTask} value={title} onChange={e => setTitle(e.target.value)} onKeyDown={e => e.key === 'Enter' && add()} placeholder={t('New task for today')} aria-label={t('New task for today')} /></label>
      <button className="btn primary" onClick={add} disabled={!title.trim()}><Plus size={15} />{t('Add task')}</button></div>
    <Body><Rows<Task> rows={list} id={x => x.id} none="No tasks here" cols={[
      { h: 'Task', c: x => <span className="row" style={{ gap: 10 }}><input type="checkbox" checked={!!x.done} onChange={() => toggleTask(x.id)} onClick={e => e.stopPropagation()} aria-label={t('Done')} /><span style={x.done ? { textDecoration: 'line-through', color: 'var(--text-3)' } : undefined}>{t(x.title)}</span></span>, s: x => t(x.title) },
      { h: 'Kind', c: x => <span className="muted">{t(TASK_KINDS[x.kind])}</span>, s: x => t(TASK_KINDS[x.kind]) },
      { h: 'Buyer', c: x => x.customerId ? customer(x.customerId).name : '', s: x => x.customerId ? customer(x.customerId).name : '' },
      { h: 'Manager', c: x => <Who id={x.managerId} />, s: x => whoName(x.managerId) },
      { h: 'Due', c: x => taskBucket(x) === 'overdue' ? <Badge tone="red">{dayLabel(x.due)}</Badge> : <span className="num">{dayLabel(x.due)}, {clock(x.due)}</span>, s: x => x.due },
    ]} /></Body>
  </Page>
}

const CAL = { task: ['Task', 'violet'], follow: ['Write again', 'amber'], delivery: ['Delivery', 'teal'], supply: ['From a supplier', 'blue'], move: ['Between warehouses', 'gray'] } as const
export function Calendar() {
  const { tasks, chats, orders, incoming, transfers, go, openOrder, openChat } = useStore(), [off, setOff] = useState(0)
  const mon = new Date(NOW); mon.setHours(0, 0, 0, 0); mon.setDate(mon.getDate() - (mon.getDay() + 6) % 7 + off * 7)
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => { const d = new Date(mon); d.setDate(d.getDate() + i); return d }), items = calendarItems(tasks, chats, orders, NOW, incoming, transfers)
  return <Page>
    <div className="toolbar"><button className="btn icon" onClick={() => setOff(off - 1)} aria-label={t('Previous week')}><ChevronLeft size={16} /></button>
      <button className="btn" onClick={() => setOff(0)} disabled={!off}>{t('This week')}</button>
      <button className="btn icon" onClick={() => setOff(off + 1)} aria-label={t('Next week')}><ChevronRight size={16} /></button>
      <b className="num">{dayLabel(+days[0])} – {dayLabel(+days[6])}</b><span className="grow" />
      {Object.values(CAL).map(([l, tone]) => <Badge key={l} tone={tone}>{t(l)}</Badge>)}</div>
    <Body><div className="cal-week" data-testid="cal-week">{days.map(d => { const list = items.filter(x => new Date(x.at).toDateString() === d.toDateString()), today = d.toDateString() === new Date(NOW).toDateString()
      return <div key={+d} className={'cal-day' + (today ? ' today' : '')}><div className="cal-head"><span className="muted">{d.toLocaleDateString(dateLocale(), { weekday: 'short' })}</span><b className="num">{d.getDate()}</b></div>
        {list.length ? list.map((x, i) => <button key={i} className={'cal-item t-' + CAL[x.kind][1] + (x.done ? ' done' : '')} disabled={x.kind === 'task'} onClick={() => x.kind === 'supply' || x.kind === 'move' ? go('transfers') : x.kind === 'delivery' ? openOrder(x.ref!) : openChat(x.ref!)}>
          <span className="small num">{x.kind === 'delivery' || x.kind === 'supply' || x.kind === 'move' ? t(CAL[x.kind][0]) : clock(x.at)}{x.late && !x.done ? ', ' + t('late') : ''}</span><span>{x.kind === 'follow' ? t('Write to {0}', x.text) : x.kind === 'supply' ? t('Goods: {0} units', x.text) : x.kind === 'move' ? t('Transfer No. {0}', x.text) : t(x.text)}</span></button>)
          : <span className="small faint">{t('Nothing planned')}</span>}</div> })}</div></Body>
  </Page>
}

const SEG: Record<Company['segment'], string> = { Key: 'violet', Regular: 'blue', New: 'green' }
export function Companies() {
  const { orders, deals } = useStore(), [tab, setTab] = useState<'all' | 'fav' | 'deals' | 'supplier'>('all'), [q, setQ] = useState(''), [who, setWho] = useState(''), [, tick] = useState(0)
  const all = COMPANIES.filter(c => has(c.name + c.city, q) && (!who || c.managerId === who)).map(c => ({ c, s: companyStats(c, orders, deals) }))
  const list = all.filter(x => tab === 'all' || (tab === 'fav' ? x.c.fav : tab === 'deals' ? x.s.openDeals > 0 : x.c.kind === 'supplier')).sort((a, b) => b.s.revenue - a.s.revenue)
  return <Page>
    <Tabs value={tab} onChange={setTab} items={[['all', 'All companies', all.length], ['fav', 'Favourites', all.filter(x => x.c.fav).length], ['deals', 'With open deals', all.filter(x => x.s.openDeals > 0).length], ['supplier', 'Suppliers', all.filter(x => x.c.kind === 'supplier').length]]} />
    <div className="toolbar"><Find q={q} set={setQ} hint="Company or city" /><Owners v={who} set={setWho} /><span className="grow" /><Demo>Wholesale buyers and suppliers. Their people are buyer cards.</Demo></div>
    <Body><Rows rows={list} id={x => x.c.id} none="No companies here" cols={[
      { h: 'Company', c: ({ c }) => <span className="row"><Avatar name={c.name} hue={c.hue} /><span><span style={{ fontWeight: 550, display: 'block' }}>{c.name}</span><span className="small muted">{c.city}</span></span></span>, s: ({ c }) => c.name },
      { h: 'Segment', c: ({ c }) => <Badge tone={c.kind === 'supplier' ? 'gray' : SEG[c.segment]} dot={false}>{t(c.kind === 'supplier' ? 'Supplier' : c.segment + ' buyer')}</Badge>, s: ({ c }) => c.kind === 'supplier' ? 'Supplier' : c.segment },
      { h: 'Manager', c: ({ c }) => <Who id={c.managerId} />, s: ({ c }) => whoName(c.managerId) },
      { h: 'People', right: true, c: ({ c }) => c.contacts.length, s: ({ c }) => c.contacts.length },
      { h: 'Open deals', right: true, c: ({ s }) => s.openDeals, s: ({ s }) => s.openDeals },
      { h: 'In work', right: true, c: ({ s }) => s.pipeline ? money(s.pipeline) : '', s: ({ s }) => s.pipeline },
      { h: 'Bought', right: true, c: ({ s }) => s.revenue ? money(s.revenue) : '', s: ({ s }) => s.revenue },
      { h: 'Last activity', c: ({ s }) => <span className="muted">{s.last ? ago(s.last) : ''}</span>, s: ({ s }) => s.last ?? 0 },
      { h: '', c: ({ c }) => <button className="btn icon" onClick={e => { e.stopPropagation(); c.fav = !c.fav; tick(n => n + 1) }} aria-label={t('Favourite')} aria-pressed={!!c.fav}><Star size={15} fill={c.fav ? 'currentColor' : 'none'} /></button> },
    ]} /></Body>
  </Page>
}

export function Sequences() {
  const [, tick] = useState(0)
  return <Body><div className="pad col" style={{ gap: 14 }}>
    <p className="muted" style={{ margin: 0 }}>{t('A chain of messages that goes out by itself and stops when the buyer replies. Demo: switches only, nothing is sent.')}</p>
    <div className="seq-grid">{SEQUENCES.map(s => <div key={s.id} className="card" data-testid="seq"><div className="card-h"><div className="grow"><b>{t(s.name)}</b><div className="small muted">{s.channel}, {s.steps.length} {tn(s.steps.length, 'message', 'messages')}</div></div>
      <button className={'switch' + (s.on ? ' on' : '')} role="switch" aria-checked={s.on} aria-label={t(s.name)} onClick={() => { s.on = !s.on; tick(n => n + 1) }} /></div>
      <div className="card-b col" style={{ gap: 10 }}><span className="muted">{t(s.goal)}</span>
        {s.steps.map(([day, text], i) => <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 10 }}><Badge tone="gray" dot={false}>{day ? t('Day {0}', day) : t('At once')}</Badge><span className="small grow">{t(text)}</span></div>)}
        <div className="row small muted" style={{ gap: 16 }}><span><b className="num" style={{ color: 'var(--text)' }}>{s.enrolled}</b> {t('in the chain')}</span><span><b className="num" style={{ color: 'var(--text)' }}>{Math.round(s.replied / s.enrolled * 100)}%</b> {t('replied')}</span></div></div></div>)}</div>
  </div></Body>
}

export function Proposals() {
  const { toast } = useStore(), [tab, setTab] = useState<Proposal['status'] | 'all'>('all'), [q, setQ] = useState(''), [who, setWho] = useState(''), [, tick] = useState(0)
  const all = PROPOSALS.filter(p => has(t(p.title) + customer(p.customerId).name + p.num, q) && (!who || p.managerId === who)), n = (s: Proposal['status']) => all.filter(p => p.status === s).length
  const send = (p: Proposal) => { p.status = 'sent'; p.at = NOW; tick(x => x + 1); toast(t('Proposal {0} marked as sent', p.num)) }
  return <Page>
    <Tabs value={tab} onChange={setTab} items={[['all', 'All proposals', all.length], ['draft', 'Drafts', n('draft')], ['sent', 'Sent', n('sent')], ['accepted', 'Accepted', n('accepted')], ['declined', 'Declined', n('declined')]]} />
    <div className="toolbar"><Find q={q} set={setQ} hint="Proposal, buyer or number" short="Search proposals" /><Owners v={who} set={setWho} /><span className="grow" /><Demo>An offer for a deal from the pipeline. Demo: no file is made.</Demo></div>
    <Body><Rows<Proposal> rows={all.filter(p => tab === 'all' || p.status === tab)} id={p => p.id} none="No proposals here" cols={[
      { h: 'Proposal', c: p => <span><span style={{ fontWeight: 550, display: 'block' }}>{t(p.title)}</span><span className="small muted num">{p.num}</span></span>, s: p => t(p.title) },
      { h: 'Buyer', c: p => customer(p.customerId).name, s: p => customer(p.customerId).name },
      { h: 'Manager', c: p => <Who id={p.managerId} />, s: p => whoName(p.managerId) },
      { h: 'Status', c: p => <Badge tone={PROPOSAL_STATUS[p.status][1]}>{t(PROPOSAL_STATUS[p.status][0])}</Badge>, s: p => t(PROPOSAL_STATUS[p.status][0]) },
      { h: 'Valid until', c: p => <span className="muted num">{dayLabel(p.validTo)}</span>, s: p => p.validTo },
      { h: '', c: p => p.status === 'draft' ? <button className="btn" onClick={() => send(p)}>{t('Send')}</button> : null },
      { h: 'Amount', right: true, c: p => <b style={{ fontWeight: 550 }}>{money(p.amount)}</b>, s: p => p.amount },
    ]} /></Body>
  </Page>
}

export function Contracts() {
  const [tab, setTab] = useState<Contract['status'] | 'all'>('all'), n = (s: Contract['status']) => CONTRACTS.filter(c => c.status === s).length, co = (id: string) => COMPANIES.find(c => c.id === id)!
  return <Page>
    <Tabs value={tab} onChange={setTab} items={[['all', 'All contracts', CONTRACTS.length], ['signed', 'Signed', n('signed')], ['sent', 'Waiting for signature', n('sent')], ['draft', 'Drafts', n('draft')], ['ended', 'Ended', n('ended')]]} />
    <Body><Rows<Contract> rows={CONTRACTS.filter(c => tab === 'all' || c.status === tab)} id={c => c.id} none="No contracts here" cols={[
      { h: 'Contract', c: c => <span><span style={{ fontWeight: 550, display: 'block' }}>{t(c.title)}</span><span className="small muted num">{c.num}</span></span>, s: c => t(c.title) },
      { h: 'Company', c: c => co(c.companyId).name, s: c => co(c.companyId).name },
      { h: 'Status', c: c => <span className="row gap6"><Badge tone={CONTRACT_STATUS[c.status][1]}>{t(CONTRACT_STATUS[c.status][0])}</Badge>{endsSoon(c) && <Badge tone="amber" dot={false}>{t('Ends soon')}</Badge>}</span>, s: c => t(CONTRACT_STATUS[c.status][0]) },
      { h: 'Term', c: c => <span className="muted num">{new Date(c.from).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })} – {new Date(c.to).toLocaleDateString(dateLocale(), { day: 'numeric', month: 'short', year: 'numeric' })}</span>, s: c => c.to },
      { h: 'Amount', right: true, c: c => <b style={{ fontWeight: 550 }}>{money(c.amount)}</b>, s: c => c.amount },
    ]} /></Body>
  </Page>
}

export function Invoices() {
  const { orders, openOrder } = useStore(), [tab, setTab] = useState<'all' | 'unpaid' | 'overdue' | 'paid'>('all'), [q, setQ] = useState('')
  const all = invoices(orders).filter(x => has(x.no + customer(x.o.customerId).name, q)).sort((a, b) => b.o.createdAt - a.o.createdAt)
  const pick = (k: typeof tab) => all.filter(x => k === 'all' || (k === 'overdue' ? x.overdue : x.status === k)), wait = pick('unpaid').reduce((s, x) => s + dueOf(x.o), 0)
  return <Page>
    <Tabs value={tab} onChange={setTab} items={[['all', 'All invoices', all.length], ['unpaid', 'Waiting for payment', pick('unpaid').length], ['overdue', 'Overdue', pick('overdue').length], ['paid', 'Paid', pick('paid').length]]} />
    <div className="toolbar"><Find q={q} set={setQ} hint="Invoice number or buyer" short="Search invoices" /><span className="grow" /><span className="small muted">{t('Waiting for payment')}: <b className="num" style={{ color: 'var(--text)' }}>{money(wait)}</b></span></div>
    <Body><Rows rows={pick(tab)} id={x => x.o.id} onOpen={x => openOrder(x.o.id)} none="No invoices here" cols={[
      { h: 'Invoice', c: x => <span className="num" style={{ fontWeight: 550 }}>{x.no}</span>, s: x => x.no },
      { h: 'Buyer', c: x => customer(x.o.customerId).name, s: x => customer(x.o.customerId).name },
      { h: 'Issued', c: x => <span className="muted num">{dayLabel(x.o.createdAt)}</span>, s: x => x.o.createdAt },
      { h: 'Status', c: x => <span className="row gap6"><Badge tone={INVOICE_STATUS[x.status][1]}>{t(INVOICE_STATUS[x.status][0])}</Badge>{payKey(x.o) === 'part' && <Badge tone="blue" dot={false}>{t('{0} prepaid', money(x.o.prepaid!))}</Badge>}{x.overdue && <Badge tone="red" dot={false}>{t('Overdue')}</Badge>}</span>, s: x => t(INVOICE_STATUS[x.status][0]) },
      { h: 'Amount', right: true, c: x => <b style={{ fontWeight: 550 }}>{money(x.o.total)}</b>, s: x => x.o.total },
    ]} /></Body>
  </Page>
}

export function Payments() {
  const { txns } = useStore(), [q, setQ] = useState(''), [kind, setKind] = useState<'all' | 'in' | 'out'>('all')
  const all = payments(txns).filter(x => has(x.ref + x.method, q) && (kind === 'all' || (kind === 'in') === (x.kind === 'income')))
  const got = all.filter(x => x.kind === 'income').reduce((s, x) => s + x.amount, 0), back = all.filter(x => x.kind !== 'income').reduce((s, x) => s + x.amount, 0)
  return <Page>
    <div className="toolbar"><Find q={q} set={setQ} hint="Order or payment method" short="Search payments" /><Filters n={+(kind !== 'all')}><Seg value={kind} onChange={setKind} options={[{ value: 'all', label: t('All') }, { value: 'in', label: t('Received') }, { value: 'out', label: t('Refunds') }]} /></Filters><span className="grow" />
      <span className="small muted">{t('Received')}: <b className="num" style={{ color: 'var(--text)' }}>{money(got)}</b>, {t('refunded')}: <b className="num" style={{ color: 'var(--text)' }}>{money(back)}</b></span></div>
    <Body><Rows rows={all} id={x => x.id} none="No payments here" cols={[
      { h: 'Payment', c: x => <span style={{ fontWeight: 550 }}>{t(x.kind === 'income' ? 'Payment for {0}' : 'Refund for {0}', x.ref)}</span>, s: x => x.ref },
      { h: 'Date', c: x => <span className="muted num">{dayLabel(x.at)}, {clock(x.at)}</span>, s: x => x.at },
      { h: 'Method', c: x => <span className="row gap6"><Mark name={x.method} size="xs" />{t(x.method)}</span>, s: x => t(x.method) },
      { h: 'Amount', right: true, c: x => <b style={{ fontWeight: 550, color: x.kind === 'income' ? undefined : 'var(--tone-red)' }}>{x.kind === 'income' ? '' : '−'}{money(x.amount)}</b>, s: x => x.kind === 'income' ? x.amount : -x.amount },
    ]} /></Body>
  </Page>
}

export function Services() {
  const [, tick] = useState(0)
  return <Page><div className="toolbar"><span className="muted">{t('What you sell next to goods: wrapping, engraving, printing. Demo: the list only, not yet added to orders.')}</span></div>
    <Body><Rows<Service> rows={SERVICES} id={s => s.id} none="No services yet" cols={[
      { h: 'Service', c: s => <span><span style={{ fontWeight: 550, display: 'block' }}>{t(s.name)}</span><span className="small muted">{t(s.note)}</span></span>, s: s => t(s.name) },
      { h: 'Price', right: true, c: s => s.price ? money(s.price) : t('Free'), s: s => s.price },
      { h: 'Counted', c: s => <span className="muted">{t(s.unit)}</span>, s: s => t(s.unit) },
      { h: 'Offered', c: s => <button className={'switch' + (s.on ? ' on' : '')} role="switch" aria-checked={s.on} aria-label={t(s.name)} onClick={() => { s.on = !s.on; tick(n => n + 1) }} /> },
    ]} /></Body></Page>
}

const WEEKS = ['This week', 'Next week', 'In two weeks', 'Later']
export function Forecast() {
  const { deals } = useStore(), [who, setWho] = useState(''), [pipe, setPipe] = useState(''), [tab, setTab] = useState<'all' | 'risk' | 'past'>('all')
  const f = forecast(deals.filter(d => (!who || d.managerId === who) && (!pipe || pipeOf(d).id === pipe))), max = Math.max(1, ...f.weeks.map(w => w.pipeline))
  const sum = (l: ForecastRow[]) => l.reduce((s, r) => s + r.d.value, 0), list = tab === 'all' ? f.rows : tab === 'risk' ? f.atRisk : f.pastDue
  return <Body><div className="pad col" style={{ gap: 14 }}>
    <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}><Owners v={who} set={setWho} /><select className="btn" value={pipe} onChange={e => setPipe(e.target.value)} aria-label={t('Pipeline')}><option value="">{t('All pipelines')}</option>{PIPELINES.map(p => <option key={p.id} value={p.id}>{t(p.name)}</option>)}</select><span className="grow" /><Demo>The chance comes from the stage of the deal. It is set in Settings, Pipelines.</Demo></div>
    <div className="kpi-cards" data-testid="forecast-kpi">
      <Kpi label="Weighted forecast" value={money(f.weighted)} sub={t('amount times the chance')} tone="var(--accent)" />
      <Kpi label="Open deals" value={money(f.pipeline)} sub={<>{f.rows.length} {tn(f.rows.length, 'deal', 'deals')}</>} />
      <Kpi label="At risk" value={money(sum(f.atRisk))} sub={<>{f.atRisk.length} {tn(f.atRisk.length, 'deal', 'deals')}</>} />
      <Kpi label="Past the expected day" value={money(sum(f.pastDue))} sub={<>{f.pastDue.length} {tn(f.pastDue.length, 'deal', 'deals')}</>} />
    </div>
    <div className="card"><div className="card-h"><b>{t('When the money should come')}</b><span className="grow" /><span className="small muted row gap6"><i className="fc-key" />{t('weighted')}<i className="fc-key all" />{t('all deals')}</span></div>
      <div className="card-b col" style={{ gap: 10 }}>{f.weeks.map(w => <div key={w.i} className="fc-row"><span>{t(WEEKS[w.i])} <span className="count">{w.count}</span></span>
        <span className="fc-bar"><i className="all" style={{ width: w.pipeline / max * 100 + '%' }} /><i style={{ width: w.weighted / max * 100 + '%' }} /></span>
        <span className="num right muted">{money(w.pipeline)}</span><b className="num right" style={{ fontWeight: 550 }}>{money(w.weighted)}</b></div>)}</div></div>
    <div className="card" style={{ overflow: 'hidden' }}>
      <Tabs value={tab} onChange={setTab} items={[['all', 'In the forecast', f.rows.length], ['risk', 'At risk', f.atRisk.length], ['past', 'Past the expected day', f.pastDue.length]]} />
      <Rows<ForecastRow> rows={list} id={r => r.d.id} none="No deals here" cols={[
        { h: 'Deal', c: r => <span><span style={{ fontWeight: 550, display: 'block' }}>{t(r.d.title)}</span><span className="small muted">{customer(r.d.customerId).name}</span></span>, s: r => t(r.d.title) },
        { h: 'Manager', c: r => <Who id={r.d.managerId} />, s: r => whoName(r.d.managerId) },
        { h: 'Stage', c: r => <span className="row gap6"><Badge tone="gray" dot={false}>{t(stageLabel(r.d.stage))}</Badge><span className="small muted num">{Math.round(r.prob * 100)}%</span></span>, s: r => r.prob },
        { h: 'Expected', c: r => r.pastDue ? <Badge tone="red">{dayLabel(r.close)}</Badge> : <span className="num muted">{dayLabel(r.close)}</span>, s: r => r.close },
        { h: 'Amount', right: true, c: r => money(r.d.value), s: r => r.d.value },
        { h: 'Weighted', right: true, c: r => <b style={{ fontWeight: 550 }}>{money(r.weighted)}</b>, s: r => r.weighted },
      ]} /></div>
  </div></Body>
}

const ACT: Record<Act['kind'], [string, string]> = { order: ['Orders', 'blue'], chat: ['Chats', 'violet'], auto: ['Automations', 'teal'], task: ['Tasks', 'amber'] }
export function Activity() {
  const { orders, chats, tasks } = useStore(), [kind, setKind] = useState<Act['kind'] | 'all'>('all'), [who, setWho] = useState('')
  const list = activity(orders, chats, tasks, AUTO_LOG, 400).filter(a => (kind === 'all' || a.kind === kind) && (!who || a.who === TEAM.find(m => m.id === who)?.name)).slice(0, 120)
  return <Page>
    <div className="toolbar"><Seg value={kind} onChange={setKind} options={[{ value: 'all', label: t('All') }, ...(Object.keys(ACT) as Act['kind'][]).map(k => ({ value: k, label: t(ACT[k][0]) }))]} /><Owners v={who} set={setWho} /><span className="grow" /><Demo>Who did what, newest first.</Demo></div>
    <Body>{list.length ? <div className="feed" data-testid="feed">{list.map((a, i) => { const m = TEAM.find(x => x.name === a.who)
      return <div key={i} className="feed-row">{m ? <Avatar name={m.name} hue={m.hue} size="sm" /> : <span className="ava sm" style={{ background: 'var(--raised)', color: 'var(--text-3)' }} title="Mirta">M</span>}
        <span className="grow" style={{ minWidth: 0 }}><span>{a.kind === 'task' ? t('Task done: {0}', t(a.text)) : t(a.text)}</span> <span className="muted">{a.ref}</span>
          <span className="small muted" style={{ display: 'block' }}>{m ? m.name : t('By itself')}, {dayLabel(a.at)} {clock(a.at)}</span></span>
        <Badge tone={ACT[a.kind][1]} dot={false}>{t(ACT[a.kind][0])}</Badge></div> })}</div> : <div className="empty">{t('Nothing here yet')}</div>}</Body>
  </Page>
}
