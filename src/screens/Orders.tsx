import { useEffect, useMemo, useRef, useState } from 'react'
import { priceNow, readCode, itemsOff, codeOff, codeFits, codeTaken, WAREHOUSES, whOf, notShipped, lacking, overPromised, toReceive, goodUnits, openWh, itemsLocked, lacksFree, mayLack, withItems, imported, MAIN, type PromoCode } from '../stock'
import { Search, Check, ArrowUp, ArrowDown, X, Printer, Download, Copy, MessageCircle, Plus, Minus, Trash2, Sparkles, ShieldAlert, Upload, PackagePlus, Pencil, UserRound, StickyNote, SendHorizontal, Kanban, List } from 'lucide-react'
import { inUse, CHANNELS, CHANNEL_IDS, STATUSES, STATUS_IDS, subsOf, statusLabel, PAY, payKey, dueOf, HAND_METHODS, type PayKey, TEAM, PRODUCTS, GONE, CUSTOMERS, NOW, DAY, ME, customer, product, member, money, ago, clock, dayLabel, orderProfit, periodBefore, growth, refundLeft, buyerRisk, RISK, CARRIERS, etaOf, beforeNewYear, type Order, type OrderStatus, type ChannelId, type PayStatus, type OrderItem, type Product, type Family, families, familyOf, optionsOf, switchTo, SWATCH, place, normPhone, deliveryErrors, deliveryCost, newCustomer, twinOf } from '../data'
import { OrderMoney } from './OrderMoney'
import { useStore, Filters, Seg, Delta, Spark, Tag, QUICK, Channel, Mark, StatusSelect, StatusOptions, readStatus, PayBadge, Avatar, Thumb, Opts, baseName, Drawer, Modal, StatusBadge, Badge, type OrderPreset } from '../ui'
import { TAG_PRESETS } from '../data'
import Shipment, { PointPicker, ShipOrders } from './Shipment'
import { OWN } from '../delivery'
import ImportData from './ImportData'
import { fire, ruleOn } from '../automations'
import { t, tn, forBuyer, getLocale, cur, fromShown, fromField, toShown, inText, kop } from '../i18n'
import { can, canOpen, canPassChat } from '../team'

const pcs = (o: Order) => { const n = o.items.reduce((s, i) => s + i.qty, 0); return n + ' ' + tn(n, 'pc', 'pcs') }
type SortKey = 'createdAt' | 'total' | 'profit'
const sortVal = (o: Order, k: SortKey) => k === 'profit' ? orderProfit(o).profit : o[k]
export const ProfitText = ({ o }: { o: Order }) => { const p = orderProfit(o); return <span style={{ color: p.profit < 0 ? 'var(--tone-red)' : p.margin < 0.1 ? 'var(--tone-amber)' : 'var(--tone-green)', fontWeight: 550 }} title={t('{0}% of the order total', Math.round(p.margin * 100))}>{p.profit < 0 ? '−' : ''}{money(Math.abs(p.profit), 2)}</span> }

/** The same orders in columns by status: drag a card, or pick the status on it (a finger cannot drag). */
function OrderBoard({ rows, tab, more, onMore }: { rows: Order[]; tab: OrderStatus | 'all'; more: number; onMore: () => void }) {
  const { setStatus, openOrder } = useStore()
  const [drag, setDrag] = useState<Order | null>(null), [over, setOver] = useState<OrderStatus | null>(null), box = useRef<HTMLDivElement>(null)
  // a status tab brings its column into view
  useEffect(() => { const b = box.current, el = b?.children[STATUS_IDS.indexOf(tab as OrderStatus)] as HTMLElement | undefined; b?.scrollTo({ left: el ? el.offsetLeft - (b.children[0] as HTMLElement).offsetLeft : 0 }) }, [tab])
  const drop = (s: OrderStatus) => { if (drag && drag.status !== s) setStatus([drag.id], s); setDrag(null); setOver(null) }
  return <div className="board seven" ref={box} data-testid="order-board">{STATUS_IDS.map(s => { const all = rows.filter(o => o.status === s), list = all.slice(0, more); return (
    <section key={s} className={'stage' + (over === s ? ' over' : '')} onDragOver={e => { e.preventDefault(); setOver(s) }} onDragLeave={() => setOver(x => x === s ? null : x)} onDrop={() => drop(s)}>
      <div className="stage-h"><Badge tone={STATUSES[s].tone}>{t(STATUSES[s].label)}</Badge><span className="small muted num">{all.length}</span><span className="grow" />{can('money') && <span className="small num" style={{ fontWeight: 550, whiteSpace: 'nowrap' }}>{money(all.reduce((n, o) => n + o.total, 0))}</span>}</div>
      <div className="stage-b">{list.map(o => { const c = customer(o.customerId), m = member(o.managerId); return (
        <article key={o.id} className={'deal' + (drag?.id === o.id ? ' drag' : '')} draggable onClick={() => openOrder(o.id)} onDragStart={e => { setDrag(o); e.dataTransfer.effectAllowed = 'move' }} onDragEnd={() => { setDrag(null); setOver(null) }}>
          <div className="row" style={{ gap: 9 }}><Channel id={o.channel} label={false} /><span className="o-cell grow"><button className="ellipsis" style={{ textAlign: 'left', fontWeight: 550 }} onClick={e => { e.stopPropagation(); openOrder(o.id) }}>{c.name}</button><span className="small muted num ellipsis">#{o.num}, {ago(o.createdAt)}</span></span></div>
          <div className="row" style={{ gap: 9 }} title={o.items.map(it => t(product(it.productId).name) + ' × ' + it.qty).join(', ')}><Thumb p={product(o.items[0].productId)} /><span className="o-cell grow small"><span className="ellipsis">{baseName(product(o.items[0].productId))}</span><span className="row muted" style={{ gap: '0 6px', flexWrap: 'wrap' }}><Opts p={product(o.items[0].productId)} />{o.items.length > 1 ? t('and {0} more', o.items.length - 1) : ''}</span></span><Said o={o} /></div>
          {o.sub && <div className={'small sub-line t-' + STATUSES[s].tone}>{t(statusLabel(s, o.sub))}</div>}
          <div className="row between"><b className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{money(o.total, 2)}</b><span title={m.name}><Avatar name={m.name} hue={m.hue} size="sm" /></span></div>
          <div className="row between" style={{ gap: 6 }}><PayBadge p={payKey(o)} /><span className="row" style={{ gap: 6 }}><Mark name={o.carrier} /><span className="only-m"><StatusSelect value={o.status} sub={o.sub} onChange={(x, y) => setStatus([o.id], x, y)} /></span></span></div>
        </article>) })}
        {all.length > list.length && <button className="btn sm ghost" onClick={onMore}>{t('Show more, {0} left', all.length - list.length)}</button>}
        {all.length === 0 && <p className="small faint" style={{ padding: 12, textAlign: 'center' }}>{t('No orders here')}</p>}</div>
    </section>) })}</div>
}

/** Who may answer for an order: those who sell, and whoever has it now. */
const managers = (now: string) => TEAM.filter(m => can('sales', m) || m.id === now || m.id === ME.id)
/** A mark on orders with a comment, the text in the tooltip. */
const Said = ({ o }: { o: Order }) => o.comment ? <span title={o.comment} aria-label={t('Comment') + ': ' + o.comment} style={{ marginLeft: 5, color: 'var(--tone-amber)' }}><StickyNote size={13} style={{ verticalAlign: -2 }} /></span> : null
/** Asks before orders are cancelled and says what happens to the goods and to the money. */
export function CancelOrders({ ids, unsent, onClose, onYes }: { ids: string[]; /** Asked to mark as returned what never left the shop. */ unsent?: boolean; onClose: () => void; onYes: () => void }) {
  const { orders } = useStore(), list = orders.filter(o => ids.includes(o.id) && o.status !== 'cancelled'), one = list.length === 1
  const paid = list.reduce((n, o) => n + refundLeft(o), 0), sent = list.filter(o => o.status === 'shipped'), own = sent.filter(o => o.carrier === OWN).length, away = sent.length - own, goods = list.some(o => notShipped(o) && !imported(o)), left = list.filter(o => !notShipped(o) && !o.received && !imported(o)).length
  return <Modal onClose={onClose} title={one ? t('Cancel order #{0}?', list[0].num) : t('Cancel {0} {1}?', list.length, tn(list.length, 'order', 'orders'))} top>
    <div className="sec col" style={{ gap: 10 }} data-testid="cancel-orders">
      {one && <span>{customer(list[0].customerId).name}, <span className="num">{money(list[0].total, 2)}</span></span>}
      {unsent && <span>{t(one ? 'The parcel has not been shipped, so there is nothing to return. Cancel the order instead: delivery will not count as a loss.' : 'These parcels have not been shipped, so there is nothing to return. Cancel the orders instead: delivery will not count as a loss.')}</span>}
      {goods && <span>{t(ruleOn('When an order is cancelled') ? 'The goods go back to free stock.' : 'The goods stay kept: the rule that returns them to stock is off in Settings.')}</span>}
      {left > 0 && <span>{one ? t('The goods have left the warehouse. They go back to stock when you take them back in the order card.') : t('Already shipped: {0}. Their goods go back to stock when you take them back in the card of each order.', left)}</span>}
      {away > 0 && <span>{one ? t('The parcel is already with the carrier, stop it there yourself.') : t('Already with the carrier: {0}. Stop these parcels there yourself.', away)}</span>}
      {own > 0 && <span>{one ? t('The order is on its way with your own delivery, tell the courier yourself.') : t('On the way with your own delivery: {0}. Tell the courier yourself.', own)}</span>}
      {paid > 0 && <span>{t('Paid: {0}. The money does not go back by itself, make the refund in the order card.', money(paid, 2))}</span>}
    </div>
    <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}><button className="btn" autoFocus onClick={onClose}>{t('Do not cancel')}</button><button className="btn primary" onClick={onYes}>{t(one ? 'Cancel the order' : 'Cancel the orders')}</button></div>
  </Modal>
}

