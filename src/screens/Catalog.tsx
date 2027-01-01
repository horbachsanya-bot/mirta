import { can } from '../team'
// Catalog next to Products: stock by warehouse, warehouses, stock-taking, transfers. Rules and demo data: src/stock.ts.
import { useState } from 'react'
import { ArrowRight, ArrowLeftRight, ClipboardCheck, PackagePlus, Pencil, Percent, Plus, Trash2, Truck, Undo2, X } from 'lucide-react'
import { t, tn, cur, toShown, fromShown, homeCur, RATES, SIGN, type BuyCur } from '../i18n'
import { tp } from './Insights'
import { inUse, lowAt, PRODUCTS, GONE, families, NOW, DAY, money, dayLabel, clock, type Product } from '../data'
import { useStore, useQuick, QUICK, Filters, Badge, freeText, Seg, Modal } from '../ui'
import { WAREHOUSES, MAIN, ROAD, onRoad, reservedAt, freeAt, goodUnits, openWh, newWarehouse, editWarehouse, whyKeep, whOf as wh, SOURCES, averageCost, atRate, lastPurchase, comingIn, isOverdue, qtyAt, whStats, countDiff, promoState, promoPrice, promoProducts, codeOver, codeSpent, type PromoCode, type Warehouse, type Transfer, type Line, type Incoming, type StockCount, type Promo } from '../stock'
import { Rows, Page, Body, Find, Demo, has } from './Work'

const prod = (id: string) => [...PRODUCTS, ...GONE].find(p => p.id === id)   // old transfers and counts may name a removed one
const goods = (lines: { productId: string; qty?: number }[]) => lines.map(l => t(prod(l.productId)?.name ?? '') + (l.qty ? ' × ' + l.qty : '')).join(', ')
const when = (at: number) => <span className="muted num">{dayLabel(at)}, {clock(at)}</span>
const Name = ({ p }: { p: Product }) => <span><span style={{ fontWeight: 550, display: 'block' }}>{t(p.name)}</span><span className="small muted num">{p.sku}</span></span>
const fromName = (id: string) => t(SOURCES[id] ?? wh(id).name)
const WhSelect = ({ v, set, label, all, sources }: { v: string; set: (s: string) => void; label: string; all?: boolean; sources?: boolean }) =>
  <select className="btn" value={v} onChange={e => set(e.target.value)} aria-label={t(label)}>{all && <option value="">{t('All warehouses')}</option>}{openWh().map(w => <option key={w.id} value={w.id}>{t(w.name)}</option>)}{sources && Object.keys(SOURCES).map(k => <option key={k} value={k}>{t(SOURCES[k])}</option>)}</select>

export function Stock() {
  const { extra, orders, go, incoming } = useStore(), coming = comingIn(incoming), [q, setQ] = useState(''), [w, setW] = useState(''), [low, setLow] = useState(false)
  // one warehouse picked: its own reserve and free units, otherwise those of the shop
  const kept = (p: Product, x = w) => x ? reservedAt(p, x, orders) : p.reserved, free = (p: Product) => w ? freeAt(p, w, extra, orders) : p.stock - p.reserved
  const shown = openWh().filter(x => !w || x.id === w)
  const list = PRODUCTS.filter(p => has(t(p.name) + p.name + p.sku, q) && (!low || inUse(p) && free(p) < lowAt(p)) && (!w || qtyAt(p, w, extra) > 0))
  const units = list.reduce((s, p) => s + shown.reduce((a, x) => a + qtyAt(p, x.id, extra), 0), 0)
  return <Page><div className="toolbar"><Find q={q} set={setQ} hint="Product name or SKU" short="Search products" /><Filters n={[w, low].filter(Boolean).length}><WhSelect v={w} set={setW} label="Warehouse" all />
    <button className="btn" onClick={() => setLow(v => !v)} aria-pressed={low}><span className={'switch' + (low ? ' on' : '')} style={{ transform: 'scale(.8)' }} />{t('Low stock only')}</button></Filters>
    <span className="grow" /><span className="small muted num only-d">{t('{0} units, {1} products', units, list.length)}</span>
    <button className="btn primary" onClick={() => { QUICK.open = 'receive'; go('transfers') }}><PackagePlus size={15} />{t('Receive goods')}</button></div>
    <Body><Rows<Product> rows={list} id={p => p.id} none="No product matches" cols={[
      { h: 'Product', c: p => <><Name p={p} />{coming[p.id] > 0 && <span className="small num" style={{ color: 'var(--accent)', display: 'block' }}>{t('{0} on the way', coming[p.id])}</span>}{qtyAt(p, ROAD, extra) > 0 && <span className="small num muted" style={{ display: 'block' }}>{t('{0} between warehouses', qtyAt(p, ROAD, extra))}</span>}</>, s: p => t(p.name) },
      ...shown.map(x => ({ h: x.name, right: true, lab: true, c: (p: Product) => <>{qtyAt(p, x.id, extra) || <span className="faint">0</span>}{!w && kept(p, x.id) > 0 && <span className="small muted" style={{ display: 'block' }}>{t('{0} reserved', kept(p, x.id))}</span>}</>, s: (p: Product) => qtyAt(p, x.id, extra) })),
      ...(w ? [] : [{ h: 'In all warehouses', right: true, lab: true, c: (p: Product) => <b style={{ fontWeight: 550 }}>{p.stock}</b>, s: (p: Product) => p.stock }]),
      { h: 'Reserved', right: true, lab: true, c: p => kept(p), s: p => kept(p) },
      { h: 'Free to sell', right: true, lab: true, c: p => free(p) <= 0 ? <Badge tone="red" dot={false}>{freeText(free(p))}</Badge> : free(p) < 8 ? <Badge tone="amber" dot={false}>{free(p)}</Badge> : free(p), s: free },
    ]} /></Body></Page>
}

