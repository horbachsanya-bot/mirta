import { useState } from 'react'
import { GripVertical, Zap, Sparkles, FlaskConical } from 'lucide-react'
import { CARRIERS, PAY_SERVICES, CHANNELS, CHANNEL_IDS, CHANNEL_KINDS, kindOf, type ChannelKind, STATUSES, STATUS_IDS, TEAM, NOW, DAY, customer, money, parseRule, type ChannelId } from '../data'
import { useStore, Channel, Mark, Avatar, Badge } from '../ui'
import { t, getLocale } from '../i18n'
import { tp } from './Insights'

// parseRule answers in English; its pieces are translated one by one when shown
const piece = (s: string) => { let m: RegExpMatchArray | null
  if ((m = s.match(/^total (over|under) \$(\d+)$/))) return t(`total ${m[1]} {0}`, money(+m[2]))
  if ((m = s.match(/^order from (.+)$/))) return t('order from {0}', m[1].split(' or ').map(c => t(c)).join(` ${t('or')} `))
  if ((m = s.match(/^(\d+) pieces or more$/))) return t('{0} pieces or more', m[1])
  if ((m = s.match(/^move to (.+)$/))) return t('move to {0}', t(m[1]))
  return t(s) }
const whenText = (l: string[]) => l.map(piece).join(', '), thenText = (l: string[]) => l.map(piece).join(t(', then '))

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
  const [custom, setCustom] = useState<{ when: string[]; then: string[]; on: boolean }[]>([])
  const parsed = tested ? parseRule(tested) : null
  const recent = orders.filter(o => NOW - o.createdAt < 30 * DAY)
  const hits = parsed ? recent.filter(parsed.test) : []
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
  const [tab, setTab] = useState<Tab>('channels')
  const [on, setOn] = useState<Record<string, boolean>>({ instagram: true, amazon: true, etsy: true, shopify: true, ebay: true, prom: false, rozetka: false, site: true, facebook: true, telegram: true, viber: true, whatsapp: true, tiktok: true, olx: true, epicentr: true, kasta: true, allo: true, horoshop: true, DHL: true, Stripe: true, 'Nova Poshta': true, Ukrposhta: true, monobank: true, LiqPay: true })
  const [rules, setRules] = useState<boolean[]>(RULES.map(r => r[2]))
  const flip = (k: string, name: string) => { setOn(o => ({ ...o, [k]: !o[k] })); toast(`${name} ${on[k] ? t('disconnected') : t('connected')}`) }
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="tabs" role="tablist">{([['channels', 'Sales channels'], ['statuses', 'Order statuses'], ['team', 'Team'], ['rules', 'Automations']] as [Tab, string][]).map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{t(l)}</button>)}</div>
      <div className="grow pad" style={{ overflow: 'auto' }}>
        {tab === 'channels' && <div className="grid" style={{ gap: 24 }}>
          <div><h2>{t('Where you sell')}</h2><p className="muted" style={{ margin: '4px 0 14px' }}>{t('Orders and messages from connected channels land in one list.')}</p>
            {(Object.keys(CHANNEL_KINDS) as ChannelKind[]).map(k => <div key={k} style={{ marginBottom: 18 }}><div className="small muted" style={{ marginBottom: 8 }}>{t(CHANNEL_KINDS[k])}</div>
            <div className="igrid">{CHANNEL_IDS.filter(id => kindOf(id) === k).map((id: ChannelId) => <div key={id} className="card row" style={{ padding: 14 }}><Channel id={id} label={false} size="lg" /><div className="grow"><div style={{ fontWeight: 600 }}>{t(CHANNELS[id].name)}</div><div className="small muted">{on[id] ? t('Connected') : t('Not connected')}</div></div>
              <button className={'switch' + (on[id] ? ' on' : '')} role="switch" aria-checked={!!on[id]} aria-label={t(CHANNELS[id].name)} onClick={() => flip(id, t(CHANNELS[id].name))} /></div>)}</div></div>)}
            <p className="small muted">{t('Demo: the switches connect nothing. Logos belong to their owners; services without an open logo keep letters.')}</p></div>
          <div><h2>{t('Delivery and payments')}</h2><p className="muted" style={{ margin: '4px 0 14px' }}>{t('Print labels and collect money without leaving the order.')}</p>
            {([['Delivery', Object.keys(CARRIERS).map(n => [n, 'Labels and tracking'] as const)], ['Payments', PAY_SERVICES]] as const).map(([h, list]) => <div key={h} style={{ marginBottom: 18 }}><div className="small muted" style={{ marginBottom: 8 }}>{t(h)}</div>
            <div className="igrid">{list.map(([n, d]) => <div key={n} className="card row" style={{ padding: 14 }}><Mark name={n} size="lg" /><div className="grow"><div style={{ fontWeight: 600 }}>{n}</div><div className="small muted">{t(d)}</div></div>
              <button className={'switch' + (on[n] ? ' on' : '')} role="switch" aria-checked={!!on[n]} aria-label={n} onClick={() => flip(n, n)} /></div>)}</div></div>)}</div>
        </div>}
        {tab === 'statuses' && <div style={{ maxWidth: 560 }}><h2>{t('Order statuses')}</h2><p className="muted" style={{ margin: '4px 0 10px' }}>{t('Every order moves through these steps, top to bottom.')}</p>
          {STATUS_IDS.map(s => <div key={s} className="set-row"><GripVertical size={16} className="faint" /><Badge tone={STATUSES[s].tone}>{t(STATUSES[s].label)}</Badge><span className="grow" /><button className="btn sm ghost" onClick={() => toast(t('Renaming opens in the full version'))}>{t('Rename')}</button></div>)}</div>}
        {tab === 'team' && <div style={{ maxWidth: 560 }}><div className="row between"><div><h2>{t('Team')}</h2><p className="muted" style={{ margin: '4px 0 10px' }}>{t('One price for the whole team, no per-seat fee.')}</p></div><button className="btn" onClick={() => toast(t('Invite link copied'))}>{t('Invite a teammate')}</button></div>
          {TEAM.map(m => <div key={m.id} className="set-row"><Avatar name={m.name} hue={m.hue} size="lg" /><div className="grow"><div style={{ fontWeight: 550 }}>{m.name}</div><div className="small muted">{m.name.split(' ')[0].toLowerCase()}@hearthloom.example</div></div><span className="tag">{t(m.role)}</span></div>)}</div>}
        {tab === 'rules' && <div style={{ maxWidth: 680 }}><h2>{t('Automations')}</h2><p className="muted" style={{ margin: '4px 0 12px' }}>{t('Describe a routine step in your own words. Mirta shows which past orders it would have touched before you switch it on.')}</p>
          <div className="rule-box" data-testid="rule-box">
            <textarea className="field" value={draft} onChange={e => { setDraft(e.target.value); setTested('') }} placeholder="When an Etsy order is paid, move it to Packing and message the customer" aria-label={t('Describe a rule')} />
            {getLocale() === 'uk' && <span className="small muted">Правила поки що пишуться англійською.</span>}
            <div className="row wrap gap6"><span className="small muted">{t('Try:')}</span>{EXAMPLES.map(x => <button key={x} className="btn sm" onClick={() => { setDraft(x); setTested(x) }}>{x.length > 46 ? x.slice(0, 44) + '…' : x}</button>)}</div>
            <div className="row"><button className="btn primary" disabled={!draft.trim()} style={{ opacity: draft.trim() ? 1 : .5 }} onClick={() => setTested(draft)}><FlaskConical size={15} />{t('Test on past orders')}</button></div>
            {tested && !parsed && <div className="hint t-amber"><Sparkles size={15} /><span>{t('I couldn’t find a condition in that sentence. Name a channel, a payment state or an amount, for example “paid Amazon orders over $100”.')}</span></div>}
            {parsed && <div className="col" style={{ gap: 10 }} data-testid="dry-run">
              <div className="kv" style={{ gridTemplateColumns: '60px 1fr' }}><span>{t('When')}</span><span>{cap(whenText(parsed.when))}</span><span>{t('Then')}</span><span>{cap(thenText(parsed.then))}</span></div>
              <div className="hint"><FlaskConical size={15} /><span><b style={{ fontWeight: 600 }}>{tp(recent.length, 'Would have run on {1} of {0} order', 'Would have run on {1} of {0} orders', hits.length)}</b> {t('in the last 30 days')}{hits.length ? t(', worth {0}', money(hits.reduce((x, o) => x + o.total, 0))) : ''}. {t('Nothing has been changed.')}</span></div>
              {hits.slice(0, 5).map(o => <div key={o.id} className="row small"><b style={{ fontWeight: 550, width: 64 }}>#{o.num}</b><span className="grow ellipsis">{customer(o.customerId).name}</span><Channel id={o.channel} /><span style={{ width: 70, textAlign: 'right' }}>{money(o.total, 2)}</span></div>)}
              {hits.length > 5 && <span className="small muted">{t('and {0} more', hits.length - 5)}</span>}
              <div className="row"><button className="btn primary" onClick={() => { setCustom(c => [{ when: parsed.when, then: parsed.then, on: true }, ...c]); setDraft(''); setTested(''); toast(t('Automation switched on')) }}>{t('Switch it on')}</button><button className="btn" onClick={() => { setDraft(''); setTested('') }}>{t('Discard')}</button></div>
            </div>}
          </div>
          <h3 style={{ margin: '22px 0 4px' }}>{t('Running now')}</h3>
          {custom.map((r, i) => <div key={'c' + i} className="set-row t-violet"><span className="attn-ic"><Sparkles size={15} /></span><div className="grow"><div style={{ fontWeight: 550 }}>{t('When')}: {cap(whenText(r.when))}</div><div className="small muted">{thenText(r.then)}</div></div>
            <button className={'switch' + (r.on ? ' on' : '')} role="switch" aria-checked={r.on} aria-label={whenText(r.when)} onClick={() => setCustom(c => c.map((x, n) => n === i ? { ...x, on: !x.on } : x))} /></div>)}
          {RULES.map((r, i) => <div key={i} className="set-row t-violet"><span className="attn-ic"><Zap size={15} /></span><div className="grow"><div style={{ fontWeight: 550 }}>{t(r[0])}</div><div className="small muted">{t(r[1])}</div></div>
            <button className={'switch' + (rules[i] ? ' on' : '')} role="switch" aria-checked={rules[i]} aria-label={t(r[0])} onClick={() => setRules(x => x.map((v, n) => n === i ? !v : v))} /></div>)}</div>}
      </div>
    </div>
  )
}
