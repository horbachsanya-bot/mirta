import { can } from '../team'
import { useRef, useState } from 'react'
import { ImagePlus, Plus, Star, Trash2, X, RotateCcw } from 'lucide-react'
import { CHANNELS, SHOP_IDS, OPTIONS, SWATCH, PRODUCTS, combos, money, nextN, optionsOf, productErrors, suggestSku, variantName, type ChannelId, type Family, type Option, type Product, type ProductInput } from '../data'
import { useStore, Badge, MultiSelect } from '../ui'
import { readPhotos } from '../photos'
import { t, cur, toShown, fromShown } from '../i18n'
import { tp } from './Insights'

const LIMIT = 60
const num = (s: string) => Number(s.replace(/\s/g, '').replace(',', '.') || NaN)
const str = (usd: number) => String(+toShown(usd).toFixed(2))
/** A word picked by its translated name is stored under its own one. */
const keyOf = (list: string[], s: string) => list.find(x => t(x).toLowerCase() === s.trim().toLowerCase()) ?? s.trim()

/** Pictures of a product: added from the computer or dropped here, the first one is the main one. */
export function Photos({ list, onChange }: { list: string[]; onChange: (l: string[]) => void }) {
  const { toast } = useStore(), file = useRef<HTMLInputElement>(null), [over, setOver] = useState(false)
  const add = async (files: FileList | null) => { if (!files?.length) return; const { urls, bad } = await readPhotos(files); if (urls.length) onChange([...list, ...urls]); if (bad) toast(t('Files that are not pictures: {0}', bad)) }
  return <div className={'photos' + (over ? ' over' : '')} data-testid="photos" onDragOver={e => { e.preventDefault(); setOver(true) }} onDragLeave={() => setOver(false)} onDrop={e => { e.preventDefault(); setOver(false); void add(e.dataTransfer.files) }}>
    {list.map((u, i) => <span key={u} className="photo"><img src={u} alt={t('Photo {0}', i + 1)} />
      {i === 0 ? <span className="photo-main">{t('Main photo')}</span> : <button type="button" className="photo-b" style={{ left: 4 }} onClick={() => onChange([u, ...list.filter(x => x !== u)])} aria-label={t('Make it the main photo')} title={t('Make it the main photo')}><Star size={13} /></button>}
      <button type="button" className="photo-b" style={{ right: 4 }} onClick={() => onChange(list.filter(x => x !== u))} aria-label={t('Remove the photo')} title={t('Remove the photo')}><X size={13} /></button></span>)}
    <button type="button" className="photo add" onClick={() => file.current?.click()}><ImagePlus size={20} /><span className="small">{t(list.length ? 'Add more' : 'Add a photo')}</span></button>
    <input ref={file} type="file" accept="image/*" multiple hidden onChange={e => { void add(e.target.files); e.target.value = '' }} />
  </div>
}

interface Row { sku?: string; barcode?: string; price?: string; cost?: string; stock?: string; photo?: string; off?: boolean }
const idOf = (options: Option[], o: Record<string, string>) => options.map(x => o[x.name]).join('|')

