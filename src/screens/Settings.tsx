import { useEffect, useState, type ReactNode } from 'react'
import { X, Plus, ArrowUp, ArrowDown, Trash2, Zap, Sparkles, FlaskConical, Plug, Settings2 } from 'lucide-react'
import { SELLER, CARRIERS, PAY_SERVICES, CHANNELS, CHANNEL_IDS, CHANNEL_KINDS, kindOf, type ChannelKind, STATUSES, STATUS_IDS, SUB_STATUSES, subsOf, addSub, PIPELINES, MAIN_PIPE, pipeOf, addPipe, dropPipe, addStage, renameStage, shiftStage, dropStage, type OrderStatus, TEAM, ME, MANAGERS, CUSTOMERS, type Member, PLANS, CONNECT, AUTOMATIONS, NOW, DAY, clock, customer, money, parseRule, type ChannelId } from '../data'
import { useStore, Channel, Mark, Avatar, Badge, Modal, Seg, Look } from '../ui'
import { t, tn, cur, toShown, fromShown, getLocale, dateLocale } from '../i18n'
import { tp } from './Insights'
import LiveTelegram from './LiveTelegram'
import { sb, telegramBot } from '../live'
import { ibanShown, resetSeller, saveSeller, sellerErrors, type Seller } from '../seller'
import { AWAY, HOURS, OWNER, RIGHTS, ROLE_RIGHTS, atWork, fromTime, nextShift, presence, toTime, type Hours, type Right } from '../team'
import { RULES_ON, RUNS, AUTO_LOG, CUSTOM, ROUTING, openChats, type CustomRule, type RouteMode } from '../automations'

// parseRule answers in English; its pieces are translated one by one when shown
const piece = (s: string) => { let m: RegExpMatchArray | null
  if ((m = s.match(/^total (over|under) \$([\d.]+)$/))) return t(`total ${m[1]} {0}`, money(+m[2]))
  if ((m = s.match(/^order from (.+)$/))) return t('order from {0}', m[1].split(' or ').map(c => t(c)).join(` ${t('or')} `))
  if ((m = s.match(/^(\d+) pieces or more$/))) return t('{0} pieces or more', m[1])
  if ((m = s.match(/^move to (.+)$/))) return t('move to {0}', t(m[1]))
  return t(s) }
const whenText = (l: string[]) => l.map(piece).join(', '), thenText = (l: string[]) => l.map(piece).join(t(', then '))

const EXAMPLES = {
  en: ['When an Etsy order is paid, move it to Packing and message the customer', 'When an Instagram order over $150 is paid, tag the buyer as VIP and notify the owner', 'When an order is not paid, remind the customer'],
  uk: ['Коли замовлення з Etsy оплачено, перевести в «Пакування» і написати покупцеві', 'Коли замовлення з Instagram понад 6000 ₴ оплачено, додати мітку VIP і сповістити власника', 'Коли замовлення не оплачено, нагадати покупцеві'],
}
type Tab = 'channels' | 'seller' | 'statuses' | 'pipes' | 'team' | 'rules' | 'look'
let lastTab: Tab = 'channels'   // the screen is rebuilt on a language switch: come back to the same tab
// What is connected is kept while the app is open, so it survives leaving the screen. Demo: nothing is really linked.
let LINKED: Record<string, boolean> = { instagram: true, amazon: true, etsy: true, shopify: true, ebay: true, site: true, facebook: true, telegram: true, viber: true, whatsapp: true, tiktok: true, olx: true, epicentr: true, kasta: true, allo: true, horoshop: true, DHL: true, Stripe: true, 'Nova Poshta': true, Ukrposhta: true, monobank: true, LiqPay: true }

/** One group of order statuses: its exact statuses and a field for the shop's own one. */
function StatusGroup({ s }: { s: OrderStatus }) {
  const { orders, toast } = useStore(), [name, setName] = useState<string | null>(null), [err, setErr] = useState(''), [, redraw] = useState(0)
  const drop = (id: string) => { if (orders.some(o => o.sub === id)) return toast(t('Some orders have this status. Change it in them first.')); SUB_STATUSES.splice(SUB_STATUSES.findIndex(x => x.id === id), 1); redraw(n => n + 1) }
  const save = () => { const why = addSub(s, name ?? ''); setErr(why); if (!why) setName(null) }
  return <div className="set-row st-group" data-testid={'status-' + s}><span className="st-name"><Badge tone={STATUSES[s].tone}>{t(STATUSES[s].label)}</Badge></span>
    <div className="row wrap grow gap6">{subsOf(s).map(x => <span key={x.id} className="st-sub">{t(x.label)}{x.own && <button onClick={() => drop(x.id)} aria-label={t('Remove the status {0}', x.label)}><X size={12} /></button>}</span>)}
      {name === null ? <button className="btn sm ghost" onClick={() => setName('')}><Plus size={13} />{t('Add')}</button>
        : <form className="row gap6 wrap" onSubmit={e => { e.preventDefault(); save() }}><label className="field" style={{ height: 30 }}><input autoFocus value={name} maxLength={30} onChange={e => { setName(e.target.value); setErr('') }} placeholder={t('Name of the status')} aria-label={t('Name of the status')} /></label><button className="btn sm primary">{t('Add')}</button><button type="button" className="btn sm ghost" onClick={() => { setName(null); setErr('') }}>{t('Cancel')}</button>{err && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t(err)}</span>}</form>}</div></div>
}

