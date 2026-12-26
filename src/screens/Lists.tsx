import { Fragment, useState } from 'react'
import { Search, LayoutGrid, List, X, Plus, ShieldCheck, ChevronDown, ChevronRight, MessageCircle } from 'lucide-react'
import { TAG_PRESETS, CUSTOMERS, PRODUCTS, CHANNELS, CHANNEL_IDS, money, ago, agoText, allocation, listingSummary, sellingOn, customerSummary, daysLeft, type Customer, type ChannelId, type Product } from '../data'
import { Listings, AddProducts } from './ProductParts'
import { useStore, Avatar, Channel, Thumb, Seg, Badge, Drawer, StatusBadge, Tag, TagEditor, tagText } from '../ui'
import { t, tn } from '../i18n'

export function Customers() {
  const { orders, chats, custEdits, patchCustomer, openChat, openOrder, newOrder, toast } = useStore()
  const tagsOf = (c: Customer) => custEdits[c.id]?.tags ?? c.tags
  const [q, setQ] = useState(''); const [chan, setChan] = useState<ChannelId | ''>(''); const [open, setOpen] = useState<Customer | null>(null)
  const [tag, setTag] = useState('')
  const allTags = [...new Set([...TAG_PRESETS.map(x => x.name), ...CUSTOMERS.flatMap(tagsOf)])]
  const list = CUSTOMERS.filter(c => c.orders > 0 && (!chan || c.channel === chan) && (!tag || tagsOf(c).includes(tag)) && (!q || (c.name + c.email + c.city).toLowerCase().includes(q.toLowerCase()))).sort((a, b) => b.spent - a.spent)
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 320, minWidth: 180 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Name, email or city')} aria-label={t('Search customers')} /></label>
        <select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId | '')} aria-label={t('First channel')}><option value="">{t('All channels')}</option>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select>
        <select className="btn" value={tag} onChange={e => setTag(e.target.value)} aria-label={t('Tag')}><option value="">{t('Any tag')}</option>{allTags.map(x => <option key={x} value={x}>{tagText(x)}</option>)}</select>
        <span className="grow" /><span className="small muted num only-d">{list.length} {tn(list.length, 'customer', 'customers')}</span>
      </div>
      <div className="grow" style={{ overflow: 'auto' }}>
        <table className="table"><thead><tr><th>{t('Customer')}</th><th>{t('Came from')}</th><th>{t('Location')}</th><th className="right">{t('Orders')}</th><th className="right">{t('Spent')}</th><th>{t('Last order')}</th><th>{t('Tags')}</th></tr></thead>
          <tbody>{list.map(c => <tr key={c.id} onClick={() => setOpen(c)}><td><span className="row"><Avatar name={c.name} hue={c.hue} /><span><span style={{ fontWeight: 550, display: 'block' }}>{c.name}</span><span className="small muted">{c.email}</span></span></span></td>
            <td><Channel id={c.channel} /></td><td className="muted">{c.city}, {c.country}</td><td className="num right">{c.orders}</td><td className="num right" style={{ fontWeight: 550 }}>{money(c.spent)}</td><td className="muted">{ago(c.lastOrder)}</td>
            <td><span className="row wrap gap6">{tagsOf(c).map(x => <Tag key={x} t={x} presets={TAG_PRESETS} />)}</span></td></tr>)}</tbody></table>
        <div className="mlist">{list.map(c => <button key={c.id} className="mrow" onClick={() => setOpen(c)}><Avatar name={c.name} hue={c.hue} size="lg" /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }}>{c.name}</b><b className="num">{money(c.spent)}</b></span>
          <span className="row between small muted"><span>{c.city}, {c.orders} {tn(c.orders, 'order', 'orders')}</span><Channel id={c.channel} label={false} /></span></span></button>)}</div>
      </div>
      {open && <Drawer onClose={() => setOpen(null)}>
        <div className="sec row"><Avatar name={open.name} hue={open.hue} size="lg" /><div className="grow"><h1>{open.name}</h1><div className="small muted">{open.city}, {open.country}</div></div><button className="btn ghost icon" onClick={() => setOpen(null)} aria-label={t('Close')}><X size={18} /></button></div>
        <div className="body">
          <div className="kpis k3" style={{ border: 0, borderBottom: '1px solid var(--line)', borderRadius: 0 }}>
            <div className="kpi"><div className="small muted">{t('Orders')}</div><div className="big num">{open.orders}</div></div><div className="kpi"><div className="small muted">{t('Spent')}</div><div className="big num">{money(open.spent)}</div></div><div className="kpi" ><div className="small muted">{t('Average')}</div><div className="big num">{money(open.spent / Math.max(open.orders, 1))}</div></div></div>
          <div className="sec kv"><span>{t('Phone')}</span><span className="num">{open.phone}</span><span>{t('Email')}</span><span>{open.email}</span><span>{t('Came from')}</span><span><Channel id={open.channel} /></span><span>{t('Tags')}</span><TagEditor tags={tagsOf(open)} presets={TAG_PRESETS} onChange={tags => patchCustomer(open.id, { tags })} /></div>
          {(() => { const s = customerSummary(open.id, orders); return <div className="sec" data-testid="customer-summary"><h3 style={{ marginBottom: 10 }}>{t('What we know')}</h3><div className="kv">
            <span>{t('Last order')}</span><span>{s.last ? agoText(s.last) : <span className="faint">{t('No orders in the list')}</span>}</span>
            <span>{t('Buys most')}</span><span>{s.favourite ? `${t(s.favourite.product.name)} × ${s.favourite.qty}` : <span className="faint">{t('Nothing yet')}</span>}</span>
            <span>{t('Returned, cancelled')}</span><span className="num" style={{ color: s.returned + s.cancelled > 1 ? 'var(--tone-red)' : undefined }}>{t('{0} returned, {1} cancelled', s.returned, s.cancelled)}</span>
            <span>{t('Left after costs')}</span><span className="num" style={{ color: s.profit < 0 ? 'var(--tone-red)' : 'var(--tone-green)' }}>{money(s.profit)}</span>
            {s.addresses.length > 0 && <><span>{t('Delivery')}</span><span className="col gap4">{s.addresses.map(a => <span key={a}>{a}</span>)}</span></>}</div></div> })()}
          <div className="sec" key={open.id}><label><span className="label">{t('Note for the team')}</span><textarea className="field" defaultValue={custEdits[open.id]?.note ?? ''} placeholder={t('For example: prefers InPost lockers, always asks for gift wrap')} aria-label={t('Note for the team')}
            onBlur={e => { const v = e.target.value.trim(); if (v !== (custEdits[open.id]?.note ?? '')) { patchCustomer(open.id, { note: v }); toast(t('Note saved')) } }} /><span className="small faint">{t('The buyer never sees it.')}</span></label></div>
          <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('Orders')}</h3><div className="col" style={{ gap: 8 }}>{orders.filter(o => o.customerId === open.id).map(o => <button key={o.id} className="card row" style={{ padding: '10px 12px', width: '100%' }} onClick={() => { setOpen(null); openOrder(o.id) }}>
            <b className="num" style={{ fontWeight: 550 }}>#{o.num}</b><span className="small muted grow">{ago(o.createdAt)}</span><StatusBadge s={o.status} /><span className="num" style={{ width: 70, textAlign: 'right' }}>{money(o.total, 2)}</span></button>)}</div></div>
        </div>
        <div className="sec row" style={{ borderTop: '1px solid var(--line)' }}>{(() => { const ch = chats.find(c => c.customerId === open.id); return ch && <button className="btn" onClick={() => { setOpen(null); openChat(ch.id) }}><MessageCircle size={15} />{t('Open chat')}</button> })()}<span className="grow" /><button className="btn primary" onClick={() => { const id = open.id; setOpen(null); newOrder(id) }}><Plus size={15} />{t('New order for {0}', open.name.split(' ')[0])}</button></div>
      </Drawer>}
    </div>
  )
}

