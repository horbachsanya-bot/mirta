import { useState } from 'react'
import { AlarmClock, Plus } from 'lucide-react'
import { C_NOW, clinicTeam, doctorHours, misfits, type Doctor, type Service } from '../clinic'
import { useClinic } from '../clinicStore'
import { Avatar, Look } from '../ui'
import { clock } from '../data'
import { C_RIGHTS, C_ROLE_RIGHTS } from '../team'
import { Access, Person, dayName } from './Settings'

type Tab = 'doctors' | 'team' | 'services' | 'reminders' | 'look'
let lastTab: Tab = 'doctors'   // the screen is rebuilt on a language switch: come back to the same tab
import { t } from '../i18n'

const WEEK = [[1, 'Mon'], [2, 'Tue'], [3, 'Wed'], [4, 'Thu'], [5, 'Fri'], [6, 'Sat'], [0, 'Sun']] as const
const HOURS = Array.from({ length: 17 }, (_, i) => i + 6)   // 06:00 to 22:00
const REMIND = [72, 48, 24, 12, 4, 2, 1]
const hh = (h: number) => String(h).padStart(2, '0') + ':00'
const toggle = <T,>(list: T[], x: T) => list.includes(x) ? list.filter(y => y !== x) : [...list, x]

/** Saves on blur; an empty name goes back to the previous one. */
function NameField({ value, onSave, label }: { value: string; onSave: (v: string) => void; label: string }) {
  const [text, setText] = useState(value)
  return <label className="field grow" style={{ minWidth: 150 }}><input value={text} aria-label={label} onChange={e => setText(e.target.value)} onBlur={() => { const v = text.trim(); setText(v || value); if (v && v !== value) onSave(v) }} onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur() }} /></label>
}
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) => <button className={'btn sm chip' + (on ? ' on' : '')} aria-pressed={on} onClick={onClick}>{children}</button>
const Hour = ({ label, value, options, onChange }: { label: string; value: number; options: number[]; onChange: (h: number) => void }) =>
  <label className="row gap6"><span className="small muted">{label}</span><select className="btn sm" style={{ paddingRight: 28 }} value={value} onChange={e => onChange(Number(e.target.value))}>{options.map(h => <option key={h} value={h}>{h < 0 ? t('None') : hh(h)}</option>)}</select></label>