export default function Orders() {
  const { orders, setStatus, openOrder, toast } = useStore()
  const [tab, setTab] = useState<OrderStatus | 'all'>('all')
  const [sub, setSub] = useState(''), [q, setQ] = useState('')
  const [chan, setChan] = useState<ChannelId | ''>('')
  const [pay, setPay] = useState<PayKey | ''>('')
  const [mgr, setMgr] = useState(''), [wh, setWh] = useState(''), [car, setCar] = useState(''), [days, setDays] = useState(''), [more, setMore] = useState(60)
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'createdAt', dir: -1 })
  const [sel, setSel] = useState<string[]>([])
  const [importing, setImporting] = useState(false), [view, setView] = useState(() => localStorage.getItem('mirta-orders-view') === 'board' ? 'board' : 'list'), board = view === 'board'

  const { rows, was } = useMemo(() => {
    const s = q.trim().toLowerCase()
    const fits = (o: Order) => (board || tab === 'all' || (o.status === tab && (!sub || (o.sub ?? 'none') === sub))) && (!chan || o.channel === chan) && (!pay || payKey(o) === pay) && (!mgr || o.managerId === mgr) && (!wh || (o.warehouse ?? MAIN) === wh) && (!car || o.carrier === car)      && (!s || String(o.num).includes(s) || [customer(o.customerId).name, customer(o.customerId).phone, customer(o.customerId).city, o.tracking].some(x => x.toLowerCase().includes(s)) || o.items.some(i => product(i.productId).name.toLowerCase().includes(s)))
    // the period before takes the same filters; a status tab is about now, so it is not compared
    return { rows: orders.filter(o => (!days || NOW - o.createdAt < Number(days) * DAY) && fits(o)).sort((a, b) => (sortVal(a, sort.key) - sortVal(b, sort.key)) * sort.dir),
      was: days && (board || tab === 'all') ? periodBefore(orders, Number(days)).filter(fits) : [] }
  }, [orders, board, tab, sub, q, chan, pay, mgr, wh, car, days, sort])
  const shown = rows.slice(0, more)
  const allSel = shown.length > 0 && shown.every(o => sel.includes(o.id))
  const toggle = (id: string) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const th = (key: SortKey, label: string, right = false) => <th className={'sort' + (right ? ' right' : '')} onClick={() => setSort(s => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
    {label} {sort.key === key && (sort.dir === 1 ? <ArrowUp size={12} style={{ verticalAlign: -1 }} /> : <ArrowDown size={12} style={{ verticalAlign: -1 }} />)}</th>
  // figures over the orders in the list; cancelled and returned ones bring no money
  const kept = (o: Order) => o.status !== 'cancelled' && o.status !== 'returned', good = rows.filter(kept), wasGood = was.filter(kept), span = (Number(days) || 30) * DAY
  const line = (l: Order[], v: (o: Order) => number) => { const b = Array(10).fill(0) as number[]; l.forEach(o => { const i = 9 - Math.floor((NOW - o.createdAt) / span * 10); if (i >= 0 && i < 10) b[i] += v(o) }); return b }
  const sum = (v: (o: Order) => number) => good.reduce((s, o) => s + v(o), 0), profitOf = (o: Order) => orderProfit(o).profit, wait = rows.filter(notShipped)
  const than = (v: (o: Order) => number) => growth(sum(v), wasGood.reduce((s, o) => s + v(o), 0))
  const figs: [string, string, number[], string, number?][] = [[t('Orders'), String(rows.length), line(rows, () => 1), 'var(--tone-blue)', growth(rows.length, was.length)], [t('Waiting to ship'), String(wait.length), line(wait, () => 1), 'var(--tone-amber)'],
    ...(can('money') ? [[t('Revenue'), money(sum(o => o.total)), line(good, o => o.total), 'var(--tone-green)', than(o => o.total)], [t('What is left'), money(sum(profitOf)), line(good, o => Math.max(0, profitOf(o))), 'var(--tone-violet)', than(profitOf)]] as [string, string, number[], string, number?][] : [])]
  const filtered = q || chan || pay || mgr || wh || car || days

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="o-head"><div className="tabs" role="tablist">
        {(['all', ...STATUS_IDS] as const).map(s => <button key={s} role="tab" aria-selected={tab === s} className={'tab' + (tab === s ? ' on' : '')} onClick={() => { setTab(s); setSub(''); setSel([]) }}>
          {s === 'all' ? t('All orders') : t(STATUSES[s].label)}<span className="count">{s === 'all' ? orders.length : orders.filter(o => o.status === s).length}</span></button>)}
      </div><Seg value={view} onChange={v => { setView(v); localStorage.setItem('mirta-orders-view', v); setSel([]); setMore(60) }} options={[{ value: 'list', label: <List size={15} aria-label={t('List')} />, title: t('List') }, { value: 'board', label: <Kanban size={15} aria-label={t('Board')} />, title: t('Board') }]} /></div>
      {!board && tab !== 'all' && (() => { const own = orders.filter(o => o.status === tab), list = [{ id: 'none', label: 'Not specified' }, ...subsOf(tab)].map(x => ({ ...x, n: own.filter(o => (o.sub ?? 'none') === x.id).length })).filter(x => x.n || x.id === sub)
        return <div className="o-subs" role="group" aria-label={t('Statuses of the group')} data-testid="order-subs">{[{ id: '', label: 'All', n: own.length }, ...list].map(x => <button key={x.id} aria-pressed={sub === x.id} className={sub === x.id ? 'on' : ''} onClick={() => { setSub(x.id); setSel([]) }}>{t(x.label)} <span className="num">{x.n}</span></button>)}</div> })()}
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 230, minWidth: 178 }}><Search size={15} /><input type="search" name="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search orders')} title={t('Number, buyer, phone, product or tracking')} aria-label={t('Number, buyer, phone, product or tracking')} /></label>
        <select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId | '')} aria-label={t('Channel')}><option value="">{t('All channels')}</option>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select>
        <select className="btn" value={pay} onChange={e => setPay(e.target.value as PayKey | '')} aria-label={t('Payment')}><option value="">{t('Any payment')}</option>{Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{t(v.label)}</option>)}</select>
        <Filters n={[mgr, wh, car, days].filter(Boolean).length}><select className="btn" value={mgr} onChange={e => setMgr(e.target.value)} aria-label={t('Manager')}><option value="">{t('All managers')}</option>{TEAM.slice(0, 3).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <select className="btn" style={{ maxWidth: 150 }} value={car} onChange={e => setCar(e.target.value)} aria-label={t('Delivery')}><option value="">{t('Any delivery')}</option>{Object.keys(CARRIERS).map(k => <option key={k} value={k}>{k}</option>)}</select>
        <select className="btn" style={{ maxWidth: 140 }} value={wh} onChange={e => setWh(e.target.value)} aria-label={t('Warehouse')}><option value="">{t('All warehouses')}</option>{WAREHOUSES.filter(w => !w.removed || orders.some(o => o.warehouse === w.id)).map(w => <option key={w.id} value={w.id}>{t(w.name)}</option>)}</select>
        <select className="btn" value={days} onChange={e => setDays(e.target.value)} aria-label={t('Period')}><option value="">{t('All time')}</option><option value="1">{t('Last 24 hours')}</option><option value="7">{t('7 days')}</option><option value="30">{t('30 days')}</option></select></Filters>
        {filtered && <button className="btn ghost" onClick={() => { setQ(''); setChan(''); setPay(''); setMgr(''); setWh(''); setCar(''); setDays('') }}><X size={15} />{t('Clear filters')}</button>}
        <span className="grow only-d" />
        {can('export') && <><button className="btn icon only-d" onClick={() => setImporting(true)} aria-label={t('Import')} title={t('Import')}><Upload size={15} /></button>
        <button className="btn icon only-d" onClick={() => toast(t('Export started. The file will arrive by email.'))} aria-label={t('Export')} title={t('Export')}><Download size={15} /></button></>}
      </div>
      {sel.length > 0 && <div className="bulk"><b>{t('{0} selected', sel.length)}</b><span className="grow" />
        <select className="btn sm" value="" onChange={e => { const [s, y] = readStatus(e.target.value); setStatus(sel, s, y, () => setSel([])) }} aria-label={t('Change status')}><option value="" disabled>{t('Change status')}</option><StatusOptions /></select>
        <button className="btn sm only-d" onClick={() => toast(t('{0} {1} sent to the printer', sel.length, tn(sel.length, 'shipping label', 'shipping labels')))}><Printer size={14} />{t('Print labels')}</button>
        <button className="btn sm ghost icon" onClick={() => setSel([])} aria-label={t('Clear selection')}><X size={15} /></button></div>}

      {board && rows.length > 0 ? <div className="grow" style={{ minHeight: 0 }}><OrderBoard rows={rows} tab={tab} more={more / 3} onMore={() => setMore(n => n + 60)} /></div> : <div className="grow" style={{ overflow: 'auto' }}>
        {rows.length === 0 ? <div className="empty"><h2>{t('No orders match these filters')}</h2><p style={{ marginTop: 6 }}>{t('Clear the filters or check another status tab.')}</p></div> : <>
          <div className="o-figs" data-testid="order-figs">{figs.map(([l, v, d, c, up]) => <div key={l}><span className="grow" style={{ minWidth: 0 }}><span className="small muted">{l}</span><b className="num">{v}</b></span>{up !== undefined && <Delta v={up} title={days === '1' ? t('vs the day before') : t('change against the {0} days before', days)} />}<Spark data={d} color={c} /></div>)}</div>
          <table className="table orders-t">
            <thead><tr>
              <th style={{ width: 36 }}><button className={'check' + (allSel ? ' on' : '')} onClick={() => setSel(allSel ? [] : shown.map(o => o.id))} aria-label={t('Select all')}><Check size={11} strokeWidth={3} /></button></th>
              {th('createdAt', t('Order'))}<th>{t('Customer')}</th><th>{t('Items')}</th><th>{t('Delivery')}</th>{th('total', t('Total'), true)}{can('money') && th('profit', t('What is left'), true)}<th>{t('Status')}</th><th>{t('Manager')}</th>
            </tr></thead>
            <tbody>{shown.map(o => { const c = customer(o.customerId), m = member(o.managerId), first = product(o.items[0].productId); return (
              <tr key={o.id} className={sel.includes(o.id) ? 'sel' : ''} onClick={() => openOrder(o.id)}>
                <td onClick={e => { e.stopPropagation(); toggle(o.id) }}><button className={'check' + (sel.includes(o.id) ? ' on' : '')} aria-label={t('Select order {0}', o.num)}><Check size={11} strokeWidth={3} /></button></td>
                <td><b className="num" style={{ fontWeight: 550, display: 'block', whiteSpace: 'nowrap' }}>#{o.num}<Said o={o} /></b><span className="small muted">{ago(o.createdAt)}</span></td>
                <td><span className="row" style={{ gap: 9 }}><span title={t(CHANNELS[o.channel].name)}><Channel id={o.channel} label={false} size="lg" /></span><span className="o-cell" style={{ maxWidth: 170 }}><span className="ellipsis">{c.name}</span><span className="small muted num ellipsis">{c.phone || place(c)}</span></span></span></td>
                <td title={o.items.map(it => t(product(it.productId).name) + ' × ' + it.qty).join(', ')}><span className="row" style={{ gap: 9 }}><Thumb p={first} /><span className="o-cell" style={{ maxWidth: 210 }}><span className="ellipsis">{baseName(first)}</span><span className="row small muted" style={{ gap: '0 6px', flexWrap: 'wrap' }}><Opts p={first} /><span>{o.items.length > 1 ? t('and {0} more', o.items.length - 1) + ', ' : ''}{pcs(o)}</span></span></span></span></td>
                <td><span className="row" style={{ gap: 9 }}><Mark name={o.carrier} /><span className="o-cell" style={{ maxWidth: 150 }}><span className="ellipsis">{t(o.carrier)}</span><span className="small muted num ellipsis" title={o.tracking || t('No tracking number yet')}>{o.tracking || place(c) || t('No tracking number yet')}</span></span></span></td>
                <td className="num right" title={payKey(o) === 'part' ? t('{0} left to pay', money(dueOf(o), 2)) : undefined}><b style={{ fontWeight: 550, display: 'block', lineHeight: 1.3 }}>{money(o.total, 2)}</b><PayBadge p={payKey(o)} /></td>
                {can('money') && <td className="num right"><ProfitText o={o} /></td>}
                <td><StatusSelect value={o.status} sub={o.sub} onChange={(s, y) => setStatus([o.id], s, y)} /></td>
                <td title={m.name}><Avatar name={m.name} hue={m.hue} size="sm" /></td>
              </tr>) })}</tbody>
          </table>
          <div className="mlist">{shown.map(o => { const c = customer(o.customerId); return (
            <button key={o.id} className="mrow" onClick={() => openOrder(o.id)}>
              <span className="ph-ch"><Thumb p={product(o.items[0].productId)} size="md" /><Channel id={o.channel} label={false} size="xs" /></span>
              <span className="grow col gap4" style={{ minWidth: 0 }}><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{c.name}<Said o={o} /></b><b className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{money(o.total, 2)}</b></span>
                <span className="row between small muted" style={{ gap: 8 }}><span className="ellipsis"><span className="num">#{o.num}</span>{place(c) ? ', ' + place(c) : ''}</span><span style={{ whiteSpace: 'nowrap' }}>{ago(o.createdAt)}</span></span>
                <span className="small ellipsis">{t(product(o.items[0].productId).name)}<span className="muted">{o.items.length > 1 ? ', ' + t('and {0} more', o.items.length - 1) : ''}, {pcs(o)}</span></span>
                <span className="small muted ellipsis">{t(o.carrier)}, <span className="num">{o.tracking || t('No tracking number yet')}</span></span>
                <span className="row gap6" style={{ marginTop: 4 }}><StatusBadge s={o.status} sub={o.sub} /><PayBadge p={payKey(o)} /></span></span>
            </button>) })}</div>
          {rows.length > shown.length && <p className="small muted" style={{ padding: 16, textAlign: 'center' }}>{t('Shown {0} of {1}', shown.length, rows.length)} <button className="btn sm" style={{ marginLeft: 8 }} onClick={() => setMore(n => n + 60)}>{t('Show 60 more')}</button></p>}
        </>}
      </div>}
      {importing && <ImportData kind="orders" onClose={() => setImporting(false)} />}
    </div>
  )
}

