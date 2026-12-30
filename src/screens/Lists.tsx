import { Fragment, useEffect, useState } from 'react'
import { priceNow, comingIn } from '../stock'
import { Search, LayoutGrid, List, X, Plus, ShieldCheck, ChevronDown, ChevronRight, MessageCircle, PackagePlus, Copy, Users, Upload } from 'lucide-react'
import { TAG_PRESETS, CUSTOMERS, PRODUCTS, CHANNELS, CHANNEL_IDS, money, ago, agoText, allocation, listingSummary, sellingOn, customerSummary, daysLeft, buyerRisk, RISK, restock, restockList, duplicateGroups, newCustomer, customerMatches, dayLabel, clock, type RestockLevel, type DupGroup, type Customer, type ChannelId, type Product, place } from '../data'
import { Listings, AddProducts } from './ProductParts'
import ImportData from './ImportData'
import { can } from '../team'
import { useSort, useStore, Filters, useQuick, QUICK, Avatar, Channel, Thumb, Seg, Badge, Drawer, Modal, StatusBadge, Tag, TagEditor, tagText } from '../ui'
import { t, tn, cur, toShown, fromShown } from '../i18n'

function NewCustomerForm({ onClose, onDone }: { onClose: () => void; onDone: (c: Customer) => void }) {
  const { toast } = useStore()
  const [name, setName] = useState(''), [phone, setPhone] = useState(''), [email, setEmail] = useState(''), [city, setCity] = useState(''), [channel, setChannel] = useState<ChannelId>('instagram'), [err, setErr] = useState('')
  // CUSTOMERS is the shared demo list: the new card is pushed in place, as the import does
  const save = () => { const c = newCustomer(CUSTOMERS, { name, phone, email, city, channel }); if (typeof c === 'string') return setErr(c)
    CUSTOMERS.push(c); toast(t('Customer added: {0}', c.name)); onDone(c) }
  const field = (label: string, v: string, set: (v: string) => void, type = 'text', focus = false) => <label><span className="label">{t(label)}</span><span className="field"><input autoFocus={focus} type={type} value={v} onChange={e => { set(e.target.value); setErr('') }} autoComplete="off" /></span></label>
  return <Modal onClose={onClose} title={t('New customer')}>
    <form noValidate onSubmit={e => { e.preventDefault(); save() }} data-testid="customer-form">
      <div className="sec col gap16">
        {field('Full name', name, setName, 'text', true)}{field('Phone', phone, setPhone, 'tel')}{field('Email', email, setEmail, 'email')}{field('City', city, setCity)}
        <label><span className="label">{t('Came from')}</span><select className="btn" style={{ width: '100%' }} value={channel} onChange={e => setChannel(e.target.value as ChannelId)}>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select></label>
        {err && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t(err)}</span>}
      </div>
      <div className="sec row gap6" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn ghost" onClick={onClose}>{t('Cancel')}</button><button className="btn primary">{t('Save the customer')}</button></div>
    </form>
  </Modal>
}