function WarehouseForm({ w, onClose }: { w?: Warehouse; onClose: () => void }) {
  const { extra, orders, incoming, transfers, toast } = useStore()
  const [name, setName] = useState(w ? t(w.name) : ''), [city, setCity] = useState(w ? t(w.city) : ''), [note, setNote] = useState(w?.note ? t(w.note) : ''), [err, setErr] = useState('')
  const stays = w && whyKeep(w, PRODUCTS, extra, orders, incoming, transfers)
  // WAREHOUSES is the shared demo list, like PRODUCTS: changed in place
  const save = () => { const x = { name, city, note }, r = w ? editWarehouse(WAREHOUSES, w, x) : newWarehouse(WAREHOUSES, x); if (typeof r === 'string') return setErr(r)
    if (w) { Object.assign(w, r); toast(t('Warehouse saved: {0}', t(r.name))) } else { WAREHOUSES.push(r); toast(t('Warehouse added: {0}', r.name)) }
    onClose() }
  const remove = () => { w!.removed = true; toast(t('Warehouse removed: {0}', t(w!.name))); onClose() }
  return <Modal onClose={onClose} title={t(w ? 'Edit the warehouse' : 'New warehouse')}>
    <form noValidate onSubmit={e => { e.preventDefault(); save() }} data-testid="warehouse-form">
      <div className="sec col gap16">
        <label><span className="label">{t('Name')}</span><span className="field"><input autoFocus value={name} onChange={e => { setName(e.target.value); setErr('') }} autoComplete="off" /></span></label>
        <label><span className="label">{t('City')}</span><span className="field"><input value={city} onChange={e => { setCity(e.target.value); setErr('') }} autoComplete="off" /></span></label>
        <label><span className="label">{t('What it is for')}</span><span className="field"><input value={note} onChange={e => setNote(e.target.value)} placeholder={t('Optional')} autoComplete="off" /></span></label>
        {err && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t(err)}</span>}
        {stays && <span className="small muted">{t(stays)}</span>}
      </div>
      <div className="sec row gap6" style={{ justifyContent: 'flex-end' }}>{w && !stays && <button type="button" className="btn ghost" style={{ marginRight: 'auto' }} onClick={remove}><Trash2 size={15} />{t('Remove')}</button>}
        <button type="button" className="btn ghost" onClick={onClose}>{t('Cancel')}</button><button className="btn primary">{t(w ? 'Save the warehouse' : 'Add the warehouse')}</button></div>
    </form>
  </Modal>
}

export function Warehouses() {
  const { extra, orders, go } = useStore()
  const [form, setForm] = useState<Warehouse | 'new' | null>(null)
  const rows = openWh().map(w => ({ w, s: whStats(w.id, PRODUCTS, extra), kept: PRODUCTS.reduce((n, p) => n + reservedAt(p, w.id, orders), 0) }))
  return <Page><div className="toolbar"><Demo>Demo: warehouses are kept while the app is open. Click one to edit it.</Demo><span className="grow" />
    <button className="btn" onClick={() => setForm('new')}><Plus size={15} />{t('New warehouse')}</button>
    <button className="btn" onClick={() => go('stocktake')}><ClipboardCheck size={15} />{t('Count the stock')}</button>
    <button className="btn primary" onClick={() => go('transfers')}><ArrowLeftRight size={15} />{t('Move goods')}</button></div>
    <Body><Rows<{ w: Warehouse; s: ReturnType<typeof whStats>; kept: number }> rows={rows} id={r => r.w.id} onOpen={r => setForm(r.w)} none="No warehouses yet" cols={[
      { h: 'Warehouse', c: r => <span><span style={{ fontWeight: 550, display: 'block' }}>{t(r.w.name)}{r.w.id === MAIN && <span style={{ marginLeft: 8 }}><Badge tone="blue" dot={false}>{t('Ships by default')}</Badge></span>}</span><span className="small muted">{t(r.w.note)}</span></span>, s: r => t(r.w.name) },
      { h: 'City', c: r => <span className="muted">{t(r.w.city)}</span>, s: r => t(r.w.city) },
      { h: 'Products', right: true, lab: true, c: r => r.s.skus, s: r => r.s.skus },
      { h: 'Units', right: true, lab: true, c: r => r.s.units, s: r => r.s.units },
      { h: 'Reserved', right: true, lab: true, c: r => r.kept, s: r => r.kept },
      ...(can('money') ? [{ h: 'Value at cost', right: true, c: (r: typeof rows[0]) => <b style={{ fontWeight: 550 }}>{money(r.s.value)}</b>, s: (r: typeof rows[0]) => r.s.value }] : []),
    ]} /></Body>{form && <WarehouseForm w={form === 'new' ? undefined : form} onClose={() => setForm(null)} />}</Page>
}

// the last rate typed for a currency is offered next time; kept while the app is open
const LAST_RATE: Partial<Record<BuyCur, string>> = {}
const rateOf = (c: BuyCur) => LAST_RATE[c] ?? String(+(1 / RATES[c]).toFixed(2))
const byHand = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.')), inCur = (cost: number, c: BuyCur) => String(+(cost / byHand(rateOf(c))).toFixed(2))