export function OrderDrawer({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { setStatus, payOrder, patchOrder, moveStock, toast, go, openChat, chats, orders, extra, custEdits } = useStore()
  const [tab, setTab] = useState<'main' | 'chat' | 'history'>('main'), [editing, setEditing] = useState(false), [note, setNote] = useState('')
  const [shipping, setShipping] = useState(false), [toWh, setBack] = useState(''), back = toWh || (whOf(o.warehouse).removed ? MAIN : o.warehouse ?? MAIN), [good, setGood] = useState(() => o.items.map(i => String(i.qty))), [fixing, setFixing] = useState(false)
  // a parcel refused at the counter goes back at the shop's cost; a buyer who returns goods usually pays for the way back
  const refused = o.sub === 'refused' || o.pay === 'cod' || o.pay === 'unpaid', guess = refused ? deliveryCost(o) : 0, [wayTyped, setWay] = useState<string | null>(null), wayText = wayTyped ?? (guess ? toShown(guess).toFixed(2) : ''), way = wayText.trim() ? fromField(Number(wayText.replace(/\s/g, '').replace(',', '.')), guess) : 0, badWay = !(way >= 0)
  const c = customer(o.customerId), m = member(o.managerId)
  const markPaid = () => payOrder(o.id, false)   // the built-in automation: a paid new order is confirmed without a click
  const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0)
  const chat = chats.find(ch => ch.saleOrderId === o.id) ?? chats.find(ch => ch.customerId === c.id), locked = itemsLocked(o), tags = custEdits[c.id]?.tags ?? c.tags
  // the history: what happened to the order and what the team wrote, newest first
  const story = [...o.events.map(e => ({ at: e.at, text: t(e.text), by: e.by, note: false })), ...(o.comments ?? []).map(x => ({ at: x.at, text: x.text, by: member(x.by)?.name, note: true }))].map((x, i) => ({ ...x, i })).sort((a, b) => b.at - a.at || b.i - a.i)
  const comment = () => { if (!note.trim()) return; patchOrder(o.id, { comments: [...o.comments ?? [], { at: NOW, by: ME.id, text: note.trim() }] }); setNote(''); setTab('history'); toast(t('Comment saved. The buyer does not see it')) }
  const mine = orders.filter(x => x.customerId === c.id)
  const units = o.items.reduce((s, i) => s + i.qty, 0), goodLines = goodUnits(o.items, good)
  const loss = goodLines ? orderProfit({ ...o, received: { wh: back, units: 0, lines: goodLines } }).goods : 0, lost = o.received ? orderProfit(o).goods : 0   // damaged units at cost
  const takeBack = () => { if (!goodLines || badWay) return
    const n = goodLines.reduce((s, l) => s + l.qty, 0), again = GONE.filter(p => goodLines.some(l => l.productId === p.id)).map(p => t(p.name)).join(', '), err = n ? moveStock('return', back, goodLines) : null; if (err) return toast(t(err))
    patchOrder(o.id, { received: { at: NOW, wh: back, units: n, lines: goodLines, back: way || undefined } }, n ? `Goods taken back: ${whOf(back).name}, ${n} of ${units}` : 'Return closed: no good units')
    toast(n ? t('Goods taken back: {0}, {1} of {2}', t(whOf(back).name), n, units) + (again ? '. ' + t('Back in the catalogue: {0}', again) : '') : t('Return closed: no good units')) }
  const from = o.warehouse ?? MAIN, short = lacking(o, PRODUCTS, extra), tight = overPromised(o, PRODUCTS, extra, orders)
  return (
    <Drawer onClose={onClose}>
      <div className="sec row">
        <div className="grow"><div className="row gap6"><h1 className="num" style={{ whiteSpace: 'nowrap' }}>{t('Order #{0}', o.num)}</h1><button className="btn ghost icon sm" onClick={() => { navigator.clipboard?.writeText(String(o.num)).catch(() => { }); toast(t('Order number copied')) }} aria-label={t('Copy order number')}><Copy size={14} /></button></div>
          <div className="num" style={{ fontSize: 22, fontWeight: 650, margin: '2px 0 4px' }}>{money(o.total, 2)}</div>
          <div className="small muted row wrap" style={{ gap: '4px 10px' }}><Channel id={o.channel} /><span>{t('received {0} at {1}', dayLabel(o.createdAt), clock(o.createdAt))}</span>{story[0] && story[0].at > o.createdAt && <span>{t('updated {0}', ago(story[0].at).toLowerCase())}</span>}</div></div>
        <StatusSelect value={o.status} sub={o.sub} onChange={(s, y) => setStatus([o.id], s, y)} />
        <button className="btn ghost icon" onClick={onClose} aria-label={t('Close')}><X size={18} /></button>
      </div>
      <div className="o-tabs"><Seg value={tab} onChange={setTab} options={[{ value: 'main', label: t('Overview') }, ...(can('sales') ? [{ value: 'chat' as const, label: <>{t('Messages')}{chat && <span className="count num">{chat.messages.length}</span>}</> }] : []), { value: 'history', label: <>{t('History')}<span className="count num">{story.length}</span></> }]} /></div>
      {tab === 'chat' && <div className="body" data-testid="order-chat">{chat ? <><div className="sec row between"><Channel id={chat.channel} /><button className="btn sm" onClick={() => { onClose(); openChat(chat.id) }}><MessageCircle size={14} />{t('Open chat')}</button></div>
        <div className="thread">{chat.messages.slice(-20).map(m => <div key={m.id} className={'msg' + (m.from === 'us' ? ' us' : '')}>{m.text}{m.tr && getLocale() !== 'uk' && <div className="msg-tr">{m.tr}</div>}<div className="msg-t">{dayLabel(m.at)}, {clock(m.at)}</div></div>)}</div></> : <div className="empty"><p>{t('This buyer has no chat yet.')}</p></div>}</div>}
      {tab === 'history' && <div className="body"><div className="sec"><div className="tl" data-testid="order-story">{story.map(e => <div key={e.i} className={'tl-i' + (e.note ? ' note' : '')}><div style={{ overflowWrap: 'anywhere' }}>{e.text}</div><div className="small faint">{e.note && <><StickyNote size={11} style={{ verticalAlign: -1 }} /> {t('Comment')}, </>}{dayLabel(e.at)}, {clock(e.at)}{e.by ? ' ' + t('by {0}', e.by) : ''}</div></div>)}</div></div></div>}
      {tab === 'main' && <div className="body">
        <div className="sec row wrap"><Avatar name={c.name} hue={c.hue} size="lg" />
          <div className="grow" style={{ minWidth: 200 }}><div className="row gap6 wrap"><b style={{ fontWeight: 600 }}>{c.name}</b>{tags.slice(0, 3).map(x => <Tag key={x} t={x} presets={TAG_PRESETS} />)}</div><div className="small muted ellipsis">{[c.phone, c.email].filter(Boolean).join(', ')}</div><div className="small muted">{t('{0} {1}, {2} in total', mine.length, tn(mine.length, 'order', 'orders'), money(mine.filter(x => x.status !== 'cancelled' && x.status !== 'returned').reduce((s, x) => s + x.total, 0)))}</div></div>
          <span className="row gap6">{canOpen('customers') && <button className="btn icon" onClick={() => { QUICK.open = 'customer-card'; QUICK.id = c.id; onClose(); go('customers'); window.dispatchEvent(new Event('mirta-quick')) }} aria-label={t('Open the buyer card')} title={t('Open the buyer card')}><UserRound size={15} /></button>}
          {can('sales') && <button className="btn" onClick={() => { onClose(); chat ? openChat(chat.id) : go('chats') }}><MessageCircle size={15} />{chat ? t('Open chat') : t('Write')}</button>}</span></div>
        {toReceive(o) && <div className="sec" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }} data-testid="take-back"><b>{t('Take the goods back into stock')}</b>
          {o.items.map((it, i) => { const p = product(it.productId); return <label key={i} className="row gap6"><span className="grow ellipsis">{t(p.name)}</span>
            <span className="field" style={{ width: 70 }}><input type="number" inputMode="numeric" min={0} max={it.qty} value={good[i]} onChange={e => setGood(g => g.map((x, j) => j === i ? e.target.value : x))} aria-label={t('Good units of {0}', t(p.name))} /></span>
            <span className="small muted num" style={{ minWidth: 40 }}>{t('of {0}', it.qty)}</span></label> })}
          {goodLines && GONE.some(p => goodLines.some(l => l.productId === p.id)) && <div className="hint t-amber" data-testid="comes-back"><PackagePlus size={15} /><span>{t('Removed from the catalogue: {0}. Good units bring it back, paused in the shops.', GONE.filter(p => goodLines.some(l => l.productId === p.id)).map(p => t(p.name)).join(', '))}</span></div>}
          {can('money') && <label className="row gap6"><span className="grow">{t('Delivery back, paid by the shop')}</span><span className="field" style={{ width: 116 }}><input inputMode="decimal" value={wayText} onChange={e => setWay(e.target.value)} placeholder="0" aria-label={t('Delivery back, paid by the shop')} aria-invalid={badWay} data-testid="way-back" /><span className="small muted">{cur()}</span></span></label>}
          <div className="row gap6 wrap"><select className="btn sm" value={back} onChange={e => setBack(e.target.value)} aria-label={t('To warehouse')}>{openWh().map(w => <option key={w.id} value={w.id}>{t(w.name)}</option>)}</select>
            <button className="btn sm primary" disabled={!goodLines || badWay} onClick={takeBack}><PackagePlus size={14} />{t(goodLines && !goodLines.length ? 'Close without goods' : 'Take the goods back')}</button></div>
          {goodLines ? <div className="small muted">{t('Leave only the good units: damaged ones do not go into stock.')}{loss > 0.005 && can('money') && <b style={{ fontWeight: 550, display: 'block', color: 'var(--tone-red)' }}>{t('Loss on damaged goods: {0}. It goes to Money.', money(loss, 2))}</b>}{way > 0 && can('money') && <b style={{ fontWeight: 550, display: 'block' }}>{t('The way back, {0}, goes to expenses in Money.', money(way, 2))}</b>}</div> : <div className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('Enter a whole number, not more than was in the order.')}</div>}</div>}
        {(() => { const r = buyerRisk(c.id, orders); return r.level !== 'ok' && o.status !== 'delivered' && o.status !== 'returned' && o.status !== 'cancelled' && <div className="sec" data-testid="buyer-risk"><div className={'hint t-' + RISK[r.level].tone}><ShieldAlert size={16} /><span><b style={{ fontWeight: 600 }}>{t(RISK[r.level].label)}.</b> {t('This buyer cancelled or returned {0} of {1} orders.', r.bad, r.all)} {o.pay === 'paid' ? t('This order is already paid.') : t(RISK[r.level].advice)}</span></div></div> })()}

        <div className="sec row wrap" style={{ alignItems: 'flex-start', gap: '12px 16px' }}>
          <label style={{ flex: '1 1 260px', minWidth: 0 }}><span className="label">{t('Comment on the order')}</span><textarea key={o.id} className="field" style={{ minHeight: 56 }} defaultValue={o.comment ?? ''} placeholder={t('Only the team sees it')} data-testid="order-comment"
            onBlur={e => { const v = e.target.value.trim(); if (v !== (o.comment ?? '')) { patchOrder(o.id, { comment: v || undefined }, v ? 'Comment on the order changed' : 'Comment on the order removed'); toast(t('Comment saved. The buyer does not see it')) } }} /></label>
          <label style={{ flex: '0 1 190px', minWidth: 0 }}><span className="label">{t('Responsible manager')}</span>{canPassChat(o.managerId) ? <select className="btn" style={{ width: '100%' }} value={o.managerId} data-testid="order-manager" onChange={e => { const to = member(e.target.value); patchOrder(o.id, { managerId: to.id }, `Responsible manager: ${to.name}`); toast(t('Order #{0} is now with {1}', o.num, to.name)) }}>{managers(o.managerId).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
            : <span className="row gap6" style={{ minHeight: 34 }} title={t('Only this manager or the owner can hand the order over')}><Avatar name={m.name} hue={m.hue} size="sm" />{m.name}</span>}</label></div>

        <div className="sec"><div className="row between" style={{ marginBottom: 12, minHeight: 28 }}><h3>{t('Items')} <span className="muted num" style={{ fontWeight: 450 }}>{o.items.length}</span></h3>{can('sales') && notShipped(o) && !editing && !locked && <button className="btn sm" onClick={() => setEditing(true)}><Pencil size={13} />{t('Change')}</button>}</div>
          {can('sales') && notShipped(o) && locked && <p className="small muted" style={{ marginBottom: 12 }}>{t(locked)}</p>}
          {editing && !locked ? <EditItems o={o} onClose={() => setEditing(false)} /> : <>
          <div className="col" style={{ gap: 10 }}>{o.items.map((it, i) => { const p = product(it.productId); return (
            <div key={i} className="row"><Thumb p={p} size="md" /><div className="grow" style={{ minWidth: 0 }}><div style={{ fontWeight: 500 }}>{baseName(p)}</div><Opts p={p} /><div className="small muted">{p.sku}, {GONE.includes(p) ? t('removed from the catalogue') : p.stock < p.reserved ? <span style={{ color: 'var(--tone-red)' }}>{t('{0} short for all orders', p.reserved - p.stock)}</span> : t('{0} left in stock', p.stock - p.reserved)}</div></div>
              <span className="muted num">{it.qty} × {money(it.price)}</span><span className="num" style={{ minWidth: 70, whiteSpace: 'nowrap', textAlign: 'right', fontWeight: 550 }}>{money(it.qty * it.price, 2)}</span></div>) })}</div>
          <div className="col gap6" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed var(--line-strong)' }}>
            <div className="row between muted"><span>{t('Subtotal')}</span><span className="num">{money(sub, 2)}</span></div>
            <div className="row between muted"><span>{t('Delivery')}</span><span className="num">{o.shipping ? money(o.shipping, 2) : t('Free')}</span></div>
            {o.discount > 0 && <div className="row between muted"><span>{t('Discount')}</span><span className="num">−{money(o.discount, 2)}</span></div>}
            <div className="row between" style={{ fontWeight: 650, fontSize: 16 }}><span>{t('Total')}</span><span className="num">{money(o.total, 2)}</span></div>
          </div></>}</div>

        {can('money') && <WhatIsLeft o={o} />}

        <div className="sec"><h3 style={{ marginBottom: 12 }}>{t('Delivery and payment')}</h3>
          <div className="kv">{o.delivery && <><span>{t('Recipient')}</span><span>{o.delivery.name}, {o.delivery.phone}</span></>}
            <span>{t('Address')}</span><span>{o.delivery?.address ?? place(c)}</span>
            <span>{t('Ships from')}</span>{notShipped(o) ? <span className="col gap4" style={{ alignItems: 'flex-start' }}><select className="btn sm" style={{ maxWidth: '100%' }} value={from} onChange={e => patchOrder(o.id, { warehouse: e.target.value }, `Ships from: ${whOf(e.target.value).name}`)} aria-label={t('Ships from')}>{WAREHOUSES.filter(w => !w.removed || w.id === from).map(w => <option key={w.id} value={w.id}>{t(w.name)}, {t(w.city)}</option>)}</select>
              {short.length > 0 && <span className="small" style={{ color: 'var(--tone-red)' }}>{t('Not enough there: {0}', short.map(p => t(p.name)).join(', '))}</span>}
              {tight.length > 0 && <span className="small" style={{ color: 'var(--tone-amber)' }}>{t('Not enough there for all its orders, other warehouses have some: {0}', tight.map(p => t(p.name)).join(', '))}</span>}</span> : <span>{t(whOf(from).name)}, {t(whOf(from).city)}</span>}
            {o.received && <><span>{t('Goods taken back')}</span><span>{o.received.units ? t('{0}, {1} of {2}', t(whOf(o.received.wh).name), o.received.units, units) : t('no good units')}{lost > 0.005 && can('money') && <span className="small" style={{ color: 'var(--tone-red)', display: 'block' }}>{t('Loss: {0}', money(lost, 2))}</span>}{!!o.received.back && can('money') && <span className="small muted" style={{ display: 'block' }}>{t('Delivery back: {0}', money(o.received.back, 2))}</span>}</span></>}
            <span>{t('Carrier')}</span><span className="row gap6"><Mark name={o.carrier} size="xs" />{t(o.carrier)}{o.eta ? t(', expected {0}', dayLabel(o.eta)) : ''}</span>
            <span>{t('Tracking')}</span><span className="num row gap6">{o.tracking || <span className="faint">{t(o.carrier === OWN ? 'No number: handed over without a carrier' : 'Added when the parcel ships')}</span>}{o.status === 'shipped' && can('sales') && <button className="btn ghost icon sm" onClick={() => setFixing(true)} aria-label={t('Change the tracking number')} title={t('Change the tracking number')}><Pencil size={13} /></button>}</span>
            <span>{t('Payment')}</span><span className="row gap6 wrap"><PayBadge p={payKey(o)} />{payKey(o) === 'part' && <span className="small muted">{o.pay === 'cod' ? t('{0} on delivery', money(dueOf(o), 2)) : t('{0} left to pay', money(dueOf(o), 2))}</span>}{!!o.refunded && o.pay === 'paid' && <span className="small muted">{t('{0} refunded', money(o.refunded, 2))}</span>}</span>
            {o.note && <><span>{t('Note for the warehouse')}</span><span>{o.note}</span></>}</div></div>

        <OrderMoney order={o} />
      </div>}
      {tab !== 'chat' && <form className="sec row o-note" onSubmit={e => { e.preventDefault(); comment() }}><label className="field grow"><input value={note} onChange={e => setNote(e.target.value)} placeholder={t('Write to the history, only the team sees it')} aria-label={t('Write to the history, only the team sees it')} /></label><button className="btn icon" disabled={!note.trim()} aria-label={t('Save the comment')} title={t('Save the comment')}><SendHorizontal size={15} /></button></form>}
      <div className="sec row d-foot">
        {o.pay === 'unpaid' && o.status !== 'cancelled' && <button className="btn" onClick={markPaid}>{t('Mark as paid')}</button>}
        {o.pay === 'cod' && (o.status === 'shipped' || o.status === 'delivered') && <button className="btn" onClick={markPaid}>{t('Cash received')}</button>}
        {o.status === 'new' && o.pay !== 'unpaid' && <button className="btn primary" onClick={() => setStatus([o.id], 'confirmed')}>{t('Confirm order')}</button>}
        {o.status === 'confirmed' && <button className="btn primary" onClick={() => setStatus([o.id], 'packing')}>{t('Start packing')}</button>}
        {o.status === 'packing' && <button className="btn primary" onClick={() => setShipping(true)}>{t('Create shipment')}</button>}
        {o.status === 'shipped' && <button className="btn primary" onClick={() => setStatus([o.id], 'delivered')}>{t('Mark as delivered')}</button>}
      </div>
      {shipping && <Shipment order={o} onClose={() => setShipping(false)} />}
      {fixing && <ShipOrders ids={[o.id]} fix onClose={() => setFixing(false)} onDone={() => setFixing(false)} />}
    </Drawer>
  )
}

