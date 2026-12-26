// Links or unlinks the shop's Telegram bot. Called from Settings by a signed-in team member.
// The bot token never leaves the server after this call: it is stored in connection_secrets, which no client can read.
import { createClient } from 'npm:@supabase/supabase-js@2'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' }
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })
const url = Deno.env.get('SUPABASE_URL')!
const adminKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default
const admin = createClient(url, adminKey)
const tg = (token: string, method: string, body?: unknown) => fetch(`https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) }).then(r => r.json())

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method' }, 405)
  const { data: { user } } = await admin.auth.getUser((req.headers.get('Authorization') ?? '').replace(/^Bearer /, ''))
  if (!user) return json({ error: 'sign_in' }, 401)
  const { data: member } = await admin.from('members').select('role').eq('user_id', user.id).maybeSingle()
  if (!member) return json({ error: 'not_member' }, 403)

  const body = await req.json().catch(() => ({}))
  if (body.disconnect) {
    const { data: old } = await admin.from('connection_secrets').select('token').eq('kind', 'telegram').maybeSingle()
    if (old) await tg(old.token, 'deleteWebhook')
    await admin.from('connections').delete().eq('kind', 'telegram')   // the secret row goes with it
    return json({ ok: true })
  }
  const token = String(body.token ?? '').trim()
  if (!/^\d+:[\w-]{30,}$/.test(token)) return json({ error: 'bad_token' }, 400)
  const me = await tg(token, 'getMe')
  if (!me.ok) return json({ error: 'bad_token' }, 400)
  const secret = crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')
  const hook = await tg(token, 'setWebhook', { url: `${url}/functions/v1/telegram-webhook`, secret_token: secret, allowed_updates: ['message'] })
  if (!hook.ok) return json({ error: 'webhook', detail: hook.description }, 502)
  const c = await admin.from('connections').upsert({ kind: 'telegram', title: me.result.first_name, username: me.result.username, connected_at: new Date().toISOString() })
  const s = await admin.from('connection_secrets').upsert({ kind: 'telegram', token, webhook_secret: secret })
  if (c.error || s.error) return json({ error: 'save' }, 500)
  return json({ ok: true, username: me.result.username, title: me.result.first_name })
})
