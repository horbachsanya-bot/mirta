import { createContext, useContext, useEffect, useState, type ReactNode, type CSSProperties } from 'react'
import { X } from 'lucide-react'
import { CHANNELS, STATUSES, PAY, initials, type ChannelId, type OrderStatus, type PayStatus, type Order, type Deal, type Chat, type OrderItem, type Template } from './data'

export type Route = 'home' | 'orders' | 'pipeline' | 'chats' | 'customers' | 'products' | 'finance' | 'analytics' | 'settings'
  | 'c-home' | 'c-chats' | 'c-requests' | 'c-calendar' | 'c-reminders' | 'c-patients' | 'c-settings'   // clinic workspace

/** Pre-filled order, e.g. one drafted from a chat. */
export interface OrderPreset { items: OrderItem[]; chatId?: string; note?: string; address?: string; carrier?: string }

export interface Store {
  /** `deals` also holds sales chats as pipeline cards (see chatDeal). */
  orders: Order[]; deals: Deal[]; chats: Chat[]
  /** Tags and the team's note changed on a customer card. */
  custEdits: Record<string, { tags?: string[]; note?: string }>; patchCustomer: (id: string, patch: { tags?: string[]; note?: string }) => void
  templates: Template[]; setTemplates: (fn: (t: Template[]) => Template[]) => void
  /** The chat to show when the Chats screen opens. */
  focusChat: string | null
  setStatus: (ids: string[], s: OrderStatus) => void
  /** `chatId` links the order to the chat it came from and moves that chat's stage. */
  addOrder: (o: Order, chatId?: string) => void
  /** Change fields of one order and optionally add a line to its history. */
  patchOrder: (id: string, patch: Partial<Order>, event?: string) => void
  moveDeal: (id: string, stage: string) => void
  sendMessage: (chatId: string, text: string, tr?: string) => void
  readChat: (chatId: string) => void
  patchChat: (chatId: string, patch: Partial<Chat>) => void
  openChat: (chatId: string) => void
  openOrder: (id: string | null) => void
  newOrder: (customerId?: string, preset?: OrderPreset) => void
  go: (r: Route) => void
  toast: (t: string) => void
}
export const StoreCtx = createContext<Store>(null as unknown as Store)
export const useStore = () => useContext(StoreCtx)

const h = (hue: number) => ({ '--h': hue } as CSSProperties)
const c = (color: string) => ({ '--c': color } as CSSProperties)

export const Avatar = ({ name, hue, size }: { name: string; hue: number; size?: 'lg' | 'sm' }) =>
  <span className={'ava ' + (size ?? '')} style={h(hue)} title={name}>{initials(name)}</span>

export const Thumb = ({ name, hue, size }: { name: string; hue: number; size?: 'lg' }) =>
  <span className={'thumb ' + (size ?? '')} style={h(hue)}>{name[0]}</span>

export const Channel = ({ id, label = true, size }: { id: ChannelId; label?: boolean; size?: 'lg' | 'xs' }) =>
  <span className="chan" title={CHANNELS[id].name}><span className={'chan-dot ' + (size ?? '')} style={c(CHANNELS[id].color)}>{CHANNELS[id].short}</span>{label && <span>{CHANNELS[id].name}</span>}</span>

export const Badge = ({ tone, children, dot = true }: { tone: string; children: ReactNode; dot?: boolean }) =>
  <span className={'badge t-' + tone}>{dot && <i />}{children}</span>
export const StatusBadge = ({ s }: { s: OrderStatus }) => <Badge tone={STATUSES[s].tone}>{STATUSES[s].label}</Badge>
export const PayBadge = ({ p }: { p: PayStatus }) => <Badge tone={PAY[p].tone} dot={false}>{PAY[p].label}</Badge>

export function StatusSelect({ value, onChange }: { value: OrderStatus; onChange: (s: OrderStatus) => void }) {
  return (
    <select className={'badge t-' + STATUSES[value].tone} value={value} aria-label="Order status"
      onClick={e => e.stopPropagation()} onChange={e => onChange(e.target.value as OrderStatus)}>
      {Object.entries(STATUSES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
    </select>
  )
}

export function Seg<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode; title?: string }[] }) {
  return <div className="seg" role="tablist">{options.map(o => <button key={o.value} role="tab" aria-selected={o.value === value} title={o.title} className={o.value === value ? 'on' : ''} onClick={() => onChange(o.value)}>{o.label}</button>)}</div>
}

export function Drawer({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEsc(onClose)
  return <><div className="scrim" onClick={onClose} /><aside className="drawer" role="dialog" aria-modal="true">{children}</aside></>
}
export function Modal({ onClose, children, title, className = '', top = false }: { onClose: () => void; children: ReactNode; title?: string; className?: string; top?: boolean }) {
  useEsc(onClose)
  return <><div className={'scrim' + (top ? ' over' : '')} onClick={onClose} /><div className={'modal ' + className + (top ? ' over' : '')} role="dialog" aria-modal="true" aria-label={title}>
    {title && <div className="row between sec"><h2>{title}</h2><button className="btn ghost icon sm" onClick={onClose} aria-label="Close"><X size={16} /></button></div>}
    {children}</div></>
}
export function useEsc(fn: () => void) {
  useEffect(() => { const k = (e: KeyboardEvent) => e.key === 'Escape' && fn(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) })
}
export function useIsMobile() {
  const q = '(max-width: 860px)'
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => { const mm = window.matchMedia(q); const f = () => setM(mm.matches); mm.addEventListener('change', f); return () => mm.removeEventListener('change', f) }, [])
  return m
}

