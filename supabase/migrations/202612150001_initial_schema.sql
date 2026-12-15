-- KetsuPay initial schema
-- Applied to Supabase project lzkpjomxoueesqaxmiho.
-- Point balances are non-cash, non-purchasable, and non-redeemable.

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'ユーザー' check (char_length(display_name) between 1 and 40),
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  from_user_id uuid references auth.users(id) on delete restrict,
  to_user_id uuid references auth.users(id) on delete restrict,
  amount bigint not null check (amount > 0),
  entry_type text not null check (entry_type in ('admin_grant','activity_reward','transfer','virtual_tap','reversal')),
  reference_id uuid,
  idempotency_key text unique,
  memo text check (memo is null or char_length(memo) <= 120),
  created_at timestamptz not null default now(),
  check (from_user_id is null or to_user_id is null or from_user_id <> to_user_id),
  check (from_user_id is not null or to_user_id is not null)
);

create index ledger_entries_from_created_idx on public.ledger_entries(from_user_id, created_at desc);
create index ledger_entries_to_created_idx on public.ledger_entries(to_user_id, created_at desc);

create table public.qr_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  token_hash text not null unique,
  purpose text not null check (purpose in ('payment','transfer','virtual_tap')),
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now(),
  check (expires_at > created_at)
);

create index qr_sessions_user_expiry_idx on public.qr_sessions(user_id, expires_at desc);

create table public.transfer_intents (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references auth.users(id) on delete restrict,
  recipient_id uuid not null references auth.users(id) on delete restrict,
  amount bigint not null check (amount > 0),
  intent_type text not null default 'transfer' check (intent_type in ('transfer','virtual_tap')),
  sender_confirmed_at timestamptz,
  recipient_confirmed_at timestamptz,
  status text not null default 'pending' check (status in ('pending','completed','cancelled','expired')),
  expires_at timestamptz not null,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  check (sender_id <> recipient_id),
  check (intent_type <> 'virtual_tap' or amount = 1),
  check (completed_at is null or status = 'completed')
);

create index transfer_intents_sender_idx on public.transfer_intents(sender_id, created_at desc);
create index transfer_intents_recipient_idx on public.transfer_intents(recipient_id, created_at desc);

create table public.virtual_tap_cooldowns (
  actor_id uuid not null references auth.users(id) on delete cascade,
  target_id uuid not null references auth.users(id) on delete cascade,
  last_success_at timestamptz not null,
  primary key (actor_id, target_id),
  check (actor_id <> target_id)
);

create or replace function public.reject_ledger_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'ledger_entries is append-only';
end;
$$;

revoke all on function public.reject_ledger_mutation() from public, anon, authenticated;

create trigger ledger_entries_no_update
before update or delete on public.ledger_entries
for each row execute function public.reject_ledger_mutation();

alter table public.profiles enable row level security;
alter table public.wallets enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.qr_sessions enable row level security;
alter table public.transfer_intents enable row level security;
alter table public.virtual_tap_cooldowns enable row level security;

create policy "profiles_select_own" on public.profiles
for select to authenticated using ((select auth.uid()) = user_id);

create policy "wallets_select_own" on public.wallets
for select to authenticated using ((select auth.uid()) = user_id);

create policy "ledger_select_involved" on public.ledger_entries
for select to authenticated
using ((select auth.uid()) = from_user_id or (select auth.uid()) = to_user_id);

create policy "transfer_intents_select_involved" on public.transfer_intents
for select to authenticated
using ((select auth.uid()) = sender_id or (select auth.uid()) = recipient_id);

revoke all on public.profiles, public.wallets, public.ledger_entries,
  public.qr_sessions, public.transfer_intents, public.virtual_tap_cooldowns
from anon, authenticated;

grant select on public.profiles, public.wallets, public.ledger_entries, public.transfer_intents
to authenticated;

grant all on public.profiles, public.wallets, public.ledger_entries,
  public.qr_sessions, public.transfer_intents, public.virtual_tap_cooldowns
to service_role;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create or replace function private.handle_new_ketsupay_user()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog
as $$
begin
  insert into public.profiles (user_id, display_name, avatar_url)
  values (
    new.id,
    coalesce(nullif(left(new.raw_user_meta_data ->> 'name', 40), ''), 'ユーザー'),
    nullif(new.raw_user_meta_data ->> 'picture', '')
  )
  on conflict (user_id) do nothing;

  insert into public.wallets (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_ketsupay_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_ketsupay on auth.users;
create trigger on_auth_user_created_ketsupay
after insert on auth.users
for each row execute function private.handle_new_ketsupay_user();
