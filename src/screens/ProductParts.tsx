import { can } from '../team'
import { useState } from 'react'
import { Store, ImagePlus, Check, RefreshCw } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, SHOP_IDS, CHANNEL_CATALOG, LISTING, PRODUCTS, product, listingStatus, money, parseProductRows, productErrors, productGaps, publishListing, suggestSku,
  type ChannelId, type Product, type ProductInput } from '../data'
import { useStore, Badge, Channel, Modal, Seg, Thumb, Opts, baseName } from '../ui'
import { shopFeed, grouped, type FeedLine, type Sent } from '../feed'
import { t, cur, toShown, fromShown } from '../i18n'
import { tp } from './Insights'
import { ProductForm } from './ProductForm'

const chName = (ch: ChannelId) => t(CHANNELS[ch].name)
/** A stored dollar price as the number shown in a field. */
const shown = (usd: number) => +toShown(usd).toFixed(2)

/** Where the product is on sale: one row per shop with its status, its price there and the next step. */
/** `all`: the variants of one product, they are put on sale and taken off together; a price is typed for the variant shown. */
export function Listings({ p, all = [p], buffer, onEdit }: { p: Product; all?: Product[]; buffer: number; onEdit: () => void }) {
  const { listings, setListing, toast, promos, feed } = useStore(), told = shopFeed(p, listings, promos, buffer)
  const gaps = [...new Set(all.flatMap(productGaps))]
  const publish = (ch: ChannelId) => { const l = gaps.length ? null : publishListing(p, ch, listings[p.id]?.[ch])
    if (!l) return toast(t('Add {0} first', gaps.map(g => t(g)).join(` ${t('and')} `)))
    all.forEach(x => setListing(x.id, ch, publishListing(x, ch, listings[x.id]?.[ch]))); toast(l.state === 'review' ? t('Sent to {0} for review', chName(ch)) : t('On sale on {0}', chName(ch))) }
  const set = (ch: ChannelId, state: 'draft' | 'active' | 'paused' | 'archived', say: string) => { all.forEach(x => setListing(x.id, ch, { ...listings[x.id]?.[ch], state, reason: undefined })); toast(say) }
  return (
    <div className="col" style={{ gap: 10, width: '100%' }} data-testid="listings">
      <div className="row wrap" style={{ gap: '8px 20px' }}><span className="row gap6" style={{ fontWeight: 600 }}><Store size={16} style={{ color: 'var(--accent)' }} />{t('Shops')}</span>
        <span className="muted">{t('Each shop has its own status. Marketplaces review a listing before it goes on sale.')}{all.length > 1 && ' ' + t('A button works for all variants at once.')}</span></div>
      {gaps.length > 0 && <div className="hint t-amber"><ImagePlus size={15} /><span className="grow">{t('Before publishing, add:')} {gaps.map(g => t(g)).join(', ')}.</span>
        {gaps.includes('photo') && <button className="btn sm" onClick={onEdit}>{t('Add a photo')}</button>}</div>}
      <div className="lst">{SHOP_IDS.map(ch => { const l = listings[p.id]?.[ch], st = listingStatus(p, ch, listings, buffer), byGuard = st === 'paused' && l?.state === 'active'
        return <div key={ch} className="lst-r lst-s">
          <span className="row gap6" style={{ minWidth: 0 }}><Channel id={ch} label={false} /><span className="ellipsis">{chName(ch)}</span></span>
          <span className="row wrap gap6"><Badge tone={LISTING[st].tone}>{t(LISTING[st].label)}</Badge>
            <span className="small muted">{st === 'rejected' && l?.reason ? t(l.reason) + '.' : byGuard ? t('By the oversell guard: stock is at the safety buffer.') : told[ch] ? <span className="num" style={{ whiteSpace: 'normal' }}>{t(feed.wait.some(x => x.productId === p.id && x.ch === ch) ? 'Not sent yet: {0}, {1} pcs' : 'Sent to the shop: {0}, {1} pcs', money(told[ch]!.price, 2), told[ch]!.qty)}</span> : t(LISTING[st].hint)}</span></span>
          <span className="row gap6">{l && l.state !== 'archived' && <label className="field lst-p" title={t('Price on {0}', chName(ch))}><span className="faint">{cur()}</span><input inputMode="decimal" defaultValue={shown(l.price ?? p.price)} key={shown(l.price ?? p.price)} aria-label={t('Price on {0}', chName(ch))}
            onBlur={e => { const v = Number(e.target.value.replace(',', '.')); if (v > 0 && v !== shown(l.price ?? p.price)) { setListing(p.id, ch, { ...l, price: v === shown(p.price) ? undefined : fromShown(v) }); toast(t('Price on {0} is {1}', chName(ch), money(fromShown(v), 2))) } else e.target.value = String(shown(l.price ?? p.price)) }} /></label>}</span>
          <span className="row wrap gap6" style={{ justifyContent: 'flex-end' }}>
            {st === 'none' && <button className="btn sm" onClick={() => set(ch, 'draft', t('Draft created for {0}', chName(ch)))}>{t('Add to this shop')}</button>}
            {st === 'draft' && <button className="btn sm primary" onClick={() => publish(ch)}>{t('Publish')}</button>}
            {st === 'review' && <button className="btn sm" onClick={() => set(ch, 'active', t('Approved by {0} (demo)', chName(ch)))}>{t('Approve (demo)')}</button>}
            {st === 'rejected' && <button className="btn sm primary" onClick={() => publish(ch)}>{t('Fix and resend')}</button>}
            {(st === 'active' || st === 'out' || byGuard) && <button className="btn sm" onClick={() => set(ch, 'paused', t('Paused on {0}', chName(ch)))}>{t('Pause')}</button>}
            {st === 'paused' && !byGuard && <button className="btn sm primary" onClick={() => set(ch, 'active', t('Back on sale on {0}', chName(ch)))}>{t('Resume')}</button>}
            {st === 'archived' && <button className="btn sm" onClick={() => set(ch, 'draft', t('Restored as a draft'))}>{t('Restore')}</button>}
            {l && st !== 'archived' && <button className="btn sm ghost" onClick={() => set(ch, 'archived', t('Archived on {0}', chName(ch)))}>{t('Archive')}</button>}
          </span></div> })}</div>
    </div>
  )
}