export function Transfers() {
  const { extra, orders, transfers, moveStock, sendStock, arriveStock, returnStock, incoming, orderGoods, setDue, dropIncoming, toast } = useStore(), last = lastPurchase(transfers)
  const [from, setFrom] = useState(MAIN), [to, setTo] = useState(openWh()[1]?.id ?? ''), [pid, setPid] = useState(''), [qty, setQty] = useState(''), [price, setPrice] = useState(''), [bcur, setBcur] = useState<BuyCur>(homeCur), [rate, setRate] = useState('')
  const [undoing, setUndoing] = useState(false)
  const [draft, setDraft] = useState<Line[]>([])   // goods already added; the fields hold one more
  const [arrived, setArrived] = useState('')   // the supplier order being received in the form
  const receive = from in SOURCES, road = onRoad(transfers)
  const [part, setPart] = useState<{ id: string; n: string[] } | null>(null)   // the transfer that came in part and what came of each product
  const left = (x: Product) => receive ? qtyAt(x, to, extra) : freeAt(x, from, extra, orders)   // what orders wait for does not leave
  useQuick('receive', () => { setFrom('purchase'); setTo(MAIN); setPid(''); setArrived(''); setDraft(QUICK.lines); QUICK.lines = [] })
  // goods from outside may be of any product, also one that has run out; a product is picked once
  const p = prod(pid), there = (receive ? PRODUCTS : PRODUCTS.filter(x => left(x) > 0)).filter(x => !draft.some(l => l.productId === x.id))
  const buy = from === 'purchase', n = Number(qty), abroad = bcur !== 'UAH'
  const same = !!p && price === inCur(p.cost, bcur) && rate === rateOf(bcur), cost = same ? p.cost : atRate(byHand(price), abroad ? byHand(rate) : 1)   // an untouched price is the cost on the card, to the kopiyka
  const filled = !!pid && !!qty && (!buy || cost >= 0), all: Line[] = filled ? [...draft, { productId: pid, qty: n, ...(buy ? { cost, ...(abroad && cost > 0 ? { buy: { cur: bcur, price: byHand(price), rate: byHand(rate) } } : {}) } : {}) }] : draft
  const ready = !!to && all.length > 0 && (filled || !pid), nextCost = p ? averageCost(p, n, cost) : 0, total = all.reduce((s, l) => s + l.qty * (l.cost ?? 0), 0)
  const pick = (id: string) => { setPid(id); setQty(''); const x = prod(id), c = x?.buyCur ?? homeCur(); setBcur(c); setRate(rateOf(c)); setPrice(x?.cost ? inCur(x.cost, c) : '') }
  const swap = (c: BuyCur) => { setBcur(c); setRate(rateOf(c)); if (cost > 0) setPrice(inCur(cost, c)) }   // the same money in another currency
  const add = () => { if (!Number.isInteger(n) || n <= 0) return toast(t('Enter a whole number of units'))
    if (!receive && n > left(p!)) return toast(t(n > qtyAt(p!, from, extra) ? 'Not enough units in that warehouse' : 'Some of these units are kept for orders that ship from that warehouse'))
    if (buy && abroad) LAST_RATE[bcur] = rate
    setDraft(all); pick('') }
  // an added product goes back into the fields; what was in them joins the list
  const edit = (l: Line) => { setDraft((filled && Number.isInteger(n) && n > 0 ? all : draft).filter(y => y !== l)); setPid(l.productId); setQty(String(l.qty)); setBcur(l.buy?.cur ?? 'UAH'); setRate(l.buy ? String(l.buy.rate) : '1'); setPrice(l.buy ? String(l.buy.price) : l.cost ? String(l.cost) : '') }
  const move = () => { if (buy && abroad && byHand(rate) > 0) LAST_RATE[bcur] = rate
    const err = moveStock(from, to, all, arrived || undefined); if (err) return toast(t(err))
    toast(t(receive ? 'Received at {0}: {1}' : 'Moved to {0}: {1}', t(wh(to).name), all.length > 3 ? t('{0} units, {1} products', all.reduce((k, l) => k + l.qty, 0), all.length) : goods(all))); clear() }
  const send = () => { const err = sendStock(from, to, all); if (err) return toast(t(err)); toast(t('Sent. It waits below until it comes.')); clear() }
  const come = (x: Transfer, got: Line[] | null) => { const err = got ? arriveStock(x.id, got) : 'Enter what has come, not more than was on the way'; if (err) return toast(t(err))
    toast(t('Received at {0}: {1}', t(wh(x.to).name), goods(got!))); setPart(null) }
  const clear = () => { setArrived(''); setDraft([]); pick('') }
  const order = () => { const err = orderGoods(to, all); if (err) return toast(t(err)); toast(t('Marked as ordered. It waits below until it comes.')); clear() }
  const arrive = (x: Incoming) => { setFrom('purchase'); setTo(x.to); pick(''); setDraft(x.lines); setArrived(x.id) }
  return <Page><div className="toolbar form"><WhSelect v={from} set={v => { setFrom(v); clear() }} label="Where from" sources /><ArrowRight size={15} className="faint" /><WhSelect v={to} set={setTo} label="To warehouse" />
    <select className="btn long" style={{ maxWidth: 260 }} value={pid} onChange={e => pick(e.target.value)} aria-label={t('Product')}><option value="">{t('Pick a product')}</option>{there.map(x => <option key={x.id} value={x.id}>{t(x.name)} ({left(x)})</option>)}</select>
    <label className="field" style={{ width: 110 }}><input type="number" min={1} value={qty} onChange={e => setQty(e.target.value)} onKeyDown={e => e.key === 'Enter' && ready && (receive ? move() : send())} placeholder={t('Units')} aria-label={t('Units')} /></label>
    {buy && p && can('money') && <label className="field cost-f" style={{ width: 130 }}><input inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)} onKeyDown={e => e.key === 'Enter' && ready && move()} placeholder={t('Price per unit')} aria-label={t('Price per unit')} /><select value={bcur} onChange={e => swap(e.target.value as BuyCur)} aria-label={t('Currency of the purchase')}>{(Object.keys(RATES) as BuyCur[]).map(c => <option key={c} value={c}>{SIGN[c]}</option>)}</select></label>}
    {buy && p && abroad && can('money') && <label className="field" style={{ width: 150 }} title={t('Hryvnias for one {0} on the day of the purchase', SIGN[bcur])}><span className="small muted">{t('Rate')}</span><input inputMode="decimal" value={rate} onChange={e => setRate(e.target.value)} aria-label={t('Hryvnias for one {0} on the day of the purchase', SIGN[bcur])} aria-invalid={!(byHand(rate) > 0)} /><span className="small muted">₴</span></label>}
    <button className="btn" onClick={add} disabled={!filled}><Plus size={15} />{t('One more product')}</button>
    {buy && !arrived && <button className="btn" onClick={order} disabled={!ready}><Truck size={15} />{t('Mark as ordered')}</button>}
    {receive ? <button className="btn primary" onClick={move} disabled={!ready}><PackagePlus size={15} />{t('Receive the goods')}</button>
      : <><button className="btn primary" onClick={send} disabled={!ready}><Truck size={15} />{t('Send the goods')}</button><button className="btn" onClick={move} disabled={!ready}><ArrowLeftRight size={15} />{t('Move at once')}</button></>}
    {draft.length > 0 && <div style={{ flexBasis: '100%', display: 'grid', gap: 6 }} data-testid="draft">{draft.map(l => { const x = prod(l.productId)!; return <div key={l.productId} className="row gap6 small"><button className="btn ghost icon sm" onClick={() => setDraft(d => d.filter(y => y !== l))} aria-label={t('Remove {0}', t(x.name))}><Trash2 size={14} /></button><button className="btn ghost icon sm" onClick={() => edit(l)} aria-label={t('Change {0}', t(x.name))}><Pencil size={14} /></button>
      <span>{t(x.name)} <span className="num">× {l.qty}</span></span>{buy && can('money') && <span className="muted num">{l.cost ? (l.buy ? `${SIGN[l.buy.cur]}${l.buy.price.toFixed(2)} × ${l.buy.rate} = ` : '') + t('{0} each', money(l.cost, 2)) + ' = ' + money(l.cost * l.qty, 2) : t('no price')}</span>}</div> })}</div>}
    {buy && can('money') && (p ? n > 0 : draft.length > 0) && <span className="small muted num">{!(cost >= 0) ? t(abroad && !(byHand(rate) > 0) ? 'Enter the rate: hryvnias for one unit of the currency' : 'Enter the price as a number') : (total > 0 ? t('Goes to expenses: {0}', money(total, 2)) : t('No price, so no expense is written')) + (abroad && p && cost > 0 ? ` (${t('{0} each', money(cost, 2))})` : '') + (p && nextCost !== p.cost ? '. ' + t('Average cost: {0} → {1}', money(p.cost, 2), money(nextCost, 2)) : '')}</span>}
    <span className="grow" /><Demo>Demo: without a waybill or a carrier, you mark yourself that the goods have come.</Demo></div>
    {incoming.length + road.length > 0 && <div style={{ display: 'grid', gap: 8, padding: '0 20px 14px', flex: 'none' }} data-testid="incoming"><b style={{ fontWeight: 550 }}>{t('On the way')}</b>
      {incoming.map(x => { const sum = x.lines.reduce((s, l) => s + l.qty * (l.cost ?? 0), 0); return <div key={x.id} className="card row wrap" style={{ padding: '10px 12px', gap: '8px 12px' }}><Truck size={16} className="faint" />
        <span className="grow" style={{ minWidth: 200, flexBasis: 200 }}>{goods(x.lines)}<span className="small muted num" style={{ display: 'block' }}>{t('Ordered {0}, to: {1}', dayLabel(x.at), t(wh(x.to).name))}{sum > 0 && can('money') && ', ' + money(sum, 2)}</span></span>
        <label className="row gap6 small muted">{isOverdue(x) ? <Badge tone="red">{t('Late')}</Badge> : t('Expected')}<span className="field" style={{ width: 150 }}><input type="date" value={x.due ? iso(x.due) : ''} onChange={e => setDue(x.id, e.target.value ? dayStart(e.target.value) + DAY - 1 : undefined)} aria-label={t('Expected on')} /></span></label>
        {x.id === arrived ? <><span className="small muted">{t('Check the quantity and the price in the form above')}</span><button className="btn sm" onClick={clear}>{t('Not yet')}</button></>
          : <span className="row gap6"><button className="btn sm" onClick={() => { dropIncoming(x.id); toast(t('The order to the supplier is cancelled')) }}>{t('Cancel')}</button><button className="btn sm primary" onClick={() => arrive(x)}><PackagePlus size={14} />{t('It has come')}</button></span>}</div> })}
      {road.map(x => <div key={x.id} className="card row wrap" style={{ padding: '10px 12px', gap: '8px 12px' }} data-testid="on-road"><ArrowLeftRight size={16} className="faint" />
        <span className="grow" style={{ minWidth: 200, flexBasis: 200 }}>{goods(x.road!)}<span className="small muted num" style={{ display: 'block' }}>{t('Transfer No. {0}', x.num)}: {t(wh(x.from).name)} → {t(wh(x.to).name)}, {dayLabel(x.at)}</span></span>
        <label className="row gap6 small muted">{isOverdue(x) ? <Badge tone="red">{t('Late')}</Badge> : t('Expected')}<span className="field" style={{ width: 150 }}><input type="date" value={x.due ? iso(x.due) : ''} onChange={e => setDue(x.id, e.target.value ? dayStart(e.target.value) + DAY - 1 : undefined)} aria-label={t('Expected on')} /></span></label>
        {part?.id !== x.id ? <span className="row wrap gap6"><button className="btn sm" onClick={() => { const err = returnStock(x.id); toast(t(err ?? 'The goods are back in the warehouse they left')) }}><Undo2 size={14} />{t('Send back')}</button><button className="btn sm" onClick={() => setPart({ id: x.id, n: x.road!.map(l => String(l.qty)) })}>{t('Not all has come')}</button><button className="btn sm primary" onClick={() => come(x, x.road!)}><PackagePlus size={14} />{t('It has come')}</button></span>
          : <form className="col" style={{ flexBasis: '100%', gap: 8 }} onSubmit={e => { e.preventDefault(); come(x, goodUnits(x.road!, part.n)) }}>{x.road!.map((l, i) => { const name = t(prod(l.productId)!.name); return <label key={l.productId} className="row gap6"><span className="grow ellipsis">{name}</span>
              <span className="field" style={{ width: 80 }}><input type="number" min={0} max={l.qty} value={part.n[i]} onChange={e => setPart({ ...part, n: part.n.map((v, j) => j === i ? e.target.value : v) })} aria-label={t('Came: {0}', name)} /></span><span className="small muted num" style={{ minWidth: 40 }}>{t('of {0}', l.qty)}</span></label> })}
            <span className="row wrap gap6"><span className="small muted grow">{t('What has not come stays on the way.')}</span><button type="button" className="btn sm" onClick={() => setPart(null)}>{t('Not yet')}</button><button className="btn sm primary">{t('Receive the goods')}</button></span></form>}</div>)}</div>}
    <Body><Rows<Transfer> rows={transfers} id={x => x.id} none="No transfers yet" cols={[
      { h: 'Transfer', c: x => <span className="num" style={{ fontWeight: 550 }}>{t('No. {0}', x.num)}</span>, s: x => x.num },
      { h: 'Date', c: x => when(x.at), s: x => x.at },
      { h: 'Route', c: x => <span className="row gap6">{fromName(x.from)}<ArrowRight size={13} className="faint" />{t(wh(x.to).name)}{x.undone && <Badge tone="gray">{t('Cancelled')}</Badge>}{x.road && <Badge tone="blue">{t('On the way')}</Badge>}
        {x === last && can('money') && <button className="btn sm" onClick={() => setUndoing(true)}><Undo2 size={13} />{t('Cancel the purchase')}</button>}</span>, s: x => fromName(x.from) },
      { h: 'Goods', c: x => <span className="muted">{goods(x.lines)}</span> },
      { h: 'Moved by', c: x => <span className="muted">{x.by}</span>, s: x => x.by },
      { h: 'Units', right: true, lab: true, c: x => <b style={{ fontWeight: 550 }}>{x.lines.reduce((s, l) => s + l.qty, 0)}</b>, s: x => x.lines.reduce((s, l) => s + l.qty, 0) },
    ]} /></Body>{undoing && last && <UndoPurchase x={last} onClose={() => setUndoing(false)} />}</Page>
}

