import { comingIn } from '../stock'
import { useMemo, useState, type ReactNode } from 'react'
import { AlarmClock, CreditCard, Truck, MessageCircle, PackageX, CheckCheck, Check, ChevronDown, ChevronUp, LayoutDashboard } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, PRODUCTS, NOW, DAY, ME, TEAM, managerResults, type PlanPeriod, customer, product, place, followUpDue, chatQueue, waitingSince, isLate, money, ago, agoText, dayLabel, daysLeft, type ChannelId } from '../data'
import { useStore, AreaChart, Avatar, Channel, StatusBadge, Seg, Thumb } from '../ui'
import { t, tn } from '../i18n'
import { kfmt, tp } from './Insights'
import { SHOP_NAV } from '../nav'
import { Board, SectionWidget, type Section } from './Widgets'

// Today is built from widgets the user picks and moves; the list with its order is kept in the browser.
type Widget = 'kpi' | 'plans' | 'queue' | 'orders' | 'top' | 'chart' | 'sources' | 'chats' | Section
// the chooser repeats the menu; Products and Analytics are the best sellers and the revenue chart
const OWN: [Widget, string][] = [['kpi', 'Figures of the day'], ['plans', 'Managers against the plan'], ['queue', 'What to do now'], ['sources', 'Where orders come from']]
const GROUPS = SHOP_NAV.slice(1).reduce<{ label: string; items: [Widget, string][] }[]>((l, x) => { if (x.group) l.push({ label: x.group, items: [] })
  l[l.length - 1].items.push([(x.id === 'products' ? 'top' : x.id === 'analytics' ? 'chart' : x.id) as Widget, x.label]); return l }, [{ label: 'Today', items: [...OWN] }])
const NAMES = Object.fromEntries(GROUPS.flatMap(g => g.items)) as Record<Widget, string>
const DEFAULT: Widget[] = ['kpi', 'plans', 'queue', 'orders', 'top']
const WIDE: Widget[] = ['kpi', 'chart', 'sources']
const readWide = (): Partial<Record<Widget, boolean>> => { try { const v = JSON.parse(localStorage.getItem('mirta-widgets-wide') ?? 'null'); if (v && typeof v === 'object') return v } catch { /* storage may be blocked */ } return {} }
const readWidgets = (): Widget[] => { try { const v = JSON.parse(localStorage.getItem('mirta-widgets') ?? 'null'); if (Array.isArray(v)) return [...new Set(v)].filter(x => x in NAMES) } catch { /* storage may be blocked */ } return DEFAULT }

