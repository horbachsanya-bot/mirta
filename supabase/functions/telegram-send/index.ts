// Sends a team member's reply to the buyer through the shop's Telegram bot and keeps it in the thread.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
const admin = createClient(Deno.env.get('SUPABASE_URL')!, adminKey)

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const { data: { user } } = await admin.auth.getUser((req.headers.get('Authorization') ?? '').replace(/^Bearer /, ''))
  if (!user) return json({ error: 'sign_in' }, 401)
  const { data: member } = await admin.from('members').select('role').eq('user_id', user.id).maybeSingle()
  if (!member) return json({ error: 'not_member' }, 403)

  const body = await req.json().catch(() => ({}))
  const text = String(body.text ?? '').trim().slice(0, 4000)
  if (!text || typeof body.chat_id !== 'string') return json({ error: 'empty' }, 400)
  const { data: chat } = await admin.from('chats').select('id, external_chat_id').eq('id', body.chat_id).eq('channel', 'telegram').maybeSingle()
  const { data: conn } = await admin.from('connection_secrets').select('token').eq('kind', 'telegram').maybeSingle()
  if (!chat || !conn) return json({ error: 'not_connected' }, 404)
  const sent = await fetch(`https://api.telegram.org/bot${conn.token}/sendMessage`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ chat_id: chat.external_chat_id, text }) }).then(r => r.json())
  if (!sent.ok) return json({ error: 'telegram', detail: sent.description }, 502)   // for example, the buyer blocked the bot
  const at = new Date(sent.result.date * 1000).toISOString()
  await admin.from('messages').insert({ chat_id: chat.id, from_them: false, text, at, external_id: String(sent.result.message_id), sent_by: user.id })
  await admin.from('chats').update({ unread: 0, last_at: at }).eq('id', chat.id)
  return json({ ok: true })
})
