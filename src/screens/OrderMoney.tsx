import { useEffect, useState } from 'react'
import { Printer, Send, Link2, Copy, Eye, FileText, PackageCheck, Undo2, Check, Coins, Receipt as ReceiptIcon } from 'lucide-react'
import { NOW, PAY, PAY_METHODS, REFUND_REASONS, HAND_METHODS, SELLER, canSendPayLink, canAskPart, askFor, linkSum, dueOf, payKey, isFull, prepayPatch, clock, customer, dayLabel, invoiceNo, money, payLinkState, payUrl, product, refundLeft, type Order, place } from '../data'
import { Modal, Mark, useStore } from '../ui'
import { can } from '../team'
import { ibanShown, nextReceipt, receiptDue, receiptNo, backLeft, returnParts } from '../seller'
import { imported } from '../stock'
import { t, tn, cur, toShown, fromField, fromShown, inText } from '../i18n'

type Open = 'pay' | 'invoice' | 'packing' | 'receipt' | 'refund' | 'prepay' | 'ask' | null

/** Pay link, documents and refund of one order: a section for the order card. */
export function OrderMoney({ order: o }: { order: Order }) {
  const { sendPayLink, toast, chats } = useStore()
  const [open, setOpen] = useState<Open>(null)
  const link = payLinkState(o), left = refundLeft(o), part = payKey(o) === 'part', due = dueOf(o), ask = o.payLink?.ask, cod = o.pay === 'cod', open_ = due > 0 && o.status !== 'cancelled' && o.status !== 'returned'
  return (
    <div className="sec" data-testid="order-money"><h3 style={{ marginBottom: 12 }}>{t('Payment and documents')}</h3>
      {part && <div style={{ marginBottom: 12 }} data-testid="part-paid"><div className="row between small"><span>{t('Prepaid {0}', money(o.prepaid!, 2))}</span><b style={{ fontWeight: 600 }}>{o.status === 'cancelled' || o.status === 'returned' ? t('Not returned to the buyer yet') : t('{0} left to pay', money(due, 2))}</b></div>
        <div className="pay-bar" role="img" aria-label={t('{0}% paid', Math.round(o.prepaid! / o.total * 100))}><i style={{ width: o.prepaid! / o.total * 100 + '%' }} /></div></div>}
      {(link !== 'none' || canAskPart(o)) && <div className={'hint' + (link === 'paid' ? ' t-green' : '')} style={{ marginBottom: 12, flexWrap: 'wrap' }} data-testid="pay-link">
        {link === 'paid' ? <Check size={16} /> : <Link2 size={16} />}
        <span className="grow" style={{ minWidth: 240 }}>
          {link === 'none' && t(cod ? 'The buyer pays on delivery. A link can take a part of it in advance.' : 'No pay link yet. Send one and the order is marked paid when the buyer pays.')}
          {link === 'sent' && t(chats.some(c => c.saleOrderId === o.id || c.customerId === o.customerId) ? 'Pay link sent {0} at {1}, not opened yet.' : 'Pay link created {0} at {1}, not opened yet.', dayLabel(o.payLink!.sentAt), clock(o.payLink!.sentAt))}
          {link === 'opened' && t('The buyer opened the pay link and has not paid yet.')}
          {link === 'paid' && (ask ? t('Prepayment of {0} came by the pay link {1} at {2}.', money(ask, 2), dayLabel(o.payLink!.paidAt!), clock(o.payLink!.paidAt!)) : t('Paid by the pay link {0} at {1}.', dayLabel(o.payLink!.paidAt!), clock(o.payLink!.paidAt!)))}
          {(link === 'sent' || link === 'opened') && ask && open_ && <span style={{ display: 'block' }} data-testid="link-ask">{t('It asks for {0} out of {1}.', money(linkSum(o), 2), money(due, 2))}</span>}
          {link !== 'none' && <span className="small muted num" style={{ display: 'block' }}>{payUrl(o)}</span>}</span>
        {(link === 'none' || link === 'paid') && canSendPayLink(o) && <button className="btn sm primary" onClick={() => sendPayLink(o)}><Send size={14} />{t(link === 'paid' ? 'Send a link for the rest' : 'Send pay link')}</button>}
        {link !== 'paid' && canAskPart(o) && <button className="btn sm" onClick={() => setOpen('ask')}><Coins size={14} />{t(link === 'none' ? 'Ask for a part' : 'Change the amount')}</button>}
        {(link === 'sent' || link === 'opened') && <>
          <button className="btn sm" onClick={() => { navigator.clipboard?.writeText(payUrl(o)).catch(() => { }); toast(t('Pay link copied')) }}><Copy size={14} />{t('Copy')}</button>
          <button className="btn sm" onClick={() => setOpen('pay')}><Eye size={14} />{t('Open as the buyer')}</button></>}
      </div>}
      <div className="row wrap gap6">
        {open_ && <button className="btn" onClick={() => setOpen('prepay')}><Coins size={15} />{t(part ? 'Take more money' : 'Take a prepayment')}</button>}
        <button className="btn" onClick={() => setOpen('invoice')}><FileText size={15} />{t('Invoice')}</button>
        <button className="btn" onClick={() => setOpen('packing')}><PackageCheck size={15} />{t('Packing slip')}</button>
        {!imported(o) && (!!receiptDue(o) || !!o.receipts?.length) && <button className="btn" onClick={() => setOpen('receipt')}><ReceiptIcon size={15} />{t('Receipt')}{!!receiptDue(o) && !!o.receipts?.length && <span className="count num">1</span>}</button>}
        {left > 0 && can('refund') && <button className="btn" onClick={() => setOpen('refund')}><Undo2 size={15} />{t('Refund')}</button>}
      </div>
      {!!o.refunded && <p className="small muted" style={{ marginTop: 10 }}>{t('{0} of {1} refunded.', money(o.refunded, 2), money(o.total, 2))}</p>}
      {open === 'pay' && <PayPage order={o} onClose={() => setOpen(null)} />}
      {(open === 'invoice' || open === 'packing') && <OrderDoc order={o} kind={open} onClose={() => setOpen(null)} />}
      {open === 'receipt' && <ReceiptDoc order={o} onClose={() => setOpen(null)} />}
      {(open === 'prepay' || open === 'ask') && <PrepayForm order={o} byLink={open === 'ask'} onClose={() => setOpen(null)} />}
      {open === 'refund' && <RefundForm order={o} onClose={() => setOpen(null)} />}
    </div>
  )
}

