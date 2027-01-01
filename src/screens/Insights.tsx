import { useState } from 'react'
import { ArrowDownLeft, ChartColumn, ArrowUpRight, PackageX, Pencil, Plus, Trash2 } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, TEAM, PIPELINES, MAIN_PIPE, pipeOf, PRODUCTS, product, NOW, DAY, SLA_MIN, money, dayLabel, clock, orderProfit, chatStats, sourceStats, conversion, periodBefore, growth, LEAD_SOURCES, AD_SOURCES, isLate, waitingSince, ledger, EXPENSE_CATS, INCOME_CATS, type ChannelId, type Txn } from '../data'
import { useStore, useQuick, QUICK, Filters, Bars, Delta, Seg, Channel, Mark, Avatar, Thumb, Spark, Badge, freeText } from '../ui'
import { returnLoss } from '../delivery'
import { t, tn, cur, toShown, fromField, getLocale } from '../i18n'

/** A whole phrase in the right form for a count: {0} is the count, extra arguments fill {1}, {2}… */
export const tp = (n: number, one: string, many: string, ...a: unknown[]) => t(tn(n, one, many), n, ...a)
/** Short money for chart axes: $1.2k, or «50 тис. ₴» in Ukrainian. */
export const kfmt = (sum: number) => { const n = toShown(sum), k = n / 1000
  if (getLocale() !== 'uk') return n >= 1000 ? '$' + k.toFixed(1) + 'k' : '$' + Math.round(n)
  return n >= 1000 ? `${k < 10 ? k.toFixed(1).replace('.', ',') : Math.round(k)}\u00a0тис.\u00a0${cur()}` : `${Math.round(n)}\u00a0${cur()}` }

