import { useMemo, useState } from 'react'
import { Search, Check, ArrowUp, ArrowDown, X, Printer, Download, Copy, MessageCircle, Plus, Minus, Trash2, Sparkles } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, STATUSES, STATUS_IDS, PAY, TEAM, PRODUCTS, CUSTOMERS, NOW, ME, customer, product, member, money, ago, clock, dayLabel, orderProfit, CARRIERS, etaOf, beforeNewYear, type Order, type OrderStatus, type ChannelId, type PayStatus, type OrderItem } from '../data'
import { useStore, Channel, StatusSelect, PayBadge, Avatar, Thumb, Drawer, Modal, StatusBadge, Badge, type OrderPreset } from '../ui'
import Shipment from './Shipment'

const pcs = (o: Order) => { const n = o.items.reduce((s, i) => s + i.qty, 0); return n + (n === 1 ? ' pc' : ' pcs') }
type SortKey = 'createdAt' | 'total' | 'profit'
const sortVal = (o: Order, k: SortKey) => k === 'profit' ? orderProfit(o).profit : o[k]
export const ProfitText = ({ o }: { o: Order }) => { const p = orderProfit(o); return <span style={{ color: p.profit < 0 ? 'var(--tone-red)' : p.margin < 0.1 ? 'var(--tone-amber)' : 'var(--tone-green)', fontWeight: 550 }} title={`${Math.round(p.margin * 100)}% of the order total`}>{p.profit < 0 ? '−' : ''}{money(Math.abs(p.profit), 2)}</span> }

