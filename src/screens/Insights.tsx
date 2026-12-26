import { useState } from 'react'
import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, TEAM, STAGES, PRODUCTS, NOW, DAY, SLA_MIN, money, dayLabel, clock, orderProfit, chatStats, isLate, waitingSince, type ChannelId } from '../data'
import { useStore, Bars, Seg, Channel, Mark, Avatar, Thumb, Spark, Badge } from '../ui'
import { t, tn, cur, toShown, getLocale } from '../i18n'

/** A whole phrase in the right form for a count: {0} is the count, extra arguments fill {1}, {2}… */
export const tp = (n: number, one: string, many: string, ...a: unknown[]) => t(tn(n, one, many), n, ...a)
/** Short money for chart axes: $1.2k, or «50 тис. ₴» in Ukrainian. Takes dollars. */
export const kfmt = (usd: number) => { const n = toShown(usd), k = n / 1000
  if (getLocale() !== 'uk') return n >= 1000 ? '$' + k.toFixed(1) + 'k' : '$' + Math.round(n)
  return n >= 1000 ? `${k < 10 ? k.toFixed(1).replace('.', ',') : Math.round(k)} тис. ${cur()}` : `${Math.round(n)} ${cur()}` }

export function Finance() {
  const { txns: TXNS } = useStore()
  const [kind, setKind] = useState<'all' | 'income' | 'expense'>('all')
  const month = TXNS.filter(x => NOW - x.at < 30 * DAY)
  const inc = month.filter(x => x.kind === 'income').reduce((s, x) => s + x.amount, 0)
  const exp = month.filter(x => x.kind === 'expense').reduce((s, x) => s + x.amount, 0)
  const weeks = Array.from({ length: 5 }, (_, i) => { const from = NOW - (5 - i) * 6 * DAY, to = from + 6 * DAY; const l = month.filter(x => x.at >= from && x.at < to)
    return { label: dayLabel(from), a: l.filter(x => x.kind === 'income').reduce((s, x) => s + x.amount, 0), b: l.filter(x => x.kind === 'expense').reduce((s, x) => s + x.amount, 0) } })
  const cats = Object.entries(month.filter(x => x.kind === 'expense').reduce<Record<string, number>>((m, x) => ({ ...m, [x.category]: (m[x.category] ?? 0) + x.amount }), {})).sort((a, b) => b[1] - a[1])
  const list = TXNS.filter(x => kind === 'all' || x.kind === kind).slice(0, 40)
  return (
    <div className="pad grid">
      <div className="kpis k3">
        <div className="kpi"><div className="small muted">{t('Money in, 30 days')}</div><div className="big num" style={{ margin: '6px 0 2px' }}>{money(inc)}</div><span className="small faint">{tp(month.filter(x => x.kind === 'income').length, '{0} payment', '{0} payments')}</span></div>
        <div className="kpi"><div className="small muted">{t('Money out')}</div><div className="big num" style={{ margin: '6px 0 2px' }}>{money(exp)}</div><span className="small faint">{tp(month.filter(x => x.kind === 'expense').length, '{0} expense, most on {1}', '{0} expenses, most on {1}', t(cats[0]?.[0] ?? 'nothing').toLowerCase())}</span></div>
        <div className="kpi" ><div className="row between"><span className="small muted">{t('Left after costs')}</span>{inc > 0 && <span className={'delta ' + (inc - exp >= 0 ? 'up' : 'down')}>{Math.round(((inc - exp) / inc) * 100)}%</span>}</div><div className="big num" style={{ margin: '6px 0 2px' }}>{money(inc - exp)}</div><span className="small faint">{t('Share of money in, before taxes')}</span></div>
      </div>
      <div className="grid d-2">
        <section className="card"><div className="card-h between"><h2>{t('In and out by week')}</h2><span className="row small muted gap16"><span className="row gap6"><i style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--accent)' }} />{t('In')}</span><span className="row gap6"><i style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--line-strong)' }} />{t('Out')}</span></span></div>
          <div className="card-b"><Bars a={weeks.map(w => w.a)} b={weeks.map(w => w.b)} labels={weeks.map(w => w.label)} fmt={kfmt} /></div></section>
        <section className="card"><div className="card-h"><h2>{t('Where the money goes')}</h2></div>
          <div className="card-b">{cats.map(([c, v]) => <div key={c} className="hbar" style={{ gridTemplateColumns: '120px 1fr 64px' }}><span className="ellipsis">{t(c)}</span><span className="bar"><i style={{ width: (v / cats[0][1]) * 100 + '%' }} /></span><span className="num right">{money(v)}</span></div>)}</div></section>
      </div>
      <section className="card">
        <div className="card-h between"><h2>{t('Transactions')}</h2><Seg value={kind} onChange={setKind} options={[{ value: 'all', label: t('All') }, { value: 'income', label: t('In') }, { value: 'expense', label: t('Out') }]} /></div>
        <div style={{ marginTop: 10 }}>
          <table className="table"><thead><tr><th>{t('What')}</th><th>{t('Reference')}</th><th>{t('Method')}</th><th>{t('Date')}</th><th className="right">{t('Amount')}</th></tr></thead>
            <tbody>{list.map(x => <tr key={x.id} style={{ cursor: 'default' }}><td><span className={'row t-' + (x.kind === 'income' ? 'green' : 'gray')}><span className="attn-ic">{x.kind === 'income' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span>{t(x.category)}</span></td>
              <td className="muted num">{t(x.ref)}</td><td className="muted"><span className="row gap6"><Mark name={x.method} />{t(x.method)}</span></td><td className="muted">{dayLabel(x.at)}, {clock(x.at)}</td><td className="num right" style={{ fontWeight: 550, color: x.kind === 'income' ? 'var(--tone-green)' : undefined }}>{x.kind === 'income' ? '+' : '−'}{money(x.amount, 2)}</td></tr>)}</tbody></table>
          <div className="mlist">{list.map(x => <div key={x.id} className={'mrow t-' + (x.kind === 'income' ? 'green' : 'gray')} style={{ alignItems: 'center' }}><span className="attn-ic">{x.kind === 'income' ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />}</span><span className="grow"><b style={{ fontWeight: 500 }}>{t(x.category)}</b><span className="small muted" style={{ display: 'block' }}>{t(x.ref)}, {dayLabel(x.at)}</span></span><b className="num" style={{ fontWeight: 550, color: x.kind === 'income' ? 'var(--tone-green)' : undefined }}>{x.kind === 'income' ? '+' : '−'}{money(x.amount, 2)}</b></div>)}</div>
        </div>
      </section>
    </div>
  )
}

