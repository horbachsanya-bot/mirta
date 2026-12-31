import { useState } from 'react'
import { Check, Printer, PackageCheck, ScanLine } from 'lucide-react'
import { CARRIERS, PRODUCTS, SHIPPED_TEXT, customer, product, money, dayLabel, etaOf, beforeNewYear, parcelWeight, scanPack, type Order, place } from '../data'
import { useStore, Modal, Thumb, Opts, baseName, Badge, Mark } from '../ui'
import { t, tn, forBuyer } from '../i18n'
import { fire } from '../automations'
import { whOf, lacking } from '../stock'

/** Pack, pick a carrier, create the label. The tracking number goes to the buyer's chat by itself. */
export default function Shipment({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { patchOrder, sendMessage, chats, toast, extra } = useStore()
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
    const trk = String(Math.floor(1e11 + Math.random() * 9e11))
    const eta = etaOf(carrier)
    patchOrder(o.id, { status: 'shipped', carrier, tracking: trk, eta, delivery: { name: o.delivery?.name ?? c.name, phone: o.delivery?.phone ?? c.phone, address } }, `Label created with ${carrier}, tracking ${trk}`)
    const tell = !!chat && fire('When a parcel ships', `Tracking number for order #${o.num} sent to the buyer`, '#' + o.num)
    setTold(tell)
    if (chat && tell) {
      const args = (lang: string) => [String(o.num), carrier, trk, forBuyer(() => dayLabel(eta), lang)] as const
      sendMessage(chat.id, SHIPPED_TEXT[chat.lang](...args(chat.lang)), chat.lang === 'en' ? undefined : SHIPPED_TEXT.en(...args('en')))
    }
    setTracking(trk)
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
        <label className="field"><input value={address} onChange={e => setAddress(e.target.value)} aria-label={t('Delivery address')} /></label></div>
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