/** Deal pipelines and their stages. The main one is shown as it is: chats, orders and payments move deals along it. */
function Pipes() {
  const { deals, toast } = useStore(), [, redraw] = useState(0), [name, setName] = useState(''), [stage, setStage] = useState<Record<string, string>>({})
  const act = (why: string | void, ok?: () => void) => { if (why) toast(t(why)); else ok?.(); redraw(n => n + 1) }
  return <div style={{ maxWidth: 760 }} data-testid="pipes-set"><h2>{t('Pipelines')}</h2><p className="muted" style={{ margin: '4px 0 14px' }}>{t('Each kind of sale goes through its own stages. The chance of a stage is what the forecast is counted from.')}</p>
    {PIPELINES.map(p => { const main = p.id === MAIN_PIPE, n = deals.filter(d => pipeOf(d) === p).length; return <section key={p.id} className="card" style={{ marginBottom: 14 }}>
      <div className="card-h between"><span className="row gap6"><h3>{t(p.name)}</h3><span className="small muted">{n} {tn(n, 'deal', 'deals')}</span></span>{!main && <button className="btn sm ghost" onClick={() => act(dropPipe(p, deals))}><Trash2 size={13} />{t('Remove')}</button>}</div>
      <div className="card-b">{p.stages.slice(0, -1).map((s, i) => <div key={s.id} className="row pipe-row"><i className={'t-' + s.tone} />
        {main ? <span className="grow">{t(s.label)}</span> : <label className="field grow"><input key={s.label} defaultValue={t(s.label)} maxLength={30} aria-label={t('Name of the stage')} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={e => { if (e.target.value.trim() === t(s.label)) return; const why = renameStage(p, s, e.target.value); if (why) e.target.value = t(s.label); act(why) }} /></label>}
        {main ? <span className="num muted">{Math.round(s.prob * 100)}%</span> : <label className="field pipe-pct"><input inputMode="numeric" key={s.prob} defaultValue={Math.round(s.prob * 100)} aria-label={t('Chance, %')} title={t('Chance, %')} onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()}
          onBlur={e => { const v = Number(e.target.value.replace('%', '')); if (v >= 0 && v <= 100 && e.target.value.trim()) { s.prob = Math.round(v) / 100; act() } else { e.target.value = String(Math.round(s.prob * 100)); toast(t('The chance is from 0 to 100%')) } }} /><span className="muted">%</span></label>}
        {!main && <><button className="btn sm ghost icon" disabled={i === 0} aria-label={t('Move up')} title={t('Move up')} onClick={() => act(shiftStage(p, s, -1))}><ArrowUp size={14} /></button>
          <button className="btn sm ghost icon" disabled={i === p.stages.length - 2} aria-label={t('Move down')} title={t('Move down')} onClick={() => act(shiftStage(p, s, 1))}><ArrowDown size={14} /></button>
          <button className="btn sm ghost icon" aria-label={t('Remove the stage {0}', t(s.label))} title={t('Remove')} onClick={() => act(dropStage(p, s, deals))}><X size={14} /></button></>}</div>)}
        <p className="small muted" style={{ marginTop: 8 }}>{t(main ? 'Then Won or Lost. The stages here are fixed: replies, orders and payments move chats along them.' : 'Then Won or Lost, the same in every pipeline.')}</p>
        {!main && <form className="row gap6" style={{ marginTop: 8 }} onSubmit={e => { e.preventDefault(); act(addStage(p, stage[p.id] ?? ''), () => setStage(x => ({ ...x, [p.id]: '' }))) }}><label className="field grow"><input value={stage[p.id] ?? ''} maxLength={30} onChange={e => setStage(x => ({ ...x, [p.id]: e.target.value }))} placeholder={t('New stage')} aria-label={t('New stage')} /></label><button className="btn"><Plus size={14} />{t('Add')}</button></form>}</div></section> })}
    <form className="row gap6" onSubmit={e => { e.preventDefault(); act(addPipe(name), () => setName('')) }}><label className="field grow"><input value={name} maxLength={30} onChange={e => setName(e.target.value)} placeholder={t('New pipeline, for example: marketplaces')} aria-label={t('Name of the pipeline')} /></label><button className="btn primary"><Plus size={14} />{t('Add')}</button></form>
    <p className="small muted" style={{ marginTop: 10 }}>{t('Demo: your pipelines are kept while the app is open.')}</p></div>
}