const SHOPS = CHANNEL_IDS.filter(c => CHANNEL_CATALOG[c])

/** Three ways to add products: one by hand, many from a pasted list, or those a connected shop already has. All start as drafts. */
export function AddProducts({ onClose }: { onClose: () => void }) {
  const { addProducts } = useStore()
  const taken = PRODUCTS.map(p => p.sku)
  const [way, setWay] = useState<'hand' | 'list' | 'shop'>('hand')
  const [text, setText] = useState(''), [shop, setShop] = useState<ChannelId>(SHOPS[0]), [off, setOff] = useState<string[]>([])
  // typed prices are in the interface currency; a Ukrainian header row is skipped like the English one
  const rows = parseProductRows(text.replace(/\s*(₴|грн\.?)/g, ''), taken).filter((r, i) => !(i === 0 && Number.isNaN(r.input.price) && /назва|артикул|ціна/i.test(r.input.name + r.input.sku + r.input.category)))
    .map(r => ({ ...r, input: { ...r.input, price: fromShown(r.input.price), cost: fromShown(r.input.cost) } })), good = rows.filter(r => !r.errors.length)
  const cat = (CHANNEL_CATALOG[shop] ?? []).map(x => ({ x, here: taken.some(t => t.toLowerCase() === x.sku.toLowerCase()) }))
  const picked = cat.filter(c => !c.here && !off.includes(c.x.sku)).map(c => c.x)
  const done = (list: ProductInput[], ch: ChannelId[]) => { addProducts(list, ch); onClose() }
  return (
    <Modal onClose={onClose} title={t('Add products')} className="doc-modal">
      <div className="sec col" style={{ gap: 14 }} data-testid="add-products">
        <Seg value={way} onChange={setWay} options={[{ value: 'hand', label: t('By hand') }, { value: 'list', label: t('Paste a list') }, { value: 'shop', label: t('From a shop') }]} />
        {way === 'list' && <>
          <p className="small muted">{t('Copy rows from a sheet or a CSV file. Columns in this order: name, SKU, category, price, cost, stock. A header row is fine; an empty SKU gets one.')}</p>
          <textarea className="field" style={{ minHeight: 110, fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }} value={text} onChange={e => setText(e.target.value)} aria-label={t('Rows to import')} placeholder={t('Linen napkins, set of 4; ; Kitchen; 26; 11; 48\nOlive wood spoon; KI-3002; Kitchen; 12; 4; 120')} />
          {rows.length > 0 && <div className="lst" data-testid="import-preview">{rows.map(r => <div key={r.line} className="lst-r imp">
            <span className="small faint num">{t('Row')} {r.line}</span><span className="ellipsis">{r.input.name || <span className="faint">{t('No name')}</span>} <span className="small muted num">{r.input.sku}</span></span>
            <span className="num">{r.input.price > 0 ? money(r.input.price, 2) : ''}</span>
            {r.errors.length ? <span className="small" style={{ color: 'var(--tone-red)' }}>{r.errors.map(e => t(e)).join(', ')}</span> : <Badge tone="green" dot={false}>{t('Ready')}</Badge>}</div>)}</div>}
        </>}
        {way === 'shop' && <>
          <div className="row wrap"><span>{t('Take products from')}</span><Seg value={shop} onChange={setShop} options={SHOPS.map(c => ({ value: c, label: chName(c) }))} /></div>
          <div className="lst" data-testid="shop-catalog">{cat.map(({ x, here }) => <label key={x.sku} className="lst-r imp" style={{ opacity: here ? .55 : 1 }}>
            <button type="button" className={'check' + (!here && !off.includes(x.sku) ? ' on' : '')} disabled={here} aria-label={t('Import {0}', t(x.name))} onClick={() => setOff(l => l.includes(x.sku) ? l.filter(s => s !== x.sku) : [...l, x.sku])}><Check size={12} /></button>
            <span className="ellipsis">{t(x.name)} <span className="small muted num">{x.sku}</span></span><span className="num">{money(x.price, 2)}</span>
            {here ? <span className="small muted">{t('Already in the catalogue')}</span> : <span className="small muted num">{x.stock} {t('pcs')}</span>}</label>)}</div>
          <p className="small muted">{t('Demo list: no shop is really connected. Imported products are linked to {0} as drafts and can be added to other shops later.', chName(shop))}</p>
        </>}
      </div>
      {way === 'hand' ? <ProductForm onClose={onClose} /> : <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>{t('Cancel')}</button>
        {way === 'list' && <button className="btn primary" disabled={!good.length} onClick={() => done(good.map(r => r.input), ['instagram', 'shopify', 'site'])}>{good.length ? t('Import {0} of {1}', good.length, rows.length) : t('Nothing to import yet')}</button>}
        {way === 'shop' && <button className="btn primary" disabled={!picked.length} onClick={() => done(picked, [shop])}>{tp(picked.length, 'Import {0} product', 'Import {0} products')}</button>}
      </div>}
    </Modal>
  )
}

