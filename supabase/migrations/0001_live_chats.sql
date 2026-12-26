-- Mirta, first live slice: the team, connections, and chats that arrive from Telegram.
-- Everything is closed by default: only signed-in team members read, only server functions write messages.

create table public.members (
  user_id uuid primary key references auth.users on delete cascade,
  role text not null default 'manager' check (role in ('owner', 'manager')),
  created_at timestamptz not null default now()
);

-- The first person who signs up owns the workspace; everybody after that has to be added by the owner.
create function public.claim_first_member() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.members) then insert into public.members (user_id, role) values (new.id, 'owner'); end if;
  return new;
end $$;
create trigger claim_first_member after insert on auth.users for each row execute function public.claim_first_member();

create function public.is_member() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.members where user_id = (select auth.uid()))
$$;
revoke execute on function public.claim_first_member() from public, anon, authenticated;
revoke execute on function public.is_member() from public, anon;

-- What is connected (no secrets here) and, separately, the secrets: no policy on them, so only server functions read them.
create table public.connections (
  kind text primary key, title text not null, username text, connected_at timestamptz not null default now()
);
create table public.connection_secrets (
  kind text primary key references public.connections on delete cascade, token text not null, webhook_secret text not null
);

create table public.customers (
  id uuid primary key default gen_random_uuid(), name text not null, channel text not null, external_id text not null,
  username text, created_at timestamptz not null default now(), unique (channel, external_id)
);
create table public.chats (
  id uuid primary key default gen_random_uuid(), customer_id uuid not null references public.customers on delete cascade,
  channel text not null, external_chat_id text not null, unread int not null default 0,
  stage text not null default 'new', manager_id text, last_at timestamptz not null default now(), created_at timestamptz not null default now(),
  unique (channel, external_chat_id)
);
create table public.messages (
  id uuid primary key default gen_random_uuid(), chat_id uuid not null references public.chats on delete cascade,
  from_them boolean not null, text text not null, at timestamptz not null default now(),
  external_id text, sent_by uuid references auth.users on delete set null, unique (chat_id, external_id)
);
create index messages_chat_at on public.messages (chat_id, at);
create index chats_customer on public.chats (customer_id);
create index messages_sent_by on public.messages (sent_by);

alter table public.members enable row level security;
alter table public.connections enable row level security;
alter table public.connection_secrets enable row level security;
alter table public.customers enable row level security;
alter table public.chats enable row level security;
alter table public.messages enable row level security;

revoke all on public.connection_secrets from anon, authenticated;
revoke all on public.members, public.connections, public.customers, public.chats, public.messages from anon;

create policy "members read the team" on public.members for select to authenticated using ((select public.is_member()));
create policy "members read connections" on public.connections for select to authenticated using ((select public.is_member()));
create policy "members read customers" on public.customers for select to authenticated using ((select public.is_member()));
create policy "members read chats" on public.chats for select to authenticated using ((select public.is_member()));
-- a member may mark a chat read, move its stage or take it; messages are written only by the server functions
create policy "members update chats" on public.chats for update to authenticated using ((select public.is_member())) with check ((select public.is_member()));
create policy "members read messages" on public.messages for select to authenticated using ((select public.is_member()));

alter publication supabase_realtime add table public.messages, public.chats;
