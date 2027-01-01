import { useState } from 'react'
import { Check, Printer, PackageCheck, ScanLine, MapPin, Search, X } from 'lucide-react'
import { CARRIERS, PRODUCTS, customer, product, money, dayLabel, etaOf, beforeNewYear, parcelWeight, scanPack, type Order, place } from '../data'
import { useStore, Modal, Thumb, Opts, baseName, Badge, Mark } from '../ui'
import { t, tn } from '../i18n'
import { OWN, needsTracking, trackError, cleanTracking, demoTracking, hasPoints, pointsOf, findPoints, pointText, cityIn } from '../delivery'
import { whOf, lacking } from '../stock'

/** Pack, pick a carrier, create the label. The tracking number goes to the buyer's chat by itself. */
export default function Shipment({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { ship, chats, toast, extra } = useStore()
  const c = customer(o.customerId), from = whOf(o.warehouse), short = lacking(o, PRODUCTS, extra)
  const [counts, setCounts] = useState<number[]>(o.items.map(() => 0))   // units packed per line
  const [code, setCode] = useState(''), [scanErr, setScanErr] = useState('')
  const scan = () => { const r = scanPack(o.items, counts, code); setCounts(r.counts); setCode('')
    setScanErr(r.error === 'unknown' ? t('{0} is not in this order. Put it back.', code.trim()) : r.error === 'full' ? t('{0} is already packed in full.', code.trim()) : '') }
  const [carrier, setCarrier] = useState(o.carrier in CARRIERS ? o.carrier : 'DPD')
  const [address, setAddress] = useState(o.delivery?.address ?? place(c))
  const [tracking, setTracking] = useState(''), [told, setTold] = useState(false)
  const left = o.items.filter((it, i) => counts[i] < it.qty).length, allPacked = left === 0
  const weight = parcelWeight(o)
  const options = [carrier, ...Object.keys(CARRIERS).filter(k => k !== carrier)].slice(0, 4).sort((a, b) => CARRIERS[a].price - CARRIERS[b].price)
  const chat = chats.find(ch => ch.customerId === o.customerId)

  const create = () => {
    const trk = demoTracking(carrier), tell = ship(o.id, { carrier, tracking: trk, address }); if (tell === null) return
    setTold(tell); setTracking(trk)
    toast(tell ? t('Shipment created, tracking sent to the buyer') : t('Shipment created'))
  }

  if (tracking) return (
    <Modal onClose={onClose} title={t('Order #{0} is on its way', o.num)} top>
      <div className="sec col gap16" data-testid="shipment-done">
        <div className="hint"><PackageCheck size={16} /><span>{told ? t('The tracking number was sent to {0} in the chat.', c.name.split(' ')[0]) : chat ? t('The automation “When a parcel ships” is off, so the tracking number was not sent.') : t('No chat with this buyer, so the tracking number was not sent.')}</span></div>
        <div className="label-card" aria-label={t('Shipping label')}>
          <div className="row between"><b className="row gap6" style={{ fontSize: 16, fontWeight: 650 }}><Mark name={carrier} />{carrier}</b><span className="small muted">{weight} {t('kg')}, {o.items.reduce((s, i) => s + i.qty, 0)} {tn(o.items.reduce((s, i) => s + i.qty, 0), 'pc', 'pcs')}</span></div>
          <div><div style={{ fontWeight: 600 }}>{o.delivery?.name ?? c.name}</div><div className="muted">{address}</div><div className="small muted">{o.delivery?.phone ?? c.phone}</div></div>
          <div className="barcode" aria-hidden="true" />
          <div className="row between small"><span style={{ letterSpacing: '.12em' }}>{tracking}</span><span className="muted">{t('Expected {0}', dayLabel(etaOf(carrier)))}</span></div>
        </div>
      </div>
      <div className="sec row"><button className="btn" onClick={() => toast(t('Label sent to the printer'))}><Printer size={15} />{t('Print label')}</button><span className="grow" /><button className="btn primary" onClick={onClose}>{t('Done')}</button></div>
    </Modal>
  )

  return (
    <Modal onClose={onClose} title={t('Ship order #{0}', o.num)} top>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('1. Pack and check each item')}</h3>
        <div className="small muted" style={{ marginBottom: 8 }}>{t('Take the goods from: {0}', t(from.name) + ', ' + t(from.city))}</div>
        {short.length > 0 && <div className="small" role="alert" style={{ color: 'var(--tone-red)', marginBottom: 8 }}>{t('Not enough there: {0}', short.map(p => t(p.name)).join(', '))}. {t('Move the goods or pick another warehouse in the order.')}</div>}
        <div className="col" style={{ gap: 8 }}>{o.items.map((it, i) => { const p = product(it.productId), on = counts[i] >= it.qty; return (
          <button key={i} className={'opt' + (on ? ' on' : '')} onClick={() => { setScanErr(''); setCounts(l => l.map((x, n) => n === i ? (on ? 0 : it.qty) : x)) }} role="checkbox" aria-checked={on}>
            <span className={'check' + (on ? ' on' : '')}><Check size={11} strokeWidth={3} /></span><Thumb p={p} size="md" />
            <span className="grow"><span style={{ display: 'block', fontWeight: 500 }}>{baseName(p)}</span><Opts p={p} /><span className="small muted" style={{ display: 'block' }}>{p.sku}</span>{p.packNote && <span className="small" style={{ display: 'block', color: 'var(--tone-amber)' }} data-testid="pack-note">{t(p.packNote)}</span>}</span><b className="num" style={{ fontWeight: 600 }}>{counts[i] > 0 && !on ? `${counts[i]} / ${it.qty}` : `× ${it.qty}`}</b></button>) })}</div>
        <form className="col gap6" style={{ marginTop: 10 }} data-testid="scan" onSubmit={e => { e.preventDefault(); scan() }}>
          <label className="field"><ScanLine size={15} /><input value={code} onChange={e => setCode(e.target.value)} placeholder={t('Barcode or SKU, then Enter')} aria-label={t('Barcode or SKU, then Enter')} autoFocus autoComplete="off" /></label>
          {scanErr ? <span className="small late" role="alert">{scanErr}</span> : <span className="small faint">{t('A scanner types the code like a keyboard. The barcode from the product card or the SKU works. You can also tick a line by hand.')}</span>}
        </form></div>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('2. Where it goes')}</h3>
        <div className="small muted" style={{ marginBottom: 6 }}>{o.delivery?.name ?? c.name}, {o.delivery?.phone ?? c.phone}</div>
        <label className="field"><input value={address} onChange={e => setAddress(e.target.value)} aria-label={t('Delivery address')} /></label>
        <PointPicker carrier={carrier} address={address} onPick={setAddress} /></div>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('3. Carrier for a {0} kg parcel', weight)}</h3>
        <div className="col" style={{ gap: 8 }} role="radiogroup">{options.map(k => (
          <button key={k} className={'opt' + (k === carrier ? ' on' : '')} onClick={() => setCarrier(k)} role="radio" aria-checked={k === carrier}>
            <span className="radio" /><Mark name={k} size="lg" /><span className="grow"><span style={{ display: 'block', fontWeight: 550 }}>{k}</span><span className="small muted">{t('Arrives by {0}', dayLabel(etaOf(k)))}</span></span>
            {beforeNewYear(k) && <span className="opt-note"><Badge tone="green" dot={false}>{t('Before New Year')}</Badge></span>}<b style={{ fontWeight: 600, minWidth: 54, textAlign: 'right', whiteSpace: 'nowrap' }}>{money(CARRIERS[k].price, 2)}</b></button>))}</div></div>
      <div className="sec row"><span className="small muted grow">{allPacked ? t('Everything is packed.') : t('Tick {0} more {1} to continue.', left, tn(left, 'item', 'items'))}</span>
        <button className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" disabled={!allPacked || short.length > 0} onClick={create}>{t('Create label and ship')}</button></div>
    </Modal>
  )
}