/** The goods of an order as fields. A line without `productId` waits for a product, or a variant of it, to be picked: the form must not save it. */
const NO_ITEM: OrderItem = { productId: '', qty: 1, price: 0 }
function ItemLines({ items, setItems }: { items: OrderItem[]; setItems: (f: (l: OrderItem[]) => OrderItem[]) => void }) {
  const [keys, setKeys] = useState(() => items.map((_, i) => i))   // a line keeps its half-made choice when another one is removed
  return <><div className="col" style={{ gap: 10 }}>{items.map((it, n) => <ItemLine key={keys[n]} it={it} set={patch => setItems(l => l.map((x, i) => i === n ? { ...x, ...patch } : x))}
      onRemove={items.length > 1 ? () => { setItems(l => l.filter((_, i) => i !== n)); setKeys(k => k.filter((_, i) => i !== n)) } : undefined} />)}</div>
    <button type="button" className="btn sm ghost" style={{ marginTop: 8 }} onClick={() => { setItems(l => [...l, NO_ITEM]); setKeys(k => [...k, Math.max(...k) + 1]) }}><Plus size={14} />{t('Add another item')}</button></>
}
/** One line: the product is picked by its photo, then its colour, size and so on. A line already there keeps its price. */
function ItemLine({ it, set, onRemove }: { it: OrderItem; set: (patch: Partial<OrderItem>) => void; onRemove?: () => void }) {
  const { promos } = useStore(), p = it.productId ? product(it.productId) : null
  const [fam, setFam] = useState<Family | null>(() => p && familyOf(p)), [sel, setSel] = useState<Record<string, string>>({}), [picking, setPicking] = useState(!p)
  const take = (x: Product) => { setSel(x.opts ?? {}); set({ productId: x.id, price: priceNow(promos, x), cost: undefined }) }
  const choose = (f: Family, one?: Product) => { setFam(f); setPicking(false); const x = one ?? (f.list.length === 1 ? f.list[0] : null); if (x) take(x); else { setSel({}); set({ productId: '', price: 0, cost: undefined }) } }
  const opts = fam && fam.list[0].opts ? optionsOf(fam.list) : [], has = (name: string, v: string) => fam!.list.some(x => x.opts?.[name] === v && (!!p || Object.entries(sel).every(([k, w]) => k === name || x.opts?.[k] === w)))
  const pick = (name: string, v: string) => { if (p) return take(switchTo(fam!.list, p, name, v)); const next = { ...sel, [name]: v }, x = fam!.list.find(y => opts.every(o => y.opts?.[o.name] === next[o.name])); if (x) take(x); else setSel(next) }
  const free = p ? p.stock - p.reserved : 0
  if (picking || !fam) return <PickProduct onPick={choose} onRemove={onRemove} onClose={fam ? () => setPicking(false) : undefined} />
  return <div className="it-line" data-testid="item-line">
    <button type="button" className="it-ph" onClick={() => setPicking(true)} aria-label={t('Pick another product')} title={t('Pick another product')}><Thumb p={p ?? fam.list[0]} size="md" /></button>
    <div className="col gap6 grow" style={{ minWidth: 0 }}><div className="row between" style={{ alignItems: 'flex-start' }}><button type="button" style={{ textAlign: 'left', fontWeight: 550 }} onClick={() => setPicking(true)}>{t(fam.name)}</button>
        {p && <b className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{money(it.qty * it.price, 2)}</b>}</div>
      {opts.map(o => <div key={o.name} className="row wrap gap6" role="radiogroup" aria-label={t(o.name)}><span className="small muted" style={{ minWidth: 44 }}>{t(o.name)}</span>{o.values.map(v => { const on = (p?.opts ?? sel)[o.name] === v; return <button key={v} type="button" role="radio" aria-checked={on} disabled={!has(o.name, v)} className={'opt-b' + (on ? ' on' : '')} onClick={() => pick(o.name, v)}>{SWATCH[v] && <i className="sw" style={{ background: SWATCH[v] }} />}{t(v)}</button> })}</div>)}
      <div className="row wrap" style={{ gap: '6px 12px' }}><div className="seg"><button type="button" onClick={() => set({ qty: Math.max(1, it.qty - 1) })} aria-label={t('Less')}><Minus size={13} /></button><span className="num" style={{ minWidth: 24, textAlign: 'center', lineHeight: '26px' }}>{it.qty}</span><button type="button" onClick={() => set({ qty: it.qty + 1 })} aria-label={t('More')}><Plus size={13} /></button></div>
        {p ? <span className="small muted num">{money(it.price, it.price % 1 ? 2 : 0)}{it.price < p.price ? ' (' + t('promo') + ')' : ''}, <span style={free < it.qty ? { color: 'var(--tone-red)' } : undefined}>{free > 0 ? t('{0} free', free) : t('Out of stock')}</span></span> : <span className="small" style={{ color: 'var(--tone-amber)' }}>{t('Pick: {0}', opts.filter(o => !sel[o.name]).map(o => t(o.name).toLowerCase()).join(', '))}</span>}
        <span className="grow" />{onRemove && <button type="button" className="btn ghost icon sm" onClick={onRemove} aria-label={t('Remove item')}><Trash2 size={15} /></button>}</div></div></div>
}
/** The catalogue in photos, the best sellers first. A whole SKU, or words that fit one variant only, picks that variant at once. */
function PickProduct({ onPick, onClose, onRemove }: { onPick: (f: Family, one?: Product) => void; onClose?: () => void; onRemove?: () => void }) {
  const { promos } = useStore(), [q, setQ] = useState(''), s = q.trim().toLowerCase()
  const fits = (p: Product) => s.split(/\s+/).every(w => (p.name + ' ' + t(p.name) + ' ' + p.sku).toLowerCase().includes(w))
  const list = families(PRODUCTS.filter(inUse)).map(f => ({ f, hit: f.list.filter(fits), sold: f.list.reduce((n, p) => n + p.sold30, 0) })).filter(x => x.hit.length).sort((a, b) => b.sold - a.sold)
  return <div className="pick" data-testid="pick-product"><div className="row"><label className="field grow"><Search size={15} /><input type="search" name="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (list.length === 1) onPick(list[0].f, list[0].hit.length === 1 ? list[0].hit[0] : undefined) } }} placeholder={t('Find a product')} title={t('Product name or SKU')} aria-label={t('Product name or SKU')} /></label>
      {onClose ? <button type="button" className="btn ghost icon" onClick={onClose} aria-label={t('Close')}><X size={15} /></button> : onRemove && <button type="button" className="btn ghost icon" onClick={onRemove} aria-label={t('Remove item')}><Trash2 size={15} /></button>}</div>
    <div className="pick-g">{list.map(({ f, hit }) => { const n = hit.map(p => priceNow(promos, p)), lo = Math.min(...n), free = hit.reduce((x, p) => x + Math.max(0, p.stock - p.reserved), 0); return <button key={f.key} type="button" className="pick-c" onClick={() => onPick(f, s && hit.length === 1 ? hit[0] : undefined)}><Thumb p={hit[0]} size="lg" /><span className="pick-n">{t(f.name)}</span>
      <span className="small num" style={{ fontWeight: 600 }}>{lo < Math.max(...n) ? t('from {0}', money(lo)) : money(lo, lo % 1 ? 2 : 0)}</span><span className="small muted">{!free ? t('Out of stock') : f.list.length > 1 ? hit.length + ' ' + tn(hit.length, 'variant', 'variants') : t('{0} free', free)}</span></button> })}
      {!list.length && <p className="small muted" style={{ gridColumn: '1 / -1', padding: 8 }}>{t('No products found')}</p>}</div></div>
}

