import { useMemo, useState } from 'react'
import { Upload } from 'lucide-react'
import { CHANNELS, CHANNEL_IDS, CUSTOMERS, type ChannelId } from '../data'
import { EXAMPLES, FIELDS, fieldLabel, guessColumns, parseTable, readImport, type ImportKind } from '../importer'
import { useStore, Modal, Seg } from '../ui'
import { t, tn } from '../i18n'

/** Import from another system: a CSV export or pasted rows, columns found by their names and corrected by hand if needed. */
export default function ImportData({ kind: first, onClose }: { kind: ImportKind; onClose: () => void }) {
  const { orders, importData, toast } = useStore()
  const [kind, setKind] = useState(first), [text, setText] = useState(''), [channel, setChannel] = useState<ChannelId>('site')
  const [fixed, setFixed] = useState<Record<string, number>>({})   // columns the user chose by hand, kept per header line and kind
  const tb = useMemo(() => parseTable(text), [text])
  const fixKey = kind + '|' + tb.head.join('|')
  const map = useMemo(() => ({ ...guessColumns(tb.head, kind), ...Object.fromEntries(Object.entries(fixed).filter(([k]) => k.startsWith(fixKey + '#')).map(([k, v]) => [k.slice(fixKey.length + 1), v])) }), [tb, kind, fixed, fixKey])
  const res = useMemo(() => readImport(tb, map, kind, channel, CUSTOMERS, orders), [tb, map, kind, channel, orders])
  const n = res.customers.length + res.orders.length
  const read = async (f?: File) => { if (!f) return
    if (f.size > 5e6) { toast(t('The file is larger than 5 MB. Split it into parts.')); return }
    const buf = await f.arrayBuffer()
    try { setText(new TextDecoder('utf-8', { fatal: true }).decode(buf)) } catch { setText(new TextDecoder('windows-1251').decode(buf)) }   // older exports are not in UTF-8
  }
  return (
    <Modal onClose={onClose} title={t('Import from another system')}>
      <div className="sec col" style={{ gap: 12 }} data-testid="import">
        <Seg value={kind} onChange={setKind} options={[{ value: 'customers', label: t('Buyers') }, { value: 'orders', label: t('Orders with buyers') }]} />
        <div className="row wrap" style={{ gap: '8px 12px' }}>
          <label className="btn" style={{ cursor: 'pointer' }}><Upload size={15} />{t('Choose a CSV file')}<input type="file" accept=".csv,.tsv,.txt,text/csv" hidden onChange={e => { void read(e.target.files?.[0]); e.target.value = '' }} /></label>
          <span className="small muted">{t('or paste the rows below')}</span><span className="grow" />
          <button className="btn ghost sm" onClick={() => setText(EXAMPLES[kind])}>{t('Show an example')}</button>
        </div>
        <textarea className="field" style={{ minHeight: 96, fontFamily: 'ui-monospace, monospace', fontSize: 12.5 }} value={text} onChange={e => setText(e.target.value)} aria-label={t('Rows to import')} placeholder={t('The first line is the column names')} />
        {tb.head.length > 0 && <>
          <div><div className="small muted" style={{ marginBottom: 6 }}>{t('Which column is what. Check the guesses.')}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 8 }}>{[...FIELDS[kind]].reverse().map(f => <label key={f} className="col" style={{ gap: 3 }}><span className="small muted">{t(fieldLabel(f))}</span>
              <select className="btn" style={{ width: '100%' }} value={map[f]} onChange={e => setFixed(x => ({ ...x, [fixKey + '#' + f]: Number(e.target.value) }))}><option value={-1}>{t('Not in the file')}</option>{tb.head.map((h, i) => <option key={i} value={i}>{h || t('Column {0}', i + 1)}</option>)}</select></label>)}
              <label className="col" style={{ gap: 3 }}><span className="small muted">{t('Channel for these records')}</span><select className="btn" style={{ width: '100%' }} value={channel} onChange={e => setChannel(e.target.value as ChannelId)}>{CHANNEL_IDS.map(c => <option key={c} value={c}>{t(CHANNELS[c].name)}</option>)}</select></label></div></div>
          <div className={'hint' + (n ? '' : ' t-amber')} data-testid="import-summary"><Upload size={15} /><span>{n ? t('Will be added: {0} and {1}.', `${res.customers.length} ${tn(res.customers.length, 'buyer', 'buyers')}`, `${res.orders.length} ${tn(res.orders.length, 'order', 'orders')}`) : t('Nothing to add from these rows.')}
            {res.skipped.length > 0 && ' ' + t('Skipped: {0}.', res.skipped.length)}</span></div>
          {res.skipped.length > 0 && <div className="col small" style={{ gap: 3 }} data-testid="import-skipped">{res.skipped.slice(0, 6).map(s => <span key={s.line} className="muted">{t('Line {0}', s.line)}: {s.why}</span>)}{res.skipped.length > 6 && <span className="faint">{t('and {0} more', res.skipped.length - 6)}</span>}</div>}
        </>}
        <p className="small muted">{t('Excel: save the sheet as CSV first. Buyers already in Mirta are found by phone or email and not added twice. Imported orders do not change stock or the Money screen. Demo: kept until the page is reloaded.')}</p>
      </div>
      <div className="sec row" style={{ justifyContent: 'flex-end' }}><button className="btn" onClick={onClose}>{t('Close')}</button><button className="btn primary" disabled={!n} style={{ opacity: n ? 1 : .5 }} onClick={() => { importData(res); onClose() }}>{t('Import')}</button></div>
    </Modal>
  )
}