/** `embed`: Analytics draws one card of this screen and owns the period and the channel. */
export default function Dashboard({ embed }: { embed?: { show: 'chart' | 'sources'; days: '7' | '30'; chan: ChannelId | null; setChan: (c: ChannelId | null) => void } }) {
  const { orders, chats, go, openChat, openOrder, setStatus, toast, incoming } = useStore(), coming = comingIn(incoming)
  const [done, setDone] = useState<{ key: string; tone: string; text: string; note: string }[]>([])   // finished actions stay visible, crossed out
  const [openQ, setOpenQ] = useState<string | null>(null)   // the action whose list is unfolded
  const [range0, setRange] = useState<'7' | '30'>('30'), range = embed?.days ?? range0
  const [chan0, setChan0] = useState<ChannelId | null>(null), chan = embed ? embed.chan : chan0, setChan = embed ? embed.setChan : setChan0
  const [on, setOn] = useState(readWidgets), [setup, setSetup] = useState(false)
  const has = (w: Widget) => embed ? embed.show === w : on.includes(w)
  const keep = (n: Widget[]) => { setOn(n); try { localStorage.setItem('mirta-widgets', JSON.stringify(n)) } catch { /* ignore */ } }
  // sizes the user changed; the rest keep their first size
  const [wide, setWide] = useState(readWide), isWide = (w: Widget) => wide[w] ?? WIDE.includes(w)
  const keepWide = (n: typeof wide) => { setWide(n); try { localStorage.setItem('mirta-widgets-wide', JSON.stringify(n)) } catch { /* ignore */ } }
  const flip = (w: Widget) => keep(on.includes(w) ? on.filter(x => x !== w) : [...on, w])
  // the same card shows revenue or the managers against their plans
  const [view, setView] = useState<'revenue' | 'team'>('revenue'), [per, setPer] = useState<PlanPeriod>('month'), [who, setWho] = useState<string | null>(null)

  const live = orders.filter(o => o.status !== 'cancelled' && o.status !== 'returned')
  const today = live.filter(o => NOW - o.createdAt < DAY)
  const yesterday = live.filter(o => NOW - o.createdAt >= DAY && NOW - o.createdAt < 2 * DAY)
  const sum = (l: typeof orders) => l.reduce((s, o) => s + o.total, 0)
  const pct = (a: number, b: number) => b ? Math.round(((a - b) / b) * 100) : 0

  const days = Number(range), team = view === 'team', cdays = team ? (per === 'month' ? 30 : 7) : days   // a day or a week of a manager is drawn on a 7-day chart
  const series = useMemo(() => Array.from({ length: cdays }, (_, i) => {
    const from = NOW - (cdays - i) * DAY
    return sum(live.filter(o => o.createdAt >= from && o.createdAt < from + DAY && (team ? !who || o.managerId === who : !chan || o.channel === chan)))
  }), [orders, cdays, chan, team, who])
  const labels = Array.from({ length: cdays }, (_, i) => dayLabel(NOW - (cdays - 1 - i) * DAY))
  const results = managerResults(orders, per), mine = results.filter(r => !who || r.id === who)
  const fact = mine.reduce((s, r) => s + r.fact, 0), plan = mine.reduce((s, r) => s + r.plan, 0)
  const perText = { day: 'the last 24 hours', week: 'the last 7 days', month: 'the last 30 days' }[per]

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
  const low = PRODUCTS.filter(p => p.stock - p.reserved + (coming[p.id] ?? 0) < 8).sort((x, y) => daysLeft(x) - daysLeft(y))
  // what is behind each action: a line per order, chat or product, so nothing is confirmed blind
  const orderRow = (o: typeof orders[0], sub: string) => ({ id: o.id, title: '#' + o.num + ' · ' + customer(o.customerId).name, sub, open: () => openOrder(o.id) })
  const goods = (o: typeof orders[0]) => o.items.map(i => t(product(i.productId).name) + ' × ' + i.qty).join(', ')
  const inStock = (o: typeof orders[0]) => o.items.every(i => product(i.productId).stock >= i.qty)
  const chatRow = (c: typeof chats[0]) => ({ id: c.id, title: customer(c.customerId).name, sub: c.messages[c.messages.length - 1]?.text ?? '', open: () => openChat(c.id) })
  const queue = [
    toConfirm.length > 0 && { key: 'confirm', icon: CheckCheck, tone: 'green', text: tp(toConfirm.length, 'Confirm {0} paid order', 'Confirm {0} paid orders'), sub: t('{0} already received', money(sum(toConfirm))), rows: toConfirm.map(o => orderRow(o, [place(customer(o.customerId)), goods(o), t(inStock(o) ? 'in stock' : 'not enough in stock')].filter(Boolean).join(' · '))), hint: t('The button moves all of them to “Confirmed”. Open a line to check an order first.'), btn: t('Confirm all'), done: t('Confirmed'), run: () => setStatus(toConfirm.map(o => o.id), 'confirmed') },
    toShip.length > 0 && { key: 'ship', icon: Truck, tone: 'amber', text: tp(toShip.length, 'Print {0} label and hand the parcels to carriers', 'Print {0} labels and hand the parcels to carriers'), sub: t('Oldest has been packing since {0}', agoText(Math.min(...toShip.map(o => o.createdAt))).replace(/^on /, '')), rows: toShip.map(o => orderRow(o, [t(o.carrier), place(customer(o.customerId)), goods(o)].filter(Boolean).join(' · '))), hint: t('Demo: nothing is printed. The button moves all of them to “Shipped”.'), btn: t('Print and mark shipped'), done: t('Shipped'), run: () => setStatus(toShip.map(o => o.id), 'shipped') },
    unread > 0 && { key: 'chats', icon: MessageCircle, tone: 'violet', text: tp(unread, 'Reply to {0} buyer', 'Reply to {0} buyers'), sub: t('Replies are drafted in each buyer’s language') + (unowned ? ', ' + tp(unowned, '{0} chat has no owner yet', '{0} chats have no owner yet') : ''), rows: chats.filter(c => c.unread).map(chatRow), hint: t('A line opens that chat.'), btn: t('Open chats'), done: '', run: () => go('chats') },
    quiet.length > 0 && { key: 'follow', icon: AlarmClock, tone: 'teal', text: tp(quiet.length, 'Write again to {0} buyer who went quiet', 'Write again to {0} buyers who went quiet'), sub: t('{0}. A message is drafted in each chat', quiet.slice(0, 3).map(c => customer(c.customerId).name).join(', ')), rows: quiet.map(chatRow), hint: t('A line opens that chat, a message is already drafted there.'), btn: t('Open the first'), done: '', run: () => openChat(quiet[0].id) },
    unpaid.length > 0 && { key: 'remind', icon: CreditCard, tone: 'blue', text: tp(unpaid.length, 'Remind {0} buyer about payment', 'Remind {0} buyers about payment'), sub: t('{0} is still outstanding', money(sum(unpaid))), rows: unpaid.map(o => orderRow(o, [money(o.total), place(customer(o.customerId)), goods(o)].filter(Boolean).join(' · '))), hint: t('Demo: nothing is sent to the buyers.'), btn: t('Send reminders'), done: t('Reminders sent'), run: () => toast(tp(unpaid.length, 'Payment reminders sent to {0} buyer', 'Payment reminders sent to {0} buyers')) },
    low.length > 0 && { key: 'restock', icon: PackageX, tone: 'red', text: t('Reorder {0}', t(low[0].name)), sub: (low[0].stock - low[0].reserved <= 0 ? t('Every unit in stock is already reserved') : tp(daysLeft(low[0]), 'About {0} day of stock left at the current pace', 'About {0} days of stock left at the current pace')) + (low.length > 1 ? tp(low.length - 1, ', and {0} more running low', ', and {0} more running low') : ''), rows: low.map(x => ({ id: x.id, title: t(x.name), sub: x.stock - x.reserved > 0 ? t('{0} free of {1} in stock', x.stock - x.reserved, x.stock) : t('Nothing free: {0} in stock, {1} reserved', x.stock, x.reserved), open: () => go('products') })), hint: t('On the list: products with fewer than 8 free units, stock minus reserved. Demo: no request goes to a supplier.'), btn: t('Create purchase request'), done: t('Request created'), run: () => toast(tp(low.length, 'Purchase request created for {0} product', 'Purchase request created for {0} products')) },
  ].filter(Boolean) as { key: string; icon: typeof Truck; tone: string; text: string; sub: string; rows: { id: string; title: string; sub: string; open: () => void }[]; hint: string; btn: string; done: string; run: () => void }[]
  const todo = queue.filter(a => !done.some(d => d.key === a.key))
  const top = [...PRODUCTS].sort((a, b) => b.sold30 * b.price - a.sold30 * a.price).slice(0, 5)

  const prev = live.filter(o => NOW - o.createdAt >= days * DAY && NOW - o.createdAt < 2 * days * DAY && (!chan || o.channel === chan))
  const shown = series.reduce((x, y) => x + y, 0), best = series.indexOf(Math.max(...series))

  const planList = <div className="plan-list" data-testid="plan-list">{results.map(r => { const m = TEAM.find(x => x.id === r.id)!; return (
              <button key={r.id} className={'plan-row' + (who === r.id ? ' on' : '')} onClick={() => setWho(who === r.id ? null : r.id)} aria-pressed={who === r.id} title={has('chart') ? t('Show on the chart') : undefined}>
                <span className="row gap6"><Avatar name={m.name} hue={m.hue} size="sm" /><b className="grow ellipsis" style={{ fontWeight: 550, textAlign: 'left' }}>{m.name}</b><span className={'small ' + (r.pct === null ? 'faint' : r.pct >= 100 ? 'ok-text' : 'muted')}>{r.pct === null ? t('no plan') : r.pct + '%'}</span></span>
                <span className="bar"><i style={{ width: Math.min(r.pct ?? 0, 100) + '%', background: r.pct !== null && r.pct >= 100 ? 'var(--tone-green)' : undefined }} /></span>
                <span className="row between small muted"><span className="num">{money(r.fact)}{r.plan > 0 && ' ' + t('of {0}', money(r.plan))}</span><span>{r.orders} {tn(r.orders, 'order', 'orders')}</span></span>
              </button>) })}
              {results.length === 0 && <span className="small muted">{t('No sales in this period.')}</span>}</div>

  const cards: Partial<Record<Widget, ReactNode>> = {
        chart: has('chart') && <section className="card hero">
          <div className="card-h between wrap">{team
            ? <div data-testid="team-head"><div className="small muted">{who ? t('{0}: sales against the plan, {1}', TEAM.find(m => m.id === who)!.name, t(perText)) : t('Managers: sales against the plan, {0}', t(perText))}</div>
              <div className="row gap6 wrap" style={{ marginTop: 4, alignItems: 'baseline' }}><span className="huge num">{money(fact)}</span>{plan > 0 && <span className="muted">{t('of {0}', money(plan))}</span>}{plan > 0 && <span className={'delta ' + (fact >= plan ? 'up' : 'down')}>{Math.round(fact / plan * 100)}%</span>}</div>
              <div className="small muted" style={{ marginTop: 2 }}>{plan > 0 ? (fact >= plan ? t('The plan is met, {0} above it', money(fact - plan)) : t('{0} left to the plan', money(plan - fact))) : t('No plan is set. Set plans in Settings, Team.')}</div></div>
            : <div><div className="small muted">{chan ? t('Revenue from {0}, last {1} days', t(CHANNELS[chan].name), days) : t('Revenue, last {0} days', days)}</div>
            <div className="row gap6 wrap" style={{ marginTop: 4, alignItems: 'baseline' }}><span className="huge num">{money(shown)}</span>{sum(prev) > 0 && <Delta v={pct(shown, sum(prev))} />}</div>
            <div className="small muted" style={{ marginTop: 2 }}>{tp(today.length, '{0} new order today · {1} in {2} days', '{0} new orders today · {1} in {2} days', period.length, days)}{sum(prev) > 0 ? ' · ' + t('change against the {0} days before', days) : ''}</div></div>}
            <div className="row gap6 wrap"><Seg value={view} onChange={setView} options={[{ value: 'revenue', label: t('Revenue') }, { value: 'team', label: t('Managers') }]} />
              {!team && chan && <button className="btn sm" onClick={() => setChan(null)}>{t('All channels')}</button>}
              {team ? <Seg value={per} onChange={setPer} options={[{ value: 'day', label: t('Day') }, { value: 'week', label: t('Week') }, { value: 'month', label: t('Month') }]} />
                : !embed && <Seg value={range} onChange={setRange} options={[{ value: '7', label: t('7 days') }, { value: '30', label: t('30 days') }]} />}</div></div>
          <div className="card-b hero-body" style={{ paddingTop: 8 }}><div className="grow" style={{ minWidth: 0 }}><AreaChart data={series} labels={labels} height={176} fmt={kfmt} mark={series[best] > 0 ? { i: best, text: t('Best day {0}', kfmt(series[best])) } : undefined} /></div>
            {team && planList}</div>
        </section>,

        kpi: has('kpi') && <div className="kpi-cards">
          <Kpi label={t('Revenue today')} value={money(sum(today))} delta={pct(sum(today), sum(yesterday))} onClick={() => go('finance')} />
          <Kpi label={t('Orders today')} value={String(today.length)} delta={pct(today.length, yesterday.length)} onClick={() => go('orders')} />
          <Kpi label={t('Waiting to ship')} value={String(waiting.length)} note={t('Confirmed and packing')} onClick={() => go('orders')} />
          <Kpi label={t('Average order')} value={money(sum(period) / total, 2)} note={t('Over the last {0} days', days)} onClick={() => go('analytics')} />
        </div>,

        plans: has('plans') && <section className="card" data-testid="plans-widget">
          <div className="card-h between wrap"><div><h2>{t('Managers against the plan')}</h2><p className="small muted">{t('Sales for {0}', t(perText))}{plan > 0 ? ': ' + t('{0} of {1}', money(fact), money(plan)) : ''}</p></div>
            <Seg value={per} onChange={setPer} options={[{ value: 'day', label: t('Day') }, { value: 'week', label: t('Week') }, { value: 'month', label: t('Month') }]} /></div>
          <div className="card-b plans-grid">{planList}</div></section>,

        sources: has('sources') && <section className="card">
          <div className="card-h between"><div><h2>{t('Where orders come from')}</h2><p className="small muted">{tp(period.length, '{0} order in the last {1} days.', '{0} orders in the last {1} days.', days)} {embed ? t('Select a channel to filter the whole page.') : has('chart') ? t('Select a channel to filter the revenue chart.') : ''}</p></div></div>
          <div className="card-b">
            <div className={'flow' + (chan ? ' dim' : '')}>
              {byChan.filter(c => c.count).map(c => <button key={c.id} className={chan === c.id ? 'on' : ''} style={{ flexGrow: c.count, flexBasis: 0, ['--c' as string]: CHANNELS[c.id].color }} onClick={() => setChan(chan === c.id ? null : c.id)} title={`${t(CHANNELS[c.id].name)}: ${c.count} ${tn(c.count, 'order', 'orders')}`}>
                {c.count / total > 0.07 && Math.round((c.count / total) * 100) + '%'}</button>)}
            </div>
            <div className="flow-legend">
              {byChan.filter(c => c.count).map(c => <button key={c.id} className={chan === c.id ? 'on' : ''} onClick={() => setChan(chan === c.id ? null : c.id)}>
                <Channel id={c.id} label={false} /><span className="grow ellipsis">{t(CHANNELS[c.id].name)}</span><span className="num muted small">{c.count}</span><span className="num small only-d" style={{ width: 62, textAlign: 'right' }}>{money(c.revenue)}</span></button>)}
            </div>
          </div>
        </section>,

        orders: has('orders') && <section className="card">
          <div className="card-h between"><h2>{t('Latest orders')}</h2><button className="btn sm ghost" onClick={() => go('orders')}>{t('See all orders')}</button></div>
          <div style={{ marginTop: 8 }}>
            {orders.slice(0, 6).map(o => <button key={o.id} className="attn" onClick={() => openOrder(o.id)}>
              <Channel id={o.channel} label={false} />
              <span className="grow"><span style={{ fontWeight: 500 }}>{customer(o.customerId).name}</span> <span className="faint num">#{o.num}</span><span className="small muted" style={{ display: 'block' }}>{ago(o.createdAt)}</span></span>
              <span className="only-d"><StatusBadge s={o.status} /></span><span className="num" style={{ width: 76, textAlign: 'right', fontWeight: 550 }}>{money(o.total, 2)}</span></button>)}
          </div>
        </section>,

        chats: has('chats') && <section className="card" data-testid="chats-widget">
        <div className="card-h between"><div><h2>{t('Chats')}</h2><p className="small muted">{t('Buyers waiting for a reply: {0}', chats.filter(c => waitingSince(c) !== null).length)}</p></div><button className="btn sm ghost" onClick={() => go('chats')}>{t('All chats')}</button></div>
        {chatQueue(chats).slice(0, 9).map(c => { const cu = customer(c.customerId), w = waitingSince(c), m = c.messages[c.messages.length - 1]
          return <button key={c.id} className="chat-mini" onClick={() => openChat(c.id)}><Avatar name={cu.name} hue={cu.hue} size="sm" />
            <span className="grow" style={{ minWidth: 0 }}><span className="row gap6"><b className="ellipsis">{cu.name}</b><Channel id={c.channel} label={false} size="xs" /></span><span className="small muted ellipsis" style={{ display: 'block' }}>{m?.text ?? ''}</span></span>
            {w !== null && <span className="small num" style={{ flex: 'none', color: isLate(c) ? 'var(--tone-red)' : 'var(--text-3)' }}>{ago(w)}</span>}</button> })}
      </section>,

        queue: has('queue') && <section className="card queue" aria-label={t('What to do now')}>
          <div className="row between" style={{ padding: '14px 16px 10px' }}><div><h2>{t('What to do now')}</h2><p className="small muted">{t('Unfold a line to see what is inside.')}</p></div><span className="pill">{todo.length} {t('left')}</span></div>
          {todo.map(a => (
            <div key={a.key} className={'q-row t-' + a.tone}>
              <span className="attn-ic"><a.icon size={16} /></span>
              <span className="grow" style={{ minWidth: 0 }}><span style={{ display: 'block', fontWeight: 550 }}>{a.text}</span><span className="small muted" style={{ display: 'block' }}>{a.sub}</span>
                <span className="row gap6 q-acts"><button className="btn sm" onClick={() => { if (a.done) setDone(x => [...x, { key: a.key, tone: a.tone, text: a.text, note: a.done }]); a.run() }}>{a.btn}</button>
                  <button className="btn sm ghost" aria-expanded={openQ === a.key} onClick={() => setOpenQ(openQ === a.key ? null : a.key)}>{t(openQ === a.key ? 'Hide the list' : 'Show the list')}{openQ === a.key ? <ChevronUp size={13} /> : <ChevronDown size={13} />}</button></span>
                {openQ === a.key && <span className="q-list">{a.rows.slice(0, 8).map(r => <button key={r.id} className="q-item" onClick={r.open}><span className="ellipsis" style={{ fontWeight: 550 }}>{r.title}</span><span className="small muted">{r.sub}</span></button>)}
                  {a.rows.length > 8 && <span className="small muted" style={{ padding: '2px 8px' }}>{t('and {0} more', a.rows.length - 8)}</span>}
                  <span className="small muted" style={{ padding: '4px 8px 0' }}>{a.hint}</span></span>}</span>
            </div>))}
          {done.map(d => (
            <div key={d.key} className={'q-row done t-' + d.tone}>
              <span className="attn-ic"><Check size={16} /></span>
              <span className="grow"><span style={{ display: 'block', fontWeight: 550, textDecoration: 'line-through' }}>{d.text}</span><span className="small muted" style={{ display: 'block' }}>{d.note}</span></span>
            </div>))}
          {todo.length === 0 && done.length === 0 && <div className="q-row muted">{t('Nothing is waiting for you. New orders and messages will show up here.')}</div>}
        </section>,

        top: has('top') && <section className="card">
          <div className="card-h"><h2>{t('Best sellers, 30 days')}</h2></div>
          <div className="card-b col" style={{ gap: 12 }}>
            {top.map(p => <div key={p.id} className="row"><Thumb name={p.name} hue={p.hue} />
              <div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{t(p.name)}</div><div className="bar" style={{ marginTop: 6 }}><i style={{ width: (p.sold30 * p.price) / (top[0].sold30 * top[0].price) * 100 + '%' }} /></div></div>
              <div className="right"><div className="num" style={{ fontWeight: 550 }}>{money(p.sold30 * p.price)}</div><div className="small muted num">{p.sold30} {t('sold')}</div></div></div>)}
          </div>
        </section>,
  }
  if (embed) return <div className="grid">{cards[embed.show]}</div>
  return (
    <div className="pad today">
      <div className="bento-top"><button className="btn sm ghost" aria-expanded={setup} onClick={() => setSetup(v => !v)}><LayoutDashboard size={14} />{t('Widgets')}</button>
        {setup && <div className="card widget-set" data-testid="widget-set"><div className="row between wrap"><span className="small muted">{t('The same sections as in the menu. Drag a widget by its handle onto another one to swap them, the arrows next to it change its width. Kept in this browser.')}</span><button className="btn sm" onClick={() => { keep(DEFAULT); keepWide({}) }}>{t('As it was at first')}</button></div>
          {GROUPS.map(g => <div key={g.label} className="widget-group"><b>{t(g.label)}</b><div>{g.items.map(([w, l]) => <label key={w} className="row gap6"><button className={'switch' + (on.includes(w) ? ' on' : '')} role="switch" aria-checked={on.includes(w)} aria-label={t(l)} onClick={() => flip(w)} />{t(l)}</label>)}</div></div>)}</div>}</div>
      {on.length === 0 && <div className="empty">{t('No widgets are on. Pick them under the “Widgets” button.')}</div>}
      <Board ids={on} span={w => !isWide(w) ? 1 : w === 'kpi' ? 4 : 2} onOrder={keep} onSize={(w, on) => keepWide({ ...wide, [w]: on })} name={w => t(NAMES[w])}>{w => w in cards ? cards[w] : <SectionWidget id={w as Section} title={t(NAMES[w])} />}</Board>
    </div>
  )
}

const Delta = ({ v }: { v: number }) => <span className={'delta ' + (v >= 0 ? 'up' : 'down')}>{v >= 0 ? '+' : ''}{v}%</span>
function Kpi({ label, value, delta, note, onClick }: { label: string; value: string; delta?: number; note?: string; onClick: () => void }) {
  return <button className="card kpi-card" onClick={onClick}><div className="row between"><span className="small muted">{label}</span>{delta !== undefined && <Delta v={delta} />}</div><div className="big num" style={{ margin: '8px 0 2px' }}>{value}</div>
    <span className="small faint">{delta !== undefined ? t('vs yesterday') : note}</span></button>
}