/** The pickup points of a carrier that has them: found by city, number or street; the one picked becomes the address. */
export function PointPicker({ carrier, address, onPick }: { carrier: string; address: string; onPick: (text: string) => void }) {
  const [open, setOpen] = useState(false), [q, setQ] = useState(''), found = open ? findPoints(pointsOf(carrier), q) : []
  if (!hasPoints(carrier)) return null
  if (!open) return <button type="button" className="btn sm" style={{ alignSelf: 'flex-start', marginTop: 8 }} onClick={() => { setQ(cityIn(address)); setOpen(true) }}><MapPin size={14} />{t('Pick a pickup point')}</button>
  return <div className="pick" style={{ marginTop: 8 }} data-testid="points"><div className="row"><label className="field grow"><Search size={15} /><input autoFocus type="search" name="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (found.length === 1) { onPick(pointText(found[0])); setOpen(false) } } }} placeholder={t('City, number or street')} aria-label={t('City, number or street')} /></label>
      <button type="button" className="btn ghost icon" onClick={() => setOpen(false)} aria-label={t('Close')}><X size={15} /></button></div>
    <div className="pt-list">{found.map(p => { const text = pointText(p); return <button key={p.id} type="button" className={'pt' + (text === address ? ' on' : '')} onClick={() => { onPick(text); setOpen(false) }}><MapPin size={14} /><span>{text}</span></button> })}
      {!found.length && <p className="small muted" style={{ padding: 8 }}>{t('No such point here. Type the address by hand.')}</p>}</div>
    <p className="small muted">{t('Demo list: the points are made up. The real ones come from the carrier once it is linked.')}</p></div>
}