export function Customers() {
  const { orders, chats, custEdits, patchCustomer, mergeCustomers, openChat, openOrder, newOrder, toast } = useStore()
  const [importing, setImporting] = useState(false), [adding, setAdding] = useState(false)
  const [dupOpen, setDupOpen] = useState(false), [, setSkipped] = useState(0)
  const dups = duplicateGroups(CUSTOMERS).filter(g => !NOT_SAME.has(g.key))
  const tagsOf = (c: Customer) => custEdits[c.id]?.tags ?? c.tags
  const [q, setQ] = useState(''); const [chan, setChan] = useState<ChannelId | ''>(''); const [open, setOpen] = useState<Customer | null>(null)
  const [tag, setTag] = useState('')
  useQuick('customer', () => setAdding(true))
  useQuick('customer-card', () => setOpen(CUSTOMERS.find(c => c.id === QUICK.id) ?? null))
  // the list marks only high risk, so the mark stays rare; the card shows both levels
  const risk = (c: Customer) => { const r = buyerRisk(c.id, orders); return r.level === 'high' && <Badge tone={RISK[r.level].tone} dot={false}>{t(RISK[r.level].label)}</Badge> }
  const allTags = [...new Set([...TAG_PRESETS.map(x => x.name), ...CUSTOMERS.flatMap(tagsOf)])]
  const sort = useSort<Customer>({ name: c => c.name, chan: c => t(CHANNELS[c.channel].name), place, orders: c => c.orders, spent: c => c.spent, last: c => c.lastOrder ?? 0 })
  const list = sort.sorted(CUSTOMERS.filter(c => (c.orders > 0 || c.id[0] === 'i') && (!chan || c.channel === chan) && (!tag || tagsOf(c).includes(tag)) && customerMatches(c, q)).sort((a, b) => b.spent - a.spent))
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 320, minWidth: 180 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search customers')} title={t('Name, phone, email or city')} aria-label={t('Name, phone, email or city')} /></label>
        <Filters n={[chan, tag].filter(Boolean).length}><select className="btn" value={chan} onChange={e => setChan(e.target.value as ChannelId | '')} aria-label={t('First channel')}><option value="">{t('All channels')}</option>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select>
        <select className="btn" value={tag} onChange={e => setTag(e.target.value)} aria-label={t('Tag')}><option value="">{t('Any tag')}</option>{allTags.map(x => <option key={x} value={x}>{tagText(x)}</option>)}</select></Filters>
        <span className="grow" /><span className="small muted num only-d">{list.length} {tn(list.length, 'customer', 'customers')}</span>
        {can('export') && <button className="btn" onClick={() => setImporting(true)}><Upload size={15} />{t('Import')}</button>}
        {dups.length > 0 && <button className="btn" onClick={() => setDupOpen(true)}><Users size={15} />{t('Duplicates')}<span className="count hot">{dups.length}</span></button>}
        <button className="btn primary m-icon" onClick={() => setAdding(true)} aria-label={t('New customer')}><Plus size={15} /><span>{t('New customer')}</span></button>
        {adding && <NewCustomerForm onClose={() => setAdding(false)} onDone={c => { setAdding(false); setOpen(c) }} />}
      </div>
      <div className="grow" style={{ overflow: 'auto' }}>
        <table className="table"><thead><tr>{sort.th('name', t('Customer'))}{sort.th('chan', t('Came from'))}{sort.th('place', t('Location'))}{sort.th('orders', t('Orders'), true)}{sort.th('spent', t('Spent'), true)}{sort.th('last', t('Last order'))}<th>{t('Tags')}</th></tr></thead>
          <tbody>{list.map(c => <tr key={c.id} onClick={() => setOpen(c)}><td><span className="row"><Avatar name={c.name} hue={c.hue} /><span className="row wrap" style={{ gap: '4px 10px' }}><span><span style={{ fontWeight: 550, display: 'block' }}>{c.name}</span><span className="small muted">{c.email}</span></span>{risk(c)}</span></span></td>
            <td><Channel id={c.channel} /></td><td className="muted">{place(c)}</td><td className="num right">{c.orders}</td><td className="num right" style={{ fontWeight: 550 }}>{money(c.spent)}</td><td className="muted">{c.lastOrder ? ago(c.lastOrder) : t('Nothing yet')}</td>
            <td><span className="row wrap gap6">{tagsOf(c).map(x => <Tag key={x} t={x} presets={TAG_PRESETS} />)}</span></td></tr>)}</tbody></table>
        <div className="mlist">{list.map(c => <button key={c.id} className="mrow" onClick={() => setOpen(c)}><Avatar name={c.name} hue={c.hue} size="lg" /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }}>{c.name}</b><b className="num">{money(c.spent)}</b></span>
          <span className="row between small muted"><span>{[c.city, `${c.orders} ${tn(c.orders, 'order', 'orders')}`].filter(Boolean).join(', ')}</span><Channel id={c.channel} label={false} /></span></span></button>)}</div>
      </div>
      {importing && <ImportData kind="customers" onClose={() => setImporting(false)} />}
      {dupOpen && <Modal onClose={() => setDupOpen(false)} title={t('Duplicates')}>
        <div className="sec col" style={{ gap: 16 }} data-testid="duplicates">
          <p className="small muted">{t('Cards with the same phone number or email. Orders, chats, tags and notes move to the card you keep.')}</p>
          {dups.length === 0 ? <p>{t('No duplicates left.')}</p> : dups.map(g => <DupCard key={g.key} g={g} onMerge={keep => mergeCustomers(keep, g.list.map(c => c.id).filter(id => id !== keep))} onSkip={() => { NOT_SAME.add(g.key); setSkipped(n => n + 1) }} />)}
        </div>
      </Modal>}
      {open && <Drawer onClose={() => setOpen(null)}>
        <div className="sec row"><Avatar name={open.name} hue={open.hue} size="lg" /><div className="grow"><h1>{open.name}</h1><div className="small muted">{place(open)}</div></div><button className="btn ghost icon" onClick={() => setOpen(null)} aria-label={t('Close')}><X size={18} /></button></div>
        <div className="body">
          <div className="kpis k3" style={{ border: 0, borderBottom: '1px solid var(--line)', borderRadius: 0 }}>
            <div className="kpi"><div className="small muted">{t('Orders')}</div><div className="big num">{open.orders}</div></div><div className="kpi"><div className="small muted">{t('Spent')}</div><div className="big num">{money(open.spent)}</div></div><div className="kpi" ><div className="small muted">{t('Average')}</div><div className="big num">{money(open.spent / Math.max(open.orders, 1))}</div></div></div>
          <div className="sec kv"><span>{t('Phone')}</span><span className="num">{open.phone}</span><span>{t('Email')}</span><span>{open.email}</span><span>{t('Came from')}</span><span className="row wrap gap6"><Channel id={open.channel} />{open.also?.map(x => <Channel key={x} id={x} />)}</span><span>{t('Tags')}</span><TagEditor tags={tagsOf(open)} presets={TAG_PRESETS} onChange={tags => patchCustomer(open.id, { tags })} /></div>
          {(() => { const g = dups.find(x => x.list.includes(open)); return g && <div className="sec" style={{ paddingBottom: 0 }}><div className="hint t-amber"><Users size={16} /><span className="grow">{t('Looks like the same person as {0}.', g.list.filter(x => x !== open).map(x => x.name).join(', '))}</span><button className="btn sm" onClick={() => { setOpen(null); setDupOpen(true) }}>{t('Review')}</button></div></div> })()}
          {(() => { const s = customerSummary(open.id, orders); return <div className="sec" data-testid="customer-summary"><h3 style={{ marginBottom: 10 }}>{t('What we know')}</h3><div className="kv">
            <span>{t('Last order')}</span><span>{s.last ? agoText(s.last) : <span className="faint">{t('No orders in the list')}</span>}</span>
            <span>{t('Buys most')}</span><span>{s.favourite ? `${t(s.favourite.product.name)} × ${s.favourite.qty}` : <span className="faint">{t('Nothing yet')}</span>}</span>
            <span>{t('Returned, cancelled')}</span><span className="num" style={{ color: s.returned + s.cancelled > 1 ? 'var(--tone-red)' : undefined }}>{t('{0} returned, {1} cancelled', s.returned, s.cancelled)}</span>
            {(() => { const r = buyerRisk(open.id, orders); return r.level !== 'ok' && <><span>{t('Risk')}</span><span data-testid="risk"><Badge tone={RISK[r.level].tone} dot={false}>{t(RISK[r.level].label)}</Badge> <span className="small muted">{t(RISK[r.level].advice)}</span></span></> })()}
            <span>{t('Left after costs')}</span><span className="num" style={{ color: s.profit < 0 ? 'var(--tone-red)' : 'var(--tone-green)' }}>{money(s.profit)}</span>
            {s.addresses.length > 0 && <><span>{t('Delivery')}</span><span className="col gap4">{s.addresses.map(a => <span key={a}>{a}</span>)}</span></>}</div></div> })()}
          <div className="sec" key={open.id}><label><span className="label">{t('Note for the team')}</span><textarea className="field" defaultValue={custEdits[open.id]?.note ?? ''} placeholder={t('For example: prefers InPost lockers, always asks for gift wrap')} aria-label={t('Note for the team')}
            onBlur={e => { const v = e.target.value.trim(); if (v !== (custEdits[open.id]?.note ?? '')) { patchCustomer(open.id, { note: v }); toast(t('Note saved')) } }} /><span className="small faint">{t('The buyer never sees it.')}</span></label></div>
          <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('Orders')}</h3><div className="col" style={{ gap: 8 }}>{orders.filter(o => o.customerId === open.id).map(o => <button key={o.id} className="card row" style={{ padding: '10px 12px', width: '100%' }} onClick={() => { setOpen(null); openOrder(o.id) }}>
            <b className="num" style={{ fontWeight: 550 }}>#{o.num}</b><span className="small muted grow">{ago(o.createdAt)}</span><StatusBadge s={o.status} sub={o.sub} /><span className="num" style={{ width: 70, textAlign: 'right' }}>{money(o.total, 2)}</span></button>)}</div></div>
        </div>
        <div className="sec row" style={{ borderTop: '1px solid var(--line)' }}>{(() => { const ch = chats.find(c => c.customerId === open.id); return ch && <button className="btn" onClick={() => { setOpen(null); openChat(ch.id) }}><MessageCircle size={15} />{t('Open chat')}</button> })()}<span className="grow" /><button className="btn primary" onClick={() => { const id = open.id; setOpen(null); newOrder(id) }}><Plus size={15} /><span className="only-d">{t('New order for {0}', open.name.split(' ')[0])}</span><span className="only-m">{t('New order')}</span></button></div>
      </Drawer>}
    </div>
  )
}

