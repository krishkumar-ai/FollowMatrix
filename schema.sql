-- Run this in your Supabase project's SQL editor

create table if not exists sync_tokens (
  token text primary key,
  user_id uuid not null,
  created_at timestamptz default now(),
  last_used_at timestamptz
);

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

create index if not exists idx_snapshots_user_id on snapshots(user_id, synced_at desc);