/** Too few free units: a preorder may go on, any other order may not. */
const Short = ({ list, stop }: { list: Product[]; stop: boolean }) => list.length > 0 && <p className="small" role="alert" data-testid="short" style={{ color: stop ? 'var(--tone-red)' : 'var(--tone-amber)', marginTop: 8 }}>{t('Not enough free units: {0}', list.map(p => `${t(p.name)} (${Math.max(0, p.stock - p.reserved)})`).join(', '))}.{stop && ' ' + t('Order fewer, or pick the status “Preorder” or “Waiting for goods”.')}</p>

/** Other goods in an order that has not shipped and is not paid yet. */
function EditItems({ o, onClose }: { o: Order; onClose: () => void }) {
  const { setItems: save, codes } = useStore(), [items, setItems] = useState(o.items)
  const noItem = items.some(i => !i.productId), next = noItem ? 'Pick a product' : withItems(o, items, codes)
  const short = o.id.startsWith('imp') ? [] : lacksFree(items, PRODUCTS, o.items), stop = short.length > 0 && !mayLack(o.sub)
  return <form data-testid="edit-items" onSubmit={e => { e.preventDefault(); if (!noItem && !stop && save(o.id, items)) onClose() }}>
    <ItemLines items={items} setItems={setItems} />
    <Short list={short} stop={stop} />
    {typeof next !== 'string' && o.promoCode && !next.promoCode && <p className="small" style={{ color: 'var(--tone-amber)', marginTop: 8 }}>{t('The promo code {0} does not work for these goods and is taken off.', o.promoCode)}</p>}
    <div className="row wrap" style={{ marginTop: 12 }}>{typeof next !== 'string' && <span className="num">{t('Total')} {next.total !== o.total && <s className="faint small">{money(o.total, 2)}</s>} <b style={{ fontWeight: 650 }}>{money(next.total, 2)}</b></span>}
      <span className="row gap6" style={{ marginLeft: 'auto' }}><button type="button" className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" disabled={noItem || stop}>{t('Save the goods')}</button></span></div>
  </form>
}