/** Orders that are to leave: each needs the number of its parcel, or is handed over without a carrier. Also corrects the number of one that has left (`fix`). */
export function ShipOrders({ ids, sub, fix, onClose, onDone }: { ids: string[]; sub?: string; fix?: boolean; onClose: () => void; /** orders that already had a number */ onDone: (rest: string[]) => void }) {
  const { orders, ship, extra, toast } = useStore()
  const [all] = useState(() => orders.filter(o => ids.includes(o.id) && (fix || needsTracking(o)))), [short] = useState(() => all.filter(o => lacking(o, PRODUCTS, extra).length)), list = all.filter(o => !short.includes(o))   // what the warehouse lacks goods for stays where it is
  const [rows, setRows] = useState(() => list.map(o => ({ carrier: o.carrier in CARRIERS || o.carrier === OWN ? o.carrier : 'Nova Poshta', no: o.tracking })))
  const [tried, setTried] = useState(false)
  const errs = rows.map((r, i) => trackError(r.carrier, r.no, orders, list[i].id) || (r.carrier !== OWN && rows.some((x, j) => j < i && x.carrier !== OWN && cleanTracking(x.no) === cleanTracking(r.no)) ? 'This number is already in the list' : ''))
  const set = (i: number, patch: Partial<typeof rows[0]>) => setRows(l => l.map((r, j) => j === i ? { ...r, ...patch } : r))
  const save = () => { if (errs.some(Boolean)) return setTried(true)
    const left = list.filter((o, i) => ship(o.id, { carrier: rows[i].carrier, tracking: rows[i].carrier === OWN ? '' : cleanTracking(rows[i].no), sub }) !== null)
    if (left.length === list.length) toast(fix ? t('Tracking number changed') : t('{0} {1} moved to {2}', list.length, tn(list.length, 'order', 'orders'), t('Shipped')))
    onDone(ids.filter(id => !all.some(o => o.id === id))) }
  return <Modal onClose={onClose} title={fix ? t('Tracking number of order #{0}', all[0].num) : all.length === 1 ? t('Ship order #{0}', all[0].num) : t('Ship {0} {1}', list.length, tn(list.length, 'order', 'orders'))} top>
    <form onSubmit={e => { e.preventDefault(); save() }} data-testid="ship-orders">
      <div className="sec col" style={{ gap: 12 }}>
        {!fix && <p className="small muted">{t('A parcel leaves with its tracking number: by it the buyer and you see where it is.')}</p>}
        {list.map((o, i) => { const r = rows[i], err = errs[i] && (tried || r.no.trim()) ? errs[i] : ''; return <div key={o.id} className="col" style={{ gap: 6 }}>
          {!fix && <div className="row between small"><span><b style={{ fontWeight: 600 }}>#{o.num}</b> {customer(o.customerId).name}</span><span className="muted ellipsis">{o.delivery?.address ?? place(customer(o.customerId))}</span></div>}
          <div className="row wrap"><select className="btn" style={{ flex: '0 1 170px' }} value={r.carrier} onChange={e => set(i, { carrier: e.target.value })} aria-label={t('Carrier')}>{[...Object.keys(CARRIERS), OWN].map(k => <option key={k} value={k}>{t(k)}</option>)}</select>
            {r.carrier === OWN ? <span className="small muted" style={{ flex: '1 1 180px' }}>{t('In person or by your own courier, no number')}</span>
              : <label className="field" style={{ flex: '1 1 180px' }}><input autoFocus={!i} value={r.no} onChange={e => set(i, { no: e.target.value })} placeholder={t('Tracking number')} aria-label={t('Tracking number of order #{0}', o.num)} aria-invalid={!!err} autoComplete="off" /></label>}</div>
          {err && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t(err)}</span>}</div> })}
        {short.length > 0 && <p className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('Not enough goods in the warehouse: {0}', short.map(o => '#' + o.num).join(', '))}{list.length > 0 && '. ' + t('These orders stay where they are.')}</p>}
        {list.length > 0 && <div className="row wrap small muted"><button type="button" className="btn sm" onClick={() => setRows(l => l.map(r => ({ ...r, no: demoTracking(r.carrier) })))}>{t('Fill in demo numbers')}</button><span className="grow">{t('Demo: the carrier is not asked, only the shape of the number is checked.')}</span></div>}
      </div>
      <div className="sec row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" disabled={!list.length}>{t(fix ? 'Save' : 'Ship')}</button></div>
    </form></Modal>
}
