import { useMemo, useState } from 'react'
import { priceNow, readCode, codeOff, codeFits, codeTaken, WAREHOUSES, whOf, notShipped, lacking, overPromised, toReceive, goodUnits, openWh, MAIN, type PromoCode } from '../stock'
import { Search, Check, ArrowUp, ArrowDown, X, Printer, Download, Copy, MessageCircle, Plus, Minus, Trash2, Sparkles, ShieldAlert, Upload, PackagePlus } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, STATUSES, STATUS_IDS, PAY, TEAM, PRODUCTS, CUSTOMERS, NOW, DAY, ME, customer, product, member, money, ago, clock, dayLabel, orderProfit, buyerRisk, RISK, CARRIERS, etaOf, beforeNewYear, type Order, type OrderStatus, type ChannelId, type PayStatus, type OrderItem, place } from '../data'
import { OrderMoney } from './OrderMoney'
import { useStore, Filters, Channel, Mark, StatusSelect, PayBadge, Avatar, Thumb, Drawer, Modal, StatusBadge, Badge, type OrderPreset } from '../ui'
import Shipment from './Shipment'
import ImportData from './ImportData'
import { fire } from '../automations'
import { t, tn, forBuyer } from '../i18n'
import { can } from '../team'

const pcs = (o: Order) => { const n = o.items.reduce((s, i) => s + i.qty, 0); return n + ' ' + tn(n, 'pc', 'pcs') }
type SortKey = 'createdAt' | 'total' | 'profit'
const sortVal = (o: Order, k: SortKey) => k === 'profit' ? orderProfit(o).profit : o[k]
export const ProfitText = ({ o }: { o: Order }) => { const p = orderProfit(o); return <span style={{ color: p.profit < 0 ? 'var(--tone-red)' : p.margin < 0.1 ? 'var(--tone-amber)' : 'var(--tone-green)', fontWeight: 550 }} title={t('{0}% of the order total', Math.round(p.margin * 100))}>{p.profit < 0 ? '−' : ''}{money(Math.abs(p.profit), 2)}</span> }