// Groups the user called different people; kept while the app is open.
const NOT_SAME = new Set<string>()
const WHY = { phone: 'Same phone number', email: 'Same email', both: 'Same phone number and email' }

function DupCard({ g, onMerge, onSkip }: { g: DupGroup; onMerge: (keepId: string) => void; onSkip: () => void }) {
  const [keep, setKeep] = useState(g.list[0].id)
  return (
    <div className="col" style={{ gap: 8 }}>
      <b style={{ fontWeight: 600 }}>{t(WHY[g.why])}</b>
      <div className="col" style={{ gap: 8 }} role="radiogroup" aria-label={t('Card to keep')}>{g.list.map(c => <button key={c.id} className={'opt' + (c.id === keep ? ' on' : '')} role="radio" aria-checked={c.id === keep} onClick={() => setKeep(c.id)}>
        <span className="radio" /><Avatar name={c.name} hue={c.hue} /><span className="grow" style={{ minWidth: 0, textAlign: 'left' }}><span className="row gap6"><b style={{ fontWeight: 550 }} className="ellipsis">{c.name}</b><Channel id={c.channel} label={false} /></span>
          <span className="small muted ellipsis" style={{ display: 'block' }}>{[c.phone, c.email].filter(Boolean).join(', ')}</span></span>
        <span className="col small" style={{ alignItems: 'flex-end', flex: 'none' }}><span className="num">{c.orders} {tn(c.orders, 'order', 'orders')}</span><span className="muted num">{money(c.spent)}</span></span></button>)}</div>
      <div className="row wrap" style={{ justifyContent: 'flex-end' }}><button className="btn ghost" onClick={onSkip}>{t('Different people')}</button><button className="btn primary" onClick={() => onMerge(keep)}>{t('Merge, keep the marked card')}</button></div>
    </div>
  )
}

