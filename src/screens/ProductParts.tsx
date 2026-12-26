import { useState } from 'react'
import { Store, ImagePlus, Check } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, SHOP_IDS, CHANNEL_CATALOG, LISTING, PRODUCTS, listingStatus, money, parseProductRows, productErrors, productGaps, publishListing, suggestSku,
  type ChannelId, type Product, type ProductInput } from '../data'
import { useStore, Badge, Channel, Modal, Seg } from '../ui'

/** Where the product is on sale: one row per shop with its status, its price there and the next step. */
export function Listings({ p, buffer }: { p: Product; buffer: number }) {
  const { listings, setListing, toast } = useStore()
  const [, redraw] = useState(0)
  const gaps = productGaps(p)
  const publish = (ch: ChannelId) => { const l = publishListing(p, ch, listings[p.id]?.[ch])
    if (!l) return toast(`Add ${gaps.join(' and ')} first`)
    setListing(p.id, ch, l); toast(l.state === 'review' ? `Sent to ${CHANNELS[ch].name} for review` : `On sale on ${CHANNELS[ch].name}`) }
  const set = (ch: ChannelId, state: 'draft' | 'active' | 'paused' | 'archived', say: string) => { setListing(p.id, ch, { ...listings[p.id]?.[ch], state, reason: undefined }); toast(say) }
  return (
    <div className="col" style={{ gap: 10, width: '100%' }} data-testid="listings">
      <div className="row wrap" style={{ gap: '8px 20px' }}><span className="row gap6" style={{ fontWeight: 600 }}><Store size={16} style={{ color: 'var(--accent)' }} />Shops</span>
        <span className="muted">Each shop has its own status. Marketplaces review a listing before it goes on sale.</span></div>
      {gaps.length > 0 && <div className="hint t-amber"><ImagePlus size={15} /><span className="grow">Before publishing, add: {gaps.join(', ')}.</span>
        {gaps.includes('photo') && <button className="btn sm" onClick={() => { p.noPhoto = false; redraw(n => n + 1); toast('Photo added') }}>Add a photo</button>}</div>}
      <div className="lst">{SHOP_IDS.map(ch => { const l = listings[p.id]?.[ch], st = listingStatus(p, ch, listings, buffer), byGuard = st === 'paused' && l?.state === 'active'
        return <div key={ch} className="lst-r">
          <span className="row gap6" style={{ minWidth: 0 }}><Channel id={ch} label={false} /><span className="ellipsis">{CHANNELS[ch].name}</span></span>
          <span className="row wrap gap6"><Badge tone={LISTING[st].tone}>{LISTING[st].label}</Badge>
            <span className="small muted">{st === 'rejected' && l?.reason ? l.reason + '.' : byGuard ? 'By the oversell guard: stock is at the safety buffer.' : LISTING[st].hint}</span></span>
          <span className="row gap6">{l && l.state !== 'archived' && <label className="field lst-p" title={`Price on ${CHANNELS[ch].name}`}><span className="faint">$</span><input inputMode="decimal" defaultValue={l.price ?? p.price} key={l.price ?? p.price} aria-label={`Price on ${CHANNELS[ch].name}`}
            onBlur={e => { const v = Number(e.target.value.replace(',', '.')); if (v > 0 && v !== (l.price ?? p.price)) { setListing(p.id, ch, { ...l, price: v === p.price ? undefined : v }); toast(`Price on ${CHANNELS[ch].name} is ${money(v, 2)}`) } else e.target.value = String(l.price ?? p.price) }} /></label>}</span>
          <span className="row wrap gap6" style={{ justifyContent: 'flex-end' }}>
            {st === 'none' && <button className="btn sm" onClick={() => set(ch, 'draft', `Draft created for ${CHANNELS[ch].name}`)}>Add to this shop</button>}
            {st === 'draft' && <button className="btn sm primary" onClick={() => publish(ch)}>Publish</button>}
            {st === 'review' && <button className="btn sm" onClick={() => set(ch, 'active', `Approved by ${CHANNELS[ch].name} (demo)`)}>Approve (demo)</button>}
            {st === 'rejected' && <button className="btn sm primary" onClick={() => publish(ch)}>Fix and resend</button>}
            {(st === 'active' || st === 'out' || byGuard) && <button className="btn sm" onClick={() => set(ch, 'paused', `Paused on ${CHANNELS[ch].name}`)}>Pause</button>}
            {st === 'paused' && !byGuard && <button className="btn sm primary" onClick={() => set(ch, 'active', `Back on sale on ${CHANNELS[ch].name}`)}>Resume</button>}
            {st === 'archived' && <button className="btn sm" onClick={() => set(ch, 'draft', 'Restored as a draft')}>Restore</button>}
            {l && st !== 'archived' && <button className="btn sm ghost" onClick={() => set(ch, 'archived', `Archived on ${CHANNELS[ch].name}`)}>Archive</button>}
          </span></div> })}</div>
    </div>
  )
}