export default function ClinicSettings() {
  const { cfg, setCfg, visits, setOpenVisit } = useClinic()
  const [tab, setTabState] = useState<Tab>(lastTab), [, redraw] = useState(0), setTab = (x: Tab) => { lastTab = x; setTabState(x) }
  const bad = misfits(cfg, visits)
  const setDoctor = (id: string, patch: Partial<Doctor>) => setCfg(c => ({ ...c, doctors: c.doctors.map(d => {
    if (d.id !== id) return d
    const x = { ...d, ...patch }
    return x.breakAt !== null && (x.breakAt < x.from || x.breakAt >= x.to) ? { ...x, breakAt: null } : x
  }) }))
  const setService = (id: string, patch: Partial<Service>) => setCfg(c => ({ ...c, services: c.services.map(s => s.id === id ? { ...s, ...patch } : s) }))
  return (
    <div className="col" style={{ height: '100%' }}>
      <div className="tabs" role="tablist">{([['doctors', 'Doctors and hours'], ['team', 'Team'], ['services', 'Services'], ['reminders', 'Reminders'], ['look', 'Language and theme']] as const).map(([id, l]) => <button key={id} role="tab" aria-selected={tab === id} className={'tab' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{t(l)}</button>)}</div>
      <div className="grow pad" style={{ overflow: 'auto' }}><div className="grid" style={{ maxWidth: 760 }}>
        {bad.length > 0 && <div className="hint t-amber" role="status"><AlarmClock size={15} /><span className="grow">{t(bad.length === 1 ? '{0} upcoming visit no longer fits the schedule. Nothing was cancelled: move them or change the hours back.' : '{0} upcoming visits no longer fit the schedule. Nothing was cancelled: move them or change the hours back.', bad.length)}</span><button className="btn sm" onClick={() => setOpenVisit(bad[0].id)}>{t('Open the first')}</button></div>}
        {tab === 'doctors' && <>
          <p className="muted">{t('Booking offers only the hours and services set here.')}</p>
          {cfg.doctors.map(d => <section key={d.id} className="card card-b col" style={{ gap: 12 }} aria-label={d.name}>
            <div className="row wrap"><Avatar name={d.name.replace('Dr. ', '')} hue={d.hue} size="lg" /><NameField label={t('Full name')} value={d.name} onSave={name => setDoctor(d.id, { name })} /><NameField label={t('Role')} value={t(d.role)} onSave={role => setDoctor(d.id, { role })} /></div>
            <div className="row wrap gap6">{WEEK.map(([n, l]) => <Chip key={n} on={d.days.includes(n)} onClick={() => setDoctor(d.id, { days: toggle(d.days, n) })}>{t(l)}</Chip>)}</div>
            <div className="row wrap gap16">
              <Hour label={t('From')} value={d.from} options={HOURS.filter(h => h < d.to)} onChange={from => setDoctor(d.id, { from })} />
              <Hour label={t('To')} value={d.to} options={HOURS.filter(h => h > d.from)} onChange={to => setDoctor(d.id, { to })} />
              <Hour label={t('Break, 1 hour')} value={d.breakAt ?? -1} options={[-1, ...HOURS.filter(h => h >= d.from && h < d.to)]} onChange={h => setDoctor(d.id, { breakAt: h < 0 ? null : h })} /></div>
            <div className="row wrap gap6"><span className="small muted">{t('Does:')}</span>{cfg.services.map(s => <Chip key={s.id} on={d.services.includes(s.id)} onClick={() => setDoctor(d.id, { services: toggle(d.services, s.id) })}>{t(s.name)}</Chip>)}</div>
            {(d.days.length === 0 || d.services.length === 0) && <p className="small muted">{t(d.days.length === 0 ? 'No working days, so nobody can be booked here.' : 'No services, so nobody can be booked here.')}</p>}
          </section>)}
          <div><button className="btn" onClick={() => setCfg(c => ({ ...c, doctors: [...c.doctors, { id: 'd' + Date.now(), name: t('New doctor'), role: 'Dentist', hue: (c.doctors.length * 97 + 40) % 360, services: [], days: [1, 2, 3, 4, 5], from: 9, to: 17, breakAt: 13 }] }))}><Plus size={15} />{t('Add a doctor')}</button></div></>}
        {tab === 'team' && <div style={{ maxWidth: 560 }}><h2>{t('Team')}</h2>
          {clinicTeam(cfg).map(m => { const d = cfg.doctors.find(x => x.id === m.id); return <Person key={m.id} m={m} now={C_NOW} mail="brightside" hours={d && doctorHours(d)} editHours={d && (() => setTab('doctors'))} changed={() => redraw(n => n + 1)} /> })}
          <p className="small muted" style={{ marginTop: 8 }}>{t('Demo: who is at work is counted from these hours, and the clock here stands at {0}, {1}.', dayName(C_NOW, 'long'), clock(C_NOW))} {t('Only the hours of doctors change the free times for booking.')}</p>
          <Access rights={C_RIGHTS} roles={C_ROLE_RIGHTS} note="Today and the calendar are open to everyone, and so is marking who came. The owner sees everything and is the only one who works in both the shop and the clinic." /></div>}
        {tab === 'services' && <>
          <p className="muted">{t('A new length applies to new visits. Booked visits keep theirs.')}</p>
          <section className="queue">{cfg.services.map(s => { const who = cfg.doctors.filter(d => d.services.includes(s.id)); return <div key={s.id} className="q-row"><NameField label={t('Service name')} value={t(s.name)} onSave={name => setService(s.id, { name })} />
            <select className="btn" aria-label={t('Length of {0}', t(s.name))} value={s.mins} onChange={e => setService(s.id, { mins: Number(e.target.value) })}>{[30, 60, 90, 120, 150, 180].map(m => <option key={m} value={m}>{t('{0} min', m)}</option>)}</select>
            <span className="small muted" style={{ width: 210 }}>{who.length ? who.map(d => d.name).join(', ') : t('No doctor does it, so it is not offered')}</span></div> })}</section>
          <div><button className="btn" onClick={() => setCfg(c => ({ ...c, services: [...c.services, { id: 's' + Date.now(), name: 'New service', mins: 30 }] }))}><Plus size={15} />{t('Add a service')}</button></div></>}
        {tab === 'look' && <Look />}
        {tab === 'reminders' && <>
          <p className="muted">{t('When to remind patients who agreed to messages. Hours before the visit.')}</p>
          <div className="row wrap gap6">{REMIND.map(h => <Chip key={h} on={cfg.remindBefore.includes(h)} onClick={() => setCfg(c => ({ ...c, remindBefore: toggle(c.remindBefore, h).sort((a, b) => b - a) }))}>{t('{0} h', h)}</Chip>)}</div>
          {cfg.remindBefore.length === 0 && <p className="small muted">{t('No automatic reminders. You can still send one by hand from a visit.')}</p>}</>}
      </div></div>
    </div>
  )
}
