import { useState } from 'react'
import { Check, Printer, PackageCheck } from 'lucide-react'
import { CARRIERS, SHIPPED_TEXT, customer, product, money, dayLabel, etaOf, beforeNewYear, parcelWeight, type Order } from '../data'
import { useStore, Modal, Thumb, Badge, Mark } from '../ui'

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
    const t = String(Math.floor(1e11 + Math.random() * 9e11))
    const eta = etaOf(carrier)
    patchOrder(o.id, { status: 'shipped', carrier, tracking: t, eta, delivery: { name: o.delivery?.name ?? c.name, phone: o.delivery?.phone ?? c.phone, address } }, `Label created with ${carrier}, tracking ${t}`)
    if (chat) {
      const args = [String(o.num), carrier, t, dayLabel(eta)] as const
      sendMessage(chat.id, SHIPPED_TEXT[chat.lang](...args), chat.lang === 'en' ? undefined : SHIPPED_TEXT.en(...args))
    }
    setTracking(t)
    toast(chat ? 'Shipment created, tracking sent to the buyer' : 'Shipment created')
  }

  if (tracking) return (
    <Modal onClose={onClose} title={`Order #${o.num} is on its way`} top>
      <div className="sec col gap16" data-testid="shipment-done">
        <div className="hint"><PackageCheck size={16} /><span>{chat ? <>The tracking number was sent to {c.name.split(' ')[0]} in the chat.</> : <>No chat with this buyer, so the tracking number was not sent.</>}</span></div>
        <div className="label-card" aria-label="Shipping label">
          <div className="row between"><b className="row gap6" style={{ fontSize: 16, fontWeight: 650 }}><Mark name={carrier} />{carrier}</b><span className="small muted">{weight} kg, {o.items.reduce((s, i) => s + i.qty, 0)} pcs</span></div>
          <div><div style={{ fontWeight: 600 }}>{o.delivery?.name ?? c.name}</div><div className="muted">{address}</div><div className="small muted">{o.delivery?.phone ?? c.phone}</div></div>
          <div className="barcode" aria-hidden="true" />
          <div className="row between small"><span style={{ letterSpacing: '.12em' }}>{tracking}</span><span className="muted">Expected {dayLabel(etaOf(carrier))}</span></div>
        </div>
      </div>
      <div className="sec row"><button className="btn" onClick={() => toast('Label sent to the printer')}><Printer size={15} />Print label</button><span className="grow" /><button className="btn primary" onClick={onClose}>Done</button></div>
    </Modal>
  )

  return (
    <Modal onClose={onClose} title={`Ship order #${o.num}`} top>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>1. Pack and check each item</h3>
        <div className="col" style={{ gap: 8 }}>{o.items.map((it, i) => { const p = product(it.productId), on = packed.includes(i); return (
          <button key={i} className={'opt' + (on ? ' on' : '')} onClick={() => setPacked(l => on ? l.filter(x => x !== i) : [...l, i])} role="checkbox" aria-checked={on}>
            <span className={'check' + (on ? ' on' : '')}><Check size={11} strokeWidth={3} /></span><Thumb name={p.name} hue={p.hue} />
            <span className="grow"><span style={{ display: 'block', fontWeight: 500 }}>{p.name}</span><span className="small muted">{p.sku}</span></span><b style={{ fontWeight: 600 }}>× {it.qty}</b></button>) })}</div></div>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>2. Where it goes</h3>
        <div className="small muted" style={{ marginBottom: 6 }}>{o.delivery?.name ?? c.name}, {o.delivery?.phone ?? c.phone}</div>
        <label className="field"><input value={address} onChange={e => setAddress(e.target.value)} aria-label="Delivery address" /></label></div>
      <div className="sec"><h3 style={{ marginBottom: 10 }}>3. Carrier for a {weight} kg parcel</h3>
        <div className="col" style={{ gap: 8 }} role="radiogroup">{options.map(k => (
          <button key={k} className={'opt' + (k === carrier ? ' on' : '')} onClick={() => setCarrier(k)} role="radio" aria-checked={k === carrier}>
            <span className="radio" /><Mark name={k} size="lg" /><span className="grow"><span style={{ display: 'block', fontWeight: 550 }}>{k}</span><span className="small muted">Arrives by {dayLabel(etaOf(k))}</span></span>
            {beforeNewYear(k) && <Badge tone="green" dot={false}>Before New Year</Badge>}<b style={{ fontWeight: 600, width: 54, textAlign: 'right' }}>{money(CARRIERS[k].price, 2)}</b></button>))}</div></div>
      <div className="sec row"><span className="small muted grow">{allPacked ? 'Everything is packed.' : `Tick ${o.items.length - packed.length} more ${o.items.length - packed.length === 1 ? 'item' : 'items'} to continue.`}</span>
        <button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" disabled={!allPacked} onClick={create}>Create label and ship</button></div>
    </Modal>
  )
}