/** Prices and stock on their way to the shops: what waits and what was sent. Demo: the shops are told nothing for real. */
export function ShopFeed({ onClose }: { onClose: () => void }) {
  const { feed, sendFeed, setFeedAuto, toast } = useStore(), [all, setAll] = useState(false)
  const step = (a: string | undefined, b: string | undefined) => a === b ? <span className="muted">{b}</span> : <>{a !== undefined && <span className="muted">{a} → </span>}<b style={{ fontWeight: 600 }}>{b}</b></>
  const cell = (l: FeedLine, k: (s: Sent) => string) => step(l.was && k(l.was), l.now && k(l.now))
  const rows = (lines: FeedLine[], id: string) => <div className="lst" data-testid={id}>{grouped(lines).map((l, i) => { const p = product(l.productId); return <div key={i} className="lst-r feed-r"><span className="row" style={{ minWidth: 0 }}><Thumb p={p} /><span className="o-cell"><span className="ellipsis" style={{ fontWeight: 550 }}>{baseName(p)}</span><Opts p={p} /></span></span>
    <span className="num">{l.now ? <>{cell(l, s => money(s.price, 2))}<br />{cell(l, s => s.qty + ' ' + t('pcs'))}</> : <span className="muted">{t('Taken off sale')}</span>}</span>
    <span className="row wrap gap4">{l.chs.map(c => <Channel key={c} id={c} label={false} />)}</span></div> })}</div>
  const log = all ? feed.log : feed.log.slice(0, 40)
  return <Modal onClose={onClose} title={t('Prices and stock in the shops')} className="doc-modal">
    <div className="sec col" style={{ gap: 14 }} data-testid="shop-feed">
      <div className="hint"><Store size={15} /><span>{t('Demo: the app works out what each shop should show and writes it down here. No shop is really connected, nothing leaves this page.')}</span></div>
      <button type="button" className="row" role="switch" aria-checked={feed.auto} onClick={() => setFeedAuto(!feed.auto)} style={{ textAlign: 'left' }}><span className={'switch' + (feed.auto ? ' on' : '')} /><span><b style={{ fontWeight: 600, display: 'block' }}>{t('Send every change at once')}</b><span className="small muted">{t('A sale, a purchase, a new price or a promotion goes to all shops where the product is on sale.')}</span></span></button>
      {!feed.auto && <div className="col" style={{ gap: 8 }}><div className="row between"><b style={{ fontWeight: 600 }}>{t('Waiting')}</b><button className="btn primary" disabled={!feed.wait.length} onClick={() => { sendFeed(); toast(t('Sent to the shops (demo)')) }}><RefreshCw size={14} />{t('Send to the shops')}</button></div>
        {feed.wait.length ? rows(feed.wait, 'feed-wait') : <span className="muted">{t('Nothing waits: the shops show the same as the catalogue.')}</span>}</div>}
      <div className="col" style={{ gap: 8 }}><b style={{ fontWeight: 600 }}>{t('Sent')}</b>{log.length ? rows(log, 'feed-log') : <span className="muted">{t('No changes yet. Change a price or create an order, and it will show here.')}</span>}
        {feed.log.length > log.length && <button className="btn sm" style={{ alignSelf: 'flex-start' }} onClick={() => setAll(true)}>{t('Show all')}</button>}</div>
    </div></Modal>
}