export function NewOrder({ customerId, preset, onClose }: { customerId?: string; preset?: OrderPreset; onClose: () => void }) {
  const { addOrder, orders, openOrder, go, sendMessage, sendPayLink, chats, codes } = useStore()
  const [cust, setCust] = useState(customerId ?? CUSTOMERS[0].id)
  const [chan, setChan] = useState<ChannelId>(chats.find(c => c.id === preset?.chatId)?.channel ?? (customerId ? customer(customerId).channel : 'instagram'))
  const [items, setItems] = useState<OrderItem[]>(preset?.items ?? [NO_ITEM])
  const [pay, setPay] = useState<PayStatus>('unpaid'), [pre, setPre] = useState(''), [method, setMethod] = useState(preset?.chatId ? 'link' : HAND_METHODS[0]), [status, setStatus] = useState('new')
  const [note, setNote] = useState(preset?.note ?? ''), [comment, setComment] = useState(''), [manager, setManager] = useState(chats.find(c => c.id === preset?.chatId)?.managerId ?? ME.id)
  const [recipient, setRecipient] = useState(customer(cust).name)
  const [phone, setPhone] = useState(customer(cust).phone)
  const [address, setAddress] = useState(preset?.address ?? place(customer(cust)))
  const [carrier, setCarrier] = useState(preset?.carrier ?? 'DPD')
  // a buyer who is not in the list yet: the recipient below becomes their card
  const [fresh, setFresh] = useState(false), [email, setEmail] = useState(''), [city, setCity] = useState(''), twin = fresh ? twinOf(CUSTOMERS, normPhone(phone) ?? '', email) : undefined, home = fresh ? city.trim() : place(customer(cust))
  const pickCustomer = (id: string) => { setFresh(false); setCust(id); const c = customer(id); setRecipient(c.name); setPhone(c.phone); setAddress(place(c)) }
  const sub = items.reduce((s, i) => s + i.qty * i.price, 0)
  // a promo code takes its percent off the goods, on top of promo prices
  const [codeText, setCodeText] = useState(''), [code, setCode] = useState<PromoCode | null>(null), [codeErr, setCodeErr] = useState('')
  const taken = !!code && !fresh && codeTaken(code, cust, orders), fits = code && !taken && codeFits(code, sub) ? code : null, off = fits ? itemsOff(items, fits.pct) : 0, live = off > 0 || !sub ? fits : null, held = !!live && off < codeOff(sub, live.pct),   // held: the minimum price of a product stopped the discount
     total = kop(sub - off)
  // a prepayment is typed in the shown currency; it must leave something to pay. It has come already, or (`link`) the buyer is asked for it
  const part = pay === 'paid' || !pre.trim() ? 0 : fromShown(Number(pre.replace(/\s/g, '').replace(',', '.'))), noItem = items.some(i => !i.productId), badPre = !noItem && !(part >= 0 && part < total)
  const byLink = method === 'link' && pay !== 'paid', ask = byLink ? part : 0, prepaid = byLink ? 0 : part, how = method === 'link' ? HAND_METHODS[0] : method
  const errs = deliveryErrors({ name: recipient, phone, address }), [tried, setTried] = useState(false), box = useRef<HTMLDivElement>(null), short = lacksFree(items, PRODUCTS), stop = short.length > 0 && !mayLack(readStatus(status)[1])
  const badMail = fresh && !!email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())
  const wrong = (k: keyof typeof errs, v: string) => tried || v.trim() ? errs[k] : undefined, said = [wrong('name', recipient), wrong('phone', phone), wrong('address', address)].filter(Boolean) as string[]
  const applyCode = () => { const r = readCode(codes, codeText); if (typeof r === 'string') { setCode(null); setCodeErr(r) } else { setCode(r); setCodeErr(''); setCodeText('') } }
  const save = () => {
    if (Object.keys(errs).length || badMail || twin) { setTried(true); setTimeout(() => box.current?.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus()); return }   // the button may be far below the field
    let buyer = cust
    if (fresh) { const c = newCustomer(CUSTOMERS, { name: recipient, phone, email, city, channel: chan }); if (typeof c === 'string') return setTried(true); CUSTOMERS.push(c); buyer = c.id }   // the shared demo list, as on Customers
    const o: Order = { id: 'o' + Date.now(), num: Math.max(...orders.map(o => o.num)) + 1, createdAt: NOW, customerId: buyer, channel: chan, status: readStatus(status)[0], sub: readStatus(status)[1] === 'prepay' && (prepaid || pay === 'paid') ? undefined : readStatus(status)[1], pay, items, shipping: 0, discount: off, total, promoCode: live?.code, prepaid: prepaid || undefined,
      carrier, tracking: '', managerId: manager, comment: comment.trim() || undefined, note, payLink: preset?.chatId && pay === 'unpaid' && !ask ? { sentAt: NOW } : undefined, delivery: { name: recipient.trim(), phone: normPhone(phone)!, address: address.trim() }, eta: etaOf(carrier), events: [{ at: NOW, text: 'Order created by hand', by: ME.name }, ...(live ? [{ at: NOW, text: held ? `Promo code ${live.code} applied, −${inText(off)}: the rest is held by the minimum price` : `Promo code ${live.code} applied, −${live.pct}%`, by: ME.name }] : []), ...(prepaid ? [{ at: NOW, text: `Prepayment received: ${inText(prepaid)}, ${how}`, by: ME.name }] : [])] }
    items.forEach(it => { product(it.productId).reserved += it.qty })   // reserve stock right away (demo data is mutable)
    addOrder(o, preset?.chatId, pay === 'paid' || prepaid ? how : undefined); onClose()
    if (preset?.chatId) {
      // order drafted from a chat: stay in the conversation and confirm to the buyer
      const uk = chats.find(c => c.id === preset.chatId)?.lang === 'uk', list = () => items.map(it => `${uk ? t(product(it.productId).name) : product(it.productId).name} × ${it.qty}`).join(', ')
      const text = uk ? forBuyer(() => `Готово! Замовлення #${o.num} створено: ${list()}. Разом ${money(total, 2)}.` + (prepaid ? ` Передоплату ${money(prepaid, 2)} отримали, лишилось ${money(total - prepaid, 2)}.` : '') + ` Відклала його для вас.` + (pay === 'unpaid' && !ask ? ` Оплатити можна тут: pay.mirta.example/${o.num}` : '') + ` Доставка: ${carrier}, очікуємо ${dayLabel(etaOf(carrier)).replace(/\.$/, '')}.`, 'uk')
        : forBuyer(() => `Done! Order #${o.num} is created: ${items.map(it => `${product(it.productId).name} × ${it.qty}`).join(', ')}. Total ${money(total, 2)}.` + (prepaid ? ` We received ${money(prepaid, 2)} in advance, ${money(total - prepaid, 2)} is left.` : '') + ` I’ve reserved it for you.` + (pay === 'unpaid' && !ask ? ` You can pay here: pay.mirta.example/${o.num}` : '') + ` Delivery with ${carrier}, expected ${dayLabel(etaOf(carrier))}.`)
      if (chats.some(c => c.id === preset.chatId) && fire('When an order is created from a chat', `Confirmation of order #${o.num} sent to the buyer`, '#' + o.num)) sendMessage(preset.chatId, text)
    } else { go('orders'); openOrder(o.id) }
    if (ask) sendPayLink(o, ask, preset?.chatId)
  }
  return (
    <Modal onClose={onClose} title={preset?.chatId ? t('New order from chat') : t('New order')}>
      {preset?.chatId && (preset.items || noItem) && <div className="hint" style={{ margin: '14px 20px 0' }}><Sparkles size={15} /><span>{t(preset.items ? 'Filled in from the conversation. Check the items before you create the order.' : 'The product is not clear from the conversation: pick it yourself.')}</span></div>}
      <div className="sec col gap16">
        <div className="row wrap" style={{ alignItems: 'flex-end' }}>
          <label style={{ flex: '1 1 190px', minWidth: 0 }}><span className="label">{t('Customer')}</span><select className="btn" style={{ width: '100%' }} value={fresh ? 'new' : cust} data-testid="new-buyer" onChange={e => { if (e.target.value !== 'new') return pickCustomer(e.target.value); setFresh(true); setRecipient(''); setPhone(''); setAddress('') }}>{!preset?.chatId && <option value="new">{t('+ New customer')}</option>}{CUSTOMERS.filter(c => !c.mergedInto || c.id === cust).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label><span className="label">{t('Channel')}</span><select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId)}>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select></label>
        </div>
        {fresh && <div className="col" style={{ gap: 8 }} data-testid="fresh">
          <div className="row wrap"><label style={{ flex: '1 1 180px', minWidth: 0 }}><span className="label">{t('Full name')}</span><span className="field"><input autoFocus value={recipient} onChange={e => setRecipient(e.target.value)} autoComplete="off" aria-invalid={!!wrong('name', recipient)} /></span></label>
            <label style={{ flex: '1 1 156px', minWidth: 0 }}><span className="label">{t('Phone')}</span><span className="field"><input type="tel" value={phone} onChange={e => setPhone(e.target.value)} autoComplete="off" placeholder="+380 67 123 45 67" aria-invalid={!!wrong('phone', phone) || !!twin} /></span></label></div>
          <div className="row wrap"><label style={{ flex: '1 1 180px', minWidth: 0 }}><span className="label">{t('Email')}</span><span className="field"><input type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="off" placeholder={t('Optional')} aria-invalid={badMail} /></span></label>
            <label style={{ flex: '1 1 156px', minWidth: 0 }}><span className="label">{t('City')}</span><span className="field"><input value={city} onChange={e => setCity(e.target.value)} autoComplete="off" placeholder={t('Optional')} /></span></label></div>
          {twin ? <div className="hint t-amber"><UserRound size={15} /><span className="grow">{t('This contact is already on the card of {0}', twin.name)}</span><button type="button" className="btn sm" onClick={() => pickCustomer(twin.id)}>{t('Take this card')}</button></div>
            : badMail ? <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('This does not look like an email')}</span> : <span className="small muted">{t('The card is saved together with the order.')}</span>}</div>}
        <div><span className="label">{t('Items')}</span>
          <ItemLines items={items} setItems={setItems} /><Short list={short} stop={stop} /></div>
        <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <label style={{ flex: '1 1 130px', minWidth: 0 }}><span className="label">{t('Status')}</span><select className="btn" style={{ width: '100%' }} value={status} onChange={e => setStatus(e.target.value)} data-testid="new-status"><StatusOptions groups={['new', 'confirmed', 'packing']} /></select></label>
          <label style={{ flex: preset?.chatId ? '1 1 230px' : '1 1 130px', minWidth: 0 }}><span className="label">{t('Payment')}</span><select className="btn" style={{ width: '100%' }} value={pay} onChange={e => setPay(e.target.value as PayStatus)}>{(['unpaid', 'paid', 'cod'] as PayStatus[]).map(p => <option key={p} value={p}>{p === 'unpaid' && preset?.chatId ? t('Send a pay link in chat') : t(PAY[p].label)}</option>)}</select></label>
        </div>
        <div className="row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
          {pay !== 'paid' && <label style={{ flex: '1 1 130px', minWidth: 0 }}><span className="label">{t('Prepayment, {0}', cur())}</span><span className="field"><input inputMode="decimal" value={pre} onChange={e => setPre(e.target.value)} placeholder={t('Optional')} aria-invalid={badPre} data-testid="new-prepay" /></span></label>}
          {(pay === 'paid' || !!pre.trim()) && <label style={{ flex: '1 1 210px', minWidth: 0 }}><span className="label">{t('Payment method')}</span><select className="btn" style={{ width: '100%' }} value={byLink ? 'link' : how} onChange={e => setMethod(e.target.value)} data-testid="new-method">{pay !== 'paid' && <option value="link">{t('Ask by a pay link')}</option>}{HAND_METHODS.map(m => <option key={m} value={m}>{t(m)}</option>)}</select></label>}</div>
        {badPre && <p className="small" role="alert" style={{ color: 'var(--tone-red)', marginTop: -8 }}>{t('A prepayment must be less than the total, {0}', money(total, 2))}</p>}
        {ask > 0 && !badPre && !noItem && <p className="small muted" style={{ marginTop: -8 }} data-testid="new-ask">{t(pay === 'cod' ? 'The buyer gets a link for {0} and pays {1} on delivery.' : 'The buyer gets a link for {0}, {1} is left for later.', money(ask, 2), money(total - ask, 2))}</p>}
        <div ref={box}><span className="label">{t('Delivery')}</span>
          <div className="col" style={{ gap: 8 }}>
            {!fresh && <div className="row wrap"><label className="field" style={{ flex: '1 1 110px', minWidth: 0 }}><input value={recipient} onChange={e => setRecipient(e.target.value)} aria-label={t('Recipient')} aria-invalid={!!wrong('name', recipient)} placeholder={t('Recipient')} /></label><label className="field" style={{ flex: '1 1 156px', minWidth: 0 }}><input value={phone} onChange={e => setPhone(e.target.value)} type="tel" aria-label={t('Phone')} aria-invalid={!!wrong('phone', phone)} placeholder="+380 67 123 45 67" /></label></div>}
            <div className="row wrap"><label className="field" style={{ flex: '1 1 200px' }}><input value={address} onChange={e => setAddress(e.target.value)} aria-label={t('Address or pickup point')} aria-invalid={!!wrong('address', address)} placeholder={t('Address or pickup point')} /></label>
              <select className="btn" style={{ flex: '0 1 auto', minWidth: 178 }} value={carrier} onChange={e => setCarrier(e.target.value)} aria-label={t('Carrier')}>{Object.entries(CARRIERS).map(([k, v]) => <option key={k} value={k}>{k}, {money(v.price, 2)}</option>)}</select></div>
            <PointPicker carrier={carrier} address={address || home} onPick={setAddress} />
            {said.length > 0 ? <div className="small" role="alert" data-testid="delivery-errors" style={{ color: 'var(--tone-red)' }}>{said.map(x => <div key={x}>{t(x)}</div>)}</div>
              : !!home && address.trim() === home && <div className="small" data-testid="only-city" style={{ color: 'var(--tone-amber)' }}>{t('Only the city is here. Add the street or the number of the pickup point.')}</div>}
            <div className="row gap6 small muted" data-testid="promise">{t('Arrives by {0} with {1}.', dayLabel(etaOf(carrier)), carrier)}{beforeNewYear(carrier) ? <Badge tone="green" dot={false}>{t('Before New Year')}</Badge> : <Badge tone="amber" dot={false}>{t('May miss New Year')}</Badge>}</div>
          </div></div>
        <div className="row wrap" style={{ alignItems: 'flex-end' }}>
          <label style={{ flex: '1 1 100%' }}><span className="label">{t('Comment on the order')}</span><textarea className="field" value={comment} onChange={e => setComment(e.target.value)} placeholder={t('Only the team sees it: in the list and in the order card')} data-testid="new-comment" /></label>
          <label style={{ flex: '1 1 180px', minWidth: 0 }}><span className="label">{t('Responsible manager')}</span><select className="btn" style={{ width: '100%' }} value={manager} onChange={e => setManager(e.target.value)} data-testid="new-manager">{managers(manager).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
          <label style={{ flex: '1 1 180px', minWidth: 0 }}><span className="label">{t('Note for the warehouse')}</span><span className="field"><input value={note} onChange={e => setNote(e.target.value)} placeholder={t('Optional')} /></span></label>
        </div>
      </div>
      <div className="sec row" style={{ flexWrap: 'wrap' }} data-testid="order-code">
        {code ? <><Badge tone={live ? 'green' : 'gray'} dot={false}>{code.code}, −{code.pct}%</Badge>{live ? <span className="small muted num">−{money(off, 2)}{held && ', ' + t('the rest is held by the minimum price')}</span> : <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{taken ? t('This buyer has already used this promo code') : fits ? t('These goods are already at their minimum price') : t('Works for goods from {0}', money(code.min ?? 0))}</span>}<button className="btn sm ghost" onClick={() => setCode(null)}>{t('Remove')}</button></>
          : <><label className="field" style={{ width: 170 }}><input value={codeText} onChange={e => { setCodeText(e.target.value); setCodeErr('') }} onKeyDown={e => { if (e.key === 'Enter' && codeText.trim()) applyCode() }} placeholder={t('Promo code')} aria-label={t('Promo code')} autoComplete="off" /></label><button className="btn" disabled={!codeText.trim()} onClick={applyCode}>{t('Apply')}</button></>}
        {codeErr && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t(codeErr)}</span>}</div>
      <div className="sec row" style={{ flexWrap: 'wrap' }}><span className="muted">{t('Total')}</span>{off > 0 && <s className="faint small num" style={{ whiteSpace: 'nowrap' }}>{money(sub, 2)}</s>}<b className="num" style={{ fontSize: 18, whiteSpace: 'nowrap' }}>{money(total, 2)}</b>{prepaid > 0 && !badPre && !noItem && <span className="small muted">{t('{0} left to pay', money(total - prepaid, 2))}</span>}<span className="row" style={{ marginLeft: 'auto' }}><button className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" disabled={badPre || noItem || stop} title={noItem ? t('Pick a product') : undefined} onClick={save}>{t('Create order')}</button></span></div>
    </Modal>
  )
}