/** Says what cancelling a purchase takes back before it is done. */
function UndoPurchase({ x, onClose }: { x: Transfer; onClose: () => void }) {
  const { txns, undoPurchase, toast } = useStore(), spent = txns.filter(y => y.transfer === x.id).reduce((s, y) => s + y.amount, 0)
  const back = x.lines.flatMap(l => { const p = prod(l.productId); return p && l.was !== undefined && l.was !== p.cost ? [{ p, was: l.was }] : [] })
  const yes = () => { toast(t(undoPurchase() ?? 'Purchase cancelled, the expense is removed')); onClose() }
  return <Modal onClose={onClose} title={t('Cancel purchase No. {0}?', x.num)}>
    <div className="sec col" style={{ gap: 10 }} data-testid="undo-purchase">
      <span>{t('Leaves the stock of “{0}”:', t(wh(x.to).name))} {goods(x.lines)}</span>
      {spent > 0 && <span>{t('Removed from expenses: {0}', money(spent, 2))}</span>}
      {back.map(({ p, was }) => <span key={p.id} className="num">{t('Cost of “{0}”: {1} again, now {2}', t(p.name), money(was, 2), money(p.cost, 2))}</span>)}
      {x.order ? <span>{t('The supplier order goes back to “On the way”.')}</span> : <span className="small muted">{t('This cannot be undone: you would have to enter the purchase again.')}</span>}
    </div>
    <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}><button className="btn" autoFocus onClick={onClose}>{t('Keep the purchase')}</button><button className="btn primary" onClick={yes}><Undo2 size={15} />{t('Cancel the purchase')}</button></div>
  </Modal>
}