/** Money is the ledger: every payment received and every expense, line by line. Charts and trends over the same lines are on Analytics. */
export function Finance() {
  const { txns, orders, openOrder, addTxn, editTxn, go, toast } = useStore()
  const [kind, setKind] = useState<'all' | Txn['kind']>('all'), [days, setDays] = useState<'7' | '30' | 'all'>('30'), [cat, setCat] = useState(''), [q, setQ] = useState('')
  const [form, setForm] = useState<null | { kind: 'income' | 'expense'; category: string; amount: string; ref: string; method: string; source: string; /** the line being changed; none is a new one */ line?: Txn }>(null), [sure, setSure] = useState(false)
  const blank = { kind: 'expense' as const, category: EXPENSE_CATS[0], amount: '', ref: '', method: 'Bank transfer', source: 'ad' }, ad = form?.kind === 'expense' && form.category === 'Ads'
  useQuick('expense', () => setForm(blank))
  useQuick('ad', () => setForm({ ...blank, category: 'Ads' }))
  const led = ledger(txns, { kind, days: days === 'all' ? 0 : Number(days), category: cat, match: x => has(t(x.category) + (x.source ? t(LEAD_SOURCES[x.source]) : '') + t(x.ref) + x.ref + t(x.method), q) })
  const cats = [...new Set(txns.filter(x => kind === 'all' || x.kind === kind).map(x => x.category))]
  const orderOf = (x: Txn) => orders.find(o => '#' + o.num === x.ref)
  const change = (x: Txn) => { setSure(false); setForm({ kind: x.kind as 'income' | 'expense', category: x.category, amount: toShown(x.amount).toFixed(2), ref: x.ref === 'Added by hand' ? '' : x.ref, method: x.method, source: x.source ?? 'ad', line: x }) }
  const save = () => { if (!form) return; const a = fromField(Number(form.amount.replace(/\s/g, '').replace(',', '.')), form.line?.amount ?? 0)
    if (!(a > 0)) return toast(t('Enter an amount above zero'))
    const x = { kind: form.kind, category: form.category, amount: a, method: form.method, ref: form.ref.trim() || 'Added by hand', source: ad ? form.source : undefined }
    if (form.line) { editTxn(form.line.id, x); toast(t('The line is changed')); return setForm(null) }
    addTxn(x)
    toast(t(form.kind === 'income' ? 'Money in is written down' : 'The expense is written down')); setForm(null) }
  const sign = (x: Txn) => x.kind === 'income' ? '+' : '−'
  return (
    <Page>
      <div className="toolbar"><Find q={q} set={setQ} hint="Search by order, category or method" short="Search" />
        <Filters n={[kind !== 'all', cat].filter(Boolean).length}><Seg value={kind} onChange={k => { setKind(k); setCat('') }} options={[{ value: 'all', label: t('All') }, { value: 'income', label: t('In') }, { value: 'expense', label: t('Out') }, { value: 'loss', label: t('Losses') }]} />
        <select className="btn" value={cat} onChange={e => setCat(e.target.value)} aria-label={t('Category')}><option value="">{t('All categories')}</option>{cats.map(c => <option key={c} value={c}>{t(c)}</option>)}</select></Filters>
        <Seg value={days} onChange={setDays} options={[{ value: '7', label: t('7 days') }, { value: '30', label: t('30 days') }, { value: 'all', label: t('All time') }]} />
        <span className="grow" /><button className="btn m-icon" onClick={() => go('analytics')} aria-label={t('Charts are in Analytics')}><ChartColumn size={15} className="only-m" /><span>{t('Charts are in Analytics')}</span></button>
        <button className="btn primary m-icon" aria-label={t('Add a line')} onClick={() => setForm(form && !form.line ? null : blank)} aria-expanded={!!form && !form.line}><Plus size={15} /><span>{t('Add a line')}</span></button></div>
      {form && <div className="toolbar" data-testid="txn-form">
        <Seg value={form.kind} onChange={k => setForm({ ...form, kind: k, category: (k === 'income' ? INCOME_CATS : EXPENSE_CATS)[0] })} options={[{ value: 'expense', label: t('Expense') }, { value: 'income', label: t('Money in') }]} />
        <select className="btn" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} aria-label={t('Category')}>{(form.kind === 'income' ? INCOME_CATS : EXPENSE_CATS).map(c => <option key={c} value={c}>{t(c)}</option>)}</select>
        {ad && <select className="btn" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} aria-label={t('Which source it was for')} title={t('Which source it was for')}>{AD_SOURCES.map(k => <option key={k} value={k}>{t('Source')}: {t(LEAD_SOURCES[k])}</option>)}</select>}
        <label className="field" style={{ width: 150 }}><input inputMode="decimal" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} onKeyDown={e => e.key === 'Enter' && save()} placeholder={t('Amount, {0}', cur())} aria-label={t('Amount, {0}', cur())} /></label>
        <select className="btn" value={form.method} onChange={e => setForm({ ...form, method: e.target.value })} aria-label={t('Method')}>{['Bank transfer', 'Card', 'Cash'].map(m => <option key={m} value={m}>{t(m)}</option>)}</select>
        <label className="field grow" style={{ maxWidth: 320, minWidth: 160 }}><input value={form.ref} onChange={e => setForm({ ...form, ref: e.target.value })} onKeyDown={e => e.key === 'Enter' && save()} placeholder={t('For what: invoice, receipt, note')} aria-label={t('For what: invoice, receipt, note')} /></label>
        <button className="btn primary" onClick={save}>{t(form.line ? 'Save' : 'Write down')}</button><button className="btn" onClick={() => setForm(null)}>{t('Cancel')}</button>
        {form.line && <button className="btn" style={{ color: 'var(--tone-red)' }} onClick={() => { if (!sure) return setSure(true); editTxn(form.line!.id, null); toast(t('The line is deleted')); setForm(null) }}><Trash2 size={15} />{t(sure ? 'Yes, delete it' : 'Delete')}</button>}</div>}
      <Body>
        <div className="pad kpis k3" style={{ paddingBottom: 6 }}>
          <div className="kpi"><div className="small muted">{t('Money in')}</div><div className="big num" style={{ margin: '6px 0 2px', color: 'var(--tone-green)' }}>{money(led.inc)}</div><span className="small faint">{tp(led.rows.filter(x => x.kind === 'income').length, '{0} payment', '{0} payments')}</span></div>
          <div className="kpi"><div className="small muted">{t('Money out')}</div><div className="big num" style={{ margin: '6px 0 2px' }}>{money(led.exp)}</div><span className="small faint">{tp(led.rows.filter(x => x.kind === 'expense').length, '{0} expense', '{0} expenses')}</span></div>
          <div className="kpi"><div className="small muted">{t('Difference')}</div><div className="big num" style={{ margin: '6px 0 2px', color: led.inc - led.exp < 0 ? 'var(--tone-red)' : undefined }}>{money(led.inc - led.exp)}</div><span className="small faint">{t('Over the lines below, before taxes')}</span></div>
        </div>
        {led.loss > 0 && <p className="small muted" style={{ padding: '4px 20px 8px' }} data-testid="losses">{t('Losses on goods: {0}. They are not in the difference: these goods were paid for when they were bought.', money(led.loss, 2))}</p>}
        <Rows<Txn> rows={led.rows} id={x => x.id} onOpen={x => { if (x.hand) return change(x); const o = orderOf(x); if (o) openOrder(o.id) }} none="No lines match" cols={[
          { h: 'What', c: x => <span className={'row t-' + (x.kind === 'income' ? 'green' : x.kind === 'loss' ? 'red' : 'gray')}><span className="attn-ic">{x.kind === 'income' ? <ArrowDownLeft size={15} /> : x.kind === 'loss' ? <PackageX size={15} /> : <ArrowUpRight size={15} />}</span>{t(x.category)}{x.hand && <Pencil size={13} className="faint" aria-label={t('Typed by hand, a click changes it')} />}</span>, s: x => t(x.category) },
          { h: 'Reference', c: x => orderOf(x) ? <span className="num" style={{ color: 'var(--accent)' }}>{t('Order {0}', x.ref)}</span> : <span className="muted">{x.source && t(LEAD_SOURCES[x.source]) + ', '}{t(x.ref)}</span>, s: x => x.ref },
          { h: 'Method', c: x => <span className="row gap6 muted">{x.kind !== 'loss' && <Mark name={x.method} />}{t(x.method)}</span>, s: x => t(x.method) },
          { h: 'Date', c: x => <span className="muted num">{dayLabel(x.at)}, {clock(x.at)}</span>, s: x => x.at },
          { h: 'Amount', right: true, c: x => <b style={{ fontWeight: 550, color: x.kind === 'income' ? 'var(--tone-green)' : x.kind === 'loss' ? 'var(--tone-red)' : undefined }}>{sign(x)}{money(x.amount, 2)}</b>, s: x => x.kind === 'income' ? x.amount : -x.amount },
        ]} /></Body>
    </Page>
  )
}