/** Who sells: the details printed on invoices and receipts. Kept in this browser only. */
function Business() {
  const { toast } = useStore(), start = (): Seller => ({ ...SELLER, iban: ibanShown(SELLER.iban) })
  const [f, setF] = useState(start), [tried, setTried] = useState(false), errs = sellerErrors(f)
  const set = (x: Partial<Seller>) => setF(v => ({ ...v, ...x }))
  const field = (k: 'legal' | 'taxId' | 'iban' | 'bank' | 'address' | 'email', label: string, grow = '1 1 100%') => <label style={{ flex: grow, minWidth: 0 }}><span className="label">{t(label)}</span><span className="field"><input value={f[k]} onChange={e => set({ [k]: e.target.value })} autoComplete="off" aria-invalid={tried && !!errs[k]} /></span>
    {tried && errs[k] && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t(errs[k]!)}</span>}</label>
  return <form noValidate style={{ maxWidth: 640 }} data-testid="business" onSubmit={e => { e.preventDefault(); if (!saveSeller(f)) return setTried(true); setF(start()); setTried(false); toast(t('Business details saved')) }}>
    <h2>{t('Business details')}</h2><p className="muted" style={{ margin: '4px 0 14px' }}>{t('They go on invoices and receipts, so a buyer can pay to your account.')}</p>
    {SELLER.demo && <div className="hint t-amber" style={{ marginBottom: 14 }}><Sparkles size={15} /><span>{t('These details are made up. Put yours in before you show an invoice to a buyer.')}</span></div>}
    <div className="row wrap" style={{ gap: 12, alignItems: 'flex-start' }}>
      <Seg value={f.kind} onChange={kind => set({ kind })} options={[{ value: 'fop', label: t('Sole trader') }, { value: 'company', label: t('Company') }]} />
      {field('legal', 'Full name as in the register')}{field('taxId', f.kind === 'fop' ? 'Tax number' : 'Company code', '1 1 180px')}{field('bank', 'Bank', '1 1 220px')}{field('iban', 'IBAN')}{field('address', 'Address', '2 1 280px')}{field('email', 'Email', '1 1 200px')}
      <label className="row gap6" style={{ flexBasis: '100%' }}><button type="button" className={'switch' + (f.vat ? ' on' : '')} role="switch" aria-checked={f.vat} aria-label={t('VAT payer')} onClick={() => set({ vat: !f.vat })} />{t('VAT payer')}</label></div>
    <div className="row wrap" style={{ marginTop: 16 }}><button className="btn primary">{t('Save')}</button>{!SELLER.demo && <button type="button" className="btn" onClick={() => { resetSeller(); setF(start()); setTried(false) }}>{t('Back to the made-up ones')}</button>}</div>
    <p className="small muted" style={{ marginTop: 12 }}>{t('Demo: the details stay in this browser and are sent nowhere. The digits are checked, the register and the bank are not asked.')}</p></form>
}

/** How a service is linked: what it gives, what it needs, and either a sign-in on its side or keys from its cabinet. */
function ConnectDialog({ id, name, icon, linked, onDone, onClose }: { id: string; name: string; icon: ReactNode; linked: boolean; onDone: (on: boolean) => void; onClose: () => void }) {
  const spec = CONNECT[id], fields = spec.fields ?? []
  const [vals, setVals] = useState<string[]>(fields.map(() => ''))
  const ready = vals.every(v => v.trim())
  return (
    <Modal onClose={onClose} title={linked ? t('{0} is connected', name) : t('Connect {0}', name)}>
      <form className="sec col" style={{ gap: 14 }} data-testid="connect" onSubmit={e => { e.preventDefault(); if (ready) onDone(true) }}>
        <div className="row">{icon}<div className="grow"><div className="small muted">{t('What you get')}</div><div>{t(spec.gives)}</div></div></div>
        {linked ? <p className="small muted">{t('New orders, messages and statuses from this service arrive on their own.')}</p> : <>
          <div><div className="small muted">{t('What you need')}</div><div>{t(spec.need)}</div></div>
          {fields.map((f, i) => <label key={f} className="col" style={{ gap: 4 }}><span className="small muted">{t(f)}</span><input className="field" value={vals[i]} onChange={e => setVals(v => v.map((x, n) => n === i ? e.target.value : x))} autoFocus={i === 0} /></label>)}
        </>}
        <p className="small muted">{t('Demo: nothing is sent or saved, the service is not really linked. Do not enter real keys.')}</p>
        <div className="row" style={{ justifyContent: 'flex-end' }}><button type="button" className="btn" onClick={onClose}>{t('Close')}</button>
          {linked ? <button type="button" className="btn" onClick={() => onDone(false)}>{t('Disconnect')}</button>
            : <button className="btn primary" disabled={!ready} style={{ opacity: ready ? 1 : .5 }}>{spec.via ? t('Continue with {0}', spec.via) : t('Connect')}</button>}</div>
      </form>
    </Modal>
  )
}