export function Products() {
  const { listings, promos } = useStore()
  const price = (p: Product) => { const now = priceNow(promos, p); return now < p.price ? <><s className="faint small">{money(p.price)}</s> <span style={{ color: 'var(--tone-red)' }} title={t('Promo price')}>{money(now, 2)}</span></> : money(p.price) }
  const [openId, setOpenId] = useState<string | null>(null); const [adding, setAdding] = useState(false); const [attn, setAttn] = useState(false)
  useQuick('product', () => setAdding(true))
  const [buffers, setBuffers] = useState<Record<string, number>>({})
  const [buying, setBuying] = useState(false)
  const { incoming } = useStore(), toBuy = restockList(PRODUCTS, undefined, undefined, comingIn(incoming)).length
  const buf = (p: Product) => buffers[p.id] ?? 3
  const sum = (p: Product) => listingSummary(p, listings, buf(p))
  const shops = (p: Product) => { const s = sum(p); return <Badge tone={s.attention ? 'amber' : s.listed ? 'gray' : 'red'} dot={false}>{s.listed ? t('Active on {0} of {1}', s.active, s.listed) : t('Not listed')}</Badge> }
  const [q, setQ] = useState(''); const [cat, setCat] = useState(''); const [view, setView] = useState<'list' | 'grid'>('list'); const [lowOnly, setLowOnly] = useState(false)
  // a product found in Ctrl K: drop the filters that could hide it, unfold it and bring it into view
  const [found, setFound] = useState('')
  useQuick('product-card', () => { setQ(''); setCat(''); setLowOnly(false); setAttn(false); setView('list'); setOpenId(QUICK.id); setFound(QUICK.id) })
  useEffect(() => { if (!found) return; setFound('')
    for (const el of document.querySelectorAll<HTMLElement>(`[data-product="${found}"]`)) if (el.offsetParent) el.scrollIntoView({ block: 'center' }) }, [found])
  const cats = [...new Set(PRODUCTS.map(p => p.category))]
  const avail = (p: typeof PRODUCTS[0]) => p.stock - p.reserved
  const sort = useSort<Product>({ name: p => t(p.name), price: p => p.price, margin: p => 1 - p.cost / p.price, stock: p => p.stock, reserved: p => p.reserved, sold: p => p.sold30 })
  const list = sort.sorted(PRODUCTS.filter(p => (!cat || p.category === cat) && (!lowOnly || avail(p) < 8) && (!attn || sum(p).attention > 0 || sum(p).listed === 0) && (!q || (p.name + t(p.name) + p.sku).toLowerCase().includes(q.toLowerCase()))))
  const stockBadge = (p: typeof PRODUCTS[0]) => avail(p) <= 0 ? <Badge tone="red">{t('Out of stock')}</Badge> : avail(p) < 8 ? <Badge tone="amber">{t('Low, {0} left', avail(p))}</Badge> : <Badge tone="green">{t('In stock')}</Badge>
  const value = list.reduce((s, p) => s + p.stock * p.cost, 0)
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="toolbar">
        <label className="field grow" style={{ maxWidth: 320, minWidth: 180 }}><Search size={15} /><input value={q} onChange={e => setQ(e.target.value)} placeholder={t('Search products')} title={t('Product name or SKU')} aria-label={t('Product name or SKU')} /></label>
        <Filters n={[cat, lowOnly, attn].filter(Boolean).length}><select className="btn" value={cat} onChange={e => setCat(e.target.value)} aria-label={t('Category')}><option value="">{t('All categories')}</option>{cats.map(c => <option key={c} value={c}>{t(c)}</option>)}</select>
        <button className="btn" onClick={() => setLowOnly(v => !v)} aria-pressed={lowOnly}><span className={'switch' + (lowOnly ? ' on' : '')} style={{ transform: 'scale(.8)' }} />{t('Low stock only')}</button>
        <button className="btn" onClick={() => setAttn(v => !v)} aria-pressed={attn}><span className={'switch' + (attn ? ' on' : '')} style={{ transform: 'scale(.8)' }} />{t('Shops need attention')}</button></Filters>
        <span className="grow" /><span className="small muted num only-d">{list.length} {tn(list.length, 'product', 'products')}{can('money') && ', ' + t('{0} in stock at cost', money(value))}</span>
        <Seg value={view} onChange={setView} options={[{ value: 'list', label: <List size={14} />, title: t('List') }, { value: 'grid', label: <LayoutGrid size={14} />, title: t('Grid') }]} />
        <button className="btn" onClick={() => setBuying(true)}><PackagePlus size={15} />{t('To restock')}{toBuy > 0 && <span className="count hot">{toBuy}</span>}</button>
        <button className="btn primary m-icon" onClick={() => setAdding(true)} aria-label={t('Add products')}><Plus size={15} /><span>{t('Add products')}</span></button>
      </div>
      <div className="grow" style={{ overflow: 'auto' }}>
        {view === 'list' ? <>
          <table className="table"><thead><tr>{sort.th('name', t('Product'))}{sort.th('price', t('Price'), true)}{can('money') && sort.th('margin', t('Margin'), true)}{sort.th('stock', t('Stock'), false, { width: 150 })}{sort.th('reserved', t('Reserved'), true)}{sort.th('sold', t('Sold, 30 days'), true)}<th>{t('Stock and shops')}</th></tr></thead>
            <tbody>{list.map(p => <Fragment key={p.id}><tr data-product={p.id} onClick={() => setOpenId(openId === p.id ? null : p.id)} aria-expanded={openId === p.id}><td><span className="row">{openId === p.id ? <ChevronDown size={15} className="faint" /> : <ChevronRight size={15} className="faint" />}<Thumb name={p.name} hue={p.hue} /><span className="o-cell" style={{ maxWidth: 280 }}><b style={{ fontWeight: 550 }} className="ellipsis" title={t(p.name)}>{t(p.name)}</b><span className="small muted ellipsis">{p.sku}, {t(p.category)}</span></span></span></td>
              <td className="num right" style={{ whiteSpace: 'nowrap' }}>{price(p)}</td>{can('money') && <td className="num right muted">{Math.round((1 - p.cost / priceNow(promos, p)) * 100)}%</td>}
              <td><span className="row"><span className="bar grow"><i style={{ width: Math.min(100, p.stock / 2.4) + '%', background: avail(p) < 8 ? 'var(--tone-amber)' : 'var(--accent)' }} /></span><span className="num" style={{ width: 30, textAlign: 'right' }}>{p.stock}</span></span></td>
              <td className="num right muted">{p.reserved}</td><td className="num right">{p.sold30}</td><td><span className="o-cell" style={{ gap: 4, justifyItems: 'start' }}>{stockBadge(p)}{shops(p)}</span></td></tr>
              {openId === p.id && <tr className="expand"><td colSpan={7}><div className="col" style={{ gap: 18, width: 0, minWidth: '100%' }}>{can('money') && <CostField p={p} />}<Listings p={p} buffer={buf(p)} /><Guard p={p} buffer={buf(p)} onBuffer={v => setBuffers(b => ({ ...b, [p.id]: v }))} /></div></td></tr>}</Fragment>)}</tbody></table>
          <div className="mlist">{list.map(p => <Fragment key={p.id}><button className="mrow" data-product={p.id} onClick={() => setOpenId(openId === p.id ? null : p.id)} aria-expanded={openId === p.id}><Thumb name={p.name} hue={p.hue} /><span className="grow col gap4"><span className="row between"><b style={{ fontWeight: 550 }} className="ellipsis">{t(p.name)}</b><b className="num" style={{ whiteSpace: 'nowrap' }}>{price(p)}</b></span><span className="row between wrap small muted" style={{ gap: '4px 10px' }}><span className="num" style={{ whiteSpace: 'nowrap' }}>{p.sku}, {p.stock} {t('pcs')}</span><span className="row wrap gap6">{stockBadge(p)}{shops(p)}</span></span></span></button>
            {openId === p.id && <div className="mrow expand"><div className="col" style={{ gap: 18, width: '100%' }}>{can('money') && <CostField p={p} />}<Listings p={p} buffer={buf(p)} /><Guard p={p} buffer={buf(p)} onBuffer={v => setBuffers(b => ({ ...b, [p.id]: v }))} /></div></div>}</Fragment>)}</div>
        </> : <div className="pgrid">{list.map(p => <article key={p.id} className="card" style={{ padding: 10 }}><Thumb name={p.name} hue={p.hue} size="lg" /><div style={{ padding: '10px 4px 4px' }}><b style={{ fontWeight: 550 }} className="ellipsis" title={t(p.name)}>{t(p.name)}</b><div className="row between" style={{ marginTop: 6 }}><span className="num" style={{ fontWeight: 600 }}>{money(p.price)}</span><span className="small muted num">{p.stock} {t('pcs')}</span></div><div style={{ marginTop: 8 }}>{stockBadge(p)}</div></div></article>)}</div>}
        {adding && <AddProducts onClose={() => setAdding(false)} />}
        {buying && <RestockPlan onClose={() => setBuying(false)} />}
        {list.length === 0 && <div className="empty"><h2>{t('No products found')}</h2><p style={{ marginTop: 6 }}>{t('Try another category or clear the search.')}</p></div>}
      </div>
    </div>
  )
}

