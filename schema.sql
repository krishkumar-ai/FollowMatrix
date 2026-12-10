-- Run this in your Supabase project's SQL Editor (safe & idempotent to re-run)

create table if not exists sync_tokens (
  token text primary key,
  user_id uuid not null,
  created_at timestamptz default now(),
  last_used_at timestamptz
);

alter table sync_tokens add column if not exists token_hash text;
alter table sync_tokens add column if not exists revoked boolean not null default false;
alter table sync_tokens add column if not exists expires_at timestamptz;
create index if not exists idx_sync_tokens_hash on sync_tokens(token_hash);

create table if not exists snapshots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  synced_at timestamptz not null,
  followers_count int not null,
  following_count int not null,
  not_following_back jsonb not null,
  raw_followers jsonb not null,
  raw_following jsonb not null,
  created_at timestamptz default now()
);

alter table snapshots add column if not exists account_username text;
alter table snapshots add column if not exists mutuals_count int not null default 0;
alter table snapshots add column if not exists you_dont_follow_back_count int not null default 0;
alter table snapshots add column if not exists source text not null default 'web';

create index if not exists idx_snapshots_user_id on snapshots(user_id, synced_at desc);

-- Per-user/account cumulative usage & plan state
create table if not exists app_users (
  id uuid primary key,
  ig_username text,
  ig_user_id text,
  plan text not null default 'free',
  pro_key_used text,
  total_scans int not null default 0,
  monthly_scans int not null default 0,
  usage_month text,
  pdf_downloads int not null default 0,
  last_followers_count int not null default 0,
  last_following_count int not null default 0,
  source text not null default 'web',
  first_seen_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists idx_app_users_last_seen on app_users(last_seen_at desc);
create index if not exists idx_app_users_ig_username on app_users(ig_username);

-- Complete audit trail: kisne, kab, kya, aur kitna use kiya
create table if not exists activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  ig_username text,
  event_type text not null,
  source text not null default 'web',
  details jsonb not null default '{}'::jsonb,
  ip_hash text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_created on activity_logs(created_at desc);
create index if not exists idx_activity_logs_event on activity_logs(event_type, created_at desc);
create index if not exists idx_activity_logs_user on activity_logs(user_id, created_at desc);

-- Server-side Pro license keys
create table if not exists pro_licenses (
  key_code text primary key,
  plan_tier text not null default '1m',
  max_uses int not null default 1,
  used_count int not null default 0,
  active boolean not null default true,
  expires_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

insert into pro_licenses (key_code, plan_tier, max_uses, active, notes)
values ('FM-PRO-2026', 'demo', 999999, true, 'Default built-in Pro demo key')
on conflict (key_code) do nothing;

-- Strict Row Level Security: block direct public/anon reads & writes.
-- Server routes use SUPABASE_SERVICE_ROLE_KEY which bypasses RLS safely.
alter table sync_tokens enable row level security;
alter table snapshots enable row level security;
alter table app_users enable row level security;
alter table activity_logs enable row level security;
alter table pro_licenses enable row level security;
