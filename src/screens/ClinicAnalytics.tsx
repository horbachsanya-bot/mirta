import { useState } from 'react'
import { Globe } from 'lucide-react'
import { clinicStats, lateAfter } from '../clinic'
import { useClinic } from '../clinicStore'
import { Avatar, Channel, Seg } from '../ui'
import { Rows } from './Work'
import { t } from '../i18n'

const pct = (a: number, b: number) => b ? Math.round(a / b * 100) + '%' : '—'

/** How administrators handle requests, and where patients write from. */
export default function ClinicAnalytics() {
  const { cfg, chats, requests, visits } = useClinic()
  const [days, setDays] = useState<'7' | '30'>('30')
  const s = clinicStats(cfg, chats, requests, visits, Number(days)), min = (n: number | null) => n === null ? '—' : t('{0} min', n)
  const kpis = [['Requests', s.all.n, t('Website and messages')], ['First reply', min(s.all.replyMin), t('{0} late', pct(s.all.late, s.all.n))], ['Ended in a visit', pct(s.all.booked, s.all.asks), t('{0} of {1} requests', s.all.booked, s.all.asks)], ['No-show rate', pct(s.all.missed, s.all.over), t('{0} of {1} visits', s.all.missed, s.all.over)]] as const
  return <div className="pad grid">
    <div className="row between wrap" style={{ gap: 10 }}><p className="small muted">{t('Demo history of the period plus what you do here. Reply or book, and the figures move.')}</p><Seg value={days} onChange={setDays} options={[{ value: '7', label: t('7 days') }, { value: '30', label: t('30 days') }]} /></div>
    <div className="kpis">{kpis.map(([l, v, sub]) => <div key={l} className="kpi"><div className="small muted">{t(l)}</div><div className="big num" style={{ marginTop: 6 }}>{v}</div><span className="small faint">{sub}</span></div>)}</div>
    <section className="card" data-testid="admin-stats"><div className="card-h"><h2>{t('How administrators handle requests')}</h2></div>
      <Rows<typeof s.rows[0]> rows={s.rows} id={r => r.m.id} none="No requests in this period." cols={[
        { h: 'Administrator', c: r => <span className="row gap6"><Avatar name={r.m.name} hue={r.m.hue} size="sm" />{r.m.name}</span>, s: r => r.m.name },
        { h: 'Requests', right: true, lab: true, c: r => r.n, s: r => r.n },
        { h: 'First reply', right: true, lab: true, c: r => min(r.replyMin), s: r => r.replyMin ?? Infinity },
        { h: 'Late', right: true, lab: true, c: r => <span style={{ color: r.late / r.n > .12 ? 'var(--tone-red)' : undefined }}>{pct(r.late, r.n)}</span>, s: r => r.late / (r.n || 1) },
        { h: 'No-shows', right: true, lab: true, c: r => pct(r.missed, r.over), s: r => r.missed / (r.over || 1) },
        { h: 'Ended in a visit', right: true, lab: true, c: r => <b style={{ fontWeight: 550 }}>{pct(r.booked, r.asks)}</b>, s: r => r.booked / (r.asks || 1) },
      ]} />
      <p className="small muted" style={{ padding: '10px 16px 14px' }}>{t('First reply is the median. Late means over {0} minutes in a messenger or {1} on a website request. Questions that are not about booking do not lower the share of visits. No-shows are counted over the visits in the calendar, by who booked them.', lateAfter('telegram'), lateAfter('site'))}</p></section>
    <section className="card" data-testid="clinic-sources"><div className="card-h"><h2>{t('Where requests come from')}</h2></div>
      <Rows<typeof s.sources[0]> rows={s.sources} id={r => r.via} none="No requests in this period." cols={[
        { h: 'Source', c: r => r.via === 'site' ? <span className="row gap6"><Globe size={16} />{t('Clinic website')}</span> : <Channel id={r.via} />, s: r => r.via },
        { h: 'Requests', right: true, lab: true, c: r => r.n, s: r => r.n },
        { h: 'Booked', right: true, lab: true, c: r => r.booked, s: r => r.booked },
        { h: 'Ended in a visit', right: true, lab: true, c: r => <b style={{ fontWeight: 550 }}>{pct(r.booked, r.asks)}</b>, s: r => r.booked / (r.asks || 1) },
      ]} /></section>
  </div>
}