export default function Orders() {
  const { orders, setStatus, openOrder, toast } = useStore()
  const [tab, setTab] = useState<OrderStatus | 'all'>('all')
  const [q, setQ] = useState('')
  const [chan, setChan] = useState<ChannelId | ''>('')
  const [pay, setPay] = useState<PayStatus | ''>('')
  const [mgr, setMgr] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'createdAt', dir: -1 })
  const [sel, setSel] = useState<string[]>([])

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase()
    return orders.filter(o => (tab === 'all' || o.status === tab) && (!chan || o.channel === chan) && (!pay || o.pay === pay) && (!mgr || o.managerId === mgr)
      && (!s || String(o.num).includes(s) || customer(o.customerId).name.toLowerCase().includes(s) || o.items.some(i => product(i.productId).name.toLowerCase().includes(s))))
      .sort((a, b) => (sortVal(a, sort.key) - sortVal(b, sort.key)) * sort.dir)
  }, [orders, tab, q, chan, pay, mgr, sort])
  const shown = rows.slice(0, 60)
  const allSel = shown.length > 0 && shown.every(o => sel.includes(o.id))
  const toggle = (id: string) => setSel(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id])
  const th = (key: SortKey, label: string, right = false) => <th className={'sort' + (right ? ' right' : '')} onClick={() => setSort(s => ({ key, dir: s.key === key ? (s.dir === 1 ? -1 : 1) : -1 }))} aria-sort={sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
    {label} {sort.key === key && (sort.dir === 1 ? <ArrowUp size={12} style={{ verticalAlign: -1 }} /> : <ArrowDown size={12} style={{ verticalAlign: -1 }} />)}</th>
  const filtered = q || chan || pay || mgr

  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="tabs" role="tablist">
        {(['all', ...STATUS_IDS] as const).map(s => <button key={s} role="tab" aria-selected={tab === s} className={'tab' + (tab === s ? ' on' : '')} onClick={() => { setTab(s); setSel([]) }}>
          {s === 'all' ? 'All orders' : STATUSES[s].label}<span className="count">{s === 'all' ? orders.length : orders.filter(o => o.status === s).length}</span></button>)}
      </div>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 320, minWidth: 180 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder="Number, customer or product" aria-label="Search orders" /></label>
        <select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId | '')} aria-label="Channel"><option value="">All channels</option>{CHANNEL_IDS.map(c => <option key={c} value={c}>{CHANNELS[c].name}</option>)}</select>
        <select className="btn" value={pay} onChange={e => setPay(e.target.value as PayStatus | '')} aria-label="Payment"><option value="">Any payment</option>{Object.entries(PAY).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        <select className="btn only-d" value={mgr} onChange={e => setMgr(e.target.value)} aria-label="Manager"><option value="">All managers</option>{TEAM.slice(0, 3).map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
        {filtered && <button className="btn ghost" onClick={() => { setQ(''); setChan(''); setPay(''); setMgr('') }}><X size={15} />Clear filters</button>}
        <span className="grow only-d" /><span className="small muted only-d num">{rows.length} orders, {money(rows.reduce((s, o) => s + o.total, 0))}, {money(rows.reduce((s, o) => s + orderProfit(o).profit, 0))} left</span>
        <button className="btn only-d" onClick={() => toast('Export started. The file will arrive by email.')}><Download size={15} />Export</button>
      </div>
      {sel.length > 0 && <div className="bulk"><b>{sel.length} selected</b><span className="grow" />
        <select className="btn sm" value="" onChange={e => { setStatus(sel, e.target.value as OrderStatus); setSel([]) }} aria-label="Change status"><option value="" disabled>Change status</option>{STATUS_IDS.map(s => <option key={s} value={s}>{STATUSES[s].label}</option>)}</select>
        <button className="btn sm only-d" onClick={() => toast(`${sel.length} shipping labels sent to the printer`)}><Printer size={14} />Print labels</button>
        <button className="btn sm ghost icon" onClick={() => setSel([])} aria-label="Clear selection"><X size={15} /></button></div>}

      <div className="grow" style={{ overflow: 'auto' }}>
        {rows.length === 0 ? <div className="empty"><h2>No orders match these filters</h2><p style={{ marginTop: 6 }}>Clear the filters or check another status tab.</p></div> : <>
          <table className="table">
            <thead><tr>
              <th style={{ width: 36 }}><button className={'check' + (allSel ? ' on' : '')} onClick={() => setSel(allSel ? [] : shown.map(o => o.id))} aria-label="Select all"><Check size={11} strokeWidth={3} /></button></th>
              <th>Order</th>{th('createdAt', 'Received')}<th>Customer</th><th>Channel</th><th>Items</th>{th('total', 'Total', true)}{th('profit', 'What is left', true)}<th>Payment</th><th>Status</th><th>Manager</th>
            </tr></thead>
            <tbody>{shown.map(o => { const c = customer(o.customerId), m = member(o.managerId); return (
              <tr key={o.id} className={sel.includes(o.id) ? 'sel' : ''} onClick={() => openOrder(o.id)}>
                <td onClick={e => { e.stopPropagation(); toggle(o.id) }}><button className={'check' + (sel.includes(o.id) ? ' on' : '')} aria-label={`Select order ${o.num}`}><Check size={11} strokeWidth={3} /></button></td>
                <td className="num" style={{ fontWeight: 550 }}>#{o.num}</td>
                <td className="muted">{ago(o.createdAt)}</td>
                <td><span className="row gap6"><Avatar name={c.name} hue={c.hue} size="sm" />{c.name}</span></td>
                <td><Channel id={o.channel} /></td>
                <td><span className="row gap6"><span className="row" style={{ gap: 0 }}>{o.items.slice(0, 3).map((it, i) => { const p = product(it.productId); return <span key={i} style={{ marginLeft: i ? -8 : 0, borderRadius: 9, boxShadow: '0 0 0 2px var(--surface)' }}><Thumb name={p.name} hue={p.hue} /></span> })}</span>
                  <span className="muted small">{pcs(o)}</span></span></td>
                <td className="num right" style={{ fontWeight: 550 }}>{money(o.total, 2)}</td>
                <td className="num right"><ProfitText o={o} /></td>
                <td><PayBadge p={o.pay} /></td>
                <td><StatusSelect value={o.status} onChange={s => setStatus([o.id], s)} /></td>
                <td><span className="row gap6 muted"><Avatar name={m.name} hue={m.hue} size="sm" />{m.name.split(' ')[0]}</span></td>
              </tr>) })}</tbody>
          </table>
          <div className="mlist">{shown.map(o => { const c = customer(o.customerId); return (
            <button key={o.id} className="mrow" onClick={() => openOrder(o.id)}>
              <Channel id={o.channel} label={false} size="lg" />
              <span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{c.name}</b><b className="num" style={{ fontWeight: 600 }}>{money(o.total, 2)}</b></span>
                <span className="row between small muted"><span className="num">#{o.num}, {pcs(o)}</span><span>{ago(o.createdAt)}</span></span>
                <span className="row gap6" style={{ marginTop: 4 }}><StatusBadge s={o.status} /><PayBadge p={o.pay} /></span></span>
            </button>) })}</div>
          {rows.length > shown.length && <p className="small muted" style={{ padding: 16, textAlign: 'center' }}>Showing the first {shown.length} of {rows.length}. Narrow the filters to see the rest.</p>}
        </>}
      </div>
    </div>
  )
}

