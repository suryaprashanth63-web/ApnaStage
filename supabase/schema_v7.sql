-- =============================================================================
-- ApnaStage - V7 Upgrade:
-- 1. Real-time Active Status (`last_active_at` on profiles & artists)
-- 2. Rich Instagram-style Direct Messages (text, photo, audio voice/track, drop share)
-- Paste into Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

-- 1. Add last_active_at to profiles & artists
alter table public.profiles
  add column if not exists last_active_at timestamptz not null default now();

alter table public.artists
  add column if not exists last_active_at timestamptz not null default now();

-- 2. Add rich media columns to direct_messages
alter table public.direct_messages
  add column if not exists message_type text not null default 'text';

alter table public.direct_messages
  drop constraint if exists direct_messages_message_type_check;
alter table public.direct_messages
  add constraint direct_messages_message_type_check
  check (message_type in ('text', 'image', 'audio', 'drop_share'));

alter table public.direct_messages
  add column if not exists media_url text;

alter table public.direct_messages
  add column if not exists media_title text;

alter table public.direct_messages
  add column if not exists drop_id uuid references public.raw_drops(id) on delete set null;

notify pgrst, 'reload schema';