/** The cost of a unit, typed by hand. A purchase still moves it to the average. */
function CostField({ p }: { p: Product }) {
  const { promos, setCost, toast } = useStore()
  const [text, setText] = useState<string | null>(null)   // null: nothing typed, the field shows the card
  const shown = String(+toShown(p.cost).toFixed(2)), v = text ?? shown, n = Number(v.replace(/\s/g, '').replace(',', '.')), cost = fromShown(n)
  const ok = n > 0 && Number.isFinite(n), changed = v.trim() !== shown && !(ok && n === Number(shown)), price = priceNow(promos, p)
  const save = () => { if (!ok || !changed) return; setCost(p.id, cost); setText(null); toast(t('Cost saved: {0}', money(cost, 2))) }
  return <form className="col" style={{ gap: 8, width: '100%' }} data-testid="cost-field" onSubmit={e => { e.preventDefault(); save() }}>
    <div className="row wrap" style={{ gap: '8px 12px' }}>
      <span style={{ fontWeight: 600 }}>{t('Cost of a unit')}</span>
      <label className="field" style={{ width: 130 }}><input className="num" inputMode="decimal" autoComplete="off" value={v} onChange={e => setText(e.target.value)} aria-label={t('Cost of a unit')} aria-invalid={!ok} /><span className="muted">{cur()}</span></label>
      {changed && <><button className="btn primary" disabled={!ok}>{t('Save')}</button><button type="button" className="btn" onClick={() => setText(null)}>{t('Cancel')}</button></>}
      <span className="small num" style={{ color: !ok || cost >= price ? 'var(--tone-red)' : 'var(--text-2)' }}>{!ok ? t('Enter a cost above zero') : cost > price ? t('Below cost: {0} a piece, you lose {1}', money(price, 2), money(cost - price, 2)) : t('{0} left from a sale at {1}', money(price - cost, 2), money(price, 2))}</span>
    </div>
    <span className="small muted">{t('Orders already shipped keep their old cost. The next purchase moves the cost to the average.')}</span>
    <CostHistory id={p.id} />
  </form>
}
/** Who changed the cost, when and by how much, newest first. */
function CostHistory({ id }: { id: string }) {
  const { costLog } = useStore(), [all, setAll] = useState(false), log = costLog.filter(c => c.productId === id)
  return <div className="col" style={{ gap: 6 }} data-testid="cost-history">
    <b style={{ fontWeight: 600 }}>{t('Cost history')}</b>
    {!log.length && <span className="small muted">{t('The cost has not changed yet. Changes by hand, purchases and cancelled purchases will show here.')}</span>}
    {(all ? log : log.slice(0, 5)).map((c, i) => <div key={log.length - i} className="row wrap small" style={{ gap: '2px 12px' }}>
      <span className="num">{money(c.was, 2)} → <b style={{ fontWeight: 600 }}>{money(c.now, 2)}</b></span>
      <span className="num" style={{ color: c.now > c.was ? 'var(--tone-red)' : 'var(--tone-green)' }}>{c.now > c.was ? '+' : '−'}{money(Math.abs(c.now - c.was), 2)}</span>
      <span>{c.why === 'hand' ? t('By hand') : t(c.why === 'undo' ? 'Purchase No. {0} cancelled' : 'Purchase No. {0}', c.num ?? '')}</span>
      <span className="muted">{c.by}, {dayLabel(c.at)}, {clock(c.at)}</span>
    </div>)}
    {!all && log.length > 5 && <button type="button" className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setAll(true)}>{t('Show all: {0}', log.length)}</button>}
  </div>
}

