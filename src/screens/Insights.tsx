import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, TEAM, STAGES, PRODUCTS, NOW, DAY, SLA_MIN, money, dayLabel, clock, orderProfit, chatStats, isLate, waitingSince } from '../data'
import { useStore, Bars, Seg, Channel, Mark, Avatar, Thumb, Spark, Badge } from '../ui'

const kfmt = (n: number) => n >= 1000 ? '$' + (n / 1000).toFixed(1) + 'k' : '$' + Math.round(n)

export function Finance() {
  const { txns: TXNS } = useStore()
  const [kind, setKind] = useState<'all' | 'income' | 'expense'>('all')
  const month = TXNS.filter(t => NOW - t.at < 30 * DAY)
  const inc = month.filter(t => t.kind === 'income').reduce((s, t) => s + t.amount, 0)
  const exp = month.filter(t => t.kind === 'expense').reduce((s, t) => s + t.amount, 0)
  const weeks = Array.from({ length: 5 }, (_, i) => { const from = NOW - (5 - i) * 6 * DAY, to = from + 6 * DAY; const l = month.filter(t => t.at >= from && t.at < to)
    return { label: dayLabel(from), a: l.filter(t => t.kind === 'income').reduce((s, t) => s + t.amount, 0), b: l.filter(t => t.kind === 'expense').reduce((s, t) => s + t.amount, 0) } })
  const cats = Object.entries(month.filter(t => t.kind === 'expense').reduce<Record<string, number>>((m, t) => ({ ...m, [t.category]: (m[t.category] ?? 0) + t.amount }), {})).sort((a, b) => b[1] - a[1])
  const list = TXNS.filter(t => kind === 'all' || t.kind === kind).slice(0, 40)
  return (
    <div className="pad grid">
      <div className="kpis k3">
        <div className="kpi"><div className="small muted">Money in, 30 days</div><div className="big num" style={{ margin: '6px 0 2px' }}>{money(inc)}</div><span className="small faint">{month.filter(t => t.kind === 'income').length} payments</span></div>
        <div className="kpi"><div className="small muted">Money out</div><div className="big num" style={{ margin: '6px 0 2px' }}>{money(exp)}</div><span className="small faint">{month.filter(t => t.kind === 'expense').length} expenses, most on {cats[0]?.[0].toLowerCase() ?? 'nothing'}</span></div>
        <div className="kpi" ><div className="row between"><span className="small muted">Left after costs</span>{inc > 0 && <span className={'delta ' + (inc - exp >= 0 ? 'up' : 'down')}>{Math.round(((inc - exp) / inc) * 100)}%</span>}</div><div className="big num" style={{ margin: '6px 0 2px' }}>{money(inc - exp)}</div><span className="small faint">Share of money in, before taxes</span></div>
      </div>
      <div className="grid d-2">
        <section className="card"><div className="card-h between"><h2>In and out by week</h2><span className="row small muted gap16"><span className="row gap6"><i style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--accent)' }} />In</span><span className="row gap6"><i style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--line-strong)' }} />Out</span></span></div>
          <div className="card-b"><Bars a={weeks.map(w => w.a)} b={weeks.map(w => w.b)} labels={weeks.map(w => w.label)} fmt={kfmt} /></div></section>
        <section className="card"><div className="card-h"><h2>Where the money goes</h2></div>
          <div className="card-b">{cats.map(([c, v]) => <div key={c} className="hbar" style={{ gridTemplateColumns: '120px 1fr 64px' }}><span className="ellipsis">{c}</span><span className="bar"><i style={{ width: (v / cats[0][1]) * 100 + '%' }} /></span><span className="num right">{money(v)}</span></div>)}</div></section>
      </div>
      <section className="card">
        <div className="card-h between"><h2>Transactions</h2><Seg value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, { value: 'income', label: 'In' }, { value: 'expense', label: 'Out' }]} /></div>
        <div style={{ marginTop: 10 }}>
          <table className="table"><thead><tr><th>What</th><th>Reference</th><th>Method</th><th>Date</th><th className="right">Amount</th></tr></thead>
            <tbody>{list.map(t => <tr key={t.id} style={{ cursor: 'default' }}><td><span className={'row t-' + (t.kind === 'income' ? 'green' : 'gray')}><span className="attn-ic">{t.kind === 'income' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span>{t.category}</span></td>
              <td className="muted num">{t.ref}</td><td className="muted"><span className="row gap6"><Mark name={t.method} />{t.method}</span></td><td className="muted">{dayLabel(t.at)}, {clock(t.at)}</td><td className="num right" style={{ fontWeight: 550, color: t.kind === 'income' ? 'var(--tone-green)' : undefined }}>{t.kind === 'income' ? '+' : '−'}{money(t.amount, 2)}</td></tr>)}</tbody></table>
          <div className="mlist">{list.map(t => <div key={t.id} className={'mrow t-' + (t.kind === 'income' ? 'green' : 'gray')} style={{ alignItems: 'center' }}><span className="attn-ic">{t.kind === 'income' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span><span className="grow"><b style={{ fontWeight: 500 }}>{t.category}</b><span className="small muted" style={{ display: 'block' }}>{t.ref}, {dayLabel(t.at)}</span></span><b className="num" style={{ fontWeight: 550, color: t.kind === 'income' ? 'var(--tone-green)' : undefined }}>{t.kind === 'income' ? '+' : '−'}{money(t.amount, 2)}</b></div>)}</div>
        </div>
      </section>
    </div>
  )
}

