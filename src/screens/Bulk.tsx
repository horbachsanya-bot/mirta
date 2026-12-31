import { useState } from 'react'
import { can } from '../team'
import { CHANNELS, PRODUCTS, SHOP_IDS, money, productGaps, type ChannelId, type Family, type Product } from '../data'
import { keyOf, movePrice, moveShops, wholeOf, type PriceMove, type ShopMove } from '../catalog'
import { useStore, Modal, MultiSelect, Seg } from '../ui'
import { t, cur } from '../i18n'
import { tp } from './Insights'

export type Act = 'price' | 'category' | 'supplier' | 'shops' | 'remove'
export const ACTS: [Act, string][] = [['price', 'Price'], ['category', 'Category'], ['supplier', 'Supplier'], ['shops', 'Shops'], ['remove', 'Remove from the catalogue']]
const TITLE: Record<Act, string> = { price: 'Change prices', category: 'Change the category', supplier: 'Change the supplier', shops: 'Change the status in shops', remove: 'Remove from the catalogue' }
const MOVES: [ShopMove, string][] = [['draft', 'Add as a draft'], ['publish', 'Put on sale'], ['pause', 'Pause'], ['resume', 'Resume'], ['archive', 'Archive']]
const names = (l: string[]) => l.slice(0, 5).join(', ') + (l.length > 5 ? ' ' + t('and {0} more', l.length - 5) : '')

