import { useState } from 'react'
import { GripVertical, Zap, Sparkles, FlaskConical } from 'lucide-react'
import { CARRIERS, PAY_SERVICES, CHANNELS, CHANNEL_IDS, CHANNEL_KINDS, kindOf, type ChannelKind, STATUSES, STATUS_IDS, TEAM, NOW, DAY, customer, money, parseRule, type ChannelId } from '../data'
import { useStore, Channel, Mark, Avatar, Badge } from '../ui'

const EXAMPLES = [
  'When an Etsy order is paid, move it to Packing and message the customer',
  'When an Instagram order over $150 is paid, tag the buyer as VIP and notify the owner',
  'When an order is not paid, remind the customer',
]
const RULES = [
  ['When an order is paid', 'move it to Confirmed and notify the warehouse', true],
  ['When a parcel ships', 'send the tracking link to the customer', true],
  ['When stock falls below 8', 'create a restock task for the owner', true],
  ['When a chat waits 15 minutes', 'assign it to whoever is online', false],
  ['When an order is delivered', 'ask for a review after 3 days', false],
] as const
type Tab = 'channels' | 'statuses' | 'team' | 'rules'

export default function Settings() {
  const { toast, orders } = useStore()
  const [draft, setDraft] = useState('')
  const [tested, setTested] = useState('')
  const [custom, setCustom] = useState<{ title: string; sub: string; on: boolean }[]>([])
  const parsed = tested ? parseRule(tested) : null
  const recent = orders.filter(o => NOW - o.createdAt < 30 * DAY)
  const hits = parsed ? recent.filter(parsed.test) : []
  const cap = (t: string) => t[0].toUpperCase() + t.slice(1)
  const [tab, setTab] = useState<Tab>('channels')
  const [on, setOn] = useState<Record<string, boolean>>({ instagram: true, amazon: true, etsy: true, shopify: true, ebay: true, prom: false, rozetka: false, site: true, facebook: true, telegram: true, viber: true, whatsapp: true, tiktok: true, olx: true, epicentr: true, kasta: true, allo: true, horoshop: true, DHL: true, Stripe: true, 'Nova Poshta': true, Ukrposhta: true, monobank: true, LiqPay: true })
  const [rules, setRules] = useState<boolean[]>(RULES.map(r => r[2]))
  const flip = (k: string, name: string) => { setOn(o => ({ ...o, [k]: !o[k] })); toast(on[k] ? `${name} disconnected` : `${name} connected`) }
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="tabs" role="tablist">{([['channels', 'Sales channels'], ['statuses', 'Order statuses'], ['team', 'Team'], ['rules', 'Automations']] as [Tab, string][]).map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{l}</button>)}</div>
      <div className="grow pad" style={{ overflow: 'auto' }}>
        {tab === 'channels' && <div className="grid" style={{ gap: 24 }}>
          <div><h2>Where you sell</h2><p className="muted" style={{ margin: '4px 0 14px' }}>Orders and messages from connected channels land in one list.</p>
            {(Object.keys(CHANNEL_KINDS) as ChannelKind[]).map(k => <div key={k} style={{ marginBottom: 18 }}><div className="small muted" style={{ marginBottom: 8 }}>{CHANNEL_KINDS[k]}</div>
            <div className="igrid">{CHANNEL_IDS.filter(id => kindOf(id) === k).map((id: ChannelId) => <div key={id} className="card row" style={{ padding: 14 }}><Channel id={id} label={false} size="lg" /><div className="grow"><div style={{ fontWeight: 600 }}>{CHANNELS[id].name}</div><div className="small muted">{on[id] ? 'Connected' : 'Not connected'}</div></div>
              <button className={'switch' + (on[id] ? ' on' : '')} role="switch" aria-checked={!!on[id]} aria-label={CHANNELS[id].name} onClick={() => flip(id, CHANNELS[id].name)} /></div>)}</div></div>)}
            <p className="small muted">Demo: the switches connect nothing. Logos belong to their owners; services without an open logo keep letters.</p></div>
          <div><h2>Delivery and payments</h2><p className="muted" style={{ margin: '4px 0 14px' }}>Print labels and collect money without leaving the order.</p>
            {([['Delivery', Object.keys(CARRIERS).map(n => [n, 'Labels and tracking'] as const)], ['Payments', PAY_SERVICES]] as const).map(([h, list]) => <div key={h} style={{ marginBottom: 18 }}><div className="small muted" style={{ marginBottom: 8 }}>{h}</div>
            <div className="igrid">{list.map(([n, d]) => <div key={n} className="card row" style={{ padding: 14 }}><Mark name={n} size="lg" /><div className="grow"><div style={{ fontWeight: 600 }}>{n}</div><div className="small muted">{d}</div></div>
              <button className={'switch' + (on[n] ? ' on' : '')} role="switch" aria-checked={!!on[n]} aria-label={n} onClick={() => flip(n, n)} /></div>)}</div></div>)}</div>
        </div>}
        {tab === 'statuses' && <div style={{ maxWidth: 560 }}><h2>Order statuses</h2><p className="muted" style={{ margin: '4px 0 10px' }}>Every order moves through these steps, top to bottom.</p>
          {STATUS_IDS.map(s => <div key={s} className="set-row"><GripVertical size={16} className="faint" /><Badge tone={STATUSES[s].tone}>{STATUSES[s].label}</Badge><span className="grow" /><button className="btn sm ghost" onClick={() => toast('Renaming opens in the full version')}>Rename</button></div>)}</div>}
        {tab === 'team' && <div style={{ maxWidth: 560 }}><div className="row between"><div><h2>Team</h2><p className="muted" style={{ margin: '4px 0 10px' }}>One price for the whole team, no per-seat fee.</p></div><button className="btn" onClick={() => toast('Invite link copied')}>Invite a teammate</button></div>
          {TEAM.map(m => <div key={m.id} className="set-row"><Avatar name={m.name} hue={m.hue} size="lg" /><div className="grow"><div style={{ fontWeight: 550 }}>{m.name}</div><div className="small muted">{m.name.split(' ')[0].toLowerCase()}@hearthloom.example</div></div><span className="tag">{m.role}</span></div>)}</div>}
        {tab === 'rules' && <div style={{ maxWidth: 680 }}><h2>Automations</h2><p className="muted" style={{ margin: '4px 0 12px' }}>Describe a routine step in your own words. Mirta shows which past orders it would have touched before you switch it on.</p>
          <div className="rule-box" data-testid="rule-box">
            <textarea className="field" value={draft} onChange={e => { setDraft(e.target.value); setTested('') }} placeholder="When an Etsy order is paid, move it to Packing and message the customer" aria-label="Describe a rule" />
            <div className="row wrap gap6"><span className="small muted">Try:</span>{EXAMPLES.map(x => <button key={x} className="btn sm" onClick={() => { setDraft(x); setTested(x) }}>{x.length > 46 ? x.slice(0, 44) + '…' : x}</button>)}</div>
            <div className="row"><button className="btn primary" disabled={!draft.trim()} style={{ opacity: draft.trim() ? 1 : .5 }} onClick={() => setTested(draft)}><FlaskConical size={15} />Test on past orders</button></div>
            {tested && !parsed && <div className="hint t-amber"><Sparkles size={15} /><span>I couldn’t find a condition in that sentence. Name a channel, a payment state or an amount, for example “paid Amazon orders over $100”.</span></div>}
            {parsed && <div className="col" style={{ gap: 10 }} data-testid="dry-run">
              <div className="kv" style={{ gridTemplateColumns: '60px 1fr' }}><span>When</span><span>{cap(parsed.when.join(', '))}</span><span>Then</span><span>{cap(parsed.then.join(', then '))}</span></div>
              <div className="hint"><FlaskConical size={15} /><span><b style={{ fontWeight: 600 }}>Would have run on {hits.length} of {recent.length} orders</b> in the last 30 days{hits.length ? `, worth ${money(hits.reduce((x, o) => x + o.total, 0))}` : ''}. Nothing has been changed.</span></div>
              {hits.slice(0, 5).map(o => <div key={o.id} className="row small"><b style={{ fontWeight: 550, width: 64 }}>#{o.num}</b><span className="grow ellipsis">{customer(o.customerId).name}</span><Channel id={o.channel} /><span style={{ width: 70, textAlign: 'right' }}>{money(o.total, 2)}</span></div>)}
              {hits.length > 5 && <span className="small muted">and {hits.length - 5} more</span>}
              <div className="row"><button className="btn primary" onClick={() => { setCustom(c => [{ title: cap(parsed.when.join(', ')), sub: parsed.then.join(', then '), on: true }, ...c]); setDraft(''); setTested(''); toast('Automation switched on') }}>Switch it on</button><button className="btn" onClick={() => { setDraft(''); setTested('') }}>Discard</button></div>
            </div>}
          </div>
          <h3 style={{ margin: '22px 0 4px' }}>Running now</h3>
          {custom.map((r, i) => <div key={'c' + i} className="set-row t-violet"><span className="attn-ic"><Sparkles size={15} /></span><div className="grow"><div style={{ fontWeight: 550 }}>When: {r.title}</div><div className="small muted">{r.sub}</div></div>
            <button className={'switch' + (r.on ? ' on' : '')} role="switch" aria-checked={r.on} aria-label={r.title} onClick={() => setCustom(c => c.map((x, n) => n === i ? { ...x, on: !x.on } : x))} /></div>)}
          {RULES.map((r, i) => <div key={i} className="set-row t-violet"><span className="attn-ic"><Zap size={15} /></span><div className="grow"><div style={{ fontWeight: 550 }}>{r[0]}</div><div className="small muted">{r[1]}</div></div>
            <button className={'switch' + (rules[i] ? ' on' : '')} role="switch" aria-checked={rules[i]} aria-label={r[0]} onClick={() => setRules(x => x.map((v, n) => n === i ? !v : v))} /></div>)}</div>}
      </div>
    </div>
  )
}