export function OrderDrawer({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { setStatus, patchOrder, toast, go, openChat, chats, orders } = useStore()
  const [shipping, setShipping] = useState(false)
  const c = customer(o.customerId), m = member(o.managerId)
  const markPaid = () => {
    // the built-in automation: a paid new order is confirmed without a click
    patchOrder(o.id, { pay: 'paid', status: o.status === 'new' ? 'confirmed' : o.status }, o.status === 'new' ? 'Payment received, confirmed automatically' : 'Payment received')
    toast(o.status === 'new' ? 'Paid and confirmed automatically' : 'Marked as paid')
  }
  const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0)
  const chat = chats.find(ch => ch.customerId === c.id)
  const mine = orders.filter(x => x.customerId === c.id)
  return (
    <Drawer onClose={onClose}>
      <div className="sec row">
        <div className="grow"><div className="row gap6"><h1 className="num">Order #{o.num}</h1><button className="btn ghost icon sm" onClick={() => { navigator.clipboard?.writeText(String(o.num)).catch(() => { }); toast('Order number copied') }} aria-label="Copy order number"><Copy size={14} /></button></div>
          <div className="small muted row gap6" style={{ marginTop: 4 }}><Channel id={o.channel} /><span>received {dayLabel(o.createdAt)} at {clock(o.createdAt)}</span></div></div>
        <StatusSelect value={o.status} onChange={s => setStatus([o.id], s)} />
        <button className="btn ghost icon" onClick={onClose} aria-label="Close"><X size={18} /></button>
      </div>
      <div className="body">
        <div className="sec row"><Avatar name={c.name} hue={c.hue} size="lg" />
          <div className="grow"><div style={{ fontWeight: 600 }}>{c.name}</div><div className="small muted ellipsis">{c.phone}, {c.email}</div><div className="small muted">{mine.length} {mine.length === 1 ? 'order' : 'orders'}, {money(mine.filter(x => x.status !== 'cancelled' && x.status !== 'returned').reduce((s, x) => s + x.total, 0))} in total</div></div>
          <button className="btn" onClick={() => { onClose(); chat ? openChat(chat.id) : go('chats') }}><MessageCircle size={15} />{chat ? 'Open chat' : 'Write'}</button></div>

        <div className="sec"><h3 style={{ marginBottom: 12 }}>Items</h3>
          <div className="col" style={{ gap: 10 }}>{o.items.map((it, i) => { const p = product(it.productId); return (
            <div key={i} className="row"><Thumb name={p.name} hue={p.hue} /><div className="grow"><div className="ellipsis" style={{ fontWeight: 500 }}>{p.name}</div><div className="small muted">{p.sku}, {p.stock - p.reserved} left in stock</div></div>
              <span className="muted num">{it.qty} × {money(it.price)}</span><span className="num" style={{ width: 70, textAlign: 'right', fontWeight: 550 }}>{money(it.qty * it.price, 2)}</span></div>) })}</div>
          <div className="col gap6" style={{ marginTop: 14, paddingTop: 12, borderTop: '1px dashed var(--line-strong)' }}>
            <div className="row between muted"><span>Subtotal</span><span className="num">{money(sub, 2)}</span></div>
            <div className="row between muted"><span>Delivery</span><span className="num">{o.shipping ? money(o.shipping, 2) : 'Free'}</span></div>
            {o.discount > 0 && <div className="row between muted"><span>Discount</span><span className="num">−{money(o.discount, 2)}</span></div>}
            <div className="row between" style={{ fontWeight: 650, fontSize: 16 }}><span>Total</span><span className="num">{money(o.total, 2)}</span></div>
          </div></div>

        <WhatIsLeft o={o} />

        <div className="sec"><h3 style={{ marginBottom: 12 }}>Delivery and payment</h3>
          <div className="kv">{o.delivery && <><span>Recipient</span><span>{o.delivery.name}, {o.delivery.phone}</span></>}
            <span>Address</span><span>{o.delivery?.address ?? `${c.city}, ${c.country}`}</span>
            <span>Carrier</span><span>{o.carrier}{o.eta ? `, expected ${dayLabel(o.eta)}` : ''}</span>
            <span>Tracking</span><span className="num">{o.tracking || <span className="faint">Added when the parcel ships</span>}</span>
            <span>Payment</span><span><PayBadge p={o.pay} /></span>
            <span>Manager</span><span className="row gap6"><Avatar name={m.name} hue={m.hue} size="sm" />{m.name}</span>
            {o.note && <><span>Note</span><span>{o.note}</span></>}</div></div>

        <div className="sec"><h3 style={{ marginBottom: 12 }}>History</h3>
          <div className="tl">{[...o.events].reverse().map((e, i) => <div key={i} className="tl-i"><div>{e.text}</div><div className="small faint">{dayLabel(e.at)}, {clock(e.at)}{e.by ? ` by ${e.by}` : ''}</div></div>)}</div></div>
      </div>
      <div className="sec row" style={{ borderTop: '1px solid var(--line)' }}>
        <button className="btn" onClick={() => toast('Invoice sent to the printer')}><Printer size={15} />Print invoice</button>
        <span className="grow" />
        {o.pay === 'unpaid' && o.status !== 'cancelled' && <button className="btn" onClick={markPaid}>Mark as paid</button>}
        {o.status === 'new' && o.pay !== 'unpaid' && <button className="btn primary" onClick={() => setStatus([o.id], 'confirmed')}>Confirm order</button>}
        {o.status === 'confirmed' && <button className="btn primary" onClick={() => setStatus([o.id], 'packing')}>Start packing</button>}
        {o.status === 'packing' && <button className="btn primary" onClick={() => setShipping(true)}>Create shipment</button>}
        {o.status === 'shipped' && <button className="btn primary" onClick={() => setStatus([o.id], 'delivered')}>Mark as delivered</button>}
      </div>
      {shipping && <Shipment order={o} onClose={() => setShipping(false)} />}
    </Drawer>
  )
}

