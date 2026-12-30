// Today's board: where the widgets stand and a short widget for every section of the menu.
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { X, GripHorizontal, ChevronsLeftRight, ChevronsRightLeft } from 'lucide-react'
import { t, tn } from '../i18n'
import { dueOf, NOW, DAY, CUSTOMERS, PRODUCTS, PIPELINES, pipeOf, TEAM, customer, product, money, dayLabel, clock, ledger } from '../data'
import { useStore, useQuick, Badge, freeText, Drawer, type Route } from '../ui'
import { GAP, arrange, lay, type Plan } from '../board'
import { AUTO_LOG } from '../automations'
import { onRoad, SOURCES, WAREHOUSES, openWh, qtyAt, promoState, countDiff, isOverdue } from '../stock'
import { OPEN, taskBucket, calendarItems, COMPANIES, companyStats, SEQUENCES, PROPOSAL_STATUS, PROPOSALS, CONTRACTS, CONTRACT_STATUS, endsSoon, invoices, payments, SERVICES, forecast, activity } from '../work'

/** `a` and `b` change places. */
export const swapped = <T,>(list: T[], a: T, b: T) => list.map(x => x === a ? b : x === b ? a : x)

/** A board without holes: `arrange` picks the places from the measured heights, the widgets above a wide one grow to meet it. */
export function Board<T extends string>({ ids, span, onOrder, onSize, name, children }: { ids: T[]; span: (id: T) => number; onOrder: (ids: T[]) => void; onSize: (id: T, wide: boolean) => void; name: (id: T) => string; children: (id: T) => ReactNode }) {
  const box = useRef<HTMLDivElement>(null), [w, setW] = useState(0), [over, setOver] = useState<T | null>(null), [drag, setDrag] = useState<T | null>(null)
  useLayoutEffect(() => { const el = box.current!, read = () => setW(el.clientWidth); read(); const ro = new ResizeObserver(read); ro.observe(el); return () => ro.disconnect() }, [])
  // no more columns than the widgets can fill, so few widgets grow instead of leaving a gap
  const cols = Math.max(1, Math.min(w >= 1500 ? 4 : w >= 1000 ? 3 : w >= 660 ? 2 : 1, ids.reduce((s, id) => s + Math.min(span(id), 4), 0)))
  const [sizes, setSizes] = useState<Record<string, { w: number; h: number }>>({}), kept = useRef<{ key: string; plan: Plan }>()
  const boxes = ids.map(id => ({ span: Math.min(span(id), cols), h: sizes[id]?.h ?? 200 })), key = cols + '|' + ids.map((id, i) => id + boxes[i].span).join()
  // the places stay while a widget grows or shrinks (a list unfolds under the pointer), unless that would open a hole
  let plan = kept.current?.key === key ? kept.current.plan : undefined
  if (!plan || lay(boxes, cols, plan.order, plan.cols).holes) {
    plan = arrange(boxes, cols)
    if (ids.every((id, i) => Math.abs((sizes[id]?.w ?? 0) - ((w + GAP) / cols * boxes[i].span - GAP)) < 2)) kept.current = { key, plan }   // measured at the width they have now
  }
  const { spots, height } = lay(boxes, cols, plan.order, plan.cols), shown = plan.order.map(i => ids[i])   // the order on the screen: a swap starts from what the user sees
  const measured = (id: T, w: number, h: number) => setSizes(v => v[id]?.w === w && v[id]?.h === h ? v : { ...v, [id]: { w, h } })
  const stop = useRef<() => void>()
  useEffect(() => () => stop.current?.(), [])

  const start = (e: PointerEvent<HTMLButtonElement>, id: T) => {
    if (e.button) return
    e.preventDefault(); e.currentTarget.focus(); e.currentTarget.setPointerCapture(e.pointerId)
    const pid = e.pointerId, cell = e.currentTarget.closest<HTMLElement>('.bd-cell')!, x0 = e.clientX, y0 = e.clientY
    let sc: HTMLElement | null = cell.parentElement
    while (sc && !(sc.scrollHeight > sc.clientHeight && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement
    const top0 = sc?.scrollTop ?? 0; let x = x0, y = y0, to: T | null = null
    const place = () => {
      cell.style.transform = `translate(${x - x0}px, ${y - y0 + (sc?.scrollTop ?? 0) - top0}px)`
      const at = document.elementFromPoint(x, y)?.closest<HTMLElement>('.bd-cell')
      to = at && box.current!.contains(at) && at !== cell ? at.dataset.w as T : null; setOver(to)
    }
    // the release can be lost (another window, a system menu, a capture taken away): a move without a pressed button or a window that lost focus ends the drag, so the widget never sticks
    const move = (m: globalThis.PointerEvent) => { if (m.pointerId !== pid) return; if (!m.buttons) return end(); x = m.clientX; y = m.clientY; place() }
    // near the edge of the screen the page scrolls by itself
    const timer = setInterval(() => { if (!sc) return; const r = sc.getBoundingClientRect(), d = y < r.top + 50 ? -12 : y > r.bottom - 50 ? 12 : 0; if (d) { sc.scrollTop += d; place() } }, 16)
    const end = () => { clearInterval(timer); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', gone); window.removeEventListener('blur', end); window.removeEventListener('keydown', esc); cell.style.transform = ''; stop.current = undefined; setDrag(null); setOver(null) }
    const gone = (m: globalThis.PointerEvent) => { if (m.pointerId === pid) end() }
    const up = (m: globalThis.PointerEvent) => { if (m.pointerId !== pid) return; end(); if (to) onOrder(swapped(shown, id, to)) }
    const esc = (k: globalThis.KeyboardEvent) => { if (k.key === 'Escape') end() }
    stop.current?.()
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', gone); window.addEventListener('blur', end); window.addEventListener('keydown', esc)
    stop.current = end; setDrag(id)
  }
  const keys = (e: KeyboardEvent, id: T) => { const d = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : 0, to = shown[shown.indexOf(id) + d]
    if (d) { e.preventDefault(); if (to) onOrder(swapped(shown, id, to)) } }

  return <div ref={box} className={'w-board' + (drag ? ' dragging' : '')} style={{ height }} data-testid="board">
    {w > 0 && ids.map((id, i) => <Cell key={id} id={id} grow={spots[i].grow} onMeasure={(w, h) => measured(id, w, h)} style={{ top: spots[i].y, left: `calc((100% + ${GAP}px) / ${cols} * ${spots[i].x})`, width: `calc((100% + ${GAP}px) / ${cols} * ${boxes[i].span} - ${GAP}px)` }} cls={(drag === id ? ' drag' : '') + (over === id ? ' over' : '')}>
      <div className="bd-bar"><button className="bd-grip" onPointerDown={e => start(e, id)} onKeyDown={e => keys(e, id)} aria-label={t('Move the widget: {0}. Arrow keys work too.', name(id))} title={t('Drag onto another widget to swap them')}><GripHorizontal size={15} /></button>
        {cols > 1 && <button className="bd-size" onClick={() => onSize(id, span(id) === 1)} aria-label={t(span(id) === 1 ? 'Make wide: {0}' : 'Make narrow: {0}', name(id))} title={t(span(id) === 1 ? 'Make it wide' : 'Make it narrow')}>{span(id) === 1 ? <ChevronsLeftRight size={14} /> : <ChevronsRightLeft size={14} />}</button>}</div>
      {children(id)}</Cell>)}</div>
}
function Cell({ id, grow, style, onMeasure, cls, children }: { id: string; grow: number; style: CSSProperties; onMeasure: (w: number, h: number) => void; cls: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), now = useRef({ grow, onMeasure }); now.current = { grow, onMeasure }
  // the added height is taken off, so the board always counts from the widget's own height
  useLayoutEffect(() => { const el = ref.current!, read = () => now.current.onMeasure(el.offsetWidth, el.offsetHeight - now.current.grow); read(); const ro = new ResizeObserver(read); ro.observe(el)
    // the added height may go while the widget itself grows by as much: the size is the same and the observer says nothing
    const f = requestAnimationFrame(read); return () => { ro.disconnect(); cancelAnimationFrame(f) } }, [grow, style.width])
  return <div className={'bd-cell' + cls} data-w={id} style={style}><div ref={ref} className="bd-in" style={{ '--grow': grow + 'px' } as CSSProperties}>{children}</div></div>
}

/** Which widgets are on, in what order and how wide: picked by the user, kept in the browser under `key`. `wide` is the first set of wide ones. */
export function useWidgets<T extends string>(key: string, groups: { label: string; items: [T, string][] }[], first: T[], wide: T[]) {
  const names = Object.fromEntries(groups.flatMap(g => g.items)) as Record<T, string>
  const read = (k: string) => { try { return JSON.parse(localStorage.getItem(k) ?? 'null') } catch { return null } }   // storage may be blocked
  const save = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch { /* ignore */ } }
  const [on, setOn] = useState<T[]>(() => { const v = read(key); return Array.isArray(v) ? [...new Set(v as T[])].filter(x => x in names) : first })
  const [sizes, setSizes] = useState<Partial<Record<T, boolean>>>(() => { const v = read(key + '-wide'); return v && typeof v === 'object' ? v : {} })   // only what the user changed
  const keep = (n: T[]) => { setOn(n); save(key, n) }, resize = (n: typeof sizes) => { setSizes(n); save(key + '-wide', n) }
  return { groups, names, on, keep, isWide: (w: T) => sizes[w] ?? wide.includes(w), size: (w: T, big: boolean) => resize({ ...sizes, [w]: big }), flip: (w: T) => keep(on.includes(w) ? on.filter(x => x !== w) : [...on, w]), reset: () => { keep(first); resize({}) } }
}
/** A Today screen: the board and its chooser in a drawer, opened by the cog in the top bar (`App.tsx`). The figures (`kpi`) take the whole row when wide. */
export function WidgetScreen<T extends string>({ w, children }: { w: ReturnType<typeof useWidgets<T>>; children: (id: T) => ReactNode }) {
  const [setup, setSetup] = useState(false); useQuick('widgets', () => setSetup(true))
  return <div className="pad today">
    {setup && <Drawer onClose={() => setSetup(false)}>
      <div className="sec row between"><h1>{t('Widgets')}</h1><button className="btn ghost icon" onClick={() => setSetup(false)} aria-label={t('Close')}><X size={18} /></button></div>
      <div className="sec widget-set" data-testid="widget-set"><span className="small muted">{t('The same sections as in the menu. Drag a widget by its handle onto another one to swap them, on a wide screen the arrows next to it change its width. Kept in this browser.')}</span>
        {w.groups.map(g => <div key={g.label} className="widget-group"><b>{t(g.label)}</b><div>{g.items.map(([id, l]) => <label key={id} className="row gap6"><button className={'switch' + (w.on.includes(id) ? ' on' : '')} role="switch" aria-checked={w.on.includes(id)} aria-label={t(l)} onClick={() => w.flip(id)} />{t(l)}</label>)}</div></div>)}</div>
      <div className="sec row"><button className="btn" onClick={w.reset}>{t('Reset to default')}</button></div></Drawer>}
    {w.on.length === 0 && <div className="empty">{t('No widgets are on. Pick some with the cog at the top.')}</div>}
    <Board ids={w.on} span={id => !w.isWide(id) ? 1 : id === 'kpi' ? 4 : 2} onOrder={w.keep} onSize={w.size} name={id => t(w.names[id])}>{children}</Board>
  </div>
}

export interface Line { id: string; title: string; sub?: string; right?: ReactNode; open?: () => void }
export type Section = Exclude<Route, 'home' | 'orders' | 'chats' | 'products' | 'analytics' | 'settings' | `c-${string}`>

/** The few lines of a section that matter most now; the whole section opens from the header. */
export function SectionWidget({ id, title }: { id: Section; title: string }) {
  const s = useStore(), who = (m: string) => TEAM.find(x => x.id === m)?.name ?? ''
  const goods = (l: { productId: string; qty: number }[]) => l.map(x => t(product(x.productId).name) + ' × ' + x.qty).join(', ')
  const wh = (x: string) => t(SOURCES[x] ?? WAREHOUSES.find(y => y.id === x)?.name ?? '')
  const make: Record<Section, () => [sub: string, rows: Line[]]> = {
    tasks: () => { const l = s.tasks.filter(x => !x.done).sort((a, b) => a.due - b.due), late = l.filter(x => taskBucket(x) === 'overdue').length
      return [t('Open: {0}, overdue: {1}', l.length, late), l.map(x => ({ id: x.id, title: t(x.title), sub: who(x.managerId), right: taskBucket(x) === 'overdue' ? <Badge tone="red">{dayLabel(x.due)}</Badge> : dayLabel(x.due) }))] },
    calendar: () => { const l = calendarItems(s.tasks, s.chats, s.orders, NOW, s.incoming, s.transfers).filter(x => !x.done && x.at >= new Date(NOW).setHours(0, 0, 0, 0))
      return [t('What is planned from today'), l.map((x, i) => ({ id: String(i), title: x.kind === 'follow' ? t('Write to {0}', x.text) : x.kind === 'delivery' ? t('Delivery') + ' ' + x.text : x.kind === 'supply' ? t('Goods from the supplier: {0} units', x.text) : x.kind === 'move' ? t('Transfer No. {0}', x.text) : t(x.text), right: dayLabel(x.at), open: x.kind === 'follow' ? () => s.openChat(x.ref!) : x.kind === 'delivery' ? () => s.openOrder(x.ref!) : undefined }))] },
    pipeline: () => [t('Open deals: {0}', s.deals.filter(OPEN).length), PIPELINES.map(p => { const l = s.deals.filter(d => OPEN(d) && pipeOf(d) === p); return { id: p.id, title: t(p.name), sub: l.length + ' ' + tn(l.length, 'deal', 'deals'), right: money(l.reduce((n, d) => n + d.value, 0)), open: () => { localStorage.setItem('mirta-pipe', p.id); s.go('pipeline') } } })],
    companies: () => [t('Who bought the most'), COMPANIES.filter(c => c.kind === 'buyer').map(c => ({ c, x: companyStats(c, s.orders, s.deals) })).sort((a, b) => b.x.revenue - a.x.revenue).map(({ c, x }) => ({ id: c.id, title: c.name, sub: c.city, right: money(x.revenue) }))],
    customers: () => { const by = new Map<string, [n: number, sum: number]>(); s.orders.filter(o => o.status !== 'cancelled' && o.status !== 'returned').forEach(o => { const [n, sum] = by.get(o.customerId) ?? [0, 0]; by.set(o.customerId, [n + 1, sum + o.total]) })
      return [t('Who bought the most'), CUSTOMERS.filter(c => !c.mergedInto && by.has(c.id)).sort((a, b) => by.get(b.id)![1] - by.get(a.id)![1]).slice(0, 5).map(c => ({ id: c.id, title: c.name, sub: by.get(c.id)![0] + ' ' + tn(by.get(c.id)![0], 'order', 'orders'), right: money(by.get(c.id)![1]) }))] },
    sequences: () => [t('Demo: nothing is sent'), SEQUENCES.map(x => ({ id: x.id, title: t(x.name), sub: x.enrolled + ' ' + t('in the chain'), right: <Badge tone={x.on ? 'green' : 'gray'}>{t(x.on ? 'On' : 'Off')}</Badge> }))],
    stock: () => [t('The least left to sell'), [...PRODUCTS].sort((a, b) => a.stock - a.reserved - b.stock + b.reserved).map(p => { const n = p.stock - p.reserved; return { id: p.id, title: t(p.name), sub: t('{0} in stock, {1} reserved', p.stock, p.reserved), right: n < 8 ? <Badge tone={n > 0 ? 'amber' : 'red'} dot={false}>{freeText(n)}</Badge> : n } })],
    warehouses: () => [t('Units in each warehouse'), openWh().map(x => ({ id: x.id, title: t(x.name), sub: t(x.city), right: PRODUCTS.reduce((n, p) => n + qtyAt(p, x.id, s.extra), 0) }))],
    stocktake: () => [t('The latest counts'), s.stockCounts.map(x => { const c = countDiff(x.lines); return { id: x.id, title: wh(x.wh), sub: dayLabel(x.at) + ', ' + x.by, right: c.net === 0 ? '0' : (c.net > 0 ? '+' : '−') + Math.abs(c.net) } })],
    transfers: () => [t('On the way') + ': ' + (s.incoming.length + onRoad(s.transfers).length), [...s.incoming.map(x => ({ id: x.id, title: goods(x.lines), sub: t('to: {0}', wh(x.to)), right: <Badge tone={isOverdue(x) ? 'red' : 'blue'}>{x.due ? dayLabel(x.due) : t('On the way')}</Badge> })), ...[...onRoad(s.transfers), ...s.transfers.filter(x => !x.road)].map(x => ({ id: x.id, title: goods(x.lines), sub: wh(x.from) + ' → ' + wh(x.to), right: x.road ? <Badge tone={isOverdue(x) ? 'red' : 'blue'}>{x.due ? dayLabel(x.due) : t('On the way')}</Badge> : x.undone ? t('Cancelled') : dayLabel(x.at) }))]],
    promos: () => [t('Running and planned'), s.promos.filter(p => promoState(p) !== 'over').map(p => ({ id: p.id, title: t(p.category ?? product(p.productId).name), sub: dayLabel(p.from) + ' – ' + dayLabel(p.to), right: <Badge tone={promoState(p) === 'on' ? 'green' : 'gray'}>{'−' + p.pct + '%'}</Badge> }))],
    proposals: () => [t('Waiting for an answer: {0}', PROPOSALS.filter(p => p.status === 'sent').length), PROPOSALS.filter(p => p.status === 'sent' || p.status === 'draft').map(p => ({ id: p.id, title: t(p.title), sub: customer(p.customerId).name + ', ' + t(PROPOSAL_STATUS[p.status][0]), right: money(p.amount) }))],
    contracts: () => [t('In force: {0}', CONTRACTS.filter(c => c.status === 'signed').length), CONTRACTS.filter(c => c.status !== 'ended').map(c => ({ id: c.id, title: t(c.title), sub: COMPANIES.find(x => x.id === c.companyId)!.name, right: endsSoon(c) ? <Badge tone="amber">{t('Ends soon')}</Badge> : <Badge tone={CONTRACT_STATUS[c.status][1]}>{t(CONTRACT_STATUS[c.status][0])}</Badge> }))],
    invoices: () => { const l = invoices(s.orders).filter(x => x.status === 'unpaid').sort((a, b) => a.o.createdAt - b.o.createdAt)
      return [t('Waiting for payment') + ': ' + money(l.reduce((n, x) => n + dueOf(x.o), 0)), l.map(x => ({ id: x.o.id, title: customer(x.o.customerId).name, sub: x.no + (x.overdue ? ', ' + t('Overdue').toLowerCase() : ''), right: money(dueOf(x.o)), open: () => s.openOrder(x.o.id) }))] },
    payments: () => [t('The latest payments and refunds'), payments(s.txns).slice(0, 5).map(x => ({ id: x.id, title: t(x.kind === 'income' ? 'Payment for {0}' : 'Refund for {0}', x.ref), sub: t(x.method) + ', ' + dayLabel(x.at), right: (x.kind === 'income' ? '' : '−') + money(x.amount) }))],
    services: () => [t('Offered now'), SERVICES.filter(x => x.on).map(x => ({ id: x.id, title: t(x.name), sub: t(x.unit), right: x.price ? money(x.price) : t('Free') }))],
    forecast: () => { const f = forecast(s.deals); return [t('Weighted forecast') + ': ' + money(f.weighted), f.weeks.map(x => ({ id: String(x.i), title: t(['This week', 'Next week', 'In two weeks', 'Later'][x.i]), sub: x.count + ' ' + tn(x.count, 'deal', 'deals'), right: money(x.weighted) }))] },
    finance: () => { const l = ledger(s.txns, { days: 30 }); return [t('Last 30 days'), [{ id: 'in', title: t('Money in'), right: money(l.inc) }, { id: 'out', title: t('Money out'), right: '−' + money(l.exp) }, { id: 'left', title: t('What is left'), right: <b>{(l.inc < l.exp ? '−' : '') + money(Math.abs(l.inc - l.exp))}</b> }]] },
    activity: () => [t('Who did what, newest first.'), activity(s.orders, s.chats, s.tasks, AUTO_LOG, 5).map((x, i) => ({ id: String(i), title: x.kind === 'task' ? t('Task done: {0}', t(x.text)) : t(x.text), sub: [x.who || t('By itself'), x.ref].filter(Boolean).join(', '), right: NOW - x.at < DAY ? clock(x.at) : dayLabel(x.at) }))],
  }
  const [sub, rows] = make[id]()
  return <ListWidget id={id} title={title} sub={sub} rows={rows} go={() => s.go(id)} />
}
export function ListWidget({ id, title, sub, rows, go }: { id: string; title: string; sub: string; rows: Line[]; go: () => void }) {
  return <section className="card" data-testid={'w-' + id}><div className="card-h between"><div style={{ minWidth: 0 }}><h2>{title}</h2><p className="small muted">{sub}</p></div><button className="btn sm ghost" onClick={go} aria-label={t('Open: {0}', title)}>{t('See all')}</button></div>
    <div style={{ marginTop: 8, paddingBottom: 4 }}>{rows.slice(0, 5).map(r => <button key={r.id} className="chat-mini" onClick={r.open ?? go}><span className="grow" style={{ minWidth: 0 }}><b className="ellipsis" style={{ display: 'block' }}>{r.title}</b>{r.sub && <span className="small muted ellipsis" style={{ display: 'block' }}>{r.sub}</span>}</span><span className="num small" style={{ flex: 'none' }}>{r.right}</span></button>)}
      {rows.length === 0 && <div className="small muted" style={{ padding: '8px 16px 14px' }}>{t('Nothing here yet')}</div>}</div></section>
}