const BLANK = { name: '', sku: '', category: '', price: '', cost: '', stock: '' }
const SHOPS = CHANNEL_IDS.filter(c => CHANNEL_CATALOG[c])

/** Three ways to add products: one by hand, many from a pasted list, or those a connected shop already has. All start as drafts. */
export function AddProducts({ onClose }: { onClose: () => void }) {
  const { addProducts } = useStore()
  const taken = PRODUCTS.map(p => p.sku)
  const cats = [...new Set(PRODUCTS.map(p => p.category))]
  const [way, setWay] = useState<'hand' | 'list' | 'shop'>('hand')
  const [f, setF] = useState(BLANK), [photo, setPhoto] = useState(false), [tried, setTried] = useState(false)
  const [channels, setChannels] = useState<ChannelId[]>(['instagram', 'shopify', 'site'])
  const [text, setText] = useState(''), [shop, setShop] = useState<ChannelId>(SHOPS[0]), [off, setOff] = useState<string[]>([])
  const num = (s: string) => Number(s.replace(',', '.') || NaN)
  const one: ProductInput = { name: f.name, sku: f.sku.trim() || suggestSku(f.category, taken), category: f.category, price: num(f.price), cost: f.cost ? num(f.cost) : 0, stock: f.stock ? num(f.stock) : 0, noPhoto: !photo }
  const oneErr = [...productErrors(one, taken), ...(!f.category.trim() ? ['no category'] : [])]
  const rows = parseProductRows(text, taken), good = rows.filter(r => !r.errors.length)
  const cat = (CHANNEL_CATALOG[shop] ?? []).map(x => ({ x, here: taken.some(t => t.toLowerCase() === x.sku.toLowerCase()) }))
  const picked = cat.filter(c => !c.here && !off.includes(c.x.sku)).map(c => c.x)
  const field = (k: keyof typeof BLANK, label: string, more: object = {}) => <label className="grow"><span className="label">{label}</span><span className="field"><input value={f[k]} onChange={e => setF(v => ({ ...v, [k]: e.target.value }))} aria-label={label} {...more} /></span></label>
  const done = (list: ProductInput[], ch: ChannelId[]) => { addProducts(list, ch); onClose() }
  return (
    <Modal onClose={onClose} title="Add products" className="doc-modal">
      <div className="sec col" style={{ gap: 14 }} data-testid="add-products">
        <Seg value={way} onChange={setWay} options={[{ value: 'hand', label: 'By hand' }, { value: 'list', label: 'Paste a list' }, { value: 'shop', label: 'From a shop' }]} />
        {way === 'hand' && <>
          {field('name', 'Name', { placeholder: 'Linen napkins, set of 4', autoFocus: true })}
          <div className="row wrap" style={{ alignItems: 'flex-end' }}>
            <label className="grow"><span className="label">Category</span><span className="field"><input list="cats" value={f.category} onChange={e => setF(v => ({ ...v, category: e.target.value }))} aria-label="Category" placeholder="Kitchen" /><datalist id="cats">{cats.map(c => <option key={c} value={c} />)}</datalist></span></label>
            {field('sku', 'SKU', { placeholder: suggestSku(f.category, taken) })}</div>
          <div className="row wrap">{field('price', 'Price, $', { inputMode: 'decimal' })}{field('cost', 'Cost, $', { inputMode: 'decimal' })}{field('stock', 'In stock, pcs', { inputMode: 'numeric' })}</div>
          <label className="row gap6"><button type="button" className={'check' + (photo ? ' on' : '')} onClick={() => setPhoto(v => !v)} aria-pressed={photo} aria-label="Photo added"><Check size={12} /></button>Photo added <span className="small muted">(demo: no file is uploaded; without a photo the product stays a draft)</span></label>
          <div><span className="label">Create drafts in these shops</span><div className="row wrap gap6">{SHOP_IDS.map(c => <button key={c} type="button" className={'btn sm' + (channels.includes(c) ? ' primary' : '')} aria-pressed={channels.includes(c)} onClick={() => setChannels(l => l.includes(c) ? l.filter(x => x !== c) : [...l, c])}>{CHANNELS[c].name}</button>)}</div></div>
          {tried && oneErr.length > 0 && <p className="small" role="alert" style={{ color: 'var(--tone-red)' }}>Check: {oneErr.join(', ')}.</p>}
        </>}
        {way === 'list' && <>
          <p className="small muted">Copy rows from a sheet or a CSV file. Columns in this order: name, SKU, category, price, cost, stock. A header row is fine; an empty SKU gets one.</p>
          <textarea className="field" style={{ minHeight: 110, fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }} value={text} onChange={e => setText(e.target.value)} aria-label="Rows to import" placeholder={'Linen napkins, set of 4; ; Kitchen; 26; 11; 48\nOlive wood spoon; KI-3002; Kitchen; 12; 4; 120'} />
          {rows.length > 0 && <div className="lst" data-testid="import-preview">{rows.map(r => <div key={r.line} className="lst-r imp">
            <span className="small faint num">Row {r.line}</span><span className="ellipsis">{r.input.name || <span className="faint">No name</span>} <span className="small muted num">{r.input.sku}</span></span>
            <span className="num">{r.input.price > 0 ? money(r.input.price, 2) : ''}</span>
            {r.errors.length ? <span className="small" style={{ color: 'var(--tone-red)' }}>{r.errors.join(', ')}</span> : <Badge tone="green" dot={false}>Ready</Badge>}</div>)}</div>}
        </>}
        {way === 'shop' && <>
          <div className="row wrap"><span>Take products from</span><Seg value={shop} onChange={setShop} options={SHOPS.map(c => ({ value: c, label: CHANNELS[c].name }))} /></div>
          <div className="lst" data-testid="shop-catalog">{cat.map(({ x, here }) => <label key={x.sku} className="lst-r imp" style={{ opacity: here ? .55 : 1 }}>
            <button type="button" className={'check' + (!here && !off.includes(x.sku) ? ' on' : '')} disabled={here} aria-label={`Import ${x.name}`} onClick={() => setOff(l => l.includes(x.sku) ? l.filter(s => s !== x.sku) : [...l, x.sku])}><Check size={12} /></button>
            <span className="ellipsis">{x.name} <span className="small muted num">{x.sku}</span></span><span className="num">{money(x.price, 2)}</span>
            {here ? <span className="small muted">Already in the catalogue</span> : <span className="small muted num">{x.stock} pcs</span>}</label>)}</div>
          <p className="small muted">Demo list: no shop is really connected. Imported products are linked to {CHANNELS[shop].name} as drafts and can be added to other shops later.</p>
        </>}
      </div>
      <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>Cancel</button>
        {way === 'hand' && <button className="btn primary" onClick={() => oneErr.length ? setTried(true) : done([one], channels)}>Add product</button>}
        {way === 'list' && <button className="btn primary" disabled={!good.length} onClick={() => done(good.map(r => r.input), channels)}>{good.length ? `Import ${good.length} of ${rows.length}` : 'Nothing to import yet'}</button>}
        {way === 'shop' && <button className="btn primary" disabled={!picked.length} onClick={() => done(picked, [shop])}>Import {picked.length} {picked.length === 1 ? 'product' : 'products'}</button>}
      </div>
    </Modal>
  )
}