/** Killer feature 3: one stock for every channel, with a safety buffer that pauses automatic channels before the last units sell twice. */
function Guard({ p, buffer, onBuffer }: { p: Product; buffer: number; onBuffer: (v: number) => void }) {
  const { listings, incoming } = useStore()
  const alloc = allocation(p, buffer, sellingOn(p, listings))
  const free = Math.max(p.stock - p.reserved, 0)
  const paused = alloc.filter(a => a.paused)
  return (
    <div className="col" style={{ gap: 12, width: '100%' }} data-testid="stock-guard">
      <div className="row wrap" style={{ gap: '8px 20px' }}>
        <span className="row gap6" style={{ fontWeight: 600 }}><ShieldCheck size={16} style={{ color: 'var(--accent)' }} />{t('Oversell guard')}</span>
        <span className="muted">{t('{0} free to sell ({1} in stock, {2} reserved)', free, p.stock, p.reserved)}, {free > 0 ? t('about {0} {1} at the current pace', daysLeft(p), tn(daysLeft(p), 'day', 'days')) : t('nothing left to sell')}</span>
      </div>
      {(() => { const r = restock(p, undefined, undefined, comingIn(incoming)[p.id]); return r.level !== 'ok' && <div className={'hint t-' + LEVEL[r.level].tone} data-testid="restock-hint"><PackagePlus size={15} /><span>{t(LEVEL[r.level].label)}: {t('order {0} pcs to cover 14 days of delivery and 30 days of sales.', r.order)}</span></div> })()}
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

const LEVEL: Record<Exclude<RestockLevel, 'ok'>, { label: string; tone: string }> = { out: { label: 'Sold out', tone: 'red' }, now: { label: 'Order now', tone: 'red' }, soon: { label: 'Order this week', tone: 'amber' } }

/** Restock forecast: what runs out before a new delivery can arrive, and how much to order. */
function RestockPlan({ onClose }: { onClose: () => void }) {
  const { toast, go, incoming } = useStore()
  const [lead, setLead] = useState(14), [cover, setCover] = useState(30)
  const list = restockList(PRODUCTS, lead, cover, comingIn(incoming)), total = list.reduce((s, x) => s + x.r.cost, 0)
  const num = (label: string, v: number, set: (n: number) => void) => <label className="row gap6"><span className="muted">{t(label)}</span><input className="field num" style={{ width: 64 }} type="number" min={1} max={120} value={v} onChange={e => set(Math.min(120, Math.max(1, Number(e.target.value) || 1)))} /><span className="muted">{tn(v, 'day', 'days')}</span></label>
  const lines = list.filter(x => x.r.order > 0).map(x => ({ productId: x.p.id, qty: x.r.order, cost: x.p.cost }))
  const receive = () => { QUICK.open = 'receive'; QUICK.lines = lines; onClose(); go('transfers') }
  const copy = () => { navigator.clipboard?.writeText(list.map(x => `${x.p.sku}\t${t(x.p.name)}\t${x.r.order}`).join('\n')).catch(() => { }); toast(t('List copied: SKU, name, quantity')) }
  return (
    <Modal onClose={onClose} title={t('To restock')}>
      <div className="sec row wrap" style={{ gap: '8px 20px' }}>{num('Delivery from the supplier takes', lead, setLead)}{num('Order enough for', cover, setCover)}</div>
      <div className="sec" style={{ paddingTop: 0 }} data-testid="restock">
        {list.length === 0 ? <p className="muted">{t('Nothing runs out before a new delivery can arrive.')}</p> : <div className="col" style={{ gap: 8 }}>{list.map(({ p, r }) => { const lv = LEVEL[r.level as Exclude<RestockLevel, 'ok'>]; return <div key={p.id} className="card row" style={{ padding: '10px 12px' }}>
          <Thumb name={p.name} hue={p.hue} /><span className="grow" style={{ minWidth: 0 }}><b style={{ fontWeight: 550, display: 'block' }} className="ellipsis">{t(p.name)}</b>
            <span className="small muted">{r.free === 0 ? t('nothing left to sell') : r.days < 1 ? t('{0} left, less than a day', r.free) : t('{0} left, about {1} {2}', r.free, r.days, tn(r.days, 'day', 'days'))}, {t('{0} a day', r.perDay.toFixed(1))}{r.coming > 0 && ', ' + t('{0} on the way', r.coming)}</span>
            <span className="row gap6" style={{ marginTop: 4 }}><Badge tone={lv.tone} dot={false}>{t(lv.label)}</Badge></span></span>
          <span className="col" style={{ alignItems: 'flex-end', flex: 'none' }}><b className="num" style={{ fontWeight: 600 }}>{r.order} {t('pcs')}</b>{can('money') && <span className="small muted num">{money(r.cost)}</span>}</span></div> })}</div>}
      </div>
      <div className="sec row wrap"><span className="small muted" style={{ flexBasis: '100%' }}>{t('Forecast from sales of the last 30 days, without seasons. Nothing is sent to a supplier.')}</span>
        {list.length > 0 && can('money') ? <b className="num grow">{t('{0} at cost', money(total))}</b> : <span className="grow" />}<button className="btn" onClick={onClose}>{t('Close')}</button>{list.length > 0 && <button className="btn" onClick={copy}><Copy size={15} />{t('Copy list')}</button>}{lines.length > 0 && can('stock') && <button className="btn primary" onClick={receive}><PackagePlus size={15} />{t('Make a purchase')}</button>}</div>
    </Modal>
  )
}