export function Stocktake() {
  const { extra, stockCounts, countStock, toast } = useStore()
  const [w, setW] = useState(MAIN), [draft, setDraft] = useState<Record<string, string> | null>(null), [q, setQ] = useState('')
  // shortcut: only products the records show in this warehouse, upgrade when a count must find goods that are not on the books
  const lines = PRODUCTS.filter(p => qtyAt(p, w, extra) > 0)
  const was = (p: Product) => qtyAt(p, w, extra), val = (p: Product) => draft?.[p.id] ?? String(was(p))
  const num = (p: Product) => { const n = Number(val(p)); return val(p).trim() !== '' && Number.isInteger(n) && n >= 0 ? n : null }
  const differ = lines.filter(p => num(p) !== null && num(p) !== was(p)).length, bad = lines.some(p => num(p) === null)
  const loss = lines.reduce((s, p) => s + Math.max(0, was(p) - (num(p) ?? was(p))) * p.cost, 0)
  const save = () => { countStock(w, lines.map(p => ({ productId: p.id, was: was(p), counted: num(p)!, cost: p.cost }))); toast(t('Count saved, lines changed: {0}', differ)); setDraft(null); setQ('') }
  const diff = (n: number) => n === 0 ? <span className="faint">0</span> : <Badge tone={n > 0 ? 'green' : 'red'} dot={false}>{(n > 0 ? '+' : '−') + Math.abs(n)}</Badge>
  if (draft) return <Page><div className="toolbar"><b style={{ fontWeight: 550 }}>{t('Counting: {0}', t(wh(w).name))}</b><Find q={q} set={setQ} hint="Product name or SKU" short="Search products" /><span className="grow" />
    <span className="small muted num">{bad ? t('Enter whole numbers, zero or more') : t('Lines that differ: {0}', differ)}</span>
    <button className="btn" onClick={() => { setDraft(null); setQ('') }}>{t('Cancel')}</button><button className="btn primary" onClick={save} disabled={bad}>{t('Save the count')}</button>
    {loss > 0.005 && !bad && can('money') && <b className="small" style={{ flexBasis: '100%', fontWeight: 550, color: 'var(--tone-red)' }} data-testid="shortage">{t('Shortage at cost: {0}. It goes to Money as a loss.', money(loss, 2))}</b>}</div>
    <Body><Rows<Product> rows={lines.filter(p => has(t(p.name) + p.name + p.sku, q))} id={p => p.id} none="No product matches" cols={[
      { h: 'Product', c: p => <Name p={p} />, s: p => t(p.name) },
      { h: 'By the records', right: true, lab: true, c: was, s: was },
      { h: 'Counted now', right: true, c: p => <label className="field" style={{ width: 96, marginLeft: 'auto', borderColor: num(p) === null ? 'var(--tone-red)' : undefined }}><input type="number" min={0} value={val(p)} onChange={e => setDraft(d => ({ ...d, [p.id]: e.target.value }))} aria-label={t('Counted: {0}', t(p.name))} style={{ textAlign: 'right' }} /></label> },
      { h: 'Difference', right: true, c: p => num(p) === null ? '' : diff(num(p)! - was(p)), s: p => (num(p) ?? was(p)) - was(p) },
    ]} /></Body></Page>
  return <Page><div className="toolbar"><WhSelect v={w} set={setW} label="Warehouse" /><button className="btn primary" onClick={() => setDraft({})} disabled={!lines.length}><ClipboardCheck size={15} />{t('Start a count')}</button>
    <span className="grow" /><Demo>A saved count changes the stock of that warehouse at once; a shortage goes to Money as a loss.</Demo></div>
    <Body><Rows<StockCount> rows={stockCounts} id={x => x.id} none="No counts yet" cols={[
      { h: 'Count', c: x => <span className="num" style={{ fontWeight: 550 }}>{t('No. {0}', x.num)}</span>, s: x => x.num },
      { h: 'Date', c: x => when(x.at), s: x => x.at },
      { h: 'Warehouse', c: x => t(wh(x.wh).name), s: x => t(wh(x.wh).name) },
      { h: 'Lines', right: true, lab: true, c: x => x.lines.length, s: x => x.lines.length },
      { h: 'Lines that differ', right: true, lab: true, c: x => countDiff(x.lines).changed, s: x => countDiff(x.lines).changed },
      { h: 'Counted by', c: x => <span className="muted">{x.by}</span>, s: x => x.by },
      { h: 'Units, plus or minus', right: true, c: x => diff(countDiff(x.lines).net), s: x => countDiff(x.lines).net },
    ]} /></Body></Page>
}