const Lines = ({ o }: { o: Order }) => { const sub = o.items.reduce((s, i) => s + i.qty * i.price, 0); return <>
  <div className="row between"><span>{t('Subtotal')}</span><span className="num">{money(sub, 2)}</span></div>
  <div className="row between"><span>{t('Delivery')}</span><span className="num">{o.shipping ? money(o.shipping, 2) : t('Free')}</span></div>
  {o.discount > 0 && <div className="row between"><span>{t('Discount')}</span><span className="num">−{money(o.discount, 2)}</span></div>}
  <div className="row between" style={{ fontWeight: 650, fontSize: 16 }}><span>{t('Total')}</span><span className="num">{money(o.total, 2)}</span></div>
  {payKey(o) === 'part' && <><div className="row between"><span>{t('Prepayment')}</span><span className="num">−{money(o.prepaid!, 2)}</span></div><div className="row between" style={{ fontWeight: 650 }}><span>{t('Left to pay')}</span><span className="num">{money(dueOf(o), 2)}</span></div></>}</> }

/** What the buyer sees behind the pay link. Demo: no card is asked and no money moves. */
function PayPage({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { openPayLink, payOrder } = useStore()
  const [via, setVia] = useState<string>(PAY_METHODS[0]), sum = linkSum(o), later = dueOf(o) - sum, waits = o.pay === 'unpaid' || o.pay === 'cod'
  useEffect(() => openPayLink(o.id), [o.id])   // opening the page is what the seller sees as "opened"
  return (
    <Modal onClose={onClose} title={t('Pay page, as the buyer sees it')} top>
      <div className="sec"><div className="paper" data-testid="pay-page">
        <div className="row between"><b>{SELLER.name}</b><span className="num">{t('Order #{0}', o.num)}</span></div>
        <div className="col gap6" style={{ margin: '14px 0' }}>{o.items.map((it, i) => <div key={i} className="row between"><span>{t(product(it.productId).name)} × {it.qty}</span><span className="num">{money(it.qty * it.price, 2)}</span></div>)}</div>
        <div className="col gap6 paper-sum"><Lines o={o} />
          {waits && !o.payLink?.paidAt && later > 0 && <><div className="row between" style={{ fontWeight: 650 }}><span>{t('Pay now')}</span><span className="num">{money(sum, 2)}</span></div><div className="row between"><span>{t(o.pay === 'cod' ? 'On delivery' : 'Pay later')}</span><span className="num">{money(later, 2)}</span></div></>}</div>
        {waits && !o.payLink?.paidAt
          ? <><div className="pay-methods" role="radiogroup" aria-label={t('Payment method')}>{PAY_METHODS.map(m => <button key={m} className={'opt' + (m === via ? ' on' : '')} role="radio" aria-checked={m === via} onClick={() => setVia(m)}>{m === 'Card' ? <><Mark name="Visa" /><Mark name="Mastercard" /></> : <Mark name={m} />}<span>{m === 'Card' ? t(m) : m}</span></button>)}</div>
            <button className="btn primary" style={{ width: '100%', marginTop: 12 }} onClick={() => payOrder(o.id, true, via)}>{t('Pay {0}', money(sum, 2))}</button></>
          : <p className="row gap6" style={{ marginTop: 16, justifyContent: 'center', fontWeight: 600 }}><Check size={16} />{o.pay === 'paid' ? t('Paid. Thank you!') : payKey(o) === 'part' ? t('Prepayment received. Thank you!') : t(PAY[payKey(o)].label)}</p>}
      </div>
        <p className="small muted" style={{ marginTop: 10 }}>{t('Demo page. No card is asked and no real payment is made.')}</p></div>
    </Modal>
  )
}

/** Invoice (with prices) or packing slip (without). Printing uses the browser, which can also save a PDF. */
function OrderDoc({ order: o, kind, onClose }: { order: Order; kind: 'invoice' | 'packing'; onClose: () => void }) {
  const { chats, sendInvoice, toast } = useStore(), due = dueOf(o)
  const goal = t('Payment for goods, invoice {0} of {1}', invoiceNo(o), dayLabel(o.createdAt)) + (SELLER.vat ? '' : ', ' + t('without VAT'))
  const pay: [string, string][] = [['Recipient of the payment', SELLER.legal], [SELLER.kind === 'fop' ? 'Tax number' : 'Company code', SELLER.taxId], ['IBAN', ibanShown(SELLER.iban)], ...(SELLER.bank ? [['Bank', SELLER.bank] as [string, string]] : []), ['Purpose of the payment', goal]]
  const c = customer(o.customerId), inv = kind === 'invoice', pcs = o.items.reduce((s, i) => s + i.qty, 0)
  const hasChat = chats.some(ch => ch.saleOrderId === o.id || ch.customerId === o.customerId)
  return (
    <Modal onClose={onClose} title={inv ? t('Invoice') : t('Packing slip')} className="doc-modal" top>
      <div className="sec"><div className="paper doc" data-testid="order-doc">
        <div className="row between" style={{ alignItems: 'flex-start' }}>
          <div><b style={{ fontSize: 16 }}>{SELLER.name}</b><div className="small">{SELLER.legal}</div><div className="small">{SELLER.address}</div><div className="small">{SELLER.email}</div></div>
          <div style={{ textAlign: 'right' }}><b style={{ fontSize: 16 }}>{inv ? t('Invoice {0}', invoiceNo(o)) : t('Packing slip')}</b><div className="small num">{t('Order #{0}', o.num)}</div><div className="small">{dayLabel(inv ? o.createdAt : NOW)}</div></div></div>
        <div style={{ margin: '16px 0' }}><div className="small">{inv ? t('Bill to') : t('Ship to')}</div><b>{o.delivery?.name ?? c.name}</b>
          <div className="small">{o.delivery?.address ?? place(c)}</div><div className="small">{inv ? c.email : `${o.delivery?.phone ?? c.phone}, ${o.carrier}`}</div></div>
        <table className="doc-t"><thead><tr><th>{t('Item')}</th><th>SKU</th><th className="right">{t('Qty')}</th>{inv && <><th className="right">{t('Price')}</th><th className="right">{t('Amount')}</th></>}</tr></thead>
          <tbody>{o.items.map((it, i) => { const p = product(it.productId); return <tr key={i}><td>{t(p.name)}</td><td className="num">{p.sku}</td><td className="num right">{it.qty}</td>
            {inv && <><td className="num right">{money(it.price, 2)}</td><td className="num right">{money(it.qty * it.price, 2)}</td></>}</tr> })}</tbody></table>
        {inv ? <div className="col gap6 paper-sum" style={{ marginLeft: 'auto', maxWidth: 260 }}><Lines o={o} />
          <div className="row between small"><span>{t('Payment')}</span><span>{t(PAY[payKey(o)].label)}{o.refunded && o.pay === 'paid' ? ', ' + t('{0} refunded', money(o.refunded, 2)) : ''}</span></div></div>
          : <p className="small" style={{ marginTop: 12 }}>{t('{0} {1} in this parcel.', pcs, tn(pcs, 'item', 'items'))}{o.note ? ' ' + t('Note: {0}', o.note) : ''}</p>}
        {inv && due > 0 && o.status !== 'cancelled' && <div className="doc-pay" data-testid="requisites"><b>{t('Payment details')}</b>{pay.map(([k, v]) => <div key={k}><span className="small">{t(k)}</span><span className={k === 'IBAN' ? 'num' : ''}>{v}</span></div>)}</div>}
        {inv && <p className="small" style={{ marginTop: 14 }}>{t(SELLER.vat ? 'VAT is not shown apart: this demo does not calculate it.' : 'Without VAT: the seller is not a VAT payer.')}</p>}
      </div></div>
      {inv && SELLER.demo && <p className="sec small muted">{t('The payment details are made up. Type yours in Settings, Business details.')}</p>}
      <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}>
        {inv && due > 0 && o.status !== 'cancelled' && <button className="btn" onClick={() => { navigator.clipboard?.writeText([...pay.map(([k, v]) => `${t(k)}: ${v}`), `${t('Amount')}: ${money(due, 2)}`].join('\n')).catch(() => { }); toast(t('Payment details copied')) }}><Copy size={15} />{t('Copy the details')}</button>}
        {inv && hasChat && <button className="btn" onClick={() => { sendInvoice(o.id); onClose() }}><Send size={15} />{t('Send in the chat')}</button>}
        <button className="btn primary" onClick={() => window.print()}><Printer size={15} />{t('Print or save as PDF')}</button></div>
    </Modal>
  )
}

