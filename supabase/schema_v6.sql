-- =============================================================================
-- ApnaStage - V6 Upgrade:
-- 1. Remove seeded default/demo person profiles & off-concept (Dance/Acoustic) rows
-- 2. Instagram-style Follows (artist_follows)
-- 3. Artist Collab Requests (collab_requests)
-- 4. Direct Messaging Inbox (direct_messages)
-- 5. Expanded Notifications RLS & deep-link support (link_route)
-- Paste into Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

-- 1. Remove default/demo profiles & off-concept (Dance / Acoustic) seeded data
delete from public.co_signs where mentor_user_id is null;
delete from public.raw_drops where user_id is null or drop_type = 'dance';
delete from public.crews where leader_id is null;
delete from public.jams where host_id is null or jam_type in ('Acoustic Jam', 'Dance Circle');
delete from public.artists where is_demo = true or user_id is null or category = 'Dancer';

-- Clean Acoustic wording from seeded venue descriptions if present
update public.venues
  set gear_highlights = replace(gear_highlights, 'Acoustic PA', 'Live Mic PA')
  where gear_highlights ilike '%Acoustic PA%';

-- Update check constraints so off-concept types cannot be inserted
alter table public.jams drop constraint if exists jams_jam_type_check;
alter table public.jams
  add constraint jams_jam_type_check
  check (jam_type in ('Beatbox', 'Cypher', 'Beat Session', 'Band Practice'));

alter table public.raw_drops drop constraint if exists raw_drops_drop_type_check;
alter table public.raw_drops
  add constraint raw_drops_drop_type_check
  check (drop_type in ('freestyle', 'beatbox', 'vocal', 'beat', 'poetry'));

-- 2. ARTIST FOLLOWS (Instagram-style Follow / Followers / Following)
create table if not exists public.artist_follows (
  follower_id uuid not null references public.profiles(id) on delete cascade,
  following_user_id uuid not null references public.profiles(id) on delete cascade,
  following_artist_id uuid not null references public.artists(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_user_id),
  constraint artist_follows_no_self check (follower_id <> following_user_id)
);

create index if not exists artist_follows_following_idx
  on public.artist_follows(following_user_id);

alter table public.artist_follows enable row level security;

drop policy if exists "Follows are viewable by everyone" on public.artist_follows;
create policy "Follows are viewable by everyone"
  on public.artist_follows for select
  using (true);

drop policy if exists "Users can follow others" on public.artist_follows;
create policy "Users can follow others"
  on public.artist_follows for insert
  with check (auth.uid() = follower_id and follower_id <> following_user_id);

drop policy if exists "Users can unfollow" on public.artist_follows;
create policy "Users can unfollow"
  on public.artist_follows for delete
  using (auth.uid() = follower_id);

-- 3. COLLAB REQUESTS (Artist-to-Artist Collaboration Workflow)
create table if not exists public.collab_requests (
  id uuid primary key default gen_random_uuid(),
  sender_user_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null,
  sender_artist_id uuid references public.artists(id) on delete set null,
  recipient_user_id uuid not null references public.profiles(id) on delete cascade,
  recipient_artist_id uuid not null references public.artists(id) on delete cascade,
  recipient_name text not null,
  collab_type text not null check (
    collab_type in (
      'Feature / Verse',
      'Beat / Stem Swap',
      'Cypher / Live Reel',
      'Studio Session',
      'Duo Battle / Set'
    )
  ),
  project_title text not null,
  sender_contribution text not null,
  split_terms text not null default '50/50 Credit Split',
  reference_url text,
  pitch_notes text not null default '',
  status text not null default 'pending' check (
    status in ('pending', 'accepted', 'declined', 'completed')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint collab_requests_no_self check (sender_user_id <> recipient_user_id)
);

drop trigger if exists trg_collab_requests_updated_at on public.collab_requests;
create trigger trg_collab_requests_updated_at
  before update on public.collab_requests
  for each row execute function public.set_updated_at();

create index if not exists collab_requests_sender_idx
  on public.collab_requests(sender_user_id);
create index if not exists collab_requests_recipient_idx
  on public.collab_requests(recipient_user_id);

alter table public.collab_requests enable row level security;

drop policy if exists "Users see own collab requests" on public.collab_requests;
create policy "Users see own collab requests"
  on public.collab_requests for select
  using (auth.uid() = sender_user_id or auth.uid() = recipient_user_id);

drop policy if exists "Users send collab requests" on public.collab_requests;
create policy "Users send collab requests"
  on public.collab_requests for insert
  with check (auth.uid() = sender_user_id and sender_user_id <> recipient_user_id);

drop policy if exists "Participants update collab requests" on public.collab_requests;
create policy "Participants update collab requests"
  on public.collab_requests for update
  using (auth.uid() = sender_user_id or auth.uid() = recipient_user_id)
  with check (auth.uid() = sender_user_id or auth.uid() = recipient_user_id);

-- 4. DIRECT MESSAGES (1-to-1 Artist / User Messaging)
create table if not exists public.direct_messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null,
  recipient_name text not null,
  body text not null,
  collab_id uuid references public.collab_requests(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now(),
  constraint direct_messages_no_self check (sender_id <> recipient_id)
);

create index if not exists direct_messages_pair_idx
  on public.direct_messages(sender_id, recipient_id, created_at desc);

alter table public.direct_messages enable row level security;

drop policy if exists "Users read own direct messages" on public.direct_messages;
create policy "Users read own direct messages"
  on public.direct_messages for select
  using (auth.uid() = sender_id or auth.uid() = recipient_id);

drop policy if exists "Users send direct messages" on public.direct_messages;
create policy "Users send direct messages"
  on public.direct_messages for insert
  with check (auth.uid() = sender_id and sender_id <> recipient_id);

drop policy if exists "Recipients mark direct messages read" on public.direct_messages;
create policy "Recipients mark direct messages read"
  on public.direct_messages for update
  using (auth.uid() = recipient_id)
  with check (auth.uid() = recipient_id);

-- 5. NOTIFICATIONS: Allow Follow / Collab / DM / Co-Sign / Jam notifications + link_route
alter table public.notifications add column if not exists link_route text;

drop policy if exists "Authenticated users can send booking notifications" on public.notifications;
drop policy if exists "Authenticated users create notifications" on public.notifications;
create policy "Authenticated users create notifications"
  on public.notifications for insert
  with check (auth.uid() is not null);

-- 6. REALTIME PUBLICATION FOR LIVE DM & COLLABS
do $$
begin
  alter publication supabase_realtime add table public.direct_messages;
exception
  when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.collab_requests;
exception
  when duplicate_object then null;
end $$;

notify pgrst, 'reload schema';
