// The live part of Mirta: sign-in and real Telegram chats kept in Supabase. Everything else is still demo data.
// Without VITE_SUPABASE_URL and VITE_SUPABASE_KEY in .env.local this file does nothing and the app is the plain demo.
import { useEffect, useState } from 'react'
import { createClient, type Session } from '@supabase/supabase-js'
import { CUSTOMERS, NOW, type Chat } from './data'

const env = (import.meta as unknown as { env: Record<string, string | undefined> }).env
export const sb = env.VITE_SUPABASE_URL && env.VITE_SUPABASE_KEY ? createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_KEY) : null
export const LIVE = 'live:'
export const isLive = (id: string) => id.startsWith(LIVE)
export type { Session }

/** Who is signed in; null when nobody is, or when the live part is switched off. */
export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  useEffect(() => {
    if (!sb) return
    void sb.auth.getSession().then(r => setSession(r.data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  return session
}

interface Row { id: string; unread: number; stage: string; manager_id: string | null; last_at: string
  customers: { id: string; name: string; username: string | null } | null
  messages: { id: string; from_them: boolean; text: string; at: string }[] }

/** Chats from the database in the shape the screens already use. Their buyers are added to CUSTOMERS, like new products are. */
export async function loadLiveChats(): Promise<Chat[]> {
  if (!sb) return []
  const { data, error } = await sb.from('chats').select('id, unread, stage, manager_id, last_at, customers(id, name, username), messages(id, from_them, text, at)').eq('channel', 'telegram').order('last_at', { ascending: false }).limit(200)
  if (error || !data) return []
  const shift = Date.now() - NOW   // shortcut: the demo lives on a fixed clock, so real times are moved onto it; drop this when NOW becomes the real time
  return (data as unknown as Row[]).filter(r => r.customers && r.messages.length).map(r => {
    const cid = LIVE + r.customers!.id
    if (!CUSTOMERS.some(c => c.id === cid)) CUSTOMERS.push({ id: cid, name: r.customers!.name, email: '', phone: r.customers!.username ? '@' + r.customers!.username : '', city: 'Telegram', country: '', channel: 'telegram', orders: 0, spent: 0, lastOrder: 0, tags: [], hue: [...r.customers!.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) % 360, 7) })
    return { id: LIVE + r.id, customerId: cid, channel: 'telegram', unread: r.unread, lang: 'uk', stage: r.stage, managerId: r.manager_id ?? undefined, live: true,
      messages: [...r.messages].sort((a, b) => a.at.localeCompare(b.at)).map(m => ({ id: m.id, from: m.from_them ? 'them' as const : 'us' as const, text: m.text, at: new Date(m.at).getTime() - shift })) }
  })
}
/** Calls back whenever a message or a chat changes. shortcut: the whole list is loaded again, fine for a few hundred chats, switch to applying the change when it gets slow. */
export function watchLive(onChange: () => void) {
  if (!sb) return () => {}
  const ch = sb.channel('live-chats').on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, onChange).on('postgres_changes', { event: '*', schema: 'public', table: 'chats' }, onChange).subscribe()
  return () => { sb.removeChannel(ch) }
}
const call = async (fn: string, body: Record<string, unknown>): Promise<{ ok?: boolean; error?: string; username?: string }> => {
  if (!sb) return { error: 'off' }
  const { data, error } = await sb.functions.invoke(fn, { body })
  if (!error) return data
  const res = (error as { context?: Response }).context   // the function answered with an error code and a reason
  return (res && await res.json().catch(() => null)) || { error: 'network' }
}
export const sendLive = (chatId: string, text: string) => call('telegram-send', { chat_id: chatId.slice(LIVE.length), text })
export const connectTelegram = (token: string) => call('telegram-connect', { token })
export const disconnectTelegram = () => call('telegram-connect', { disconnect: true })
export const patchLiveChat = (chatId: string, patch: { unread?: number; stage?: string; manager_id?: string | null }) => { if (sb) void sb.from('chats').update(patch).eq('id', chatId.slice(LIVE.length)).then(() => {}) }
export async function telegramBot(): Promise<string | null> {
  if (!sb) return null
  const { data } = await sb.from('connections').select('username').eq('kind', 'telegram').maybeSingle()
  return data ? '@' + data.username : null
}