/** Money taken in advance, written down by hand, or (`byLink`) the amount a pay link asks for; the whole of what is due makes the order paid. */
export function PrepayForm({ order: o, byLink, chatId, onClose }: { order: Order; byLink: boolean; chatId?: string; onClose: () => void }) {
  const { prepay, sendPayLink } = useStore(), due = dueOf(o), all = !byLink || canSendPayLink(o)
  const [amount, setAmount] = useState(''), [method, setMethod] = useState(HAND_METHODS[0]), [err, setErr] = useState(false)
  const n = fromField(Number(amount.replace(/\s/g, '').replace(',', '.')), due), full = all && isFull(o, n), next = prepayPatch(o, n)
  return (
    <Modal onClose={onClose} title={t(byLink ? 'Pay link for order #{0}' : 'Payment for order #{0}', o.num)} top>
      <form className="sec col" style={{ gap: 12 }} onSubmit={e => { e.preventDefault(); (byLink ? askFor(o, n) !== null && sendPayLink(o, n, chatId) : prepay(o.id, n, method)) ? onClose() : setErr(true) }} data-testid={byLink ? 'ask-part' : 'prepay'}>
        <p className="small muted">{t('Left to pay')}: <b className="num" style={{ color: 'var(--text)' }}>{money(due, 2)}</b></p>
        <label><span className="label">{t('Amount, {0}', cur())}</span><span className="field"><input autoFocus inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setErr(false) }} aria-invalid={err} /></span></label>
        <div className="row gap6 wrap">{(all ? [10, 30, 50, 100] : [10, 30, 50]).map(p => <button key={p} type="button" className="btn sm" onClick={() => { setAmount(toShown(p === 100 ? due : due * p / 100).toFixed(2)); setErr(false) }}>{p === 100 ? t('All of it') : p + '%'}</button>)}</div>
        {!byLink && <label><span className="label">{t('Payment method')}</span><select className="btn" style={{ width: '100%' }} value={method} onChange={e => setMethod(e.target.value)}>{HAND_METHODS.map(m => <option key={m} value={m}>{t(m)}</option>)}</select></label>}
        {err ? <p className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{all ? t('Enter an amount from {0} to {1}', money(fromShown(.01), 2), money(due, 2)) : t('Enter an amount below {0}: the buyer pays the rest on delivery', money(due, 2))}</p>
          : (full || next) && <p className="small">{full ? t(byLink ? 'The link will ask for all that is due.' : 'The order will be marked paid.') : t('After that {0} is left to pay', money(dueOf({ ...o, ...next }), 2))}</p>}
        <p className="small muted">{t(byLink ? 'Demo: the link goes to the chat of the buyer inside the app, no real payment is made.' : 'Demo: the payment is written to Money and to the order, no money moves.')}</p>
        <div className="row"><span className="grow" /><button type="button" className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary">{t(byLink ? 'Send pay link' : 'Write down')}</button></div>
      </form>
    </Modal>
  )
}

