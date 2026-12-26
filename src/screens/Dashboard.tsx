import { useMemo, useState } from 'react'
import { AlarmClock, CreditCard, Truck, MessageCircle, PackageX, CheckCheck, Check } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, PRODUCTS, NOW, DAY, ME, customer, followUpDue, money, ago, agoText, dayLabel, daysLeft, type ChannelId } from '../data'
import { useStore, AreaChart, Channel, StatusBadge, Seg, Thumb } from '../ui'

export default function Dashboard() {
  const { orders, chats, go, openChat, openOrder, setStatus, toast } = useStore()
  const [done, setDone] = useState<{ key: string; tone: string; text: string; note: string }[]>([])   // finished actions stay visible, crossed out
  const [range, setRange] = useState<'7' | '30'>('30')
  const [chan, setChan] = useState<ChannelId | null>(null)

  const live = orders.filter(o => o.status !== 'cancelled' && o.status !== 'returned')
  const today = live.filter(o => NOW - o.createdAt < DAY)
  const yesterday = live.filter(o => NOW - o.createdAt >= DAY && NOW - o.createdAt < 2 * DAY)
  const sum = (l: typeof orders) => l.reduce((s, o) => s + o.total, 0)
  const pct = (a: number, b: number) => b ? Math.round(((a - b) / b) * 100) : 0

  const days = Number(range)
  const series = useMemo(() => Array.from({ length: days }, (_, i) => {
    const from = NOW - (days - i) * DAY
    return sum(live.filter(o => o.createdAt >= from && o.createdAt < from + DAY && (!chan || o.channel === chan)))
  }), [orders, days, chan])
  const labels = Array.from({ length: days }, (_, i) => dayLabel(NOW - (days - 1 - i) * DAY))

  const period = live.filter(o => NOW - o.createdAt < days * DAY)
  const byChan = CHANNEL_IDS.map(id => { const l = period.filter(o => o.channel === id); return { id, count: l.length, revenue: sum(l) } }).sort((a, b) => b.count - a.count)
  const total = period.length || 1

  // Killer feature 4: a queue of actions that run right from this screen
  const toConfirm = orders.filter(o => o.status === 'new' && o.pay === 'paid')
  const toShip = orders.filter(o => o.status === 'packing')
  const waiting = orders.filter(o => o.status === 'confirmed' || o.status === 'packing')
  const unpaid = orders.filter(o => o.pay === 'unpaid' && (o.status === 'new' || o.status === 'confirmed'))
  const unread = chats.filter(c => c.unread).length, unowned = chats.filter(c => c.unread && !c.managerId).length
  const quiet = chats.filter(followUpDue)
  const low = PRODUCTS.filter(p => p.stock - p.reserved < 8).sort((x, y) => daysLeft(x) - daysLeft(y))
  const queue = [
    toConfirm.length > 0 && { key: 'confirm', icon: CheckCheck, tone: 'green', text: `Confirm ${toConfirm.length} paid ${toConfirm.length === 1 ? 'order' : 'orders'}`, sub: `${money(sum(toConfirm))} already received, nothing to check by hand`, btn: 'Confirm all', done: 'Confirmed', run: () => setStatus(toConfirm.map(o => o.id), 'confirmed') },
    toShip.length > 0 && { key: 'ship', icon: Truck, tone: 'amber', text: `Print ${toShip.length} ${toShip.length === 1 ? 'label' : 'labels'} and hand the parcels to carriers`, sub: 'Oldest has been packing since ' + agoText(Math.min(...toShip.map(o => o.createdAt))).replace(/^on /, ''), btn: 'Print and mark shipped', done: 'Shipped', run: () => setStatus(toShip.map(o => o.id), 'shipped') },
    unread > 0 && { key: 'chats', icon: MessageCircle, tone: 'violet', text: `Reply to ${unread} ${unread === 1 ? 'buyer' : 'buyers'}`, sub: 'Replies are drafted in each buyer’s language' + (unowned ? `, ${unowned} ${unowned === 1 ? 'chat has' : 'chats have'} no owner yet` : ''), btn: 'Open chats', done: '', run: () => go('chats') },
    quiet.length > 0 && { key: 'follow', icon: AlarmClock, tone: 'teal', text: `Write again to ${quiet.length} ${quiet.length === 1 ? 'buyer' : 'buyers'} who went quiet`, sub: quiet.slice(0, 3).map(c => customer(c.customerId).name).join(', ') + '. A message is drafted in each chat', btn: 'Open the first', done: '', run: () => openChat(quiet[0].id) },
    unpaid.length > 0 && { key: 'remind', icon: CreditCard, tone: 'blue', text: `Remind ${unpaid.length} ${unpaid.length === 1 ? 'buyer' : 'buyers'} about payment`, sub: `${money(sum(unpaid))} is still outstanding`, btn: 'Send reminders', done: 'Reminders sent', run: () => toast(`Payment reminders sent to ${unpaid.length} buyers`) },
    low.length > 0 && { key: 'restock', icon: PackageX, tone: 'red', text: `Reorder ${low[0].name}`, sub: (low[0].stock - low[0].reserved <= 0 ? 'Every unit in stock is already reserved' : `About ${daysLeft(low[0])} ${daysLeft(low[0]) === 1 ? 'day' : 'days'} of stock left at the current pace`) + (low.length > 1 ? `, and ${low.length - 1} more running low` : ''), btn: 'Create purchase request', done: 'Request created', run: () => toast(`Purchase request created for ${low.length} products`) },
  ].filter(Boolean) as { key: string; icon: typeof Truck; tone: string; text: string; sub: string; btn: string; done: string; run: () => void }[]
  const todo = queue.filter(a => !done.some(d => d.key === a.key))
  const top = [...PRODUCTS].sort((a, b) => b.sold30 * b.price - a.sold30 * a.price).slice(0, 5)

  const prev = live.filter(o => NOW - o.createdAt >= days * DAY && NOW - o.createdAt < 2 * days * DAY && (!chan || o.channel === chan))
  const shown = series.reduce((x, y) => x + y, 0), best = series.indexOf(Math.max(...series))
  const kfmt = (n: number) => n >= 1000 ? '$' + (n / 1000).toFixed(1) + 'k' : '$' + Math.round(n)

  return (
    <div className="pad bento">
      <div className="bento-main">
        <section className="card hero">
          <div className="card-h between wrap"><div><div className="small muted">Revenue{chan ? ` from ${CHANNELS[chan].name}` : ''}, last {days} days</div>
            <div className="row gap6 wrap" style={{ marginTop: 4, alignItems: 'baseline' }}><span className="huge num">{money(shown)}</span>{sum(prev) > 0 && <Delta v={pct(shown, sum(prev))} />}</div>
            <div className="small muted" style={{ marginTop: 2 }}>{today.length} new orders today · {period.length} in {days} days{sum(prev) > 0 ? ' · change against the ' + days + ' days before' : ''}</div></div>
            <div className="row gap6">{chan && <button className="btn sm" onClick={() => setChan(null)}>All channels</button>}<Seg value={range} onChange={setRange} options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }]} /></div></div>
          <div className="card-b" style={{ paddingTop: 8 }}><AreaChart data={series} labels={labels} height={210} fmt={kfmt} mark={series[best] > 0 ? { i: best, text: `Best day ${kfmt(series[best])}` } : undefined} /></div>
        </section>

        <div className="kpi-cards">
          <Kpi label="Revenue today" value={money(sum(today))} delta={pct(sum(today), sum(yesterday))} />
          <Kpi label="Orders today" value={String(today.length)} delta={pct(today.length, yesterday.length)} />
          <Kpi label="Waiting to ship" value={String(waiting.length)} note="Confirmed and packing" />
          <Kpi label="Average order" value={money(sum(period) / total, 2)} note={`Over the last ${days} days`} />
        </div>

        <section className="card">
          <div className="card-h between"><div><h2>Where orders come from</h2><p className="small muted">{period.length} orders in the last {days} days. Select a channel to filter the revenue chart.</p></div></div>
          <div className="card-b">
            <div className={'flow' + (chan ? ' dim' : '')}>
              {byChan.filter(c => c.count).map(c => <button key={c.id} className={chan === c.id ? 'on' : ''} style={{ flexGrow: c.count, flexBasis: 0, ['--c' as string]: CHANNELS[c.id].color }} onClick={() => setChan(chan === c.id ? null : c.id)} title={`${CHANNELS[c.id].name}: ${c.count} orders`}>
                {c.count / total > 0.07 && Math.round((c.count / total) * 100) + '%'}</button>)}
            </div>
            <div className="flow-legend">
              {byChan.filter(c => c.count).map(c => <button key={c.id} className={chan === c.id ? 'on' : ''} onClick={() => setChan(chan === c.id ? null : c.id)}>
                <Channel id={c.id} label={false} /><span className="grow ellipsis">{CHANNELS[c.id].name}</span><span className="num muted small">{c.count}</span><span className="num small only-d" style={{ width: 62, textAlign: 'right' }}>{money(c.revenue)}</span></button>)}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-h between"><h2>Latest orders</h2><button className="btn sm ghost" onClick={() => go('orders')}>See all orders</button></div>
          <div style={{ marginTop: 8 }}>
            {orders.slice(0, 6).map(o => <button key={o.id} className="attn" onClick={() => openOrder(o.id)}>
              <Channel id={o.channel} label={false} />
              <span className="grow"><span style={{ fontWeight: 500 }}>{customer(o.customerId).name}</span> <span className="faint num">#{o.num}</span><span className="small muted" style={{ display: 'block' }}>{ago(o.createdAt)}</span></span>
              <span className="only-d"><StatusBadge s={o.status} /></span><span className="num" style={{ width: 76, textAlign: 'right', fontWeight: 550 }}>{money(o.total, 2)}</span></button>)}
          </div>
        </section>
      </div>

      <div className="bento-rail">
        <section className="card queue" aria-label="What to do now">
          <div className="row between" style={{ padding: '14px 16px 10px' }}><div><h2>What to do now</h2><p className="small muted">Each line is one click.</p></div><span className="pill">{todo.length} left</span></div>
          {todo.map(a => (
            <div key={a.key} className={'q-row t-' + a.tone}>
              <span className="attn-ic"><a.icon size={16} /></span>
              <span className="grow"><span style={{ display: 'block', fontWeight: 550 }}>{a.text}</span><span className="small muted" style={{ display: 'block' }}>{a.sub}</span>
                <button className="btn sm" style={{ marginTop: 8 }} onClick={() => { if (a.done) setDone(x => [...x, { key: a.key, tone: a.tone, text: a.text, note: a.done }]); a.run() }}>{a.btn}</button></span>
            </div>))}
          {done.map(d => (
            <div key={d.key} className={'q-row done t-' + d.tone}>
              <span className="attn-ic"><Check size={16} /></span>
              <span className="grow"><span style={{ display: 'block', fontWeight: 550, textDecoration: 'line-through' }}>{d.text}</span><span className="small muted" style={{ display: 'block' }}>{d.note}</span></span>
            </div>))}
          {todo.length === 0 && done.length === 0 && <div className="q-row muted">Nothing is waiting for you. New orders and messages will show up here.</div>}
        </section>

        <section className="card">
          <div className="card-h"><h2>Best sellers, 30 days</h2></div>
          <div className="card-b col" style={{ gap: 12 }}>
            {top.map(p => <div key={p.id} className="row"><Thumb name={p.name} hue={p.hue} />
              <div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{p.name}</div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: (p.sold30 * p.price) / (top[0].sold30 * top[0].price) * 100 + '%' }} /></div></div>
              <div className="right"><div className="num" style={{ fontWeight: 550 }}>{money(p.sold30 * p.price)}</div><div className="small muted num">{p.sold30} sold</div></div></div>)}
          </div>
        </section>
      </div>
    </div>
  )
}

const Delta = ({ v }: { v: number }) => <span className={'delta ' + (v >= 0 ? 'up' : 'down')}>{v >= 0 ? '+' : ''}{v}%</span>
function Kpi({ label, value, delta, note }: { label: string; value: string; delta?: number; note?: string }) {
  return <div className="card kpi-card"><div className="row between"><span className="small muted">{label}</span>{delta !== undefined && <Delta v={delta} />}</div><div className="big num" style={{ margin: '8px 0 2px' }}>{value}</div>
    <span className="small faint">{delta !== undefined ? 'vs yesterday' : note}</span></div>
}