// A date field speaks in local days: the promotion runs from the start of the first day to the end of the last one.
const iso = (at: number) => { const d = new Date(at), two = (n: number) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) }
const dayStart = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime() }
const PROMO_STATE = { on: ['On now', 'green'], soon: ['Planned', 'blue'], over: ['Over', 'gray'] } as const

type PromoView = 'promos' | 'codes'
const PromoSwitch = ({ view, set }: { view: PromoView; set: (v: PromoView) => void }) => <Seg value={view} onChange={set} options={[{ value: 'promos', label: t('Promotions') }, { value: 'codes', label: t('Promo codes') }]} />

function PromoCodes({ view, set }: { view: PromoView; set: (v: PromoView) => void }) {
  const { codes, addCode, removeCode, toast } = useStore()
  const [code, setCode] = useState(''), [pct, setPct] = useState(''), [to, setTo] = useState(''), [limit, setLimit] = useState(''), [min, setMin] = useState(''), [open, setOpen] = useState(false)   // on a phone the form sits behind a button
  const save = () => { const err = addCode({ code, pct: Number(pct), to: to ? dayStart(to) + DAY - 1 : undefined, limit: limit ? Number(limit) : undefined, min: min ? fromShown(Number(min)) : undefined }); if (err) return toast(t(err))
    toast(t('Promo code saved: {0}, −{1}%', code.trim().toUpperCase(), pct)); setCode(''); setPct(''); setTo(''); setLimit(''); setMin(''); setOpen(false) }
  return <Page><div className="toolbar form"><PromoSwitch view={view} set={set} />
    <button className="btn only-m" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? <X size={15} /> : <Plus size={15} />}{t(open ? 'Close' : 'New promo code')}</button>
    <div className={'fold' + (open ? ' open' : '')}><label className="field long" style={{ width: 230 }}><input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder={t('Code, for example SPRING10')} aria-label={t('Code')} autoComplete="off" /></label>
    <label className="field" style={{ width: 120 }}><input type="number" min={1} max={90} value={pct} onChange={e => setPct(e.target.value)} placeholder={t('Discount, %')} aria-label={t('Discount, %')} /></label>
    <label className="field" style={{ width: 170 }} title={t('Last day, empty: no end')}><span className="small">{t('To')}</span><input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label={t('Last day, empty: no end')} /></label>
    <label className="field" style={{ width: 180 }} title={t('How many orders may use the code, empty: no limit')}><input type="number" min={1} value={limit} onChange={e => setLimit(e.target.value)} placeholder={t('Limit of uses')} aria-label={t('Limit of uses')} /></label>
    <label className="field" style={{ width: 170 }} title={t('Least goods total for the code, empty: any order')}><input type="number" min={0} value={min} onChange={e => setMin(e.target.value)} placeholder={t('Goods from, {0}', cur())} aria-label={t('Goods from, {0}', cur())} /></label>
    <button className="btn primary" onClick={save} disabled={!code.trim() || !pct}><Percent size={15} />{t('Save the code')}</button></div>
    <span className="grow" /><Demo>Demo: the manager types the code in a new order made by hand, once per buyer. Shops and marketplaces do not know these codes.</Demo></div>
    <Body><Rows<PromoCode> rows={codes} id={x => x.code} none="No promo codes yet" cols={[
      { h: 'Code', c: x => <b className="num" style={{ fontWeight: 550 }}>{x.code}</b>, s: x => x.code },
      { h: 'Discount', right: true, c: x => <b className="num" style={{ fontWeight: 550 }}>−{x.pct}%</b>, s: x => x.pct },
      { h: 'Last day', lab: true, c: x => <span className="muted num">{x.to ? dayLabel(x.to) : t('No end')}</span>, s: x => x.to ?? Infinity },
      { h: 'Used', right: true, lab: true, c: x => <span className="num">{x.limit ? t('{0} of {1}', x.used, x.limit) : <>{x.used} {tn(x.used, 'order', 'orders')}</>}</span>, s: x => x.used },
      { h: 'Goods from', right: true, lab: true, c: x => <span className="muted num">{x.min ? money(x.min) : t('Any order')}</span>, s: x => x.min ?? 0 },
      { h: 'State', c: x => codeOver(x) ? <Badge tone="gray">{t('Over')}</Badge> : codeSpent(x) ? <Badge tone="gray">{t('Used up')}</Badge> : <Badge tone="green">{t('Works')}</Badge>, s: x => codeOver(x) ? 2 : codeSpent(x) ? 1 : 0 },
      { h: '', right: true, c: x => <button className="btn sm" onClick={() => { removeCode(x.code); toast(t('Promo code {0} is deleted', x.code)) }}>{t('Delete')}</button> },
    ]} /></Body></Page>
}