export const dayName = (at: number, weekday: 'short' | 'long') => new Date(at).toLocaleDateString(dateLocale(), { weekday })
const WEEK = [1, 2, 3, 4, 5, 6, 0].map(d => ({ d, at: new Date(2026, 11, 20 + d).getTime() }))   // 20 Dec 2026 is a Sunday
/** One employee: at work or not, the hours behind the "Hours" button, and a look at the app with their rights. */
export function Person({ m, changed, now = NOW, mail = 'hearthloom', hours, editHours }: { m: Member; changed: () => void; now?: number; mail?: string; /** A doctor's hours come from the clinic settings and are changed there. */ hours?: Hours; editHours?: () => void }) {
  const { viewAs } = useStore(), [open, setOpen] = useState(false), h = hours ?? HOURS[m.id], p = presence(m.id, now, h), next = p === 'off' ? nextShift(m.id, now, h) : null
  const [time, setTime] = useState({ from: toTime(h.from), to: toTime(h.to) }), bad = !(fromTime(time.to) > fromTime(time.from))
  const set = (x: Partial<Hours>) => { HOURS[m.id] = { ...h, ...x }; changed() }
  const setT = (x: Partial<typeof time>) => { const n = { ...time, ...x }, from = fromTime(n.from), to = fromTime(n.to); setTime(n); if (to > from) set({ from, to }) }
  return <div className="set-row wrap" data-testid={'person-' + m.id}><Avatar name={m.name} hue={m.hue} size="lg" />
    <div className="grow" style={{ minWidth: 210 }}><div style={{ fontWeight: 550 }}>{m.name}</div><div className="small muted">{t(m.role)}, {m.name.split(' ')[0].toLowerCase()}@{mail}.example</div>
      <div className="row wrap gap6 small muted" style={{ marginTop: 4 }}><Badge tone={p === 'on' ? 'green' : p === 'away' ? 'amber' : 'gray'}>{t(p === 'on' ? 'At work' : p === 'away' ? 'Away' : 'Not at work')}</Badge>
        {p !== 'off' ? t('until {0}', toTime(h.to)) : next ? t('from {0}, {1}', dayName(next, 'long'), clock(next)) : t('no working days')}</div></div>
    <span className="row gap6"><button className="btn sm" aria-expanded={editHours ? undefined : open} onClick={editHours ?? (() => setOpen(v => !v))}>{t('Hours')}</button>
      {ME === OWNER && m !== OWNER && <button className="btn sm" onClick={() => viewAs(m.id)} title={t('See the app with the access of this role')}>{t('View as')}</button>}</span>
    {open && <div className="col" style={{ flexBasis: '100%', gap: 10 }}>
      <div className="row wrap gap6" role="group" aria-label={t('Working days')}>{WEEK.map(({ d, at }) => <button key={d} className={'btn sm' + (h.days.includes(d) ? ' primary' : '')} aria-pressed={h.days.includes(d)} aria-label={dayName(at, 'long')} onClick={() => set({ days: h.days.includes(d) ? h.days.filter(x => x !== d) : [...h.days, d] })}>{dayName(at, 'short')}</button>)}</div>
      <div className="row wrap gap6"><label className="field" style={{ width: 130 }}><input type="time" value={time.from} onChange={e => setT({ from: e.target.value })} aria-label={t('Start of the day')} /></label>–<label className="field" style={{ width: 130 }}><input type="time" value={time.to} onChange={e => setT({ to: e.target.value })} aria-label={t('End of the day')} aria-invalid={bad} /></label>
        <label className="row gap6"><button className={'switch' + (AWAY.has(m.id) ? ' on' : '')} role="switch" aria-checked={AWAY.has(m.id)} aria-label={t('Away')} onClick={() => { if (!AWAY.delete(m.id)) AWAY.add(m.id); changed() }} />{t('Away')}</label></div>
      {bad && <span className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('The day has to end later than it starts. The old hours stay.')}</span>}</div>}
  </div>
}
/** What a role may open. Only the owner changes it: otherwise a role with Settings could give itself the rest. */
export function Access({ rights = RIGHTS, roles = ROLE_RIGHTS, note = 'Orders, products, tasks and the calendar are open to everyone. The owner sees everything.' }: { rights?: Partial<Record<Right, string>>; roles?: Record<string, Right[]>; note?: string }) {
  const [role, setRole] = useState(Object.keys(roles)[0]), [, redraw] = useState(0), mine = ME === OWNER
  const flip = (r: Right) => { const l = roles[role]; roles[role] = l.includes(r) ? l.filter(x => x !== r) : [...l, r]; redraw(n => n + 1) }
  return <div style={{ marginTop: 26 }} data-testid="access"><h3>{t('Access')}</h3><p className="small muted" style={{ margin: '4px 0 10px' }}>{t(note)}{!mine && ' ' + t('Only the owner changes access.')}</p>
    <Seg value={role} onChange={setRole} options={Object.keys(roles).map(r => ({ value: r, label: t(r) }))} />
    <div style={{ marginTop: 6 }}>{(Object.keys(rights) as Right[]).map(r => { const on = roles[role].includes(r); return <div key={r} className="set-row"><span className="grow">{t(rights[r]!)}</span><button className={'switch' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={t(rights[r]!)} disabled={!mine} style={{ opacity: mine ? 1 : .5 }} onClick={() => flip(r)} /></div> })}</div>
    <p className="small muted" style={{ marginTop: 8 }}>{t('Demo: access only hides screens and buttons here. Real protection needs a server and a sign-in for each person.')}</p></div>
}

export default function Settings() {
  const { toast, orders } = useStore()
  const [draft, setDraft] = useState('')
  const [tested, setTested] = useState('')
  const [custom, setCustomState] = useState<CustomRule[]>(() => [...CUSTOM])
  const setCustom = (f: (c: CustomRule[]) => CustomRule[]) => setCustomState(c => { const n = f(c); CUSTOM.splice(0, CUSTOM.length, ...n); return n })   // kept outside the screen: the rules run while you work elsewhere
  const parsed = tested ? parseRule(tested) : null
  const recent = orders.filter(o => NOW - o.createdAt < 30 * DAY)
  const hits = parsed ? recent.filter(parsed.test) : []
  const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
  const [tab, setTabState] = useState<Tab>(lastTab), setTab = (x: Tab) => { lastTab = x; setTabState(x) }
  const [demoOn, setOn] = useState<Record<string, boolean>>(LINKED)
  // with Supabase set up, Telegram shows its real state; every other service is still a demo flag
  const [bot, setBot] = useState<string | null>(null)
  useEffect(() => { void telegramBot().then(setBot) }, [])
  const on = sb ? { ...demoOn, telegram: !!bot } : demoOn
  // chat distribution: the settings live in ROUTING, changed here in the handlers; the app hands out free chats right after
  const { chats, addChat, routeNow } = useStore(), [, redraw] = useState(0)
  const setRouting = (p: Partial<typeof ROUTING>) => { if (p.on) ROUTING.done.clear(); Object.assign(ROUTING, p); redraw(n => n + 1); routeNow() }
  const nobody = ROUTING.hours && ![...ROUTING.who, ...(ROUTING.mode === 'channel' ? Object.values(ROUTING.byChannel) : [])].some(id => id && atWork(id))
  const testChat = () => { const c = CUSTOMERS.find(c => c.orders > 0 && !c.mergedInto && !chats.some(x => x.customerId === c.id)); if (!c) return toast(t('Every demo buyer already has a chat'))
    const n = chats.filter(x => x.id.startsWith('rt')).length
    addChat({ id: 'rt' + n, customerId: c.id, channel: (['instagram', 'telegram', 'viber'] as const)[n % 3], unread: 1, lang: 'en', stage: 'new', messages: [{ id: 'm0', from: 'them', text: 'Hi! Is this still in stock?', at: NOW }] })
    if (!ROUTING.on) toast(t('Test request from {0} is in Chats without an owner: distribution is off', c.name))
    else if (nobody) toast(t('Test request from {0} waits: nobody is at work', c.name)) }
  const [rules, setRulesState] = useState<boolean[]>(() => [...RULES_ON])   // a copy: the shared list is changed in place below
  const setRules = (f: (x: boolean[]) => boolean[]) => setRulesState(x => { const n = f(x); RULES_ON.splice(0, RULES_ON.length, ...n); return n })
  const [link, setLink] = useState<{ id: string; name: string; icon: ReactNode } | null>(null)
  const done = (v: boolean) => { if (!link) return; setOn(o => LINKED = { ...o, [link.id]: v }); toast(`${link.name} ${v ? t('connected') : t('disconnected')}`); setLink(null) }
  const card = (id: string, name: string, icon: ReactNode, sub?: string) => { const say = t(on[id] ? 'Manage' : 'Connect'); return <button key={id} className={'card conn' + (on[id] ? ' on' : '')} title={say} aria-label={`${name}: ${say}`} onClick={() => setLink({ id, name, icon })}>{icon}
    <span className="grow"><b>{name}</b><span className={'small ' + (on[id] ? 'ok-text' : 'muted')}>{on[id] ? t('Connected') : sub ?? t('Not connected')}</span></span>{on[id] ? <Settings2 size={16} aria-hidden="true" /> : <Plug size={16} aria-hidden="true" />}</button> }
  const examples = EXAMPLES[getLocale()]
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="tabs" role="tablist">{([['channels', 'Sales channels'], ['seller', 'Business details'], ['statuses', 'Order statuses'], ['pipes', 'Pipelines'], ['team', 'Team'], ['rules', 'Automations'], ['look', 'Language and theme']] as [Tab, string][]).map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{t(l)}</button>)}</div>
      <div className="grow pad" style={{ overflow: 'auto' }}>
        {tab === 'channels' && <div className="grid" style={{ gap: 24 }}>
          <div><h2>{t('Where you sell')}</h2><p className="muted" style={{ margin: '4px 0 14px' }}>{t('Orders and messages from connected channels land in one list.')}</p>
            {(Object.keys(CHANNEL_KINDS) as ChannelKind[]).map(k => <div key={k} style={{ marginBottom: 18 }}><div className="small muted" style={{ marginBottom: 8 }}>{t(CHANNEL_KINDS[k])}</div>
            <div className="igrid">{CHANNEL_IDS.filter(id => kindOf(id) === k).map((id: ChannelId) => card(id, t(CHANNELS[id].name), <Channel id={id} label={false} size="lg" />))}</div></div>)}
            <p className="small muted">{t('Demo: nothing is really linked yet, a connection here only shows what each service will ask for. Logos belong to their owners; services without an open logo keep letters.')}</p></div>
          <div><h2>{t('Delivery and payments')}</h2><p className="muted" style={{ margin: '4px 0 14px' }}>{t('Print labels and collect money without leaving the order.')}</p>
            {([['Delivery', Object.keys(CARRIERS).map(n => [n, 'Labels and tracking'] as const)], ['Payments', PAY_SERVICES]] as const).map(([h, list]) => <div key={h} style={{ marginBottom: 18 }}><div className="small muted" style={{ marginBottom: 8 }}>{t(h)}</div>
            <div className="igrid">{list.map(([n, d]) => card(n, n, <Mark name={n} size="lg" />, t(d)))}</div></div>)}</div>
        </div>}
        {tab === 'statuses' && <div style={{ maxWidth: 760 }}><h2>{t('Order statuses')}</h2><p className="muted" style={{ margin: '4px 0 10px' }}>{t('Seven groups, top to bottom, with exact statuses inside. Stock and money follow the group; add your own statuses to any of them.')}</p>
          {STATUS_IDS.map(s => <StatusGroup key={s} s={s} />)}<p className="small muted" style={{ marginTop: 10 }}>{t('Demo: your own statuses are kept while the app is open.')}</p></div>}
        {tab === 'seller' && <Business />}
        {tab === 'pipes' && <Pipes />}
        {tab === 'team' && <div style={{ maxWidth: 560 }}><div className="row between"><div><h2>{t('Team')}</h2><p className="muted" style={{ margin: '4px 0 10px' }}>{t('One price for the whole team, no per-seat fee.')}</p></div><button className="btn" onClick={() => toast(t('Invite link copied'))}>{t('Invite a teammate')}</button></div>
          {TEAM.map(m => <Person key={m.id} m={m} changed={() => { redraw(n => n + 1); routeNow() }} />)}
          <p className="small muted" style={{ marginTop: 8 }}>{t('Demo: who is at work is counted from these hours, and the clock here stands at {0}, {1}.', dayName(NOW, 'long'), clock(NOW))}</p>
          <Access />
          <div style={{ marginTop: 26 }} data-testid="plans"><h3>{t('Sales plans')}</h3><p className="small muted" style={{ margin: '4px 0 6px' }}>{t('Revenue a manager should bring in 30 days. Today shows the result for a day, a week and a month against it.')}</p>
            {MANAGERS.map(m => <div key={m.id} className="set-row"><Avatar name={m.name} hue={m.hue} size="sm" /><span className="grow" style={{ fontWeight: 550 }}>{m.name}</span>
              <input className="field num" style={{ width: 130, textAlign: 'right' }} inputMode="numeric" aria-label={t('Plan of {0} for 30 days', m.name)} placeholder={t('no plan')} defaultValue={PLANS[m.id] ? String(Math.round(toShown(PLANS[m.id]))) : ''}
                onChange={e => { const n = Number(e.target.value.replace(/[\s,]/g, '')); if (n > 0) PLANS[m.id] = fromShown(n); else delete PLANS[m.id] }} /><span className="muted">{cur()}</span></div>)}</div>
          <div style={{ marginTop: 26 }} data-testid="routing">
            <div className="row between"><div><h3>{t('Chat distribution')}</h3><p className="small muted" style={{ marginTop: 4 }}>{t('A chat nobody owns goes to a manager on its own, so no request waits for someone to pick it up.')}</p></div>
              <button className={'switch' + (ROUTING.on ? ' on' : '')} role="switch" aria-checked={ROUTING.on} aria-label={t('Chat distribution')} onClick={() => setRouting({ on: !ROUTING.on })} /></div>
            {ROUTING.on && <div className="col" style={{ gap: 14, marginTop: 14 }}>
              <div><Seg<RouteMode> value={ROUTING.mode} onChange={mode => setRouting({ mode })} options={[{ value: 'round', label: t('In turn') }, { value: 'load', label: t('To the least busy') }, { value: 'channel', label: t('By channel') }]} />
                <p className="small muted" style={{ marginTop: 6 }}>{t(ROUTING.mode === 'round' ? 'Each new chat goes to the next manager in the list.' : ROUTING.mode === 'load' ? 'A new chat goes to the manager with the fewest open chats.' : 'A channel can have its own manager; the other channels are handed out in turn.')}</p></div>
              <div className="row between"><div><div style={{ fontWeight: 550 }}>{t('Only to those at work')}</div><div className="small muted">{t('People outside their hours or away are passed over.')}</div></div>
                <button className={'switch' + (ROUTING.hours ? ' on' : '')} role="switch" aria-checked={!!ROUTING.hours} aria-label={t('Only to those at work')} onClick={() => setRouting({ hours: !ROUTING.hours })} /></div>
              {nobody && <div className="hint t-amber" data-testid="nobody"><span>{t('Nobody who takes chats is at work now. New chats wait and are handed out when someone comes in.')}</span></div>}
              <div><div className="small muted">{t('Who takes chats')}</div>
                {MANAGERS.map(m => { const on = ROUTING.who.includes(m.id); return <div key={m.id} className="set-row"><Avatar name={m.name} hue={m.hue} size="sm" /><div className="grow"><span style={{ fontWeight: 550 }}>{m.name}</span> <span className="small muted">{openChats(m.id, chats)} {tn(openChats(m.id, chats), 'open chat', 'open chats')}{ROUTING.hours && !atWork(m.id) && ', ' + t('not at work')}</span></div>
                  <button className={'switch' + (on ? ' on' : '')} role="switch" aria-checked={on} aria-label={m.name} onClick={() => on && ROUTING.who.length === 1 ? toast(t('At least one manager has to take chats')) : setRouting({ who: MANAGERS.map(x => x.id).filter(id => id === m.id ? !on : ROUTING.who.includes(id)) })} /></div> })}</div>
              {ROUTING.mode === 'channel' && <div><div className="small muted">{t('Manager of a channel')}</div>
                {CHANNEL_IDS.filter(c => kindOf(c) === 'social').map(c => <div key={c} className="set-row"><div className="grow"><Channel id={c} /></div>
                  <select className="btn sm" style={{ paddingRight: 28 }} aria-label={CHANNELS[c].name} value={ROUTING.byChannel[c] ?? ''} onChange={e => setRouting({ byChannel: { ...ROUTING.byChannel, [c]: e.target.value || undefined } })}><option value="">{t('In turn')}</option>{MANAGERS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>)}</div>}
            </div>}
            <div className="row" style={{ marginTop: 14, flexWrap: 'wrap' }}><button className="btn" onClick={testChat}>{t('Send a test request')}</button><span className="small muted grow">{t('Demo: the test request is a made-up chat from a demo buyer. What was handed out is listed in Automations, “What ran”.')}</span></div>
          </div></div>}
        {tab === 'look' && <Look />}
        {tab === 'rules' && <div style={{ maxWidth: 680 }}><h2>{t('Automations')}</h2><p className="muted" style={{ margin: '4px 0 12px' }}>{t('Describe a routine step in your own words. Mirta shows which past orders it would have touched before you switch it on.')}</p>
          <div className="rule-box" data-testid="rule-box">
            <textarea className="field" value={draft} onChange={e => { setDraft(e.target.value); setTested('') }} placeholder={examples[0]} aria-label={t('Describe a rule')} />
            <div className="row wrap gap6"><span className="small muted">{t('Try:')}</span>{examples.map(x => <button key={x} className="btn sm" onClick={() => { setDraft(x); setTested(x) }}>{x.length > 46 ? x.slice(0, 44) + '…' : x}</button>)}</div>
            <div className="row"><button className="btn primary" disabled={!draft.trim()} style={{ opacity: draft.trim() ? 1 : .5 }} onClick={() => setTested(draft)}><FlaskConical size={15} />{t('Test on past orders')}</button></div>
            {tested && !parsed && <div className="hint t-amber"><Sparkles size={15} /><span>{t('I couldn’t find a condition in that sentence. Name a channel, a payment state or an amount, for example “paid Amazon orders over $100”.')}</span></div>}
            {parsed && <div className="col" style={{ gap: 10 }} data-testid="dry-run">
              <div className="kv" style={{ gridTemplateColumns: '60px 1fr' }}><span>{t('When')}</span><span>{cap(whenText(parsed.when))}</span><span>{t('Then')}</span><span>{cap(thenText(parsed.then))}</span></div>
              <div className="hint"><FlaskConical size={15} /><span><b style={{ fontWeight: 600 }}>{tp(recent.length, 'Would have run on {1} of {0} order', 'Would have run on {1} of {0} orders', hits.length)}</b> {t('in the last 30 days')}{hits.length ? t(', worth {0}', money(hits.reduce((x, o) => x + o.total, 0))) : ''}. {t('Nothing has been changed.')}</span></div>
              {hits.slice(0, 5).map(o => <div key={o.id} className="row small"><b style={{ fontWeight: 550, width: 64 }}>#{o.num}</b><span className="grow ellipsis">{customer(o.customerId).name}</span><Channel id={o.channel} /><span style={{ width: 70, textAlign: 'right' }}>{money(o.total, 2)}</span></div>)}
              {hits.length > 5 && <span className="small muted">{t('and {0} more', hits.length - 5)}</span>}
              <div className="row"><button className="btn primary" onClick={() => { setCustom(c => [{ when: parsed.when, then: parsed.then, on: true, test: parsed.test, done: new Set<string>() }, ...c]); setDraft(''); setTested(''); toast(t('Automation switched on')) }}>{t('Switch it on')}</button><button className="btn" onClick={() => { setDraft(''); setTested('') }}>{t('Discard')}</button></div>
            </div>}
          </div>
          <div style={{ marginTop: 22 }} data-testid="auto-log"><h3 style={{ marginBottom: 6 }}>{t('What ran')}</h3>
            {AUTO_LOG.length === 0 ? <p className="small muted">{t('Nothing has run yet. Pay an order, ship a parcel or cancel one, then look here.')}</p>
              : <div className="col" style={{ gap: 6 }}>{AUTO_LOG.slice(0, 8).map((r, i) => <div key={i} className="row small" style={{ alignItems: 'baseline' }}><span className="faint num" style={{ flex: 'none', width: 44 }}>{clock(r.at)}</span>
                <span className="grow">{r.custom ? <><b style={{ fontWeight: 550 }}>{t('Your rule')}: {whenText(r.custom.when)}.</b> {cap(thenText(r.custom.then))}{r.blocked && <span style={{ color: 'var(--tone-red)', display: 'block' }}>{t('Stopped: the status is not changed, the warehouse lacks goods or the order has no tracking number. The rule tries again after the next change of the order.')}</span>}{r.custom.then.some(x => !x.startsWith('move to ')) && <span className="muted"> ({t('only the status change is done in the demo')})</span>}</> : <><b style={{ fontWeight: 550 }}>{t(r.when)}.</b> {t(r.what)}</>}</span>
                {r.ref && <span className="muted num" style={{ flex: 'none' }}>{r.ref}</span>}</div>)}{AUTO_LOG.length > 8 && <span className="small faint">{t('and {0} more', AUTO_LOG.length - 8)}</span>}</div>}</div>
          <div className="row between" style={{ margin: '22px 0 4px' }}><h3>{t('Ready-made automations')}</h3><span className="pill">{t('{0} of {1} on', rules.filter(Boolean).length + custom.filter(c => c.on).length, rules.length + custom.length)}</span></div>
          {custom.map((r, i) => <div key={'c' + i} className="set-row t-violet"><span className="attn-ic"><Sparkles size={15} /></span><div className="grow"><div style={{ fontWeight: 550 }}>{t('When')}: {cap(whenText(r.when))}</div><div className="small muted">{thenText(r.then)}</div></div>
            <button className={'switch' + (r.on ? ' on' : '')} role="switch" aria-checked={r.on} aria-label={whenText(r.when)} onClick={() => setCustom(c => c.map((x, n) => n === i ? { ...x, on: !x.on } : x))} /></div>)}
          {[...new Set(AUTOMATIONS.map(r => r[0]))].map(g => <div key={g}><div className="small muted" style={{ margin: '18px 0 2px' }}>{t(g)}</div>
            {AUTOMATIONS.map((r, i) => r[0] !== g ? null : <div key={i} className="set-row t-violet"><span className="attn-ic"><Zap size={15} /></span><div className="grow"><div style={{ fontWeight: 550 }}>{t(r[1])}</div><div className="small muted">{t(r[2])}</div>{(RUNS as readonly string[]).includes(r[1]) ? <div className="small ok-text">{t('Runs in the demo')}</div> : <div className="small faint">{t('Needs a server: waits for time or an outside event')}</div>}</div>
              <button className={'switch' + (rules[i] ? ' on' : '')} role="switch" aria-checked={rules[i]} aria-label={t(r[1])} onClick={() => setRules(x => x.map((v, n) => n === i ? !v : v))} /></div>)}</div>)}
          <p className="small muted" style={{ marginTop: 14 }}>{t('Demo: rules marked “Runs in the demo” act when you pay, ship, cancel, return or refund an order here, and write to the order history. The rest are remembered but need a server.')}</p></div>}
      </div>
      {link && sb && link.id === 'telegram' ? <LiveTelegram icon={link.icon} bot={bot} onClose={() => setLink(null)} onDone={b => { setBot(b); toast(`Telegram ${b ? t('connected') : t('disconnected')}`); if (!b) setLink(null) }} />
        : link && <ConnectDialog {...link} linked={!!on[link.id]} onDone={done} onClose={() => setLink(null)} />}
    </div>
  )
}
