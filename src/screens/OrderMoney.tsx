import { useEffect, useState } from 'react'
import { Printer, Send, Link2, Copy, Eye, FileText, PackageCheck, Undo2, Check } from 'lucide-react'
import { NOW, PAY, PAY_METHODS, REFUND_REASONS, SELLER, canSendPayLink, clock, customer, dayLabel, invoiceNo, money, payLinkState, payUrl, product, refundLeft, type Order } from '../data'
import { Modal, Mark, useStore } from '../ui'

type Open = 'pay' | 'invoice' | 'packing' | 'refund' | null

/** Pay link, documents and refund of one order: a section for the order card. */
export function OrderMoney({ order: o }: { order: Order }) {
  const { sendPayLink, toast, chats } = useStore()
  const [open, setOpen] = useState<Open>(null)
  const link = payLinkState(o), left = refundLeft(o)
  return (
    <div className="sec" data-testid="order-money"><h3 style={{ marginBottom: 12 }}>Payment and documents</h3>
      {(link !== 'none' || canSendPayLink(o)) && <div className={'hint' + (link === 'paid' ? ' t-green' : '')} style={{ marginBottom: 12, flexWrap: 'wrap' }} data-testid="pay-link">
        {link === 'paid' ? <Check size={16} /> : <Link2 size={16} />}
        <span className="grow" style={{ minWidth: 160 }}>
          {link === 'none' && 'No pay link yet. Send one and the order is marked paid when the buyer pays.'}
          {link === 'sent' && `Pay link ${chats.some(c => c.saleOrderId === o.id || c.customerId === o.customerId) ? 'sent' : 'created'} ${dayLabel(o.payLink!.sentAt)} at ${clock(o.payLink!.sentAt)}, not opened yet.`}
          {link === 'opened' && 'The buyer opened the pay link and has not paid yet.'}
          {link === 'paid' && `Paid by the pay link ${dayLabel(o.payLink!.paidAt!)} at ${clock(o.payLink!.paidAt!)}.`}
          {link !== 'none' && <span className="small muted num" style={{ display: 'block' }}>{payUrl(o)}</span>}</span>
        {link === 'none' && <button className="btn sm primary" onClick={() => sendPayLink(o.id)}><Send size={14} />Send pay link</button>}
        {(link === 'sent' || link === 'opened') && <>
          <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(payUrl(o)).catch(() => { }); toast('Pay link copied') }}><Copy size={14} />Copy</button>
          <button className="btn sm" onClick={() => setOpen('pay')}><Eye size={14} />Open as the buyer</button></>}
      </div>}
      <div className="row wrap gap6">
        <button className="btn" onClick={() => setOpen('invoice')}><FileText size={15} />Invoice</button>
        <button className="btn" onClick={() => setOpen('packing')}><PackageCheck size={15} />Packing slip</button>
        {left > 0 && <button className="btn" onClick={() => setOpen('refund')}><Undo2 size={15} />Refund</button>}
      </div>
      {!!o.refunded && <p className="small muted" style={{ marginTop: 10 }}>{money(o.refunded, 2)} of {money(o.total, 2)} refunded.</p>}
      {open === 'pay' && <PayPage order={o} onClose={() => setOpen(null)} />}
      {(open === 'invoice' || open === 'packing') && <OrderDoc order={o} kind={open} onClose={() => setOpen(null)} />}
      {open === 'refund' && <RefundForm order={o} onClose={() => setOpen(null)} />}
    </div>
  )
}

const Lines = ({ o }: { o: Order }) => { const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0); return <>
  <div className="row between"><span>Subtotal</span><span className="num">{money(sub, 2)}</span></div>
  <div className="row between"><span>Delivery</span><span className="num">{o.shipping ? money(o.shipping, 2) : 'Free'}</span></div>
  {o.discount > 0 && <div className="row between"><span>Discount</span><span className="num">−{money(o.discount, 2)}</span></div>}
  <div className="row between" style={{ fontWeight: 650, fontSize: 16 }}><span>Total</span><span className="num">{money(o.total, 2)}</span></div></> }