export function Promos() {
  const [view, setView] = useState<PromoView>('promos')
  return view === 'codes' ? <PromoCodes view={view} set={setView} /> : <PromoList view={view} set={setView} />
}

function PromoList({ view, set }: { view: PromoView; set: (v: PromoView) => void }) {
  const { promos, addPromo, endPromo, toast } = useStore()
  const [pid, setPid] = useState(''), [pct, setPct] = useState(''), [from, setFrom] = useState(iso(NOW)), [to, setTo] = useState(iso(NOW + 7 * DAY)), [open, setOpen] = useState(false)
  // the list holds products, products with all their variants ('fam:' plus the key) and whole categories ('cat:' plus the name)
  const many = families(PRODUCTS).filter(f => f.list.length > 1)
  const cat = pid.startsWith('cat:') ? pid.slice(4) : '', fam = pid.startsWith('fam:') ? many.find(f => f.key === pid.slice(4)) : undefined, p = cat || fam ? undefined : prod(pid), after = p && Number(pct) > 0 ? promoPrice(p.price, Number(pct)) : null
  const inCat = cat || fam ? promoProducts({ productId: '', category: cat || undefined, group: fam?.key }) : [], below = Number(pct) > 0 ? inCat.filter(x => promoPrice(x.price, Number(pct)) <= x.cost).length : 0
  const count = (n: number) => n + ' ' + tn(n, 'product', 'products')
  const start = () => { const err = addPromo({ productId: cat || fam ? '' : pid, category: cat || undefined, group: fam?.key, pct: Number(pct), from: dayStart(from), to: dayStart(to) + DAY - 1 }); if (err) return toast(t(err))
    toast(t('Promotion saved: {0}, −{1}%', t(cat || (fam ?? p!).name), pct)); setPid(''); setPct(''); setOpen(false) }
  // for a category the price and what is left are those of its cheapest and its thinnest product
  const priceOf = (x: Promo) => Math.min(...promoProducts(x).map(y => promoPrice(y.price, x.pct)))
  const nameOf = (x: Promo) => x.group ? promoProducts(x)[0]?.base ?? '' : prod(x.productId)?.name ?? ''
  const left = (x: Promo) => Math.min(...promoProducts(x).map(y => promoPrice(y.price, x.pct) - y.cost))
  return <Page><div className="toolbar form"><PromoSwitch view={view} set={set} />
    <button className="btn only-m" aria-expanded={open} onClick={() => setOpen(v => !v)}>{open ? <X size={15} /> : <Plus size={15} />}{t(open ? 'Close' : 'New promotion')}</button>
    <div className={'fold' + (open ? ' open' : '')}><select className="btn long" style={{ maxWidth: 260 }} value={pid} onChange={e => setPid(e.target.value)} aria-label={t('Product')}><option value="">{t('Pick a product')}</option><optgroup label={t('Whole category')}>{[...new Set(PRODUCTS.map(x => x.category))].map(c => <option key={c} value={'cat:' + c}>{t(c)}, {count(PRODUCTS.filter(x => x.category === c).length)}</option>)}</optgroup>{many.length > 0 && <optgroup label={t('All variants of a product')}>{many.map(f => <option key={f.key} value={'fam:' + f.key}>{t(f.name)}, {tp(f.list.length, '{0} variant', '{0} variants')}</option>)}</optgroup>}<optgroup label={t('One product')}>{PRODUCTS.map(x => <option key={x.id} value={x.id}>{t(x.name)} — {money(x.price)}</option>)}</optgroup></select>
    <label className="field" style={{ width: 120 }}><input type="number" min={1} max={90} value={pct} onChange={e => setPct(e.target.value)} placeholder={t('Discount, %')} aria-label={t('Discount, %')} /></label>
    <label className="field" style={{ width: 170 }}><span className="small">{t('From')}</span><input type="date" value={from} onChange={e => setFrom(e.target.value)} aria-label={t('First day')} /></label>
    <label className="field" style={{ width: 170 }}><span className="small">{t('To')}</span><input type="date" value={to} onChange={e => setTo(e.target.value)} aria-label={t('Last day')} /></label>
    <button className="btn primary" onClick={start} disabled={!pid || !pct || !from || !to}><Percent size={15} />{t('Save the promotion')}</button>
    {p && after !== null && can('money') && <span className="small num" data-testid="promo-hint" style={{ color: after <= p.cost ? 'var(--tone-red)' : 'var(--text-2)' }}>{after <= p.cost ? t('Below cost: {0} a piece, you lose {1}', money(after, 2), money(p.cost - after, 2)) : t('{0} a piece, {1} is left', money(after, 2), money(after - p.cost, 2))}</span>}
    {(cat || fam) && Number(pct) > 0 && <span className="small num" data-testid="promo-hint" style={{ color: below && can('money') ? 'var(--tone-red)' : 'var(--text-2)' }}>{below && can('money') ? t('{0}, {1} of them below cost', count(inCat.length), below) : t('{0} get the discount', count(inCat.length))}</span>}</div>
    <span className="grow" /><Demo>Demo: the promo price goes into new orders and to the shops. No shop is really connected.</Demo></div>
    <Body><Rows<Promo> rows={promos} id={x => x.id} none="No promotions yet" cols={[
      { h: 'Product', c: x => x.category || x.group ? <span><span style={{ fontWeight: 550, display: 'block' }}>{t(x.category || nameOf(x))}</span><span className="small muted">{x.group ? t('All variants') + ', ' + promoProducts(x).length : t('Whole category') + ', ' + count(promoProducts(x).length)}</span></span> : <Name p={prod(x.productId)!} />, s: x => t(x.category || nameOf(x)) },
      { h: 'Discount', right: true, c: x => <b className="num" style={{ fontWeight: 550 }}>−{x.pct}%</b>, s: x => x.pct },
      { h: 'Price', right: true, c: x => !x.productId ? <span className="num">{t('from {0}', money(priceOf(x), 2))}</span> : <span className="num"><s className="faint small">{money(prod(x.productId)!.price, 2)}</s> {money(priceOf(x), 2)}</span>, s: priceOf },
      ...(can('money') ? [{ h: 'What is left', right: true, c: (x: Promo) => <span className="num" style={{ color: left(x) <= 0 ? 'var(--tone-red)' : undefined }}>{!x.productId ? t('from {0}', money(left(x), 2)) : money(left(x), 2)}</span>, s: left }] : []),
      { h: 'Days', c: x => <span className="muted num">{dayLabel(x.from)} – {dayLabel(x.to)}</span>, s: x => x.from },
      { h: 'State', c: x => <Badge tone={PROMO_STATE[promoState(x)][1]}>{t(PROMO_STATE[promoState(x)][0])}</Badge>, s: x => promoState(x) },
      { h: '', right: true, c: x => promoState(x) === 'over' ? null : <button className="btn sm" onClick={() => { endPromo(x.id); toast(t(promoState(x) === 'on' ? 'The promotion is ended' : 'The promotion is cancelled')) }}>{t(promoState(x) === 'on' ? 'End now' : 'Cancel')}</button> },
    ]} /></Body></Page>
}