export default function Orders() {
  const { orders, setStatus, openOrder, toast } = useStore()
  const [tab, setTab] = useState<OrderStatus | 'all'>('all')
  const [q, setQ] = useState('')
  const [chan, setChan] = useState<ChannelId | ''>('')
  const [pay, setPay] = useState<PayStatus | ''>('')
  const [mgr, setMgr] = useState(''), [wh, setWh] = useState(''), [days, setDays] = useState(''), [more, setMore] = useState(60)
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'createdAt', dir: -1 })
  const [sel, setSel] = useState<string[]>([])
  const [importing, setImporting] = useState(false)

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return orders.filter(o => (tab === 'all' || o.status === tab) && (!chan || o.channel === chan) && (!pay || o.pay === pay) && (!mgr || o.managerId === mgr) && (!wh || (o.warehouse ?? MAIN) === wh) && (!days || NOW - o.createdAt < Number(days) * DAY)
      && (!s || String(o.num).includes(s) || [customer(o.customerId).name, customer(o.customerId).phone, customer(o.customerId).city, o.tracking].some(x => x.toLowerCase().includes(s)) || o.items.some(i => product(i.productId).name.toLowerCase().includes(s))))
      .sort((a, b) => (sortVal(a, sort.key) - sortVal(b, sort.key)) * sort.dir)
  }, [orders, tab, q, chan, pay, mgr, wh, days, sort])
  const shown = rows.slice(0, more)
  const allSel = shown.length > 0 && shown.every(o => sel.includes(o.id))
  const toggle = (id: string) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const th = (key: SortKey, label: string, right = false) => <th className={'sort' + (right ? ' right' : '')} onClick={() => setSort(s => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
    {label} {sort.key === key && (sort.dir === 1 ? <ArrowUp size={12} style={{ verticalAlign: -1 }} /> : <ArrowDown size={12} style={{ verticalAlign: -1 }} />)}</th>
  const filtered = q || chan || pay || mgr || wh || days

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="tabs" role="tablist">
        {(['all', ...STATUS_IDS] as const).map(s => <button key={s} role="tab" aria-selected={tab === s} className={'tab' + (tab === s ? ' on' : '')} onClick={() => { setTab(s); setSel([]) }}>
          {s === 'all' ? t('All orders') : t(STATUSES[s].label)}<span className="count">{s === 'all' ? orders.length : orders.filter(o => o.status === s).length}</span></button>)}
      </div>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 230, minWidth: 160 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search orders')} title={t('Number, buyer, phone, product or tracking')} aria-label={t('Number, buyer, phone, product or tracking')} /></label>
        <select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId | '')} aria-label={t('Channel')}><option value="">{t('All channels')}</option>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select>
        <select className="btn" value={pay} onChange={e => setPay(e.target.value as PayStatus | '')} aria-label={t('Payment')}><option value="">{t('Any payment')}</option>{Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{t(v.label)}</option>)}</select>
        <Filters n={[mgr, wh, days].filter(Boolean).length}><select className="btn" value={mgr} onChange={e => setMgr(e.target.value)} aria-label={t('Manager')}><option value="">{t('All managers')}</option>{TEAM.slice(0, 3).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        <select className="btn" value={wh} onChange={e => setWh(e.target.value)} aria-label={t('Warehouse')}><option value="">{t('All warehouses')}</option>{WAREHOUSES.filter(w => !w.removed || orders.some(o => o.warehouse === w.id)).map(w => <option key={w.id} value={w.id}>{t(w.name)}</option>)}</select>
        <select className="btn" value={days} onChange={e => setDays(e.target.value)} aria-label={t('Period')}><option value="">{t('All time')}</option><option value="1">{t('Last 24 hours')}</option><option value="7">{t('7 days')}</option><option value="30">{t('30 days')}</option></select></Filters>
        {filtered && <button className="btn ghost" onClick={() => { setQ(''); setChan(''); setPay(''); setMgr(''); setWh(''); setDays('') }}><X size={15} />{t('Clear filters')}</button>}
        <span className="grow only-d" /><span className={'small muted num' + (filtered ? '' : ' only-d')}>{can('money') ? t('{0} {1}, {2}, {3} left', rows.length, tn(rows.length, 'order', 'orders'), money(rows.reduce((s, o) => s + o.total, 0)), money(rows.reduce((s, o) => s + orderProfit(o).profit, 0))) : rows.length + ' ' + tn(rows.length, 'order', 'orders')}</span>
        {can('export') && <><button className="btn only-d" onClick={() => setImporting(true)}><Upload size={15} />{t('Import')}</button>
        <button className="btn only-d" onClick={() => toast(t('Export started. The file will arrive by email.'))}><Download size={15} />{t('Export')}</button></>}
      </div>
      {sel.length > 0 && <div className="bulk"><b>{t('{0} selected', sel.length)}</b><span className="grow" />
        <select className="btn sm" value="" onChange={e => { setStatus(sel, e.target.value as OrderStatus); setSel([]) }} aria-label={t('Change status')}><option value="" disabled>{t('Change status')}</option>{STATUS_IDS.map(s => <option key={s} value={s}>{t(STATUSES[s].label)}</option>)}</select>
        <button className="btn sm only-d" onClick={() => toast(t('{0} {1} sent to the printer', sel.length, tn(sel.length, 'shipping label', 'shipping labels')))}><Printer size={14} />{t('Print labels')}</button>
        <button className="btn sm ghost icon" onClick={() => setSel([])} aria-label={t('Clear selection')}><X size={15} /></button></div>}

      <div className="grow" style={{ overflow: 'auto' }}>
        {rows.length === 0 ? <div className="empty"><h2>{t('No orders match these filters')}</h2><p style={{ marginTop: 6 }}>{t('Clear the filters or check another status tab.')}</p></div> : <>
          <table className="table orders-t">
            <thead><tr>
              <th style={{ width: 36 }}><button className={'check' + (allSel ? ' on' : '')} onClick={() => setSel(allSel ? [] : shown.map(o => o.id))} aria-label={t('Select all')}><Check size={11} strokeWidth={3} /></button></th>
              {th('createdAt', t('Order'))}<th>{t('Customer')}</th><th>{t('Items')}</th><th>{t('Delivery')}</th>{th('total', t('Total'), true)}{can('money') && th('profit', t('What is left'), true)}<th>{t('Status')}</th><th>{t('Manager')}</th>
            </tr></thead>
            <tbody>{shown.map(o => { const c = customer(o.customerId), m = member(o.managerId), first = product(o.items[0].productId); return (
              <tr key={o.id} className={sel.includes(o.id) ? 'sel' : ''} onClick={() => openOrder(o.id)}>
                <td onClick={e => { e.stopPropagation(); toggle(o.id) }}><button className={'check' + (sel.includes(o.id) ? ' on' : '')} aria-label={t('Select order {0}', o.num)}><Check size={11} strokeWidth={3} /></button></td>
                <td><b className="num" style={{ fontWeight: 550, display: 'block' }}>#{o.num}</b><span className="small muted">{ago(o.createdAt)}</span></td>
                <td><span className="row" style={{ gap: 9 }}><span title={t(CHANNELS[o.channel].name)}><Channel id={o.channel} label={false} size="lg" /></span><span className="o-cell" style={{ maxWidth: 170 }}><span className="ellipsis">{c.name}</span><span className="small muted ellipsis">{place(c)}</span></span></span></td>
                <td title={o.items.map(it => t(product(it.productId).name) + ' × ' + it.qty).join(', ')}><span className="row" style={{ gap: 9 }}><Thumb name={first.name} hue={first.hue} /><span className="o-cell" style={{ maxWidth: 210 }}><span className="ellipsis">{t(first.name)}</span><span className="small muted">{o.items.length > 1 ? t('and {0} more', o.items.length - 1) + ', ' : ''}{pcs(o)}</span></span></span></td>
                <td><span className="row" style={{ gap: 9 }}><Mark name={o.carrier} /><span className="o-cell" style={{ maxWidth: 150 }}><span className="ellipsis">{t(o.carrier)}</span><span className="small muted num ellipsis">{o.tracking || t('No tracking number yet')}</span></span></span></td>
                <td className="num right"><b style={{ fontWeight: 550, display: 'block', marginBottom: 3 }}>{money(o.total, 2)}</b><PayBadge p={o.pay} /></td>
                {can('money') && <td className="num right"><ProfitText o={o} /></td>}
                <td><StatusSelect value={o.status} onChange={s => setStatus([o.id], s)} /></td>
                <td title={m.name}><Avatar name={m.name} hue={m.hue} size="sm" /></td>
              </tr>) })}</tbody>
          </table>
          <div className="mlist">{shown.map(o => { const c = customer(o.customerId); return (
            <button key={o.id} className="mrow" onClick={() => openOrder(o.id)}>
              <Channel id={o.channel} label={false} size="lg" />
              <span className="grow col gap4" style={{ minWidth: 0 }}><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{c.name}</b><b className="num" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{money(o.total, 2)}</b></span>
                <span className="row between small muted" style={{ gap: 8 }}><span className="ellipsis"><span className="num">#{o.num}</span>{place(c) ? ', ' + place(c) : ''}</span><span style={{ whiteSpace: 'nowrap' }}>{ago(o.createdAt)}</span></span>
                <span className="small ellipsis">{t(product(o.items[0].productId).name)}<span className="muted">{o.items.length > 1 ? ', ' + t('and {0} more', o.items.length - 1) : ''}, {pcs(o)}</span></span>
                <span className="small muted ellipsis">{t(o.carrier)}, <span className="num">{o.tracking || t('No tracking number yet')}</span></span>
                <span className="row gap6" style={{ marginTop: 4 }}><StatusBadge s={o.status} /><PayBadge p={o.pay} /></span></span>
            </button>) })}</div>
          {rows.length > shown.length && <p className="small muted" style={{ padding: 16, textAlign: 'center' }}>{t('Shown {0} of {1}', shown.length, rows.length)} <button className="btn sm" style={{ marginLeft: 8 }} onClick={() => setMore(n => n + 60)}>{t('Show 60 more')}</button></p>}
        </>}
      </div>
      {importing && <ImportData kind="orders" onClose={() => setImporting(false)} />}
    </div>
  )
}