/** In and out over time and where the money goes: the trend side of the ledger, shown on Analytics. */
function MoneyCharts({ days }: { days: number }) {
  const { txns } = useStore(), n = days <= 7 ? 7 : 5, step = days / n
  const l = ledger(txns, { days }).rows, sum = (k: Txn['kind'], from: number) => l.filter(x => x.kind === k && x.at >= from && x.at < from + step * DAY).reduce((s, x) => s + x.amount, 0)
  const buckets = Array.from({ length: n }, (_, i) => { const from = NOW - (n - i) * step * DAY; return { label: dayLabel(from), a: sum('income', from), b: sum('expense', from) } })
  const cats = Object.entries(l.filter(x => x.kind === 'expense').reduce<Record<string, number>>((m, x) => ({ ...m, [x.category]: (m[x.category] ?? 0) + x.amount }), {})).sort((a, b) => b[1] - a[1])
  return <div className="grid d-2">
    <section className="card"><div className="card-h between"><h2>{t('Money in and out over time')}</h2><span className="row small muted gap16"><span className="row gap6"><i style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--accent)' }} />{t('In')}</span><span className="row gap6"><i style={{ width: 9, height: 9, borderRadius: 3, background: 'var(--line-strong)' }} />{t('Out')}</span></span></div>
      <div className="card-b"><Bars a={buckets.map(w => w.a)} b={buckets.map(w => w.b)} labels={buckets.map(w => w.label)} fmt={kfmt} /></div></section>
    <section className="card"><div className="card-h"><h2>{t('Where the money goes')}</h2></div>
      <div className="card-b">{cats.map(([c, v]) => <div key={c} className="hbar" style={{ gridTemplateColumns: '120px 1fr 84px' }}><span className="ellipsis">{t(c)}</span><span className="bar"><i style={{ width: (v / cats[0][1]) * 100 + '%' }} /></span><span className="num right">{money(v)}</span></div>)}
        {cats.length === 0 && <p className="small muted">{t('No expenses in this period.')}</p>}</div></section>
  </div>
}