function RefundForm({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { refundOrder } = useStore()
  const left = refundLeft(o)
  const [amount, setAmount] = useState(toShown(left).toFixed(2)), [reason, setReason] = useState(REFUND_REASONS[0]), [err, setErr] = useState('')
  const n = fromField(Number(amount.replace(/\s/g, '').replace(',', '.')), left)
  const submit = () => refundOrder(o.id, n, reason) ? onClose() : setErr(t('Enter an amount from {0} to {1}', money(fromShown(.01), 2), money(left, 2)))
  return (
    <Modal onClose={onClose} title={t('Refund for order #{0}', o.num)} top>
      <form className="sec col" style={{ gap: 12 }} onSubmit={e => { e.preventDefault(); submit() }} data-testid="refund">
        <p className="small muted">{o.refunded ? t('Paid {0}, already refunded {1}. Up to {2} can go back.', money(o.total, 2), money(o.refunded, 2), money(left, 2)) : t('Paid {0}. Up to {1} can go back.', money(o.pay === 'paid' ? o.total : left, 2), money(left, 2))}</p>
        <label><span className="label">{t('Amount, {0}', cur())}</span><span className="field"><input inputMode="decimal" value={amount} onChange={e => { setAmount(e.target.value); setErr('') }} aria-label={t('Refund amount')} aria-invalid={!!err} /></span></label>
        <label><span className="label">{t('Reason')}</span><select className="btn" style={{ width: '100%' }} value={reason} onChange={e => setReason(e.target.value)}>{REFUND_REASONS.map(r => <option key={r} value={r}>{t(r)}</option>)}</select></label>
        {err && <p className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{err}</p>}
        <p className="small muted">{t('Demo: the refund is written to Money and to the order, no money moves.')}</p>
        <div className="row"><span className="grow" /><button type="button" className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary">{n > 0 ? t('Refund {0}', money(n, 2)) : t('Refund')}</button></div>
      </form>
    </Modal>
  )
}

/** Receipts of an order. Demo: it looks like one and is counted like one, but no cash register service or tax office gets it. */
function ReceiptDoc({ order: o, onClose }: { order: Order; onClose: () => void }) {
  const { orders, patchOrder, toast } = useStore(), made = o.receipts ?? []
  const [way, setWay] = useState('Card'), [pick, setPick] = useState(0), [back, setBack] = useState<number[]>()
  const next = nextReceipt(o, orders, way, NOW, back), draft = !!next && pick >= made.length, r = draft ? next : made[Math.min(pick, made.length - 1)]
  useEffect(() => { setPick(receiptDue(o) ? made.length : made.length - 1); setBack(undefined) }, [made.length])   // eslint-disable-line react-hooks/exhaustive-deps
  if (!r) return null
  const ret = r.kind === 'return', units = r.back, parts = ret && units ? returnParts(o, r, draft ? made : made.filter(x => x.no < r.no)) : null, left = backLeft(o)
  const row = (name: string, n: number, sign = '') => n > 0 && <div className="row between small"><span>{t(name)}</span><span className="num">{sign}{money(n, 2)}</span></div>
  const whole = r.kind === 'sale' && r.sum === o.total
  const issue = () => { patchOrder(o.id, { receipts: [...made, next!] }, `${next!.kind === 'sale' ? 'Demo receipt' : 'Demo return receipt'} ${receiptNo(next!.no)}: ${inText(next!.sum)}`); toast(t('Demo receipt issued')) }
  return <Modal onClose={onClose} title={t('Receipt for order #{0}', o.num)} className="doc-modal" top>
    {made.length + (next ? 1 : 0) > 1 && <div className="sec row wrap gap6">{made.map((x, i) => <button key={x.no} className={'btn sm' + (i === pick ? ' primary' : '')} onClick={() => setPick(i)}>{receiptNo(x.no)}</button>)}{next && <button className={'btn sm' + (draft ? ' primary' : '')} onClick={() => setPick(made.length)}>{t('New receipt')}</button>}</div>}
    <div className="sec"><div className="paper doc receipt" data-testid="receipt">
      <div style={{ textAlign: 'center' }}><b>{SELLER.legal}</b><div className="small">{t(SELLER.kind === 'fop' ? 'Tax number' : 'Company code')} {SELLER.taxId}</div><div className="small">{SELLER.address}</div><b style={{ display: 'block', marginTop: 8 }}>{t(r.kind === 'sale' ? 'Sale receipt' : 'Return receipt')}</b></div>
      <div className="col gap6 paper-sum" style={{ marginTop: 10 }}>{ret && !units && <span>{t('Prepayment')}</span>}{units && !draft && units.every(n => !n) && <span>{t('Money only, no goods given back')}</span>}{draft && units && <span className="small">{t('Pick what the buyer gave back. Leave 0 when only money goes back.')}</span>}
        {o.items.map((it, i) => { const p = product(it.productId), n = ret ? units?.[i] ?? 0 : it.qty; return (ret ? !!units && (draft ? left[i] > 0 : n > 0) : true) && <div key={i}><div>{p.uktzed ? p.uktzed + ' ' : ''}{t(p.name)}</div><div className="row between small"><span className="num row gap6">{draft && units ? <select className="btn sm" value={n} aria-label={t('Given back: {0}', t(p.name))} onChange={e => setBack(units.map((x, j) => j === i ? Number(e.target.value) : x))}>{Array.from({ length: left[i] + 1 }, (_, x) => <option key={x}>{x}</option>)}</select> : n} × {money(it.price, 2)}</span><span className="num">{money(n * it.price, 2)}</span></div></div> })}</div>
      <div className="col gap6 paper-sum" style={{ marginTop: 10 }}>{parts && <>{row('Discount', parts.discount, '−')}{parts.goods > 0 && row(parts.other === o.shipping ? 'Delivery' : 'Other money back', parts.other)}{row('Given back earlier', parts.earlier, '−')}{row('Kept by the shop', parts.withheld, '−')}</>}{!ret && <>{row('Delivery', o.shipping)}{row('Discount', o.discount, '−')}</>}
        {!ret && !whole && <div className="row between small"><span>{t('Order total')}</span><span className="num">{money(o.total, 2)}</span></div>}
        <div className="row between" style={{ fontWeight: 650, fontSize: 16 }}><span>{t(r.kind === 'return' ? 'Given back' : whole ? 'Total' : 'Paid by this receipt')}</span><span className="num" data-testid="receipt-sum">{money(r.sum, 2)}</span></div>
        <div className="row between small"><span>{t('Payment method')}</span><span>{t(r.way)}</span></div><div className="small">{t(SELLER.vat ? 'VAT is not shown apart: this demo does not calculate it.' : 'Without VAT: the seller is not a VAT payer.')}</div></div>
      <div className="small paper-sum" style={{ marginTop: 10, textAlign: 'center' }}>{draft ? t('Not issued yet') : <span className="num">{receiptNo(r.no)}, {dayLabel(r.at)}, {clock(r.at)}</span>}<b style={{ display: 'block' }}>{t('Demo, not a fiscal receipt')}</b></div>
    </div>
      <p className="small muted" style={{ marginTop: 10 }}>{t('Demo: the receipt is not registered anywhere. A real one needs a cash register service linked to the tax office.')}</p></div>
    <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}>{draft ? <><label className="row gap6"><span className="small muted">{t('Payment method')}</span><select className="btn" value={way} onChange={e => setWay(e.target.value)}>{HAND_METHODS.map(m => <option key={m} value={m}>{t(m)}</option>)}</select></label><button className="btn primary" onClick={issue}><ReceiptIcon size={15} />{t('Issue a demo receipt')}</button></>
      : <button className="btn primary" onClick={() => window.print()}><Printer size={15} />{t('Print or save as PDF')}</button>}</div>
  </Modal>
}
