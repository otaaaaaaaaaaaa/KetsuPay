-- KetsuPay event participation and operator treasury foundation.
-- These tables are service-role only until authenticated admin RPCs and policies
-- are added. No client can directly charge points or issue rewards.

create schema if not exists private;

create table if not exists private.operator_admins (
  user_id uuid primary key references auth.users(id) on delete restrict,
  created_at timestamptz not null default now()
);
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to service_role;
revoke all on private.operator_admins from public, anon, authenticated;
grant select, insert, delete on private.operator_admins to service_role;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 80),
  description text check (description is null or char_length(description) <= 1000),
  participation_fee bigint not null default 0 check (participation_fee >= 0),
  capacity integer check (capacity is null or capacity > 0),
  starts_at timestamptz,
  ends_at timestamptz,
  status text not null default 'draft'
    check (status in ('draft','open','closed','completed','cancelled')),
  created_by uuid references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at is null or starts_at is null or ends_at > starts_at)
);
alter table public.events enable row level security;
revoke all on public.events from anon, authenticated;
grant select on public.events to authenticated;
grant all on public.events to service_role;

create table if not exists public.event_registrations (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  fee_paid bigint not null check (fee_paid >= 0),
  status text not null default 'registered'
    check (status in ('registered','cancelled','attended')),
  registered_at timestamptz not null default now(),
  unique (event_id, user_id)
);
create index if not exists event_registrations_user_idx
  on public.event_registrations(user_id, registered_at desc);
create index if not exists event_registrations_event_idx
  on public.event_registrations(event_id, status);
alter table public.event_registrations enable row level security;
revoke all on public.event_registrations from anon, authenticated;
grant select on public.event_registrations to authenticated;
grant all on public.event_registrations to service_role;

create table if not exists private.treasury (
  singleton boolean primary key default true check (singleton),
  balance bigint not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
insert into private.treasury(singleton, balance)
values (true, 0)
on conflict (singleton) do nothing;
revoke all on private.treasury from public, anon, authenticated;
grant select, insert, update on private.treasury to service_role;

create table if not exists private.treasury_entries (
  id uuid primary key default gen_random_uuid(),
  entry_type text not null check (entry_type in ('event_fee','admin_adjustment','operator_reward')),
  direction text not null check (direction in ('credit','debit')),
  amount bigint not null check (amount > 0),
  balance_after bigint not null check (balance_after >= 0),
  user_id uuid references auth.users(id) on delete restrict,
  event_id uuid references public.events(id) on delete restrict,
  memo text check (memo is null or char_length(memo) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists treasury_entries_created_idx
  on private.treasury_entries(created_at desc);
revoke all on private.treasury_entries from public, anon, authenticated;
grant select, insert on private.treasury_entries to service_role;

create or replace function private.reject_treasury_entry_mutation()
returns trigger
language plpgsql
set search_path = pg_catalog
as $$
begin
  raise exception 'treasury_entries is append-only';
end;
$$;
revoke all on function private.reject_treasury_entry_mutation() from public, anon, authenticated;
drop trigger if exists treasury_entries_no_update on private.treasury_entries;
create trigger treasury_entries_no_update
before update or delete on private.treasury_entries
for each row execute function private.reject_treasury_entry_mutation();

alter table public.ledger_entries
  drop constraint if exists ledger_entries_entry_type_check;
alter table public.ledger_entries
  add constraint ledger_entries_entry_type_check
  check (entry_type = any (array[
    'admin_grant','activity_reward','transfer','virtual_tap','reversal',
    'event_fee','event_reward'
  ]::text[]));

-- Authenticated users can view open events and their own registrations only.
drop policy if exists events_read_open on public.events;
create policy events_read_open on public.events
for select to authenticated
using (status = 'open');

drop policy if exists event_registrations_read_own on public.event_registrations;
create policy event_registrations_read_own on public.event_registrations
for select to authenticated
using ((select auth.uid()) = user_id);