export function OrderDrawer({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { setStatus, payOrder, patchOrder, moveStock, toast, go, openChat, chats, orders, extra } = useStore()
  const [shipping, setShipping] = useState(false), [toWh, setBack] = useState(''), back = toWh || (whOf(o.warehouse).removed ? MAIN : o.warehouse ?? MAIN), [good, setGood] = useState(() => o.items.map(i => String(i.qty)))
  const c = customer(o.customerId), m = member(o.managerId)
  const markPaid = () => payOrder(o.id, false)   // the built-in automation: a paid new order is confirmed without a click
  const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0)
  const chat = chats.find(ch => ch.customerId === c.id)
  const mine = orders.filter(x => x.customerId === c.id)
  const units = o.items.reduce((s, i) => s + i.qty, 0), goodLines = goodUnits(o.items, good)
  const loss = goodLines ? orderProfit({ ...o, received: { wh: back, units: 0, lines: goodLines } }).goods : 0, lost = o.received ? orderProfit(o).goods : 0   // damaged units at cost
  const takeBack = () => { if (!goodLines) return
    const n = goodLines.reduce((s, l) => s + l.qty, 0), err = n ? moveStock('return', back, goodLines) : null; if (err) return toast(t(err))
    patchOrder(o.id, { received: { at: NOW, wh: back, units: n, lines: goodLines } }, n ? `Goods taken back: ${whOf(back).name}, ${n} of ${units}` : 'Return closed: no good units')
    toast(n ? t('Goods taken back: {0}, {1} of {2}', t(whOf(back).name), n, units) : t('Return closed: no good units')) }
  const from = o.warehouse ?? MAIN, short = lacking(o, PRODUCTS, extra), tight = overPromised(o, PRODUCTS, extra, orders)
  return (
    <Drawer onClose={onClose}>
      <div className="sec row">
        <div className="grow"><div className="row gap6"><h1 className="num">{t('Order #{0}', o.num)}</h1><button className="btn ghost icon sm" onClick={() => { navigator.clipboard?.writeText(String(o.num)).catch(() => { }); toast(t('Order number copied')) }} aria-label={t('Copy order number')}><Copy size={14} /></button></div>
          <div className="small muted row gap6" style={{ marginTop: 4 }}><Channel id={o.channel} /><span>{t('received {0} at {1}', dayLabel(o.createdAt), clock(o.createdAt))}</span></div></div>
        <StatusSelect value={o.status} onChange={s => setStatus([o.id], s)} />
        <button className="btn ghost icon" onClick={onClose} aria-label={t('Close')}><X size={18} /></button>
      </div>
      <div className="body">
        <div className="sec row"><Avatar name={c.name} hue={c.hue} size="lg" />
          <div className="grow"><div style={{ fontWeight: 600 }}>{c.name}</div><div className="small muted ellipsis">{c.phone}, {c.email}</div><div className="small muted">{t('{0} {1}, {2} in total', mine.length, tn(mine.length, 'order', 'orders'), money(mine.filter(x => x.status !== 'cancelled' && x.status !== 'returned').reduce((s, x) => s + x.total, 0)))}</div></div>
          {can('sales') && <button className="btn" onClick={() => { onClose(); chat ? openChat(chat.id) : go('chats') }}><MessageCircle size={15} />{chat ? t('Open chat') : t('Write')}</button>}</div>
        {toReceive(o) && <div className="sec" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 8 }} data-testid="take-back"><b>{t('Take the goods back into stock')}</b>
          {o.items.map((it, i) => { const p = product(it.productId); return <label key={i} className="row gap6"><span className="grow ellipsis">{t(p.name)}</span>
            <span className="field" style={{ width: 70 }}><input type="number" inputMode="numeric" min={0} max={it.qty} value={good[i]} onChange={e => setGood(g => g.map((x, j) => j === i ? e.target.value : x))} aria-label={t('Good units of {0}', t(p.name))} /></span>
            <span className="small muted num" style={{ minWidth: 40 }}>{t('of {0}', it.qty)}</span></label> })}
          <div className="row gap6 wrap"><select className="btn sm" value={back} onChange={e => setBack(e.target.value)} aria-label={t('To warehouse')}>{openWh().map(w => <option key={w.id} value={w.id}>{t(w.name)}</option>)}</select>
            <button className="btn sm primary" disabled={!goodLines} onClick={takeBack}><PackagePlus size={14} />{t(goodLines && !goodLines.length ? 'Close without goods' : 'Take the goods back')}</button></div>
          {goodLines ? <div className="small muted">{t('Leave only the good units: damaged ones do not go into stock.')}{loss > 0.005 && can('money') && <b style={{ fontWeight: 550, display: 'block', color: 'var(--tone-red)' }}>{t('Loss on damaged goods: {0}. It goes to Money.', money(loss, 2))}</b>}</div> : <div className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('Enter a whole number, not more than was in the order.')}</div>}</div>}
        {(() => { const r = buyerRisk(c.id, orders); return r.level !== 'ok' && o.status !== 'delivered' && o.status !== 'returned' && o.status !== 'cancelled' && <div className="sec" style={{ paddingTop: 0 }} data-testid="buyer-risk"><div className={'hint t-' + RISK[r.level].tone}><ShieldAlert size={16} /><span><b style={{ fontWeight: 600 }}>{t(RISK[r.level].label)}.</b> {t('This buyer cancelled or returned {0} of {1} orders.', r.bad, r.all)} {o.pay === 'paid' ? t('This order is already paid.') : t(RISK[r.level].advice)}</span></div></div> })()}

        <div className="sec"><h3 style={{ marginBottom: 12 }}>{t('Items')}</h3>
          <div className="col" style={{ gap: 10 }}>{o.items.map((it, i) => { const p = product(it.productId); return (
            <div key={i} className="row"><Thumb name={p.name} hue={p.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{t(p.name)}</div><div className="small muted">{p.sku}, {p.stock < p.reserved ? <span style={{ color: 'var(--tone-red)' }}>{t('{0} short for all orders', p.reserved - p.stock)}</span> : t('{0} left in stock', p.stock - p.reserved)}</div></div>
              <span className="muted num">{it.qty} × {money(it.price)}</span><span className="num" style={{ minWidth: 70, whiteSpace: 'nowrap', textAlign: 'right', fontWeight: 550 }}>{money(it.qty * it.price, 2)}</span></div>) })}</div>
          <div className="col gap6" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed var(--line-strong)' }}>
            <div className="row between muted"><span>{t('Subtotal')}</span><span className="num">{money(sub, 2)}</span></div>
            <div className="row between muted"><span>{t('Delivery')}</span><span className="num">{o.shipping ? money(o.shipping, 2) : t('Free')}</span></div>
            {o.discount > 0 && <div className="row between muted"><span>{t('Discount')}</span><span className="num">−{money(o.discount, 2)}</span></div>}
            <div className="row between" style={{ fontWeight: 650, fontSize: 16 }}><span>{t('Total')}</span><span className="num">{money(o.total, 2)}</span></div>
          </div></div>

        {can('money') && <WhatIsLeft o={o} />}

        <div className="sec"><h3 style={{ marginBottom: 12 }}>{t('Delivery and payment')}</h3>
          <div className="kv">{o.delivery && <><span>{t('Recipient')}</span><span>{o.delivery.name}, {o.delivery.phone}</span></>}
            <span>{t('Address')}</span><span>{o.delivery?.address ?? place(c)}</span>
            <span>{t('Ships from')}</span>{notShipped(o) ? <span className="col gap4" style={{ alignItems: 'flex-start' }}><select className="btn sm" style={{ maxWidth: '100%' }} value={from} onChange={e => patchOrder(o.id, { warehouse: e.target.value }, `Ships from: ${whOf(e.target.value).name}`)} aria-label={t('Ships from')}>{WAREHOUSES.filter(w => !w.removed || w.id === from).map(w => <option key={w.id} value={w.id}>{t(w.name)}, {t(w.city)}</option>)}</select>
              {short.length > 0 && <span className="small" style={{ color: 'var(--tone-red)' }}>{t('Not enough there: {0}', short.map(p => t(p.name)).join(', '))}</span>}
              {tight.length > 0 && <span className="small" style={{ color: 'var(--tone-amber)' }}>{t('Not enough there for all its orders, other warehouses have some: {0}', tight.map(p => t(p.name)).join(', '))}</span>}</span> : <span>{t(whOf(from).name)}, {t(whOf(from).city)}</span>}
            {o.received && <><span>{t('Goods taken back')}</span><span>{o.received.units ? t('{0}, {1} of {2}', t(whOf(o.received.wh).name), o.received.units, units) : t('no good units')}{lost > 0.005 && can('money') && <span className="small" style={{ color: 'var(--tone-red)', display: 'block' }}>{t('Loss: {0}', money(lost, 2))}</span>}</span></>}
            <span>{t('Carrier')}</span><span className="row gap6"><Mark name={o.carrier} size="xs" />{o.carrier}{o.eta ? t(', expected {0}', dayLabel(o.eta)) : ''}</span>
            <span>{t('Tracking')}</span><span className="num">{o.tracking || <span className="faint">{t('Added when the parcel ships')}</span>}</span>
            <span>{t('Payment')}</span><span className="row gap6"><PayBadge p={o.pay} />{!!o.refunded && o.pay === 'paid' && <span className="small muted">{t('{0} refunded', money(o.refunded, 2))}</span>}</span>
            <span>{t('Manager')}</span><span className="row gap6"><Avatar name={m.name} hue={m.hue} size="sm" />{m.name}</span>
            {o.note && <><span>{t('Note')}</span><span>{o.note}</span></>}</div></div>

        <OrderMoney order={o} />

        <div className="sec"><h3 style={{ marginBottom: 12 }}>{t('History')}</h3>
          <div className="tl">{[...o.events].reverse().map((e, i) => <div key={i} className="tl-i"><div>{t(e.text)}</div><div className="small faint">{dayLabel(e.at)}, {clock(e.at)}{e.by ? ' ' + t('by {0}', e.by) : ''}</div></div>)}</div></div>
      </div>
      <div className="sec row d-foot">
        {o.pay === 'unpaid' && o.status !== 'cancelled' && <button className="btn" onClick={markPaid}>{t('Mark as paid')}</button>}
        {o.status === 'new' && o.pay !== 'unpaid' && <button className="btn primary" onClick={() => setStatus([o.id], 'confirmed')}>{t('Confirm order')}</button>}
        {o.status === 'confirmed' && <button className="btn primary" onClick={() => setStatus([o.id], 'packing')}>{t('Start packing')}</button>}
        {o.status === 'packing' && <button className="btn primary" onClick={() => setShipping(true)}>{t('Create shipment')}</button>}
        {o.status === 'shipped' && <button className="btn primary" onClick={() => setStatus([o.id], 'delivered')}>{t('Mark as delivered')}</button>}
      </div>
      {shipping && <Shipment order={o} onClose={() => setShipping(false)} />}
    </Drawer>
  )
}