export function Products() {
  const { listings } = useStore()
  const [openId, setOpenId] = useState<string | null>(null); const [adding, setAdding] = useState(false); const [attn, setAttn] = useState(false)
  const [buffers, setBuffers] = useState<Record<string, number>>({})
  const buf = (p: Product) => buffers[p.id] ?? 3
  const sum = (p: Product) => listingSummary(p, listings, buf(p))
  const shops = (p: Product) => { const s = sum(p); return <Badge tone={s.attention ? 'amber' : s.listed ? 'gray' : 'red'} dot={false}>{s.listed ? t('Active on {0} of {1}', s.active, s.listed) : t('Not listed')}</Badge> }
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [view, setView] = useState<'list' | 'grid'>('list'); const [lowOnly, setLowOnly] = useState(false)
  const cats = [...new Set(PRODUCTS.map(p => p.category))]
  const avail = (p: typeof PRODUCTS[0]) => p.stock - p.reserved
  const list = PRODUCTS.filter(p => (!cat || p.category === cat) && (!lowOnly || avail(p) < 8) && (!attn || sum(p).attention > 0 || sum(p).listed === 0) && (!q || (p.name + t(p.name) + p.sku).toLowerCase().includes(q.toLowerCase())))
  const stockBadge = (p: typeof PRODUCTS[0]) => avail(p) <= 0 ? <Badge tone="red">{t('Out of stock')}</Badge> : avail(p) < 8 ? <Badge tone="amber">{t('Low, {0} left', avail(p))}</Badge> : <Badge tone="green">{t('In stock')}</Badge>
  const value = list.reduce((s, p) => s + p.stock * p.cost, 0)
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 320, minWidth: 180 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Product name or SKU')} aria-label={t('Search products')} /></label>
        <select className="btn" value={cat} onChange={e => setCat(e.target.value)} aria-label={t('Category')}><option value="">{t('All categories')}</option>{cats.map(c => <option key={c} value={c}>{t(c)}</option>)}</select>
        <button className="btn" onClick={() => setLowOnly(v => !v)} aria-pressed={lowOnly}><span className={'switch' + (lowOnly ? ' on' : '')} style={{ transform: 'scale(.8)' }} />{t('Low stock only')}</button>
        <button className="btn" onClick={() => setAttn(v => !v)} aria-pressed={attn}><span className={'switch' + (attn ? ' on' : '')} style={{ transform: 'scale(.8)' }} />{t('Shops need attention')}</button>
        <span className="grow" /><span className="small muted num only-d">{list.length} {tn(list.length, 'product', 'products')}, {t('{0} in stock at cost', money(value))}</span>
        <Seg value={view} onChange={setView} options={[{ value: 'list', label: <List size={14} />, title: t('List') }, { value: 'grid', label: <LayoutGrid size={14} />, title: t('Grid') }]} />
        <button className="btn primary" onClick={() => setAdding(true)}><Plus size={15} />{t('Add products')}</button>
      </div>
      <div className="grow" style={{ overflow: 'auto' }}>
        {view === 'list' ? <>
          <table className="table"><thead><tr><th>{t('Product')}</th><th>{t('SKU')}</th><th>{t('Category')}</th><th className="right">{t('Price')}</th><th className="right">{t('Margin')}</th><th style={{ width: 200 }}>{t('Stock')}</th><th className="right">{t('Reserved')}</th><th className="right">{t('Sold, 30 days')}</th><th>{t('Stock and shops')}</th></tr></thead>
            <tbody>{list.map(p => <Fragment key={p.id}><tr onClick={() => setOpenId(openId === p.id ? null : p.id)} aria-expanded={openId === p.id}><td><span className="row">{openId === p.id ? <ChevronDown size={15} className="faint" /> : <ChevronRight size={15} className="faint" />}<Thumb name={p.name} hue={p.hue} /><b style={{ fontWeight: 550 }}>{t(p.name)}</b></span></td><td className="muted num">{p.sku}</td><td className="muted">{t(p.category)}</td>
              <td className="num right">{money(p.price)}</td><td className="num right muted">{Math.round((1 - p.cost / p.price) * 100)}%</td>
              <td><span className="row"><span className="bar grow"><i style={{ width: Math.min(100, p.stock / 2.4) + '%', background: avail(p) < 8 ? 'var(--tone-amber)' : 'var(--accent)' }} /></span><span className="num" style={{ width: 30, textAlign: 'right' }}>{p.stock}</span></span></td>
              <td className="num right muted">{p.reserved}</td><td className="num right">{p.sold30}</td><td><span className="row gap6">{stockBadge(p)}{shops(p)}</span></td></tr>
              {openId === p.id && <tr className="expand"><td colSpan={9}><div className="col" style={{ gap: 18, width: 0, minWidth: '100%' }}><Listings p={p} buffer={buf(p)} /><Guard p={p} buffer={buf(p)} onBuffer={v => setBuffers(b => ({ ...b, [p.id]: v }))} /></div></td></tr>}</Fragment>)}</tbody></table>
          <div className="mlist">{list.map(p => <Fragment key={p.id}><button className="mrow" onClick={() => setOpenId(openId === p.id ? null : p.id)} aria-expanded={openId === p.id}><Thumb name={p.name} hue={p.hue} /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{t(p.name)}</b><b className="num">{money(p.price)}</b></span><span className="row between small muted"><span className="num">{p.sku}, {p.stock} {t('pcs')}</span><span className="row gap6">{stockBadge(p)}{shops(p)}</span></span></span></button>
            {openId === p.id && <div className="mrow expand"><div className="col" style={{ gap: 18, width: '100%' }}><Listings p={p} buffer={buf(p)} /><Guard p={p} buffer={buf(p)} onBuffer={v => setBuffers(b => ({ ...b, [p.id]: v }))} /></div></div>}</Fragment>)}</div>
        </> : <div className="pgrid">{list.map(p => <article key={p.id} className="card" style={{ padding: 10 }}><Thumb name={p.name} hue={p.hue} size="lg" /><div style={{ padding: '10px 4px 4px' }}><b style={{ fontWeight: 550 }} className="ellipsis" title={t(p.name)}>{t(p.name)}</b><div className="row between" style={{ marginTop: 6 }}><span className="num" style={{ fontWeight: 600 }}>{money(p.price)}</span><span className="small muted num">{p.stock} {t('pcs')}</span></div><div style={{ marginTop: 8 }}>{stockBadge(p)}</div></div></article>)}</div>}
        {adding && <AddProducts onClose={() => setAdding(false)} />}
        {list.length === 0 && <div className="empty"><h2>{t('No products found')}</h2><p style={{ marginTop: 6 }}>{t('Try another category or clear the search.')}</p></div>}
      </div>
    </div>
  )
}