/** One change to the marked products. `fams` hold the variants the filters left: prices and shops change only for them, category, supplier and removal concern whole products. */
export function BulkDialog({ act, fams, onClose, onDone }: { act: Act; fams: Family[]; onClose: () => void; onDone: (say: string, undo?: () => void) => void }) {
  const { listings, setListing, patchCards, dropProducts, whyStays, leaves, toast } = useStore()
  const shown = fams.flatMap(f => f.list), whole = wholeOf(fams)
  const [move, setMove] = useState<PriceMove>('up'), [n, setN] = useState(''), [round, setRound] = useState(true), [text, setText] = useState('')
  const [chs, setChs] = useState<ChannelId[]>([]), [to, setTo] = useState<ShopMove>('draft')
  const known = [...new Set(PRODUCTS.flatMap(p => (act === 'category' ? p.category : p.supplier) || []))]
  const patch = (list: { p: Product; patch: Partial<Product> }[], say: string) => {
    const old = list.map(({ p, patch }) => ({ p, patch: Object.fromEntries(Object.keys(patch).map(k => [k, p[k as keyof Product]])) as Partial<Product> }))
    patchCards(list); onDone(say, () => patchCards(old)) }
  // price
  const amount = Number(n.replace(/\s/g, '').replace(',', '.') || NaN), prices = shown.map(p => ({ p, now: movePrice(p.price, move, amount, round) })), okPrice = prices.every(x => x.now !== null), low = okPrice && can('money') ? prices.filter(x => x.now! <= x.p.cost) : [], own = shown.filter(p => Object.values(listings[p.id] ?? {}).some(l => l?.price !== undefined)).length
  // shops
  const sh = moveShops(shown, listings, chs, to), touched = new Set(sh.set.map(x => x.id)).size
  // removal: a product that has to stay is left out, the rest go
  const stay = act !== 'remove' ? [] : fams.flatMap(f => { const list = wholeOf([f]), why = list.map(p => whyStays(p, list)).find(Boolean); return why ? [{ f, why }] : [] }), go = whole.filter(p => !stay.some(s => s.f.key === (p.group ?? p.id))), lost = leaves(go), goFams = fams.length - stay.length
  const under = okPrice ? prices.filter(x => x.p.minPrice !== undefined && x.now! < x.p.minPrice - .001) : [], ready = act === 'price' ? okPrice && !under.length : act === 'shops' ? sh.set.length > 0 : act === 'remove' ? go.length > 0 : !!text.trim() || act === 'supplier'
  const save = () => {
    if (act === 'price') patch(prices.map(x => ({ p: x.p, patch: { price: x.now! } })), t('Prices changed: {0}', prices.length))
    else if (act === 'category') patch(whole.map(p => ({ p, patch: { category: keyOf(known, text) } })), t('Category changed: {0}', fams.length))
    else if (act === 'supplier') patch(whole.map(p => ({ p, patch: { supplier: keyOf(known, text) || undefined } })), t('Supplier changed: {0}', fams.length))
    else if (act === 'shops') { const old = sh.set.map(x => ({ ...x, l: listings[x.id]?.[x.ch] ?? null })); sh.set.forEach(x => setListing(x.id, x.ch, x.l)); onDone(t('Shops changed for {0}', tp(touched, '{0} product', '{0} products')), () => old.forEach(x => setListing(x.id, x.ch, x.l))) }
    else { const no = dropProducts(go); if (no) return toast(t(no)); onDone(t('Removed from the catalogue: {0}', tp(goFams, '{0} product', '{0} products'))) }
    onClose()
  }
  return <Modal onClose={onClose} title={t(TITLE[act])}>
    <div className="sec col" style={{ gap: 14 }} data-testid={'bulk-' + act}>
      <span className="muted">{tp(fams.length, '{0} product', '{0} products')}{(act === 'price' || act === 'shops') && shown.length > fams.length && <>, {tp(shown.length, '{0} variant', '{0} variants')}</>}{(act === 'price' || act === 'shops') && shown.length < whole.length && '. ' + t('Only the variants that fit the filters change.')}{act !== 'price' && act !== 'shops' && whole.length > fams.length && '. ' + t('This concerns all variants.')}</span>
      {act === 'price' && <>
        <Seg value={move} onChange={setMove} options={[{ value: 'up', label: t('Raise') }, { value: 'down', label: t('Lower') }, { value: 'set', label: t('Set') }]} />
        <div className="row wrap" style={{ gap: '10px 16px' }}><label className="field" style={{ width: 140 }}><input autoFocus inputMode="decimal" value={n} onChange={e => setN(e.target.value)} aria-label={t(move === 'set' ? 'New price' : 'By how many percent')} placeholder={move === 'set' ? '0' : '10'} /><span className="faint">{move === 'set' ? cur() : '%'}</span></label>
          <button type="button" className="row gap6" role="switch" aria-checked={round} onClick={() => setRound(v => !v)}><span className={'switch' + (round ? ' on' : '')} />{t('Round to a whole number')}</button></div>
        {okPrice && <div className="lst" data-testid="price-preview">{prices.slice(0, 5).map(({ p, now }) => <div key={p.id} className="lst-r" style={{ gridTemplateColumns: 'minmax(0, 1fr) auto' }}><span className="ellipsis">{t(p.name)}</span><span className="num"><span className="muted">{money(p.price, 2)} → </span><b style={{ fontWeight: 600 }}>{money(now!, 2)}</b></span></div>)}</div>}
        {okPrice && prices.length > 5 && <span className="small muted">{t('and {0} more', prices.length - 5)}</span>}
        {low.length > 0 && <div className="hint t-amber" role="alert"><span>{t('At or below cost: {0}.', names(low.map(x => t(x.p.name))))}</span></div>}
        {under.length > 0 && <div className="hint t-amber" role="alert"><span>{t('Below the minimum price on the card: {0}.', names(under.map(x => t(x.p.name))))}</span></div>}
        {own > 0 && <span className="small muted">{t('A shop with its own price keeps it: {0} here.', own)}</span>}</>}
      {(act === 'category' || act === 'supplier') && <label className="field"><input autoFocus list="bulk-known" value={text} onChange={e => setText(e.target.value)} aria-label={t(act === 'category' ? 'Category' : 'Supplier')} placeholder={t(act === 'category' ? 'Pick one or type a new one' : 'Pick one, type a new one or leave empty')} /><datalist id="bulk-known">{known.map(c => <option key={c} value={t(c)} />)}</datalist></label>}
      {act === 'shops' && <><div className="row wrap"><MultiSelect label={t('Pick shops')} value={chs} onChange={v => setChs(v as ChannelId[])} options={SHOP_IDS.map(c => ({ value: c, label: t(CHANNELS[c].name) }))} />
          <select className="btn" value={to} onChange={e => setTo(e.target.value as ShopMove)} aria-label={t('What to do')}>{MOVES.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></div>
        {chs.length > 0 && <span className="small muted">{chs.map(c => t(CHANNELS[c].name)).join(', ')}</span>}
        {chs.length > 0 && <div className={'hint' + (sh.set.length ? '' : ' t-amber')}><span>{sh.set.length ? t('Will change: {0}.', tp(touched, '{0} product', '{0} products')) : t('Nothing to change in these shops.')}{to === 'publish' && sh.set.some(x => x.l.state === 'review') && ' ' + t('Marketplaces review a listing before it goes on sale.')}</span></div>}
        {sh.lack.length > 0 && <div className="hint t-amber"><span>{t('Stay as they are: {0}. Before publishing, add: {1}.', names(sh.lack.map(p => t(p.name))), [...new Set(sh.lack.flatMap(productGaps))].map(g => t(g)).join(', '))}</span></div>}
        <span className="small muted">{t('Demo: no shop is really connected.')}</span></>}
      {act === 'remove' && <>{go.length > 0 && <span>{t('Will be removed: {0}.', names(fams.filter(f => !stay.some(s => s.f === f)).map(f => t(f.name))))}{lost.units > 0 && <> {can('money') ? t('{0} pcs left in stock are written off: {1} in Money as a shortage.', lost.units, money(lost.cost, 2)) : t('{0} pcs left in stock are written off.', lost.units)}</>} {t('Old orders keep it.')}</span>}
        {stay.length > 0 && <div className="hint t-amber" data-testid="bulk-stay"><span>{t('Stay in the catalogue:')}{stay.slice(0, 6).map(s => <span key={s.f.key} style={{ display: 'block' }}><b style={{ fontWeight: 600 }}>{t(s.f.name)}.</b> {t(s.why)}</span>)}{stay.length > 6 && t('and {0} more', stay.length - 6)}</span></div>}</>}
    </div>
    <div className="sec row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" disabled={!ready} onClick={save}>{t(act === 'remove' ? 'Remove from the catalogue' : 'Change')}</button></div>
  </Modal>
}