export function NewOrder({ customerId, preset, onClose }: { customerId?: string; preset?: OrderPreset; onClose: () => void }) {
  const { addOrder, orders, openOrder, go, sendMessage, chats, promos, codes } = useStore()
  const priceOf = (id: string) => priceNow(promos, product(id))   // the promo price while a promotion is on
  const [cust, setCust] = useState(customerId ?? CUSTOMERS[0].id)
  const [chan, setChan] = useState<ChannelId>(chats.find(c => c.id === preset?.chatId)?.channel ?? (customerId ? customer(customerId).channel : 'instagram'))
  const [items, setItems] = useState<OrderItem[]>(preset?.items ?? [{ productId: PRODUCTS[0].id, qty: 1, price: priceOf(PRODUCTS[0].id) }])
  const [pay, setPay] = useState<PayStatus>('unpaid')
  const [note, setNote] = useState(preset?.note ?? '')
  const [recipient, setRecipient] = useState(customer(cust).name)
  const [phone, setPhone] = useState(customer(cust).phone)
  const [address, setAddress] = useState(preset?.address ?? place(customer(cust)))
  const [carrier, setCarrier] = useState(preset?.carrier ?? 'DPD')
  const pickCustomer = (id: string) => { setCust(id); const c = customer(id); setRecipient(c.name); setPhone(c.phone); setAddress(place(c)) }
  const sub = items.reduce((s, i) => s + i.qty * i.price, 0)
  // a promo code takes its percent off the goods, on top of promo prices
  const [codeText, setCodeText] = useState(''), [code, setCode] = useState<PromoCode | null>(null), [codeErr, setCodeErr] = useState('')
  const taken = !!code && codeTaken(code, cust, orders), live = code && !taken && codeFits(code, sub) ? code : null, off = live ? codeOff(sub, live.pct) : 0, total = Math.round((sub - off) * 100) / 100
  const applyCode = () => { const r = readCode(codes, codeText); if (typeof r === 'string') { setCode(null); setCodeErr(r) } else { setCode(r); setCodeErr(''); setCodeText('') } }
  const setItem = (n: number, patch: Partial<OrderItem>) => setItems(l => l.map((it, i) => i === n ? { ...it, ...patch } : it))
  const save = () => {
    const o: Order = { id: 'o' + Date.now(), num: Math.max(...orders.map(o => o.num)) + 1, createdAt: NOW, customerId: cust, channel: chan, status: 'new', pay, items, shipping: 0, discount: off, total, promoCode: live?.code,
      carrier, tracking: '', managerId: ME.id, note, payLink: preset?.chatId && pay === 'unpaid' ? { sentAt: NOW } : undefined, delivery: { name: recipient, phone, address }, eta: etaOf(carrier), events: [{ at: NOW, text: 'Order created by hand', by: ME.name }, ...(live ? [{ at: NOW, text: `Promo code ${live.code} applied, −${live.pct}%`, by: ME.name }] : [])] }
    items.forEach(it => { product(it.productId).reserved += it.qty })   // reserve stock right away (demo data is mutable)
    addOrder(o, preset?.chatId); onClose()
    if (preset?.chatId) {
      // order drafted from a chat: stay in the conversation and confirm to the buyer
      const uk = chats.find(c => c.id === preset.chatId)?.lang === 'uk', list = () => items.map(it => `${uk ? t(product(it.productId).name) : product(it.productId).name} × ${it.qty}`).join(', ')
      const text = uk ? forBuyer(() => `Готово! Замовлення #${o.num} створено: ${list()}. Разом ${money(total, 2)}. Відклала його для вас.` + (pay === 'unpaid' ? ` Оплатити можна тут: pay.mirta.example/${o.num}` : '') + ` Доставка: ${carrier}, очікуємо ${dayLabel(etaOf(carrier)).replace(/\.$/, '')}.`, 'uk')
        : forBuyer(() => `Done! Order #${o.num} is created: ${items.map(it => `${product(it.productId).name} × ${it.qty}`).join(', ')}. Total ${money(total, 2)}. I’ve reserved it for you.` + (pay === 'unpaid' ? ` You can pay here: pay.mirta.example/${o.num}` : '') + ` Delivery with ${carrier}, expected ${dayLabel(etaOf(carrier))}.`)
      if (chats.some(c => c.id === preset.chatId) && fire('When an order is created from a chat', `Confirmation of order #${o.num} sent to the buyer`, '#' + o.num)) sendMessage(preset.chatId, text)
    } else { go('orders'); openOrder(o.id) }
  }
  return (
    <Modal onClose={onClose} title={preset?.chatId ? t('New order from chat') : t('New order')}>
      {preset?.chatId && <div className="hint" style={{ margin: '14px 20px 0' }}><Sparkles size={15} /><span>{t('Filled in from the conversation. Check the items before you create the order.')}</span></div>}
      <div className="sec col gap16">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <label className="grow"><span className="label">{t('Customer')}</span><select className="btn" style={{ width: '100%' }} value={cust} onChange={e => pickCustomer(e.target.value)}>{CUSTOMERS.filter(c => !c.mergedInto || c.id === cust).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label><span className="label">{t('Channel')}</span><select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId)}>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select></label>
        </div>
        <div><span className="label">{t('Items')}</span>
          <div className="col" style={{ gap: 8 }}>{items.map((it, n) => <div key={n} className="row wrap">
            <select className="btn grow" style={{ minWidth: 0, flex: '1 1 230px' }} value={it.productId} aria-label={t('Product')} onChange={e => setItem(n, { productId: e.target.value, price: priceOf(e.target.value) })}>{PRODUCTS.map(p => <option key={p.id} value={p.id}>{t(p.name)} — {priceOf(p.id) < p.price ? money(priceOf(p.id), 2) + ' (' + t('promo') + ')' : money(p.price)}</option>)}</select>
            <div className="seg"><button onClick={() => setItem(n, { qty: Math.max(1, it.qty - 1) })} aria-label={t('Less')}><Minus size={13} /></button><span className="num" style={{ width: 24, textAlign: 'center', lineHeight: '26px' }}>{it.qty}</span><button onClick={() => setItem(n, { qty: it.qty + 1 })} aria-label={t('More')}><Plus size={13} /></button></div>
            {items.length > 1 && <button className="btn ghost icon" onClick={() => setItems(l => l.filter((_, i) => i !== n))} aria-label={t('Remove item')}><Trash2 size={15} /></button>}</div>)}</div>
          <button className="btn sm ghost" style={{ marginTop: 8 }} onClick={() => setItems(l => [...l, { productId: PRODUCTS[l.length % PRODUCTS.length].id, qty: 1, price: priceOf(PRODUCTS[l.length % PRODUCTS.length].id) }])}><Plus size={14} />{t('Add another item')}</button></div>
        <div><span className="label">{t('Delivery')}</span>
          <div className="col" style={{ gap: 8 }}>
            <div className="row"><label className="field grow"><input value={recipient} onChange={e => setRecipient(e.target.value)} aria-label={t('Recipient')} placeholder={t('Recipient')} /></label><label className="field grow"><input value={phone} onChange={e => setPhone(e.target.value)} aria-label={t('Phone')} placeholder={t('Phone')} /></label></div>
            <div className="row"><label className="field grow"><input value={address} onChange={e => setAddress(e.target.value)} aria-label={t('Address or pickup point')} placeholder={t('Address or pickup point')} /></label>
              <select className="btn" value={carrier} onChange={e => setCarrier(e.target.value)} aria-label={t('Carrier')}>{Object.entries(CARRIERS).map(([k, v]) => <option key={k} value={k}>{k}, {money(v.price, 2)}</option>)}</select></div>
            <div className="row gap6 small muted" data-testid="promise">{t('Arrives by {0} with {1}.', dayLabel(etaOf(carrier)), carrier)}{beforeNewYear(carrier) ? <Badge tone="green" dot={false}>{t('Before New Year')}</Badge> : <Badge tone="amber" dot={false}>{t('May miss New Year')}</Badge>}</div>
          </div></div>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <label><span className="label">{t('Payment')}</span><select className="btn" value={pay} onChange={e => setPay(e.target.value as PayStatus)}>{(['unpaid', 'paid', 'cod'] as PayStatus[]).map(p => <option key={p} value={p}>{p === 'unpaid' && preset?.chatId ? t('Send a pay link in chat') : t(PAY[p].label)}</option>)}</select></label>
          <label className="grow"><span className="label">{t('Note for the warehouse')}</span><span className="field"><input value={note} onChange={e => setNote(e.target.value)} placeholder={t('Optional')} /></span></label>
        </div>
      </div>
      <div className="sec row" style={{ flexWrap: 'wrap' }} data-testid="order-code">
        {code ? <><Badge tone={live ? 'green' : 'gray'} dot={false}>{code.code}, −{code.pct}%</Badge>{live ? <span className="small muted num">−{money(off, 2)}</span> : <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{taken ? t('This buyer has already used this promo code') : t('Works for goods from {0}', money(code.min ?? 0))}</span>}<button className="btn sm ghost" onClick={() => setCode(null)}>{t('Remove')}</button></>
          : <><label className="field" style={{ width: 170 }}><input value={codeText} onChange={e => { setCodeText(e.target.value); setCodeErr('') }} onKeyDown={e => { if (e.key === 'Enter' && codeText.trim()) applyCode() }} placeholder={t('Promo code')} aria-label={t('Promo code')} autoComplete="off" /></label><button className="btn" disabled={!codeText.trim()} onClick={applyCode}>{t('Apply')}</button></>}
        {codeErr && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t(codeErr)}</span>}</div>
      <div className="sec row" style={{ flexWrap: 'wrap' }}><span className="muted">{t('Total')}</span>{off > 0 && <s className="faint small num" style={{ whiteSpace: 'nowrap' }}>{money(sub, 2)}</s>}<b className="num" style={{ fontSize: 18, whiteSpace: 'nowrap' }}>{money(total, 2)}</b><span className="row" style={{ marginLeft: 'auto' }}><button className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" onClick={save}>{t('Create order')}</button></span></div>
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
      {p.profit < 0 && <p className="small muted" style={{ marginTop: 8 }}>{t('The fee, delivery and ads cost more than the margin on these items.')}</p>}
    </div>
  )
}