export function NewOrder({ customerId, preset, onClose }: { customerId?: string; preset?: OrderPreset; onClose: () => void }) {
  const { addOrder, orders, openOrder, go, sendMessage, chats } = useStore()
  const [cust, setCust] = useState(customerId ?? CUSTOMERS[0].id)
  const [chan, setChan] = useState<ChannelId>(chats.find(c => c.id === preset?.chatId)?.channel ?? (customerId ? customer(customerId).channel : 'instagram'))
  const [items, setItems] = useState<OrderItem[]>(preset?.items ?? [{ productId: PRODUCTS[0].id, qty: 1, price: PRODUCTS[0].price }])
  const [pay, setPay] = useState<PayStatus>('unpaid')
  const [note, setNote] = useState(preset?.note ?? '')
  const [recipient, setRecipient] = useState(customer(cust).name)
  const [phone, setPhone] = useState(customer(cust).phone)
  const [address, setAddress] = useState(preset?.address ?? `${customer(cust).city}, ${customer(cust).country}`)
  const [carrier, setCarrier] = useState(preset?.carrier ?? 'DPD')
  const pickCustomer = (id: string) => { setCust(id); const c = customer(id); setRecipient(c.name); setPhone(c.phone); setAddress(`${c.city}, ${c.country}`) }
  const sub = items.reduce((s, i) => s + i.qty * i.price, 0)
  const setItem = (n: number, patch: Partial<OrderItem>) => setItems(l => l.map((it, i) => i === n ? { ...it, ...patch } : it))
  const save = () => {
    const o: Order = { id: 'o' + Date.now(), num: Math.max(...orders.map(o => o.num)) + 1, createdAt: NOW, customerId: cust, channel: chan, status: 'new', pay, items, shipping: 0, discount: 0, total: sub,
      carrier, tracking: '', managerId: ME.id, note, delivery: { name: recipient, phone, address }, eta: etaOf(carrier), events: [{ at: NOW, text: 'Order created by hand', by: ME.name }] }
    items.forEach(it => { product(it.productId).reserved += it.qty })   // reserve stock right away (demo data is mutable)
    addOrder(o, preset?.chatId); onClose()
    if (preset?.chatId) {
      // order drafted from a chat: stay in the conversation and confirm to the buyer
      const text = `Done! Order #${o.num} is created: ${items.map(it => `${product(it.productId).name} × ${it.qty}`).join(', ')}. Total ${money(sub, 2)}. I’ve reserved it for you.` + (pay === 'unpaid' ? ` You can pay here: pay.mirta.example/${o.num}` : '') + ` Delivery with ${carrier}, expected ${dayLabel(etaOf(carrier))}.`
      if (chats.some(c => c.id === preset.chatId)) sendMessage(preset.chatId, text)
    } else { go('orders'); openOrder(o.id) }
  }
  return (
    <Modal onClose={onClose} title={preset?.chatId ? 'New order from chat' : 'New order'}>
      {preset?.chatId && <div className="hint" style={{ margin: '14px 20px 0' }}><Sparkles size={15} /><span>Filled in from the conversation. Check the items before you create the order.</span></div>}
      <div className="sec col gap16">
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <label className="grow"><span className="label">Customer</span><select className="btn" style={{ width: '100%' }} value={cust} onChange={e => pickCustomer(e.target.value)}>{CUSTOMERS.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label><span className="label">Channel</span><select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId)}>{CHANNEL_IDS.map(c => <option key={c} value={c}>{CHANNELS[c].name}</option>)}</select></label>
        </div>
        <div><span className="label">Items</span>
          <div className="col" style={{ gap: 8 }}>{items.map((it, n) => <div key={n} className="row">
            <select className="btn grow" style={{ minWidth: 0 }} value={it.productId} aria-label="Product" onChange={e => setItem(n, { productId: e.target.value, price: product(e.target.value).price })}>{PRODUCTS.map(p => <option key={p.id} value={p.id}>{p.name} — {money(p.price)}</option>)}</select>
            <div className="seg"><button onClick={() => setItem(n, { qty: Math.max(1, it.qty - 1) })} aria-label="Less"><Minus size={13} /></button><span className="num" style={{ width: 24, textAlign: 'center', lineHeight: '26px' }}>{it.qty}</span><button onClick={() => setItem(n, { qty: it.qty + 1 })} aria-label="More"><Plus size={13} /></button></div>
            {items.length > 1 && <button className="btn ghost icon" onClick={() => setItems(l => l.filter((_, i) => i !== n))} aria-label="Remove item"><Trash2 size={15} /></button>}</div>)}</div>
          <button className="btn sm ghost" style={{ marginTop: 8 }} onClick={() => setItems(l => [...l, { productId: PRODUCTS[l.length % PRODUCTS.length].id, qty: 1, price: PRODUCTS[l.length % PRODUCTS.length].price }])}><Plus size={14} />Add another item</button></div>
        <div><span className="label">Delivery</span>
          <div className="col" style={{ gap: 8 }}>
            <div className="row"><label className="field grow"><input value={recipient} onChange={e => setRecipient(e.target.value)} aria-label="Recipient" placeholder="Recipient" /></label><label className="field grow"><input value={phone} onChange={e => setPhone(e.target.value)} aria-label="Phone" placeholder="Phone" /></label></div>
            <div className="row"><label className="field grow"><input value={address} onChange={e => setAddress(e.target.value)} aria-label="Address or pickup point" placeholder="Address or pickup point" /></label>
              <select className="btn" value={carrier} onChange={e => setCarrier(e.target.value)} aria-label="Carrier">{Object.entries(CARRIERS).map(([k, v]) => <option key={k} value={k}>{k}, {money(v.price, 2)}</option>)}</select></div>
            <div className="row gap6 small muted" data-testid="promise">Arrives by {dayLabel(etaOf(carrier))} with {carrier}.{beforeNewYear(carrier) ? <Badge tone="green" dot={false}>Before New Year</Badge> : <Badge tone="amber" dot={false}>May miss New Year</Badge>}</div>
          </div></div>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <label><span className="label">Payment</span><select className="btn" value={pay} onChange={e => setPay(e.target.value as PayStatus)}>{(['unpaid', 'paid', 'cod'] as PayStatus[]).map(p => <option key={p} value={p}>{p === 'unpaid' && preset?.chatId ? 'Send a pay link in chat' : PAY[p].label}</option>)}</select></label>
          <label className="grow"><span className="label">Note for the warehouse</span><span className="field"><input value={note} onChange={e => setNote(e.target.value)} placeholder="Optional" /></span></label>
        </div>
      </div>
      <div className="sec row"><span className="muted">Total</span><b className="num" style={{ fontSize: 18 }}>{money(sub, 2)}</b><span className="grow" /><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={save}>Create order</button></div>
    </Modal>
  )
}