/** The card of a product, new or changed (`fam`): photos, price and, when it comes in several colours or sizes, its variants. */
export function ProductForm({ fam, onClose }: { fam?: Family; onClose: () => void }) {
  const { addProducts, editProducts, dropProducts, whyStays, leaves, toast } = useStore(), one = fam?.list[0], had = fam && one?.opts ? optionsOf(fam.list) : []
  const cats = [...new Set(PRODUCTS.map(p => p.category))], others = PRODUCTS.filter(p => !fam?.list.includes(p)), taken = others.map(p => p.sku), suppliers = [...new Set(PRODUCTS.flatMap(p => p.supplier || []))]
  const [first] = useState({ name: fam ? t(fam.name) : '', category: one ? t(one.category) : '', sku: one && !one.opts ? one.sku : '', price: one ? str(one.price) : '', cost: one ? str(one.cost) : '', stock: '', desc: one?.desc ? t(one.desc) : '', barcode: one && !one.opts ? one.barcode ?? '' : '', weight: String(one?.weight ?? ''), size: one?.size?.join(' × ') ?? '', supplier: one?.supplier ?? '' }), [f, setF] = useState(first)
  const [photos, setPhotos] = useState<string[]>(() => [...new Set(fam?.list.flatMap(p => p.photos ?? []))])
  const [many, setMany] = useState(had.length > 0), [options, setOptions] = useState<Option[]>(had.length ? had : [{ name: 'Colour', values: [] }])
  // a combination the product was left without stays off until it is brought back
  const [rows, setRows] = useState<Record<string, Row>>(() => ({ ...Object.fromEntries(combos(had).map(o => [idOf(had, o), { off: true }])), ...Object.fromEntries((fam?.list ?? []).filter(p => p.opts).map(p => [idOf(had, p.opts!), { sku: p.sku, barcode: p.barcode, price: p.price === one!.price ? undefined : str(p.price), photo: p.photos?.[0] }])) }))
  const [nowIs, setNowIs] = useState(''), [dropping, setDropping] = useState(false)   // which variant a product without variants becomes; the question before the product is removed
  const [channels, setChannels] = useState<ChannelId[]>(['instagram', 'shopify', 'site']), [tried, setTried] = useState(false)
  const set = (k: keyof typeof f, v: string) => setF(x => ({ ...x, [k]: v })), setRow = (id: string, patch: Row) => setRows(r => ({ ...r, [id]: { ...r[id], ...patch } }))
  const category = keyOf(cats, f.category), root = f.sku.trim() || (had.length ? one!.sku.replace(/-\d+$/, '') : suggestSku(category, taken))
  const base = fam && f.name.trim() === t(fam.name) ? fam.name : f.name.trim()   // a name left as it was shown stays the key, so it still follows the language
  const filled = options.filter(o => o.name.trim() && o.values.length), all = many ? combos(filled) : [], become = !fam || had.length || !all.length ? undefined : all.find(o => idOf(filled, o) === nowIs) ?? all[0]
  const old = (o: Record<string, string>) => become ? (o === become ? one : undefined) : fam?.list.find(p => p.opts && idOf(filled, p.opts) === idOf(filled, o))
  const next = Math.max(0, ...(fam?.list ?? []).map(p => Number(p.sku.match(/-(\d+)$/)?.[1] ?? 0)).filter(n => had.length && n < 1000))
  const lines = all.map((o, i) => { const id = idOf(filled, o), r = rows[id] ?? {}, was = old(o); return { id, o, r, was, sku: r.sku?.trim() || (become && was ? root : '') || `${root}-${had.length ? next + 1 + all.slice(0, i).filter(x => !old(x)).length : i + 1}` } })
  const live = lines.filter(l => !l.r.off), gone = lines.flatMap(l => l.was && l.r.off ? [l.was] : []), lost = leaves(dropping ? fam!.list : gone)
  const usd = (v: string, was?: number) => was !== undefined && v === str(was) ? was : fromShown(num(v))   // a figure nobody touched keeps its cents
  const input = (r: Row, more: Partial<ProductInput>, was?: Product): ProductInput => ({ name: base, sku: root, category, price: usd(r.price || f.price, was?.price ?? one?.price), cost: (r.cost || f.cost) ? usd(r.cost || f.cost, was?.cost ?? one?.cost) : 0, stock: (r.stock || f.stock) ? num(r.stock || f.stock) : 0,
    photos: r.photo && photos.includes(r.photo) ? [r.photo, ...photos.filter(x => x !== r.photo)] : photos, noPhoto: !photos.length,
    // variants may differ in these: what nobody touched stays with each of them
    barcode: many ? r.barcode ?? was?.barcode : f.barcode, desc: f.desc === first.desc ? (was ?? one)?.desc : f.desc, supplier: f.supplier === first.supplier ? (was ?? one)?.supplier : keyOf(suppliers, f.supplier),
    weight: f.weight === first.weight ? (was ?? one)?.weight : f.weight.trim() ? num(f.weight) : undefined, size: f.size === first.size ? (was ?? one)?.size : f.size.trim() ? f.size.split(/[xх×*]/i).map(num) : undefined, ...more })
  const made = many ? live.map(l => ({ was: l.was, x: input(l.r, { name: l.was?.opts && base === fam?.name ? l.was.name : variantName(base, l.o), sku: l.sku, base, opts: l.o }, l.was) })) : [{ was: one, x: input({}, {}, one) }]
  const errors = [...new Set([...(!base ? ['no name'] : []), ...(!category ? ['no category'] : []), ...(many && options.some(o => !o.name.trim() || !o.values.length) ? ['pick values for every attribute'] : []), ...(many && filled.length && !live.length ? ['keep at least one variant'] : []), ...(all.length > LIMIT ? ['too many variants, 60 at most'] : []),
    ...(new Set(options.map(o => o.name.trim().toLowerCase())).size < options.length ? ['two attributes have the same name'] : []),
    ...(base && all.length <= LIMIT ? made.flatMap((m, i) => productErrors(m.was ? { ...m.x, stock: 0 } : m.x, [...taken, ...made.slice(0, i).map(y => y.x.sku)], [...others, ...made.slice(0, i).map(y => y.x)].flatMap(y => y.barcode || []))) : [])])]
  const save = () => { if (errors.length) return setTried(true)
    if (fam) { const no = gone.length ? dropProducts(gone) : null; if (no) return toast(t(no)); editProducts(fam, made) }
    else { const group = many ? 'g' + nextN() : undefined; addProducts(made.map(m => ({ ...m.x, group })), channels) }
    onClose() }
  const drop = () => { const no = dropProducts(fam!.list); if (no) return toast(t(no)); toast(t('{0} is out of the catalogue', t(fam!.name))); onClose() }
  const leave = (l: typeof lines[0]) => { const no = l.was && !l.r.off ? whyStays(l.was) : ''; if (no) toast(t(no)); else setRow(l.id, { off: !l.r.off }) }
  const loss = lost.units > 0 && <> {can('money') ? t('{0} pcs left in stock are written off: {1} in Money as a shortage.', lost.units, money(lost.cost, 2)) : t('{0} pcs left in stock are written off.', lost.units)}</>
  const field = (k: keyof typeof f, label: string, more: object = {}) => <label className="grow" style={{ minWidth: 96 }}><span className="label">{label}</span><span className="field"><input value={f[k]} onChange={e => set(k, e.target.value)} aria-label={label} {...more} /></span></label>
  const cell = (l: typeof lines[0], k: 'sku' | 'barcode' | 'price' | 'cost' | 'stock', label: string, hint: string) => <label className="v-f"><span className="v-l">{label}</span><span className="field"><input value={l.r[k] ?? ''} placeholder={hint} inputMode={k === 'sku' ? undefined : k === 'barcode' ? 'numeric' : 'decimal'} disabled={l.r.off} onChange={e => setRow(l.id, { [k]: e.target.value })} aria-label={label + ', ' + Object.values(l.o).map(v => t(v)).join(', ')} /></span></label>
  return <>
    <div className="sec pf" data-testid="product-form">
      <div className="half"><span className="label">{t('Photos')}</span><Photos list={photos} onChange={setPhotos} />
        <p className="small muted" style={{ marginTop: 6 }}>{t('Drop files here or pick them. They are kept in this browser and are not sent anywhere.')}</p></div>
      <div className="col half" style={{ gap: 14 }}><div className="row name-f">{field('name', t('Name'), { placeholder: t('Linen napkins, set of 4') })}
        <label className="grow" style={{ minWidth: 0 }}><span className="label">{t('Category')}</span><span className="field"><input list="cats" value={f.category} onChange={e => set('category', e.target.value)} aria-label={t('Category')} placeholder={t('Kitchen')} /><datalist id="cats">{cats.map(c => <option key={c} value={t(c)} />)}</datalist></span></label></div>
        <div className="row wrap">{!had.length && field('sku', t('SKU'), { placeholder: suggestSku(category, taken) })}
        {field('price', `${t('Price')}, ${cur()}`, { inputMode: 'decimal' })}{can('money') && (!fam || many) && field('cost', `${t('Cost')}, ${cur()}`, { inputMode: 'decimal' })}{!fam && field('stock', t(many ? 'In stock of each, pcs' : 'In stock, pcs'), { inputMode: 'numeric' })}</div></div>
      {<div className="col" style={{ gap: 12 }}>
        {!had.length && <button type="button" className="row" role="switch" aria-checked={many} onClick={() => setMany(v => !v)} style={{ textAlign: 'left' }} data-testid="many"><span className={'switch' + (many ? ' on' : '')} /><span><b style={{ fontWeight: 600, display: 'block' }}>{t('The product has variants')}</b><span className="small muted">{t('Colours, sizes, volumes: each variant has its own SKU, price and stock.')}</span></span></button>}
        {many && <>{options.map((o, i) => { const kept = had.find(h => h.name === o.name), known = OPTIONS[o.name] ?? []; return <div key={i} className="row wrap opt-row" style={{ alignItems: 'center' }}>
          <span className="field" style={{ width: 150 }}><input list="opts" value={t(o.name)} disabled={!!kept} onChange={e => setOptions(l => l.map((x, n) => n === i ? { ...x, name: keyOf(Object.keys(OPTIONS), e.target.value) || e.target.value } : x))} placeholder={t('Attribute')} aria-label={t('Attribute')} /></span>
          <MultiSelect label={t('Pick values')} value={o.values} options={[...new Set([...known, ...o.values])].map(v => ({ value: v, label: t(v), color: SWATCH[v] }))} locked={kept?.values}
            onChange={values => setOptions(l => l.map((x, n) => n === i ? { ...x, values } : x))} onAdd={s => { const v = keyOf(known, s); setOptions(l => l.map((x, n) => n === i && !x.values.some(y => y.toLowerCase() === v.toLowerCase()) ? { ...x, values: [...x.values, v] } : x)) }} />
          <span className="row wrap gap6 grow">{o.values.map(v => <span key={v} className="chip">{SWATCH[v] && <i className="sw" style={{ background: SWATCH[v] }} />}{t(v)}{!kept?.values.includes(v) && <button type="button" onClick={() => setOptions(l => l.map((x, n) => n === i ? { ...x, values: x.values.filter(y => y !== v) } : x))} aria-label={t('Remove {0}', t(v))}><X size={12} /></button>}</span>)}</span>
          {!kept && options.length > 1 && <button type="button" className="btn ghost icon sm" onClick={() => setOptions(l => l.filter((_, n) => n !== i))} aria-label={t('Remove the attribute')}><Trash2 size={14} /></button>}</div> })}
          <datalist id="opts">{Object.keys(OPTIONS).map(k => <option key={k} value={t(k)} />)}</datalist>
          {!had.length && options.length < 3 && <button type="button" className="btn sm ghost" style={{ alignSelf: 'flex-start' }} onClick={() => setOptions(l => [...l, { name: Object.keys(OPTIONS).find(k => !l.some(o => o.name === k)) ?? '', values: [] }])}><Plus size={14} />{t('Add an attribute')}</button>}
          {become && <label className="row wrap" style={{ gap: '6px 12px' }}><span>{t('What you have now is')}</span><select className="btn" value={idOf(filled, become)} onChange={e => setNowIs(e.target.value)} aria-label={t('What you have now is')} data-testid="now-is">{all.map(o => <option key={idOf(filled, o)} value={idOf(filled, o)}>{Object.values(o).map(v => t(v)).join(', ')}</option>)}</select>
            <span className="small muted">{t('This variant keeps the stock, the orders and the shops of the product.')}</span></label>}
          {lines.length > 0 && lines.length <= LIMIT && <div className="v-list" data-testid="variants"><div className="row between small muted"><span style={{ whiteSpace: 'nowrap' }}>{tp(live.length, '{0} variant', '{0} variants')}</span><span>{t('An empty field takes the common value above.')}</span></div>
            {lines.map(l => <div key={l.id} className={'v-row' + (l.r.off ? ' off' : '') + (fam && !l.was ? ' new' : '')}>
              <button type="button" className="v-ph" disabled={!photos.length || l.r.off} title={t('Next photo for this variant')} aria-label={t('Next photo for this variant')} onClick={() => setRow(l.id, { photo: photos[(photos.indexOf(l.r.photo ?? photos[0]) + 1) % photos.length] })}>{photos.length ? <img src={l.r.photo && photos.includes(l.r.photo) ? l.r.photo : photos[0]} alt="" /> : <ImagePlus size={15} />}</button>
              <b className="v-n">{Object.values(l.o).map(v => t(v)).join(', ')}{fam && !l.was && !l.r.off && <> <Badge tone="blue" dot={false}>{t('New')}</Badge></>}</b>
              {cell(l, 'sku', t('SKU'), l.sku)}{cell(l, 'barcode', t('Barcode'), l.was?.barcode ?? '')}{cell(l, 'price', `${t('Price')}, ${cur()}`, f.price || '0')}{can('money') && !l.was && cell(l, 'cost', `${t('Cost')}, ${cur()}`, f.cost || '0')}
              {l.was ? <span className="v-f small muted num" style={can('money') ? { gridColumn: 'span 2' } : undefined} title={t('Stock changes by a purchase, a transfer or a count.')}><span className="v-l">{t('In stock')}</span>{l.was.stock} {t('pcs')}</span> : cell(l, 'stock', t('In stock, pcs'), f.stock || '0')}
              {become === l.o ? <span style={{ width: 28 }} /> : (say => <button type="button" className="btn ghost icon sm" onClick={() => leave(l)} aria-label={t(say) + ': ' + Object.values(l.o).map(v => t(v)).join(', ')} title={t(say)}>{l.r.off ? <RotateCcw size={14} /> : l.was ? <Trash2 size={14} /> : <X size={14} />}</button>)(l.r.off ? 'Bring the variant back' : l.was ? 'Remove the variant' : 'Leave this variant out')}</div>)}</div>}
          {gone.length > 0 && !dropping && <div className="hint t-amber" data-testid="leaving"><Trash2 size={15} /><span>{t('Will be removed: {0}.', gone.map(p => Object.values(p.opts!).map(v => t(v)).join(', ')).join('; '))}{loss} {t('Old orders keep it.')}</span></div>}
        </>}</div>}
      <label className="half"><span className="label">{t('Description')}</span><textarea className="field" style={{ minHeight: 72, width: '100%' }} value={f.desc} onChange={e => set('desc', e.target.value)} aria-label={t('Description')} placeholder={t('Material, care, what is in the box: the shops show this text')} /></label>
      <div className="row wrap card-f half">{!many && field('barcode', t('Barcode'), { inputMode: 'numeric' })}{field('weight', t('Weight, g'), { inputMode: 'numeric' })}{field('size', t('Dimensions, cm'), { placeholder: '30 × 20 × 8' })}{field('supplier', t('Supplier'), { list: 'suppliers' })}<datalist id="suppliers">{suppliers.map(s => <option key={s} value={s} />)}</datalist></div>
      {!fam && <div className="row wrap" style={{ gap: '8px 12px' }}><span>{t('Create drafts in these shops')}</span><MultiSelect label={t('Pick shops')} value={channels} onChange={v => setChannels(v as ChannelId[])} options={SHOP_IDS.map(c => ({ value: c, label: t(CHANNELS[c].name) }))} />
        <span className="small muted">{channels.map(c => t(CHANNELS[c].name)).join(', ')}</span></div>}
      {tried && errors.length > 0 && <p className="small" role="alert" style={{ color: 'var(--tone-red)' }}>{t('Check:')} {errors.map(e => t(e)).join(', ')}.</p>}
    </div>
    {dropping ? <div className="sec row wrap" role="alertdialog" aria-label={t('Remove the product')} style={{ justifyContent: 'flex-end' }} data-testid="drop-ask"><span className="grow" style={{ flexBasis: 260 }}><b style={{ fontWeight: 600 }}>{t('Remove {0} from the catalogue?', t(fam!.name))}</b>{loss} {t('Old orders keep it.')}</span><button className="btn" onClick={() => setDropping(false)}>{t('Keep it')}</button><button className="btn primary" onClick={drop}>{t('Remove the product')}</button></div>
    : <div className="sec row wrap" style={{ justifyContent: 'flex-end' }}>{fam && <button className="btn ghost" style={{ marginRight: 'auto' }} onClick={() => { const no = fam.list.map(p => whyStays(p, fam.list)).find(Boolean); no ? toast(t(no)) : setDropping(true) }}><Trash2 size={14} />{t('Remove the product')}</button>}{!photos.length && <span className="small muted grow">{t('Without a photo the product stays a draft in the shops.')}</span>}<button className="btn" onClick={onClose}>{t('Cancel')}</button><button className="btn primary" onClick={save}>{t(fam ? 'Save the product' : 'Add product')}</button></div>}
  </>
}
