import { useState } from 'react'
import { Check, Printer, PackageCheck } from 'lucide-react'
import { CARRIERS, SHIPPED_TEXT, customer, product, money, dayLabel, etaOf, beforeNewYear, parcelWeight, type Order } from '../data'
import { useStore, Modal, Thumb, Badge, Mark } from '../ui'
import { t, tn, forBuyer } from '../i18n'

/** Pack, pick a carrier, create the label. The tracking number goes to the buyer's chat by itself. */
export default function Shipment({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { patchOrder, sendMessage, chats, toast } = useStore()
  const c = customer(o.customerId)
  const [packed, setPacked] = useState<number[]>([])
  const [carrier, setCarrier] = useState(o.carrier in CARRIERS ? o.carrier : 'DPD')
  const [address, setAddress] = useState(o.delivery?.address ?? `${c.city}, ${c.country}`)
  const [tracking, setTracking] = useState('')
  const allPacked = packed.length === o.items.length
  const weight = parcelWeight(o)
  const options = [carrier, ...Object.keys(CARRIERS).filter(k => k !== carrier)].slice(0, 4).sort((a, b) => CARRIERS[a].price - CARRIERS[b].price)
  const chat = chats.find(ch => ch.customerId === o.customerId)

  const create = () => {
    const trk = String(Math.floor(1e11 + Math.random() * 9e11))
    const eta = etaOf(carrier)
    patchOrder(o.id, { status: 'shipped', carrier, tracking: trk, eta, delivery: { name: o.delivery?.name ?? c.name, phone: o.delivery?.phone ?? c.phone, address } }, `Label created with ${carrier}, tracking ${trk}`)
    if (chat) {
      const args = [String(o.num), carrier, trk, forBuyer(() => dayLabel(eta))] as const
      sendMessage(chat.id, SHIPPED_TEXT[chat.lang](...args), chat.lang === 'en' ? undefined : SHIPPED_TEXT.en(...args))
    }
    setTracking(trk)
    toast(chat ? t('Shipment created, tracking sent to the buyer') : t('Shipment created'))
  }

  if (tracking) return (
    <Modal onClose={onClose} title={t('Order #{0} is on its way', o.num)} top>
      <div className="sec col gap16" data-testid="shipment-done">
        <div className="hint"><PackageCheck size={16} /><span>{chat ? t('The tracking number was sent to {0} in the chat.', c.name.split(' ')[0]) : t('No chat with this buyer, so the tracking number was not sent.')}</span></div>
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
        <div className="col" style={{ gap: 8 }}>{o.items.map((it, i) => { const p = product(it.productId), on = packed.includes(i); return (
          <button key={i} className={'opt' + (on ? ' on' : '')} onClick={() => setPacked(l => on ? l.filter(x => x !== i) : [...l, i])} role="checkbox" aria-checked={on}>
            <span className={'check' + (on ? ' on' : '')}><Check size={11} strokeWidth={3} /></span><Thumb name={p.name} hue={p.hue} />
            <span className="grow"><span style={{ display: 'block', fontWeight: 500 }}>{t(p.name)}</span><span className="small muted">{p.sku}</span></span><b style={{ fontWeight: 600 }}>× {it.qty}</b></button>) })}</div></div>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('2. Where it goes')}</h3>
        <div className="small muted" style={{ marginBottom: 6 }}>{o.delivery?.name ?? c.name}, {o.delivery?.phone ?? c.phone}</div>
        <label className="field"><input value={address} onChange={e => setAddress(e.target.value)} aria-label={t('Delivery address')} /></label></div>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>{t('3. Carrier for a {0} kg parcel', weight)}</h3>
        <div className="col" style={{ gap: 8 }} role="radiogroup">{options.map(k => (
          <button key={k} className={'opt' + (k === carrier ? ' on' : '')} onClick={() => setCarrier(k)} role="radio" aria-checked={k === carrier}>
            <span className="radio" /><Mark name={k} size="lg" /><span className="grow"><span style={{ display: 'block', fontWeight: 550 }}>{k}</span><span className="small muted">{t('Arrives by {0}', dayLabel(etaOf(k)))}</span></span>
            {beforeNewYear(k) && <Badge tone="green" dot={false}>{t('Before New Year')}</Badge>}<b style={{ fontWeight: 600, width: 54, textAlign: 'right' }}>{money(CARRIERS[k].price, 2)}</b></button>))}</div></div>
      <div className="sec row"><span className="small muted grow">{allPacked ? t('Everything is packed.') : t('Tick {0} more {1} to continue.', o.items.length - packed.length, tn(o.items.length - packed.length, 'item', 'items'))}</span>
        <button className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" disabled={!allPacked} onClick={create}>{t('Create label and ship')}</button></div>
    </Modal>
  )
}