export function Analytics() {
  const { orders, deals, chats, go } = useStore()
  const [days, setDays] = useState<'7' | '30'>('30')
  const cs = chatStats(chats, orders, Number(days)), waiting = chats.filter(c => waitingSince(c) !== null)
  const pct = (a: number, b: number) => b ? Math.round((a / b) * 100) + '%' : '—'
  const period = orders.filter(o => NOW - o.createdAt < Number(days) * DAY)
  const good = period.filter(o => o.status !== 'cancelled' && o.status !== 'returned')
  const rev = good.reduce((s, o) => s + o.total, 0)
  const left = good.reduce((s, o) => s + orderProfit(o).profit, 0)
  const chans = CHANNEL_IDS.map(id => { const l = good.filter(o => o.channel === id); const rev = l.reduce((s, o) => s + o.total, 0); const profit = l.reduce((s, o) => s + orderProfit(o).profit, 0); return { id, n: l.length, rev, profit, margin: rev ? profit / rev : 0 } }).filter(c => c.n).sort((a, b) => b.rev - a.rev)
  const maxRev = Math.max(...chans.map(c => c.rev), 1)
  const mgrs = TEAM.slice(0, 3).map(m => { const l = good.filter(o => o.managerId === m.id); return { m, n: l.length, rev: l.reduce((s, o) => s + o.total, 0), spark: Array.from({ length: 8 }, (_, i) => l.filter(o => Math.floor((NOW - o.createdAt) / (Number(days) * DAY / 8)) === 7 - i).length) } }).sort((a, b) => b.rev - a.rev)
  const funnel = STAGES.map((s, i) => ({ ...s, n: deals.filter(d => STAGES.findIndex(x => x.id === d.stage) >= i).length }))
  const returned = period.filter(o => o.status === 'returned').length, cancelled = period.filter(o => o.status === 'cancelled').length
  // each item gets its share of the order's profit, in proportion to its price
  const sold = new Map<string, { rev: number; profit: number }>()
  good.forEach(o => { const pr = orderProfit(o); const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0) || 1
    o.items.forEach(i => { const share = (i.qty * i.price) / sub; const cur = sold.get(i.productId) ?? { rev: 0, profit: 0 }; sold.set(i.productId, { rev: cur.rev + i.qty * i.price, profit: cur.profit + pr.profit * share }) }) })
  const byProfit = [...sold.entries()].map(([id, v]) => ({ p: PRODUCTS.find(p => p.id === id)!, ...v, margin: v.rev ? v.profit / v.rev : 0 })).sort((a, b) => b.profit - a.profit)
  const top = byProfit.slice(0, 4), worst = byProfit[byProfit.length - 1]
  return (
    <div className="pad grid">
      <div className="row between wrap"><p className="muted">How the store did over the selected period.</p><Seg value={days} onChange={setDays} options={[{ value: '7', label: '7 days' }, { value: '30', label: '30 days' }]} /></div>
      <div className="kpis">
        <div className="kpi"><div className="small muted">Revenue</div><div className="big num" style={{ marginTop: 6 }}>{money(rev)}</div></div>
        <div className="kpi"><div className="small muted">Left after all costs</div><div className="big num" style={{ marginTop: 6, color: 'var(--tone-green)' }}>{money(left)}</div><span className="small faint">{Math.round((left / (rev || 1)) * 100)}% of revenue, {good.length} orders</span></div>
        <div className="kpi"><div className="small muted">Returned</div><div className="big num" style={{ marginTop: 6 }}>{((returned / Math.max(period.length, 1)) * 100).toFixed(1)}%</div><span className="small faint">{returned} of {period.length} orders</span></div>
        <div className="kpi"><div className="small muted">Cancelled</div><div className="big num" style={{ marginTop: 6 }}>{((cancelled / Math.max(period.length, 1)) * 100).toFixed(1)}%</div><span className="small faint">{cancelled} of {period.length} orders</span></div>
      </div>
      <div className="grid a-2">
        <section className="card" data-testid="profit-by-channel"><div className="card-h between"><h2>Profit by channel</h2><span className="row small muted gap16"><span className="row gap6"><i className="dot" style={{ background: 'var(--line-strong)' }} />Revenue</span><span className="row gap6"><i className="dot" style={{ background: 'var(--tone-green)' }} />What is left</span></span></div><div className="card-b">
          {chans.map(c => { const tone = c.margin < 0.1 ? 'var(--tone-red)' : c.margin < 0.2 ? 'var(--tone-amber)' : 'var(--tone-green)'; return (
            <div key={c.id} className="hbar" style={{ gridTemplateColumns: '112px 1fr 118px' }}><Channel id={c.id} />
              <span className="col" style={{ gap: 3 }}><span className="bar"><i style={{ width: (c.rev / maxRev) * 100 + '%', background: 'var(--line-strong)' }} /></span><span className="bar"><i style={{ width: (Math.max(c.profit, 0) / maxRev) * 100 + '%', background: tone }} /></span></span>
              <span className="right"><span style={{ fontWeight: 550, color: tone }}>{money(c.profit)}</span> <span className="small muted">{Math.round(c.margin * 100)}%</span></span></div>) })}
          {(() => { const loud = chans[0], lean = [...chans].sort((x, y) => x.margin - y.margin)[0], rich = [...chans].sort((x, y) => y.margin - x.margin)[0]
            return <p className="small muted" style={{ marginTop: 10 }}>{CHANNELS[loud.id].name} brings the most revenue, but {CHANNELS[rich.id].name} keeps the largest share ({Math.round(rich.margin * 100)}%). {CHANNELS[lean.id].name} keeps the least: {Math.round(lean.margin * 100)}% after fees, delivery and ads.</p> })()}
        </div></section>
        <section className="card"><div className="card-h"><h2>From request to paid order</h2></div><div className="card-b">
          {funnel.map((s, i) => <div key={s.id} className={'funnel-step t-' + s.tone}><span className="ellipsis">{s.label}</span><span className="bar"><i style={{ width: (s.n / funnel[0].n) * 100 + '%', background: 'var(--c)', opacity: .75 }} /></span><span className="right num">{i ? Math.round((s.n / funnel[0].n) * 100) + '%' : s.n}</span></div>)}
          <p className="small muted" style={{ marginTop: 10 }}>{funnel[4].n} of {funnel[0].n} requests ended in a paid order.</p></div></section>
        <section className="card"><div className="card-h"><h2>Managers</h2></div><div className="card-b col" style={{ gap: 14 }}>
          {mgrs.map(({ m, n, rev, spark }) => <div key={m.id} className="row"><Avatar name={m.name} hue={m.hue} size="lg" /><div className="grow"><div style={{ fontWeight: 550 }}>{m.name}</div><div className="small muted num">{n} orders, {money(rev / Math.max(n, 1))} average</div></div><span className="only-d"><Spark data={spark} /></span><b className="num" style={{ width: 70, textAlign: 'right' }}>{money(rev)}</b></div>)}</div></section>
        <section className="card"><div className="card-h"><h2>Products that earn the most</h2></div><div className="card-b col" style={{ gap: 12 }}>
          {top.map(({ p, profit, margin }) => <div key={p.id} className="row"><Thumb name={p.name} hue={p.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{p.name}</div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: (profit / (top[0].profit || 1)) * 100 + '%', background: 'var(--tone-green)' }} /></div></div><span className="right"><b style={{ fontWeight: 600 }}>{money(profit)}</b><span className="small muted" style={{ display: 'block' }}>{Math.round(margin * 100)}% left</span></span></div>)}
          {worst && <div className="row" style={{ paddingTop: 12, borderTop: '1px dashed var(--line-strong)' }}><Thumb name={worst.p.name} hue={worst.p.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{worst.p.name}</div><div className="small muted">Sells for {money(worst.rev)}, keeps {Math.round(worst.margin * 100)}%</div></div><Badge tone={worst.profit < 0 ? 'red' : 'amber'}>{worst.profit < 0 ? 'Loses money' : 'Earns the least'}</Badge></div>}
        </div></section>
      </div>
      <div className="row between wrap" style={{ marginTop: 8 }}><div><h2>Chats and managers</h2><p className="small muted">Demo history of the period plus the chats open now. Reply, create an order or mark a chat lost, and the figures move.</p></div>
        <button className="btn" onClick={() => go('chats')}>{waiting.length} waiting now, {waiting.filter(isLate).length} over {SLA_MIN} min, {chats.filter(c => !c.managerId).length} unassigned</button></div>
      <div className="grid a-2">
        <section className="card" data-testid="manager-stats"><div className="card-h"><h2>How managers answer and sell</h2></div>
          <table className="table"><thead><tr><th>Manager</th><th className="right">Chats</th><th className="right">First reply</th><th className="right">Late</th><th className="right">To order</th><th className="right">Revenue</th></tr></thead>
            <tbody>{cs.rows.map(r => <tr key={r.m.id}><td><span className="row gap6"><Avatar name={r.m.name} hue={r.m.hue} size="sm" />{r.m.name}</span></td><td className="num right">{r.chats}</td><td className="num right">{r.replyMin ?? '—'} min</td>
              <td className="num right" style={{ color: r.late / r.chats > .12 ? 'var(--tone-red)' : undefined }}>{pct(r.late, r.chats)}</td><td className="num right">{pct(r.orders, r.sales)}</td><td className="num right" style={{ fontWeight: 550 }}>{money(r.revenue)}</td></tr>)}</tbody></table>
          <div className="mlist">{cs.rows.map(r => <div key={r.m.id} className="mrow"><Avatar name={r.m.name} hue={r.m.hue} /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }}>{r.m.name}</b><b className="num">{money(r.revenue)}</b></span>
            <span className="small muted">{r.chats} chats, first reply {r.replyMin ?? '—'} min, {pct(r.late, r.chats)} late, {pct(r.orders, r.sales)} to order</span></span></div>)}</div>
          <p className="small muted" style={{ padding: '10px 16px 14px' }}>First reply is the median. Late means the buyer waited over {SLA_MIN} minutes. To order counts sales chats only, so returns and delivery questions do not lower it.</p></section>
        <section className="card" data-testid="lost-reasons"><div className="card-h"><h2>Why buyers leave</h2></div><div className="card-b">
          {cs.lost.map(x => <div key={x.id} className="hbar" style={{ gridTemplateColumns: 'minmax(96px, 150px) 1fr 70px' }}><span className="ellipsis">{x.label[0].toUpperCase() + x.label.slice(1)}</span><span className="bar"><i style={{ width: (x.n / cs.lost[0].n) * 100 + '%', background: 'var(--tone-red)', opacity: .75 }} /></span><span className="right num">{x.n} <span className="small muted">{pct(x.n, cs.lostTotal)}</span></span></div>)}
          {cs.lost.length ? <p className="small muted" style={{ marginTop: 10 }}>{cs.lostTotal} of {cs.sales} sales chats were lost. The most common reason: {cs.lost[0].label}.</p> : <p className="small muted">No lost chats in this period.</p>}
        </div></section>
      </div>
    </div>
  )
}