/** Killer feature 2: what is left from this order after every cost. */
function WhatIsLeft({ o }: { o: Order }) {
  const p = orderProfit(o)
  const parts = [
    { label: t('Goods at cost'), v: p.goods, c: 'var(--tone-gray)' },
    { label: t('{0} fee', t(CHANNELS[o.channel].name)), v: p.fee, c: CHANNELS[o.channel].color },
    { label: t('Delivery cost'), v: p.delivery, c: 'var(--tone-blue)' },
    ...(p.back ? [{ label: t('Delivery back'), v: p.back, c: 'var(--tone-red)' }] : []),
    { label: t('Ads share'), v: p.ads, c: 'var(--tone-amber)' },
  ]
  const tone = p.profit < 0 ? 'var(--tone-red)' : p.margin < 0.1 ? 'var(--tone-amber)' : 'var(--tone-green)'
  return (
    <div className="sec">
      <div className="row between" style={{ marginBottom: 10 }}><h3>{t('What is left from this order')}</h3><span className="small muted">{t('{0}% of the total', Math.round(p.margin * 100))}</span></div>
      <div className="left-bar" role="img" aria-label={t('Order total split into costs and profit')}>
        {parts.map(x => <i key={x.label} style={{ flexGrow: Math.max(x.v, 0.01), background: x.c }} title={`${x.label}: ${money(x.v, 2)}`} />)}
        {p.profit > 0 && <i style={{ flexGrow: p.profit, background: tone }} title={t('Left: {0}', money(p.profit, 2))} />}
      </div>
      <div className="col gap6" style={{ marginTop: 12 }}>
        {parts.map(x => <div key={x.label} className="row between muted"><span className="row gap6"><i className="dot" style={{ background: x.c }} />{x.label}</span><span>−{money(x.v, 2)}</span></div>)}
        <div className="row between" style={{ fontWeight: 650, fontSize: 15, color: tone }}><span className="row gap6"><i className="dot" style={{ background: tone }} />{p.profit < 0 ? t('You lose on this order') : t('You keep')}</span><span>{p.profit < 0 ? '−' : ''}{money(Math.abs(p.profit), 2)}</span></div>
      </div>
      {(o.status === 'returned' || o.status === 'cancelled') && refundLeft(o) > 0 && <p className="small" style={{ marginTop: 8, color: 'var(--tone-amber)' }}>{t('The buyer’s money is still here: {0}. After a refund it will not be left.', money(refundLeft(o), 2))}</p>}
      {p.profit < 0 && <p className="small muted" style={{ marginTop: 8 }}>{t(toReceive(o) && o.status === 'cancelled' ? 'The order is cancelled, but the goods are not back yet. Until they are taken into stock, all of them count as lost.' : toReceive(o) ? 'The order came back. Until the goods are taken into stock, all of them count as lost.' : o.status === 'returned' ? 'The order came back: delivery and damaged goods are on the shop.' : o.status === 'cancelled' ? 'The order is cancelled: what was spent on it is not covered.' : 'The fee, delivery and ads cost more than the margin on these items.')}</p>}
    </div>
  )
}