/** What the buyer sees behind the pay link. Demo: no card is asked and no money moves. */
function PayPage({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { openPayLink, payOrder } = useStore()
  const [via, setVia] = useState<string>(PAY_METHODS[0])
  useEffect(() => openPayLink(o.id), [o.id])   // opening the page is what the seller sees as "opened"
  return (
    <Modal onClose={onClose} title="Pay page, as the buyer sees it" top>
      <div className="sec"><div className="paper" data-testid="pay-page">
        <div className="row between"><b>{SELLER.name}</b><span className="num">Order #{o.num}</span></div>
        <div className="col gap6" style={{ margin: '14px 0' }}>{o.items.map((it, i) => <div key={i} className="row between"><span>{product(it.productId).name} × {it.qty}</span><span className="num">{money(it.qty * it.price, 2)}</span></div>)}</div>
        <div className="col gap6 paper-sum"><Lines o={o} /></div>
        {o.pay === 'unpaid'
          ? <><div className="pay-methods" role="radiogroup" aria-label="Payment method">{PAY_METHODS.map(m => <button key={m} className={'opt' + (m === via ? ' on' : '')} role="radio" aria-checked={m === via} onClick={() => setVia(m)}>{m === 'Card' ? <><Mark name="Visa" /><Mark name="Mastercard" /></> : <Mark name={m} />}<span>{m}</span></button>)}</div>
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={() => payOrder(o.id, true, via)}>Pay {money(o.total, 2)}</button></>
          : <p className="row gap6" style={{ marginTop: 16, justifyContent: 'center', fontWeight: 600 }}><Check size={16} />{o.pay === 'paid' ? 'Paid. Thank you!' : PAY[o.pay].label}</p>}
      </div>
        <p className="small muted" style={{ marginTop: 10 }}>Demo page. No card is asked and no real payment is made.</p></div>
    </Modal>
  )
}

/** Invoice (with prices) or packing slip (without). Printing uses the browser, which can also save a PDF. */
function OrderDoc({ order: o, kind, onClose }: { order: Order; kind: 'invoice' | 'packing'; onClose: () => void }) {
  const { chats, sendInvoice } = useStore()
  const c = customer(o.customerId), inv = kind === 'invoice', pcs = o.items.reduce((s, i) => s + i.qty, 0)
  const hasChat = chats.some(ch => ch.saleOrderId === o.id || ch.customerId === o.customerId)
  return (
    <Modal onClose={onClose} title={inv ? 'Invoice' : 'Packing slip'} className="doc-modal" top>
      <div className="sec"><div className="paper doc" data-testid="order-doc">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div><b style={{ fontSize: 16 }}>{SELLER.name}</b><div className="small">{SELLER.address}</div><div className="small">{SELLER.email}</div></div>
          <div style={{ textAlign: 'right' }}><b style={{ fontSize: 16 }}>{inv ? `Invoice ${invoiceNo(o)}` : 'Packing slip'}</b><div className="small num">Order #{o.num}</div><div className="small">{dayLabel(inv ? o.createdAt : NOW)}</div></div></div>
        <div style={{ margin: '16px 0' }}><div className="small">{inv ? 'Bill to' : 'Ship to'}</div><b>{o.delivery?.name ?? c.name}</b>
          <div className="small">{o.delivery?.address ?? `${c.city}, ${c.country}`}</div><div className="small">{inv ? c.email : `${o.delivery?.phone ?? c.phone}, ${o.carrier}`}</div></div>
        <table className="doc-t"><thead><tr><th>Item</th><th>SKU</th><th className="right">Qty</th>{inv && <><th className="right">Price</th><th className="right">Amount</th></>}</tr></thead>
          <tbody>{o.items.map((it, i) => { const p = product(it.productId); return <tr key={i}><td>{p.name}</td><td className="num">{p.sku}</td><td className="num right">{it.qty}</td>
            {inv && <><td className="num right">{money(it.price, 2)}</td><td className="num right">{money(it.qty * it.price, 2)}</td></>}</tr> })}</tbody></table>
        {inv ? <div className="col gap6 paper-sum" style={{ marginLeft: 'auto', maxWidth: 260 }}><Lines o={o} />
          <div className="row between small"><span>Payment</span><span>{PAY[o.pay].label}{o.refunded && o.pay === 'paid' ? `, ${money(o.refunded, 2)} refunded` : ''}</span></div></div>
          : <p className="small" style={{ marginTop: 12 }}>{pcs} {pcs === 1 ? 'item' : 'items'} in this parcel.{o.note ? ` Note: ${o.note}` : ''}</p>}
        {inv && <p className="small" style={{ marginTop: 14 }}>No tax is shown: this demo does not calculate VAT or sales tax.</p>}
      </div></div>
      <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}>
        {inv && hasChat && <button className="btn" onClick={() => { sendInvoice(o.id); onClose() }}><Send size={15} />Send in the chat</button>}
        <button className="btn primary" onClick={() => window.print()}><Printer size={15} />Print or save as PDF</button></div>
    </Modal>
  )
}

function RefundForm({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { refundOrder } = useStore()
  const left = refundLeft(o)
  const [amount, setAmount] = useState(left.toFixed(2)), [reason, setReason] = useState(REFUND_REASONS[0]), [err, setErr] = useState('')
  const n = Number(amount.replace(',', '.'))
  const submit = () => refundOrder(o.id, n, reason) ? onClose() : setErr(`Enter an amount from $0.01 to ${money(left, 2)}`)
  return (
    <Modal onClose={onClose} title={`Refund for order #${o.num}`} top>
      <form className="sec col" style={{ gap: 12 }} onSubmit={e => { e.preventDefault(); submit() }} data-testid="refund">
        <p className="small muted">Paid {money(o.total, 2)}{o.refunded ? `, already refunded ${money(o.refunded, 2)}` : ''}. Up to {money(left, 2)} can go back.</p>
        <label><span className="label">Amount, $</span><span className="field"><input inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setErr('') }} aria-label="Refund amount" aria-invalid={!!err} /></span></label>
        <label><span className="label">Reason</span><select className="btn" style={{ width: '100%' }} value={reason} onChange={e => setReason(e.target.value)}>{REFUND_REASONS.map(r => <option key={r}>{r}</option>)}</select></label>
        {err && <p className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{err}</p>}
        <p className="small muted">Demo: the refund is written to Money and to the order, no money moves.</p>
        <div className="row"><span className="grow" /><button type="button" className="btn" onClick={onClose}>Cancel</button><button className="btn primary">Refund {n > 0 ? money(n, 2) : ''}</button></div>
      </form>
    </Modal>
  )
}