import Dashboard from './Dashboard'
import { Rows, Page, Body, Find, has } from './Work'

export function Analytics() {
  const { orders, deals, chats, txns, go } = useStore()
  const [days, setDays] = useState<'7' | '30'>('30'), [tab, setTab] = useState<'sales' | 'sources' | 'products' | 'chats' | 'money'>('sales'), [chan, setChan] = useState<ChannelId | null>(null)
  const cs = chatStats(chats, orders, Number(days)), waiting = chats.filter(c => waitingSince(c) !== null)
  const srcs = sourceStats(chats, orders, Number(days), undefined, txns), paid = srcs.filter(x => x.spent), spent = paid.reduce((s, x) => s + x.spent, 0), bought = paid.reduce((s, x) => s + x.orders, 0), named = srcs.filter(x => x.id), best = named.filter(x => x.chats >= 5 && x.orders).sort((a, b) => b.orders / b.chats - a.orders / a.chats)[0]
  const pct = (a: number, b: number) => b ? Math.round((a / b) * 100) + '%' : '—'
  const inDays = orders.filter(o => NOW - o.createdAt < Number(days) * DAY), ok = (o: typeof orders[0]) => o.status !== 'cancelled' && o.status !== 'returned'
  const period = inDays.filter(o => !chan || o.channel === chan)   // the channel filter narrows the figures, the managers and the products; the channel list itself stays whole
  const good = period.filter(ok)
  const rev = good.reduce((s, o) => s + o.total, 0)
  const left = good.reduce((s, o) => s + orderProfit(o).profit, 0)
  const past = periodBefore(orders, Number(days)).filter(o => ok(o) && (!chan || o.channel === chan)), conv = conversion(chats, orders, Number(days)), than = t('change against the {0} days before', days)
  const up = growth(rev, past.reduce((s, o) => s + o.total, 0)), upLeft = growth(left, past.reduce((s, o) => s + orderProfit(o).profit, 0))
  const chans = CHANNEL_IDS.map(id => { const l = inDays.filter(o => ok(o) && o.channel === id); const rev = l.reduce((s, o) => s + o.total, 0); const profit = l.reduce((s, o) => s + orderProfit(o).profit, 0); return { id, n: l.length, rev, profit, margin: rev ? profit / rev : 0 } }).filter(c => c.n).sort((a, b) => b.rev - a.rev)
  const maxRev = Math.max(...chans.map(c => c.rev), 1)
  const mgrs = TEAM.slice(0, 3).map(m => { const l = good.filter(o => o.managerId === m.id); return { m, n: l.length, rev: l.reduce((s, o) => s + o.total, 0), spark: Array.from({ length: 8 }, (_, i) => l.filter(o => Math.floor((NOW - o.createdAt) / (Number(days) * DAY / 8)) === 7 - i).length) } }).sort((a, b) => b.rev - a.rev)
  const [pipeId, setPipeId] = useState(MAIN_PIPE), pipe = pipeOf({ pipe: pipeId }), inPipe = deals.filter(d => pipeOf(d) === pipe)
  const funnel = pipe.stages.map((s, i) => ({ ...s, n: inPipe.filter(d => pipe.stages.findIndex(x => x.id === d.stage) >= i).length })), first = funnel[0].n || 1
  const returned = period.filter(o => o.status === 'returned').length, cancelled = period.filter(o => o.status === 'cancelled').length
  // each item gets its share of the order's profit, in proportion to its price
  const sold = new Map<string, { rev: number; profit: number }>()
  good.forEach(o => { const pr = orderProfit(o); const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0) || 1
    o.items.forEach(i => { const share = (i.qty * i.price) / sub; const cur = sold.get(i.productId) ?? { rev: 0, profit: 0 }; sold.set(i.productId, { rev: cur.rev + i.qty * i.price, profit: cur.profit + pr.profit * share }) }) })
  const byProfit = [...sold.entries()].map(([id, v]) => ({ p: product(id), ...v, margin: v.rev ? v.profit / v.rev : 0 })).sort((a, b) => b.profit - a.profit)
  const top = byProfit.slice(0, 4), worst = byProfit[byProfit.length - 1]
  return (
    <div className="pad grid">
      <div className="row between wrap" style={{ gap: 10, minWidth: 0 }}><Seg value={tab} onChange={setTab} options={[{ value: 'sales', label: t('Sales') }, { value: 'sources', label: t('Sources') }, { value: 'products', label: t('Products') }, { value: 'chats', label: t('Chats') }, { value: 'money', label: t('In and out') }]} />
        <span className="row gap6 wrap"><select className="btn" value={chan ?? ''} onChange={e => setChan((e.target.value || null) as ChannelId | null)} aria-label={t('Channel')}><option value="">{t('All channels')}</option>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select>
          <Seg value={days} onChange={setDays} options={[{ value: '7', label: t('7 days') }, { value: '30', label: t('30 days') }]} /></span></div>
      <div className="kpis k5" data-testid="figures">
        <div className="kpi"><div className="row between small muted">{t('Revenue')}{up !== undefined && <Delta v={up} title={than} />}</div><div className="big num" style={{ marginTop: 6 }}>{money(rev)}</div><span className="small faint">{than}</span></div>
        <div className="kpi"><div className="row between small muted">{t('Conversion')}{conv.delta !== undefined && <Delta v={conv.delta} unit={' ' + t('pts')} title={than} />}</div><div className="big num" style={{ marginTop: 6 }}>{conv.rate}%</div><span className="small faint">{t('{0} of {1} sales chats became orders', conv.won, conv.chats)}{chan ? ', ' + t('all channels together') : ''}</span></div>
        <div className="kpi"><div className="row between small muted">{t('Left after all costs')}{upLeft !== undefined && <Delta v={upLeft} title={than} />}</div><div className="big num" style={{ marginTop: 6, color: 'var(--tone-green)' }}>{money(left)}</div><span className="small faint">{tp(good.length, '{1}% of revenue, {0} order', '{1}% of revenue, {0} orders', Math.round((left / (rev || 1)) * 100))}</span></div>
        <div className="kpi"><div className="small muted">{t('Returned')}</div><div className="big num" style={{ marginTop: 6 }}>{((returned / Math.max(period.length, 1)) * 100).toFixed(1)}%</div><span className="small faint">{tp(period.length, '{1} of {0} order', '{1} of {0} orders', returned)}{returnLoss(period) > 0 && '. ' + t('Returns cost {0}', money(returnLoss(period)))}</span></div>
        <div className="kpi"><div className="small muted">{t('Cancelled')}</div><div className="big num" style={{ marginTop: 6 }}>{((cancelled / Math.max(period.length, 1)) * 100).toFixed(1)}%</div><span className="small faint">{tp(period.length, '{1} of {0} order', '{1} of {0} orders', cancelled)}</span></div>
      </div>
      {(tab === 'sales' || tab === 'sources') && <Dashboard embed={{ show: tab === 'sales' ? 'chart' : 'sources', days, chan, setChan }} />}
      {tab === 'money' && <MoneyCharts days={Number(days)} />}
      {tab !== 'chats' && tab !== 'money' && <div className={tab === 'sources' ? 'grid a-2' : 'grid'}>
        {tab === 'sources' && <section className="card" data-testid="profit-by-channel"><div className="card-h between"><h2>{t('Profit by channel')}</h2><span className="row small muted gap16"><span className="row gap6"><i className="dot" style={{ background: 'var(--line-strong)' }} />{t('Revenue')}</span><span className="row gap6"><i className="dot" style={{ background: 'var(--tone-green)' }} />{t('What is left')}</span></span></div><div className="card-b">
          {chans.map(c => { const tone = c.margin < 0.1 ? 'var(--tone-red)' : c.margin < 0.2 ? 'var(--tone-amber)' : 'var(--tone-green)'; return (
            <div key={c.id} className="hbar" style={{ gridTemplateColumns: '112px 1fr 118px' }}><Channel id={c.id} />
              <span className="col" style={{ gap: 3 }}><span className="bar"><i style={{ width: (c.rev / maxRev) * 100 + '%', background: 'var(--line-strong)' }} /></span><span className="bar"><i style={{ width: (Math.max(c.profit, 0) / maxRev) * 100 + '%', background: tone }} /></span></span>
              <span className="right"><span style={{ fontWeight: 550, color: tone }}>{money(c.profit)}</span> <span className="small muted">{Math.round(c.margin * 100)}%</span></span></div>) })}
          {(() => { const loud = chans[0], lean = [...chans].sort((x, y) => x.margin - y.margin)[0], rich = [...chans].sort((x, y) => y.margin - x.margin)[0]
            return <p className="small muted" style={{ marginTop: 10 }}>{t('{0} brings the most revenue, but {1} keeps the largest share ({2}%).', t(CHANNELS[loud.id].name), t(CHANNELS[rich.id].name), Math.round(rich.margin * 100))} {t('{0} keeps the least: {1}% after fees, delivery and ads.', t(CHANNELS[lean.id].name), Math.round(lean.margin * 100))}</p> })()}
        </div></section>}
        {tab === 'sources' && <section className="card"><div className="card-h between"><h2>{t('From request to paid order')}</h2><select className="btn sm" value={pipe.id} onChange={e => setPipeId(e.target.value)} aria-label={t('Pipeline')}>{PIPELINES.map(p => <option key={p.id} value={p.id}>{t(p.name)}</option>)}</select></div><div className="card-b">
          {funnel.map((s, i) => <div key={s.id} className={'funnel-step t-' + s.tone}><span className="ellipsis">{t(s.label)}</span><span className="bar"><i style={{ width: (s.n / first) * 100 + '%', background: 'var(--c)', opacity: .75 }} /></span><span className="right num">{i ? Math.round((s.n / first) * 100) + '%' : s.n}</span></div>)}
          <p className="small muted" style={{ marginTop: 10 }}>{t('{0} of {1} requests ended in a paid order.', funnel[funnel.length - 1].n, funnel[0].n)}</p></div></section>}
        {tab === 'sales' && <section className="card"><div className="card-h"><h2>{t('Managers')}</h2></div><div className="card-b col" style={{ gap: 14 }}>
          {mgrs.map(({ m, n, rev, spark }) => <div key={m.id} className="row"><Avatar name={m.name} hue={m.hue} size="lg" /><div className="grow"><div style={{ fontWeight: 550 }}>{m.name}</div><div className="small muted num">{tp(n, '{0} order, {1} average', '{0} orders, {1} average', money(rev / Math.max(n, 1)))}</div></div><span className="only-d"><Spark data={spark} /></span><b className="num" style={{ width: 70, textAlign: 'right' }}>{money(rev)}</b></div>)}</div></section>}
        {tab === 'products' && <section className="card"><div className="card-h"><h2>{t('Products that earn the most')}</h2></div><div className="card-b col" style={{ gap: 12 }}>
          {top.map(({ p, profit, margin }) => <div key={p.id} className="row"><Thumb p={p} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{t(p.name)}</div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: (profit / (top[0].profit || 1)) * 100 + '%', background: 'var(--tone-green)' }} /></div></div><span className="right"><b style={{ fontWeight: 600 }}>{money(profit)}</b><span className="small muted" style={{ display: 'block' }}>{Math.round(margin * 100)}{t('% left')}</span></span></div>)}
          {worst && <div className="row" style={{ paddingTop: 12, borderTop: '1px dashed var(--line-strong)' }}><Thumb p={worst.p} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{t(worst.p.name)}</div><div className="small muted">{t('Sells for {0}, keeps {1}%', money(worst.rev), Math.round(worst.margin * 100))}</div></div><Badge tone={worst.profit < 0 ? 'red' : 'amber'}>{worst.profit < 0 ? t('Loses money') : t('Earns the least')}</Badge></div>}
        </div></section>}
      </div>}
      {tab === 'products' && <section className="card" data-testid="product-table"><Rows<typeof byProfit[0]> rows={byProfit} id={x => x.p.id} none="No sales in this period." cols={[
        { h: 'Product', c: x => <span className="row"><Thumb p={x.p} /><span><span style={{ fontWeight: 550, display: 'block' }}>{t(x.p.name)}</span><span className="small muted num">{x.p.sku}</span></span></span>, s: x => t(x.p.name) },
        { h: 'Revenue', right: true, lab: true, c: x => money(x.rev), s: x => x.rev },
        { h: 'Margin', right: true, lab: true, c: x => Math.round(x.margin * 100) + '%', s: x => x.margin },
        { h: 'Free to sell', right: true, lab: true, c: x => freeText(x.p.stock - x.p.reserved), s: x => x.p.stock - x.p.reserved },
        { h: 'What is left', right: true, c: x => <b style={{ fontWeight: 550, color: x.profit < 0 ? 'var(--tone-red)' : undefined }}>{money(x.profit)}</b>, s: x => x.profit },
      ]} /></section>}
      {tab === 'chats' && <><div className="row between wrap" style={{ marginTop: 8 }}><div><h2>{t('Chats and managers')}</h2><p className="small muted">{t('Demo history of the period plus the chats open now. Reply, create an order or mark a chat lost, and the figures move.')}</p></div>
        <button className="btn" style={{ whiteSpace: 'normal', height: 'auto', minHeight: 34, padding: '6px 12px', flex: '0 1 auto', textAlign: 'left' }} onClick={() => go('chats')}>{t('{0} waiting now, {1} over {2} min, {3} unassigned', waiting.length, waiting.filter(isLate).length, SLA_MIN, chats.filter(c => !c.managerId).length)}</button></div>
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
      </div>
      <section className="card" data-testid="lead-sources"><div className="card-h between"><h2>{t('Where requests come from')}</h2><button className="btn sm" onClick={() => { QUICK.open = 'ad'; go('finance') }}><Plus size={14} />{t('Add ad spend')}</button></div>
        <Rows<typeof srcs[0]> rows={srcs} id={x => x.id} none="No requests in this period." cols={[
          { h: 'Source', c: x => <span className={x.id ? '' : 'muted'}>{t(x.label)}</span>, s: x => t(x.label) },
          { h: 'Sales chats', right: true, lab: true, c: x => x.chats, s: x => x.chats },
          { h: 'To order', right: true, lab: true, c: x => pct(x.orders, x.chats), s: x => x.chats ? x.orders / x.chats : 0 },
          { h: 'Lost', right: true, lab: true, c: x => pct(x.lost, x.chats), s: x => x.chats ? x.lost / x.chats : 0 },
          { h: 'Average order', right: true, lab: true, c: x => x.orders ? money(x.revenue / x.orders) : '—', s: x => x.orders ? x.revenue / x.orders : 0 },
          { h: 'Revenue', right: true, c: x => <b style={{ fontWeight: 550 }}>{money(x.revenue)}</b>, s: x => x.revenue },
          { h: 'Ad spend', right: true, lab: true, c: x => x.spent ? money(x.spent) : '—', s: x => x.spent },
          { h: 'Cost per order', right: true, lab: true, c: x => !x.spent ? '—' : !x.orders ? t('no orders') : <span style={{ color: x.spent > x.revenue ? 'var(--tone-red)' : undefined }}>{money(x.spent / x.orders)}</span>, s: x => !x.spent ? 0 : x.orders ? x.spent / x.orders : 1e9 },
        ]} />
        <p className="small muted" style={{ padding: '10px 16px 14px' }}>{spent > 0 && <>{bought ? t('Ads: {0}, that is {1} per order.', money(spent), money(spent / bought)) : t('Ads: {0}, no orders from them yet.', money(spent))} {t('Red means the ads cost more than the orders brought in. The spend is typed by hand, ad accounts are not connected.')} </>}{best && <>{t('Most requests: {0}. Most often ends in an order: {1}, {2}%.', t(named[0].label), t(best.label), Math.round(best.orders / best.chats * 100))} </>}{t('A manager picks the source in the chat, next to the buyer’s contacts. Marketplace and store chats get it by themselves.')}</p></section></>}
    </div>
  )
}