import Dashboard from './Dashboard'
import { Rows } from './Work'

export function Analytics() {
  const { orders, deals, chats, go } = useStore()
  const [days, setDays] = useState<'7' | '30'>('30'), [tab, setTab] = useState<'sales' | 'sources' | 'products' | 'chats'>('sales'), [chan, setChan] = useState<ChannelId | null>(null)
  const cs = chatStats(chats, orders, Number(days)), waiting = chats.filter(c => waitingSince(c) !== null)
  const pct = (a: number, b: number) => b ? Math.round((a / b) * 100) + '%' : '—'
  const inDays = orders.filter(o => NOW - o.createdAt < Number(days) * DAY), ok = (o: typeof orders[0]) => o.status !== 'cancelled' && o.status !== 'returned'
  const period = inDays.filter(o => !chan || o.channel === chan)   // the channel filter narrows the figures, the managers and the products; the channel list itself stays whole
  const good = period.filter(ok)
  const rev = good.reduce((s, o) => s + o.total, 0)
  const left = good.reduce((s, o) => s + orderProfit(o).profit, 0)
  const chans = CHANNEL_IDS.map(id => { const l = inDays.filter(o => ok(o) && o.channel === id); const rev = l.reduce((s, o) => s + o.total, 0); const profit = l.reduce((s, o) => s + orderProfit(o).profit, 0); return { id, n: l.length, rev, profit, margin: rev ? profit / rev : 0 } }).filter(c => c.n).sort((a, b) => b.rev - a.rev)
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
      <div className="row between wrap" style={{ gap: 10 }}><Seg value={tab} onChange={setTab} options={[{ value: 'sales', label: t('Sales') }, { value: 'sources', label: t('Sources') }, { value: 'products', label: t('Products') }, { value: 'chats', label: t('Chats') }]} />
        <span className="row gap6 wrap"><select className="btn" value={chan ?? ''} onChange={e => setChan((e.target.value || null) as ChannelId | null)} aria-label={t('Channel')}><option value="">{t('All channels')}</option>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select>
          <Seg value={days} onChange={setDays} options={[{ value: '7', label: t('7 days') }, { value: '30', label: t('30 days') }]} /></span></div>
      <div className="kpis">
        <div className="kpi"><div className="small muted">{t('Revenue')}</div><div className="big num" style={{ marginTop: 6 }}>{money(rev)}</div></div>
        <div className="kpi"><div className="small muted">{t('Left after all costs')}</div><div className="big num" style={{ marginTop: 6, color: 'var(--tone-green)' }}>{money(left)}</div><span className="small faint">{tp(good.length, '{1}% of revenue, {0} order', '{1}% of revenue, {0} orders', Math.round((left / (rev || 1)) * 100))}</span></div>
        <div className="kpi"><div className="small muted">{t('Returned')}</div><div className="big num" style={{ marginTop: 6 }}>{((returned / Math.max(period.length, 1)) * 100).toFixed(1)}%</div><span className="small faint">{tp(period.length, '{1} of {0} order', '{1} of {0} orders', returned)}</span></div>
        <div className="kpi"><div className="small muted">{t('Cancelled')}</div><div className="big num" style={{ marginTop: 6 }}>{((cancelled / Math.max(period.length, 1)) * 100).toFixed(1)}%</div><span className="small faint">{tp(period.length, '{1} of {0} order', '{1} of {0} orders', cancelled)}</span></div>
      </div>
      {(tab === 'sales' || tab === 'sources') && <Dashboard embed={{ show: tab === 'sales' ? 'chart' : 'sources', days, chan, setChan }} />}
      {tab !== 'chats' && <div className="grid a-2">
        {tab === 'sources' && <section className="card" data-testid="profit-by-channel"><div className="card-h between"><h2>{t('Profit by channel')}</h2><span className="row small muted gap16"><span className="row gap6"><i className="dot" style={{ background: 'var(--line-strong)' }} />{t('Revenue')}</span><span className="row gap6"><i className="dot" style={{ background: 'var(--tone-green)' }} />{t('What is left')}</span></span></div><div className="card-b">
          {chans.map(c => { const tone = c.margin < 0.1 ? 'var(--tone-red)' : c.margin < 0.2 ? 'var(--tone-amber)' : 'var(--tone-green)'; return (
            <div key={c.id} className="hbar" style={{ gridTemplateColumns: '112px 1fr 118px' }}><Channel id={c.id} />
              <span className="col" style={{ gap: 3 }}><span className="bar"><i style={{ width: (c.rev / maxRev) * 100 + '%', background: 'var(--line-strong)' }} /></span><span className="bar"><i style={{ width: (Math.max(c.profit, 0) / maxRev) * 100 + '%', background: tone }} /></span></span>
              <span className="right"><span style={{ fontWeight: 550, color: tone }}>{money(c.profit)}</span> <span className="small muted">{Math.round(c.margin * 100)}%</span></span></div>) })}
          {(() => { const loud = chans[0], lean = [...chans].sort((x, y) => x.margin - y.margin)[0], rich = [...chans].sort((x, y) => y.margin - x.margin)[0]
            return <p className="small muted" style={{ marginTop: 10 }}>{t('{0} brings the most revenue, but {1} keeps the largest share ({2}%).', t(CHANNELS[loud.id].name), t(CHANNELS[rich.id].name), Math.round(rich.margin * 100))} {t('{0} keeps the least: {1}% after fees, delivery and ads.', t(CHANNELS[lean.id].name), Math.round(lean.margin * 100))}</p> })()}
        </div></section>}
        {tab === 'sources' && <section className="card"><div className="card-h"><h2>{t('From request to paid order')}</h2></div><div className="card-b">
          {funnel.map((s, i) => <div key={s.id} className={'funnel-step t-' + s.tone}><span className="ellipsis">{t(s.label)}</span><span className="bar"><i style={{ width: (s.n / funnel[0].n) * 100 + '%', background: 'var(--c)', opacity: .75 }} /></span><span className="right num">{i ? Math.round((s.n / funnel[0].n) * 100) + '%' : s.n}</span></div>)}
          <p className="small muted" style={{ marginTop: 10 }}>{t('{0} of {1} requests ended in a paid order.', funnel[4].n, funnel[0].n)}</p></div></section>}
        {tab === 'sales' && <section className="card"><div className="card-h"><h2>{t('Managers')}</h2></div><div className="card-b col" style={{ gap: 14 }}>
          {mgrs.map(({ m, n, rev, spark }) => <div key={m.id} className="row"><Avatar name={m.name} hue={m.hue} size="lg" /><div className="grow"><div style={{ fontWeight: 550 }}>{m.name}</div><div className="small muted num">{tp(n, '{0} order, {1} average', '{0} orders, {1} average', money(rev / Math.max(n, 1)))}</div></div><span className="only-d"><Spark data={spark} /></span><b className="num" style={{ width: 70, textAlign: 'right' }}>{money(rev)}</b></div>)}</div></section>}
        {tab === 'products' && <section className="card"><div className="card-h"><h2>{t('Products that earn the most')}</h2></div><div className="card-b col" style={{ gap: 12 }}>
          {top.map(({ p, profit, margin }) => <div key={p.id} className="row"><Thumb name={p.name} hue={p.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{t(p.name)}</div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: (profit / (top[0].profit || 1)) * 100 + '%', background: 'var(--tone-green)' }} /></div></div><span className="right"><b style={{ fontWeight: 600 }}>{money(profit)}</b><span className="small muted" style={{ display: 'block' }}>{Math.round(margin * 100)}{t('% left')}</span></span></div>)}
          {worst && <div className="row" style={{ paddingTop: 12, borderTop: '1px dashed var(--line-strong)' }}><Thumb name={worst.p.name} hue={worst.p.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{t(worst.p.name)}</div><div className="small muted">{t('Sells for {0}, keeps {1}%', money(worst.rev), Math.round(worst.margin * 100))}</div></div><Badge tone={worst.profit < 0 ? 'red' : 'amber'}>{worst.profit < 0 ? t('Loses money') : t('Earns the least')}</Badge></div>}
        </div></section>}
      </div>}
      {tab === 'products' && <section className="card" data-testid="product-table"><Rows<typeof byProfit[0]> rows={byProfit} id={x => x.p.id} none="No sales in this period." cols={[
        { h: 'Product', c: x => <span className="row"><Thumb name={x.p.name} hue={x.p.hue} /><span><span style={{ fontWeight: 550, display: 'block' }}>{t(x.p.name)}</span><span className="small muted num">{x.p.sku}</span></span></span>, s: x => t(x.p.name) },
        { h: 'Revenue', right: true, lab: true, c: x => money(x.rev), s: x => x.rev },
        { h: 'Margin', right: true, lab: true, c: x => Math.round(x.margin * 100) + '%', s: x => x.margin },
        { h: 'Free to sell', right: true, lab: true, c: x => x.p.stock - x.p.reserved, s: x => x.p.stock - x.p.reserved },
        { h: 'What is left', right: true, c: x => <b style={{ fontWeight: 550, color: x.profit < 0 ? 'var(--tone-red)' : undefined }}>{money(x.profit)}</b>, s: x => x.profit },
      ]} /></section>}
      {tab === 'chats' && <><div className="row between wrap" style={{ marginTop: 8 }}><div><h2>{t('Chats and managers')}</h2><p className="small muted">{t('Demo history of the period plus the chats open now. Reply, create an order or mark a chat lost, and the figures move.')}</p></div>
        <button className="btn" onClick={() => go('chats')}>{t('{0} waiting now, {1} over {2} min, {3} unassigned', waiting.length, waiting.filter(isLate).length, SLA_MIN, chats.filter(c => !c.managerId).length)}</button></div>
      <div className="grid a-2">
        <section className="card" data-testid="manager-stats"><div className="card-h"><h2>{t('How managers answer and sell')}</h2></div>
          <table className="table"><thead><tr><th>{t('Manager')}</th><th className="right">{t('Chats')}</th><th className="right">{t('First reply')}</th><th className="right">{t('Late')}</th><th className="right">{t('To order')}</th><th className="right">{t('Revenue')}</th></tr></thead>
            <tbody>{cs.rows.map(r => <tr key={r.m.id}><td><span className="row gap6"><Avatar name={r.m.name} hue={r.m.hue} size="sm" />{r.m.name}</span></td><td className="num right">{r.chats}</td><td className="num right">{r.replyMin ?? '—'} {t('min')}</td>
              <td className="num right" style={{ color: r.late / r.chats > .12 ? 'var(--tone-red)' : undefined }}>{pct(r.late, r.chats)}</td><td className="num right">{pct(r.orders, r.sales)}</td><td className="num right" style={{ fontWeight: 550 }}>{money(r.revenue)}</td></tr>)}</tbody></table>
          <div className="mlist">{cs.rows.map(r => <div key={r.m.id} className="mrow"><Avatar name={r.m.name} hue={r.m.hue} /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }}>{r.m.name}</b><b className="num">{money(r.revenue)}</b></span>
            <span className="small muted">{tp(r.chats, '{0} chat, first reply {1} min, {2} late, {3} to order', '{0} chats, first reply {1} min, {2} late, {3} to order', r.replyMin ?? '—', pct(r.late, r.chats), pct(r.orders, r.sales))}</span></span></div>)}</div>
          <p className="small muted" style={{ padding: '10px 16px 14px' }}>{t('First reply is the median. Late means the buyer waited over {0} minutes. To order counts sales chats only, so returns and delivery questions do not lower it.', SLA_MIN)}</p></section>
        <section className="card" data-testid="lost-reasons"><div className="card-h"><h2>{t('Why buyers leave')}</h2></div><div className="card-b">
          {cs.lost.map(x => <div key={x.id} className="hbar" style={{ gridTemplateColumns: 'minmax(96px, 150px) 1fr 70px' }}><span className="ellipsis">{t(x.label)[0].toUpperCase() + t(x.label).slice(1)}</span><span className="bar"><i style={{ width: (x.n / cs.lost[0].n) * 100 + '%', background: 'var(--tone-red)', opacity: .75 }} /></span><span className="right num">{x.n} <span className="small muted">{pct(x.n, cs.lostTotal)}</span></span></div>)}
          {cs.lost.length ? <p className="small muted" style={{ marginTop: 10 }}>{t('{0} of {1} sales chats were lost.', cs.lostTotal, cs.sales)} {t('The most common reason: {0}.', t(cs.lost[0].label))}</p> : <p className="small muted">{t('No lost chats in this period.')}</p>}
        </div></section>
      </div></>}
    </div>
  )
}