/** Killer feature 3: one stock for every channel, with a safety buffer that pauses automatic channels before the last units sell twice. */
function Guard({ p, buffer, onBuffer }: { p: Product; buffer: number; onBuffer: (v: number) => void }) {
  const { listings } = useStore()
  const alloc = allocation(p, buffer, sellingOn(p, listings))
  const free = Math.max(p.stock - p.reserved, 0)
  const paused = alloc.filter(a => a.paused)
  return (
    <div className="col" style={{ gap: 12, width: '100%' }} data-testid="stock-guard">
      <div className="row wrap" style={{ gap: '8px 20px' }}>
        <span className="row gap6" style={{ fontWeight: 600 }}><ShieldCheck size={16} style={{ color: 'var(--accent)' }} />{t('Oversell guard')}</span>
        <span className="muted">{t('{0} free to sell ({1} in stock, {2} reserved)', free, p.stock, p.reserved)}, {free > 0 ? t('about {0} {1} at the current pace', daysLeft(p), tn(daysLeft(p), 'day', 'days')) : t('nothing left to sell')}</span>
      </div>
      <div className="alloc">
        {alloc.map(a => <div key={a.id} className={'alloc-c' + (a.paused ? ' paused' : '')}><Channel id={a.id} label={false} /><span>{t(CHANNELS[a.id].name)}</span>
          <b style={{ fontWeight: 600 }}>{a.paused ? t('Paused') : a.qty}</b>{!a.auto && <span className="small faint">{t('sold in chat')}</span>}</div>)}
      </div>
      <label className="row wrap" style={{ gap: '8px 12px' }}>
        <span>{t('Keep back')}</span>
        <input type="range" min={0} max={10} value={buffer} onChange={e => onBuffer(Number(e.target.value))} aria-label={t('Safety buffer for {0}', t(p.name))} />
        <b style={{ fontWeight: 600, minWidth: 60 }}>{buffer} {tn(buffer, 'unit', 'units')}</b>
        <span className="small muted">{t('Marketplaces and storefronts stop selling when only this many are left. Chat sales continue, because a person confirms them.')}</span>
      </label>
      {paused.length > 0 && <div className="hint"><ShieldCheck size={15} /><span>{t('Taken off sale on {0}: only {1} left. They switch back on when stock arrives.', paused.map(a => t(CHANNELS[a.id].name)).join(', '), free)}</span></div>}
    </div>
  )
}