/** Killer feature 2: what is left from this order after every cost. */
function WhatIsLeft({ o }: { o: Order }) {
  const p = orderProfit(o)
  const parts = [
    { label: 'Goods at cost', v: p.goods, c: 'var(--tone-gray)' },
    { label: `${CHANNELS[o.channel].name} fee`, v: p.fee, c: CHANNELS[o.channel].color },
    { label: 'Delivery cost', v: p.delivery, c: 'var(--tone-blue)' },
    { label: 'Ads share', v: p.ads, c: 'var(--tone-amber)' },
  ]
  const tone = p.profit < 0 ? 'var(--tone-red)' : p.margin < 0.1 ? 'var(--tone-amber)' : 'var(--tone-green)'
  return (
    <div className="sec">
      <div className="row between" style={{ marginBottom: 10 }}><h3>What is left from this order</h3><span className="small muted">{Math.round(p.margin * 100)}% of the total</span></div>
      <div className="left-bar" role="img" aria-label="Order total split into costs and profit">
        {parts.map(x => <i key={x.label} style={{ flexGrow: Math.max(x.v, 0.01), background: x.c }} title={`${x.label}: ${money(x.v, 2)}`} />)}
        {p.profit > 0 && <i style={{ flexGrow: p.profit, background: tone }} title={`Left: ${money(p.profit, 2)}`} />}
      </div>
      <div className="col gap6" style={{ marginTop: 12 }}>
        {parts.map(x => <div key={x.label} className="row between muted"><span className="row gap6"><i className="dot" style={{ background: x.c }} />{x.label}</span><span>−{money(x.v, 2)}</span></div>)}
        <div className="row between" style={{ fontWeight: 650, fontSize: 15, color: tone }}><span className="row gap6"><i className="dot" style={{ background: tone }} />{p.profit < 0 ? 'You lose on this order' : 'You keep'}</span><span>{p.profit < 0 ? '−' : ''}{money(Math.abs(p.profit), 2)}</span></div>
      </div>
      {p.profit < 0 && <p className="small muted" style={{ marginTop: 8 }}>The fee, delivery and ads cost more than the margin on these items.</p>}
    </div>
  )
}