// ---- charts (plain SVG, no library)
export function AreaChart({ data, labels, height = 190, fmt }: { data: number[]; labels: string[]; height?: number; fmt: (n: number) => string }) {
  const [hover, setHover] = useState<number | null>(null)
  const W = 640, P = { l: 44, r: 10, t: 12, b: 24 }
  const max = Math.max(...data) * 1.15 || 1
  const x = (i: number) => P.l + (i / (data.length - 1)) * (W - P.l - P.r)
  const y = (v: number) => P.t + (1 - v / max) * (height - P.t - P.b)
  const line = data.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const ticks = [0, .33, .66, 1].map(t => t * max)
  const step = Math.ceil(data.length / 7)
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block' }} onMouseLeave={() => setHover(null)}
      onMouseMove={e => { const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W; setHover(Math.max(0, Math.min(data.length - 1, Math.round(((px - P.l) / (W - P.l - P.r)) * (data.length - 1))))) }}>
      <defs><linearGradient id="ag" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".28" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient></defs>
      {ticks.map((t, i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray={i ? '3 4' : undefined} /><text x={P.l - 8} y={y(t) + 4} fontSize="11" fill="var(--text-3)" textAnchor="end">{fmt(t)}</text></g>)}
      <path d={`${line}L${x(data.length - 1)},${y(0)}L${x(0)},${y(0)}Z`} fill="url(#ag)" />
      <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
      {labels.map((l, i) => i % step === 0 && <text key={i} x={x(i)} y={height - 6} fontSize="11" fill="var(--text-3)" textAnchor="middle">{l}</text>)}
      {hover !== null && <g>
        <line x1={x(hover)} x2={x(hover)} y1={P.t} y2={y(0)} stroke="var(--line-strong)" />
        <circle cx={x(hover)} cy={y(data[hover])} r="4.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
        <g transform={`translate(${Math.min(Math.max(x(hover) - 46, P.l), W - 100)},${Math.max(y(data[hover]) - 44, 0)})`}>
          <rect width="92" height="36" rx="8" fill="var(--raised)" stroke="var(--line-strong)" />
          <text x="10" y="15" fontSize="10.5" fill="var(--text-3)">{labels[hover]}</text><text x="10" y="29" fontSize="12.5" fontWeight="600" fill="var(--text)">{fmt(data[hover])}</text>
        </g></g>}
    </svg>
  )
}

export function Bars({ a, b, labels, height = 190, fmt }: { a: number[]; b: number[]; labels: string[]; height?: number; fmt: (n: number) => string }) {
  const W = 640, P = { l: 44, r: 6, t: 10, b: 24 }
  const max = Math.max(...a, ...b) * 1.12 || 1
  const bw = (W - P.l - P.r) / a.length
  const y = (v: number) => P.t + (1 - v / max) * (height - P.t - P.b)
  return (
    <svg viewBox={`0 0 ${W} ${height}`} width="100%" style={{ display: 'block' }}>
      {[0, .5, 1].map((t, i) => <g key={i}><line x1={P.l} x2={W - P.r} y1={y(t * max)} y2={y(t * max)} stroke="var(--line)" strokeDasharray={i ? '3 4' : undefined} /><text x={P.l - 8} y={y(t * max) + 4} fontSize="11" fill="var(--text-3)" textAnchor="end">{fmt(t * max)}</text></g>)}
      {a.map((v, i) => { const w = Math.min(bw * 0.3, 22), cx = P.l + bw * i + bw / 2; return <g key={i}>
        <rect x={cx - w - 2} y={y(v)} width={w} height={y(0) - y(v)} rx="4" fill="var(--accent)"><title>{labels[i]}: {fmt(v)} in</title></rect>
        <rect x={cx + 2} y={y(b[i])} width={w} height={y(0) - y(b[i])} rx="4" fill="var(--line-strong)"><title>{labels[i]}: {fmt(b[i])} out</title></rect>
        <text x={cx} y={height - 6} fontSize="11" fill="var(--text-3)" textAnchor="middle">{labels[i]}</text></g> })}
    </svg>
  )
}

export const Spark = ({ data, color = 'var(--accent)' }: { data: number[]; color?: string }) => {
  const max = Math.max(...data) || 1, w = 72, hh = 22
  const d = data.map((v, i) => `${i ? 'L' : 'M'}${(i / (data.length - 1)) * w},${hh - 2 - (v / max) * (hh - 4)}`).join('')
  return <svg width={w} height={hh} aria-hidden="true"><path d={d} fill="none" stroke={color} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" /></svg>
}
