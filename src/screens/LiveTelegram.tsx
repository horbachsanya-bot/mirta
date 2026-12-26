import { useState, type ReactNode } from 'react'
import { Modal } from '../ui'
import { t } from '../i18n'
import { sb, connectTelegram, disconnectTelegram, useSession } from '../live'

const WHY: Record<string, string> = { bad_token: 'Telegram does not know this token. Copy it again from @BotFather.', not_member: 'This account is not in the team. Ask the owner to add you.', sign_in: 'Sign in again.', webhook: 'Telegram refused the address for messages. Try again in a minute.' }

/** The real Telegram connection: sign in, then hand the bot token to the server. Shown instead of the demo dialog when Supabase is set up. */
export default function LiveTelegram({ icon, bot, onDone, onClose }: { icon: ReactNode; bot: string | null; onDone: (bot: string | null) => void; onClose: () => void }) {
  const session = useSession()
  const [email, setEmail] = useState(''), [pass, setPass] = useState(''), [token, setToken] = useState('')
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), [note, setNote] = useState('')
  const run = async (f: () => Promise<string | void>) => { setBusy(true); setErr(''); setNote(''); try { const e = await f(); if (e) setErr(e) } finally { setBusy(false) } }
  const sign = (up: boolean) => run(async () => {
    const r = up ? await sb!.auth.signUp({ email, password: pass }) : await sb!.auth.signInWithPassword({ email, password: pass })
    if (r.error) return t(up ? 'Could not create the account: {0}' : 'Could not sign in: {0}', r.error.message)
    if (up && !r.data.session) setNote(t('We sent a letter to {0}. Open the link in it, then sign in here.', email))
  })
  const link = () => run(async () => { const r = await connectTelegram(token.trim()); if (r.error) return t(WHY[r.error] ?? 'Could not connect. Check the internet and try again.'); setToken(''); onDone('@' + r.username) })
  const unlink = () => run(async () => { const r = await disconnectTelegram(); if (r.error) return t(WHY[r.error] ?? 'Could not connect. Check the internet and try again.'); onDone(null) })
  const field = (label: string, value: string, set: (v: string) => void, type: string, auto?: string) =>
    <label className="col" style={{ gap: 4 }}><span className="small muted">{t(label)}</span><input className="field" type={type} autoComplete={auto} value={value} onChange={e => set(e.target.value)} /></label>
  return (
    <Modal onClose={onClose} title={bot ? t('{0} is connected', 'Telegram') : t('Connect {0}', 'Telegram')}>
      <form className="sec col" style={{ gap: 14 }} data-testid="live-telegram" onSubmit={e => { e.preventDefault(); if (!session) void sign(false); else if (!bot) void link() }}>
        <div className="row">{icon}<div className="grow"><div className="small muted">{t('What you get')}</div><div>{t('Real messages to your bot arrive in Chats, and your reply goes back to the buyer in Telegram.')}</div></div></div>
        {!session ? <>
          <p className="small muted">{t('Sign in first: real chats are shown only to your team. The first account created here becomes the owner.')}</p>
          {field('Email', email, setEmail, 'email', 'username')}
          {field('Password', pass, setPass, 'password', 'current-password')}
        </> : bot ? <p>{t('Bot {0} is linked. Write to it in Telegram and the message appears in Chats.', bot)}</p> : <>
          <div><div className="small muted">{t('What you need')}</div><div>{t('A bot from @BotFather in Telegram: send it /newbot and copy the token it gives.')}</div></div>
          {field('Bot token', token, setToken, 'password', 'off')}
          <p className="small muted">{t('The token goes to the Mirta server and stays there: it is not kept in this browser.')}</p>
        </>}
        {err && <p className="small late" role="alert">{err}</p>}
        {note && <p className="small ok-text" role="status">{note}</p>}
        <div className="row" style={{ justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {session && <button type="button" className="btn ghost" onClick={() => void sb!.auth.signOut()}>{t('Sign out')}</button>}
          <button type="button" className="btn" onClick={onClose}>{t('Close')}</button>
          {!session ? <><button type="button" className="btn" disabled={busy || !email || pass.length < 8} onClick={() => void sign(true)}>{t('Create account')}</button><button className="btn primary" disabled={busy || !email || !pass}>{t('Sign in')}</button></>
            : bot ? <button type="button" className="btn" disabled={busy} onClick={() => void unlink()}>{t('Disconnect')}</button>
            : <button className="btn primary" disabled={busy || !token.trim()}>{t('Connect')}</button>}
        </div>
      </form>
    </Modal>
  )
}
