// Telegram calls this for every message sent to the shop's bot. No sign-in: the request is trusted only
// when it carries the secret that was handed to Telegram when the bot was linked.
import { createClient } from 'npm:@supabase/supabase-js@2'

const adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
const admin = createClient(Deno.env.get('SUPABASE_URL')!, adminKey)
const same = (a: string, b: string) => { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0 }

Deno.serve(async req => {
  if (req.method !== 'POST') return new Response('method', { status: 405 })
  const { data: conn } = await admin.from('connection_secrets').select('webhook_secret').eq('kind', 'telegram').maybeSingle()
  if (!conn || !same(req.headers.get('X-Telegram-Bot-Api-Secret-Token') ?? '', conn.webhook_secret)) return new Response('forbidden', { status: 403 })

  const m = (await req.json().catch(() => null))?.message
  if (!m?.chat || m.chat.type !== 'private' || !m.from || m.from.is_bot) return new Response('ok')   // groups and bots are not buyers
  const text = String(m.text ?? m.caption ?? '[attachment]').slice(0, 4000)
  const name = [m.from.first_name, m.from.last_name].filter(Boolean).join(' ').slice(0, 120) || 'Telegram'
  const { data: cust, error: e1 } = await admin.from('customers').upsert({ channel: 'telegram', external_id: String(m.from.id), name, username: m.from.username ?? null }, { onConflict: 'channel,external_id' }).select('id').single()
  if (e1) return new Response('db', { status: 500 })   // Telegram retries on an error, nothing is lost
  const { data: chat, error: e2 } = await admin.from('chats').upsert({ channel: 'telegram', external_chat_id: String(m.chat.id), customer_id: cust.id }, { onConflict: 'channel,external_chat_id' }).select('id, unread').single()
  if (e2) return new Response('db', { status: 500 })
  const at = new Date(m.date * 1000).toISOString()
  // a repeated delivery of the same message is ignored by the unique key, and then the unread count stays as it is
  const { data: added, error: e3 } = await admin.from('messages').upsert({ chat_id: chat.id, from_them: true, text, at, external_id: String(m.message_id) }, { onConflict: 'chat_id,external_id', ignoreDuplicates: true }).select('id')
  if (e3) return new Response('db', { status: 500 })
  if (added?.length) await admin.from('chats').update({ unread: chat.unread + 1, last_at: at }).eq('id', chat.id)
  return new Response('ok')
})
