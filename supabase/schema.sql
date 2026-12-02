-- =============================================================================
-- StageConnect - Complete Supabase Database, Storage & RLS Setup
-- Paste this entire file into your Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

-- Extensions
create extension if not exists pgcrypto;

-- 1. PROFILES TABLE
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null,
  role text not null default 'organizer' check (role in ('artist', 'organizer')),
  city text not null default '',
  bio text not null default '',
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. ARTISTS TABLE
create table if not exists public.artists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  stage_name text not null,
  category text not null default 'Singer',
  genres text[] not null default '{}',
  city text not null default 'Bengaluru',
  tagline text not null default '',
  bio text not null default '',
  base_price integer not null default 10000,
  price_label text not null default 'per event',
  rating numeric(2,1) not null default 4.8,
  reviews_count integer not null default 0,
  cover_url text,
  avatar_url text,
  is_available boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists artists_user_id_unique
  on public.artists(user_id)
  where user_id is not null;

-- 3. ARTIST MEDIA TABLE (Photos, Audio & Video Links)
create table if not exists public.artist_media (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  media_type text not null check (media_type in ('photo', 'audio', 'video')),
  title text not null,
  media_url text not null,
  caption text not null default '',
  created_at timestamptz not null default now()
);

-- 4. BOOKINGS TABLE
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  organizer_id uuid not null references public.profiles(id) on delete cascade,
  artist_user_id uuid references public.profiles(id) on delete set null,
  event_title text not null,
  event_date text not null,
  venue text not null,
  initial_offer integer not null,
  current_offer integer not null,
  status text not null default 'pending' check (status in ('pending', 'negotiating', 'confirmed', 'declined', 'cancelled')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. BOOKING NEGOTIATION MESSAGES TABLE
create table if not exists public.booking_messages (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  sender_name text not null,
  sender_role text not null check (sender_role in ('artist', 'organizer')),
  message text not null,
  offer_amount integer,
  created_at timestamptz not null default now()
);

-- 6. NOTIFICATIONS TABLE
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  title text not null,
  body text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

-- =============================================================================
-- UPDATED_AT TRIGGER HELPER
-- =============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_artists_updated_at on public.artists;
create trigger trg_artists_updated_at
  before update on public.artists
  for each row execute function public.set_updated_at();

drop trigger if exists trg_bookings_updated_at on public.bookings;
create trigger trg_bookings_updated_at
  before update on public.bookings
  for each row execute function public.set_updated_at();

-- =============================================================================
-- AUTO-CREATE PROFILE (AND ARTIST ROW) ON AUTH SIGNUP
-- =============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  user_role text;
  user_name text;
  user_city text;
begin
  user_role := coalesce(new.raw_user_meta_data->>'role', 'organizer');
  if user_role not in ('artist', 'organizer') then
    user_role := 'organizer';
  end if;

  user_name := coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1));
  user_city := coalesce(nullif(trim(new.raw_user_meta_data->>'city'), ''), 'Bengaluru');

  insert into public.profiles (id, email, full_name, role, city)
  values (new.id, new.email, user_name, user_role, user_city)
  on conflict (id) do update
    set email = excluded.email,
        full_name = excluded.full_name,
        role = excluded.role,
        city = excluded.city;

  if user_role = 'artist' then
    insert into public.artists (user_id, stage_name, category, city, tagline, bio, base_price)
    values (
      new.id,
      user_name,
      coalesce(nullif(trim(new.raw_user_meta_data->>'category'), ''), 'Singer'),
      user_city,
      'Live Performer on StageConnect',
      'Available for concerts, private events, weddings, and festivals.',
      15000
    )
    on conflict (user_id) where user_id is not null do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =============================================================================
-- ROW LEVEL SECURITY (RLS)
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.artists enable row level security;
alter table public.artist_media enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_messages enable row level security;
alter table public.notifications enable row level security;

-- PROFILES POLICIES
drop policy if exists "Profiles are viewable by authenticated users" on public.profiles;
create policy "Profiles are viewable by authenticated users"
  on public.profiles for select
  using (auth.uid() is not null);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ARTISTS POLICIES
drop policy if exists "Artists are publicly viewable" on public.artists;
create policy "Artists are publicly viewable"
  on public.artists for select
  using (true);

drop policy if exists "Artists can create own profile" on public.artists;
create policy "Artists can create own profile"
  on public.artists for insert
  with check (auth.uid() = user_id);

drop policy if exists "Artists can update own profile" on public.artists;
create policy "Artists can update own profile"
  on public.artists for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Artists can delete own profile" on public.artists;
create policy "Artists can delete own profile"
  on public.artists for delete
  using (auth.uid() = user_id);

-- ARTIST MEDIA POLICIES
drop policy if exists "Artist media is publicly viewable" on public.artist_media;
create policy "Artist media is publicly viewable"
  on public.artist_media for select
  using (true);

drop policy if exists "Artists can insert own media" on public.artist_media;
create policy "Artists can insert own media"
  on public.artist_media for insert
  with check (
    exists (
      select 1 from public.artists a
      where a.id = artist_id and a.user_id = auth.uid()
    )
  );

drop policy if exists "Artists can delete own media" on public.artist_media;
create policy "Artists can delete own media"
  on public.artist_media for delete
  using (
    exists (
      select 1 from public.artists a
      where a.id = artist_id and a.user_id = auth.uid()
    )
  );

-- BOOKINGS POLICIES
drop policy if exists "Users see bookings they participate in" on public.bookings;
create policy "Users see bookings they participate in"
  on public.bookings for select
  using (auth.uid() = organizer_id or auth.uid() = artist_user_id);

drop policy if exists "Organizers can create bookings" on public.bookings;
create policy "Organizers can create bookings"
  on public.bookings for insert
  with check (auth.uid() = organizer_id);

drop policy if exists "Participants can update bookings" on public.bookings;
create policy "Participants can update bookings"
  on public.bookings for update
  using (auth.uid() = organizer_id or auth.uid() = artist_user_id)
  with check (auth.uid() = organizer_id or auth.uid() = artist_user_id);

-- BOOKING MESSAGES POLICIES
drop policy if exists "Participants can view booking messages" on public.booking_messages;
create policy "Participants can view booking messages"
  on public.booking_messages for select
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (b.organizer_id = auth.uid() or b.artist_user_id = auth.uid())
    )
  );

drop policy if exists "Participants can send booking messages" on public.booking_messages;
create policy "Participants can send booking messages"
  on public.booking_messages for insert
  with check (
    auth.uid() = sender_id
    and exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (b.organizer_id = auth.uid() or b.artist_user_id = auth.uid())
    )
  );

-- NOTIFICATIONS POLICIES
drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

drop policy if exists "Authenticated users can send booking notifications" on public.notifications;
create policy "Authenticated users can send booking notifications"
  on public.notifications for insert
  with check (
    auth.uid() is not null
    and (
      user_id = auth.uid()
      or exists (
        select 1 from public.bookings b
        where b.id = booking_id
          and (
            (b.organizer_id = auth.uid() and b.artist_user_id = user_id)
            or (b.artist_user_id = auth.uid() and b.organizer_id = user_id)
          )
      )
    )
  );

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- =============================================================================
-- SUPABASE STORAGE BUCKET & POLICIES
-- =============================================================================
insert into storage.buckets (id, name, public)
values ('stageconnect-media', 'stageconnect-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read access for stageconnect media" on storage.objects;
create policy "Public read access for stageconnect media"
  on storage.objects for select
  using (bucket_id = 'stageconnect-media');

drop policy if exists "Authenticated users can upload own media" on storage.objects;
create policy "Authenticated users can upload own media"
  on storage.objects for insert
  with check (
    bucket_id = 'stageconnect-media'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own media" on storage.objects;
create policy "Users can update own media"
  on storage.objects for update
  using (
    bucket_id = 'stageconnect-media'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own media" on storage.objects;
create policy "Users can delete own media"
  on storage.objects for delete
  using (
    bucket_id = 'stageconnect-media'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- =============================================================================
-- STARTER DEMO ARTISTS (So Discover looks alive immediately)
-- =============================================================================
do $$
declare
  a1 uuid := '11111111-1111-4111-8111-111111111101';
  a2 uuid := '11111111-1111-4111-8111-111111111102';
  a3 uuid := '11111111-1111-4111-8111-111111111103';
  a4 uuid := '11111111-1111-4111-8111-111111111104';
  a5 uuid := '11111111-1111-4111-8111-111111111105';
begin
  insert into public.artists (id, user_id, stage_name, category, genres, city, tagline, bio, base_price, price_label, rating, reviews_count, cover_url, avatar_url, is_available, is_demo)
  values
    (
      a1, null, 'DJ Kairo', 'DJ',
      array['Electronic', 'Bollywood', 'House'],
      'Bengaluru',
      'High-energy club, college fest & sangeet DJ sets',
      '6+ years headlining college fests, rooftop sundowners, and corporate after-parties with custom visual drops.',
      18000, 'per 3-hr set', 4.9, 42,
      'https://images.unsplash.com/photo-1571266028243-d220c6e2e8e2?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=400&q=80',
      true, true
    ),
    (
      a2, null, 'The Midnight Echoes', 'Live Band',
      array['Indie Rock', 'Pop', 'Retro Fusion'],
      'Mumbai',
      '4-piece live band for concerts, weddings & tech summits',
      'Full 4-piece ensemble (vocals, lead guitar, bass, drums) delivering originals and crowd-favorite mashups.',
      45000, 'per show', 4.8, 31,
      'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=400&q=80',
      true, true
    ),
    (
      a3, null, 'Aanya Rao', 'Singer',
      array['Acoustic', 'Sufi', 'Indie Pop'],
      'Hyderabad',
      'Soulful acoustic & Sufi vocalist for intimate evenings',
      'Trained classical & indie vocalist performing curated unplugged sets with optional live guitarist accompaniment.',
      22000, 'per 2-hr set', 4.9, 27,
      'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
      true, true
    ),
    (
      a4, null, 'Vortex Crew', 'Dancer',
      array['Hip-Hop', 'LED Act', 'Contemporary'],
      'Delhi',
      '6-member choreographed dance & LED stage act',
      'Award-winning stage crew specializing in synchronized LED Tron acts, corporate launches, and sangeet flashmobs.',
      35000, 'per performance', 4.7, 19,
      'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1547153760-18fc86324498?auto=format&fit=crop&w=400&q=80',
      true, true
    ),
    (
      a5, null, 'Rohan Verma', 'Anchor / MC',
      array['Corporate', 'Festivals', 'Stand-up'],
      'Pune',
      'Bilingual stage host keeping 2,000+ crowds engaged',
      'Interactive host and crowd-work comic with 150+ corporate galas, hackathons, and music festivals hosted.',
      15000, 'per event', 4.8, 24,
      'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
      true, true
    )
  on conflict (id) do nothing;

  insert into public.artist_media (artist_id, media_type, title, media_url, caption)
  select * from (
    values
      (a1, 'photo', 'Sunburn Campus Afterparty', 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=900&q=80', 'Main stage crowd drop in Bengaluru'),
      (a1, 'audio', 'Sunset House Mix (Preview)', 'https://soundcloud.com', '30-min festival warm-up mix'),
      (a2, 'photo', 'Mumbai Indie Night Live', 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=900&q=80', 'Sold-out amphitheater gig'),
      (a2, 'video', 'Live Encore Reel', 'https://youtube.com', 'Full band encore performance'),
      (a3, 'photo', 'Unplugged Courtyard Session', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80', 'Acoustic Sufi evening'),
      (a4, 'photo', 'LED Stage Show', 'https://images.unsplash.com/photo-1504609773096-104ff2c73ba4?auto=format&fit=crop&w=900&q=80', 'Synchronized lighting choreography'),
      (a5, 'photo', 'Tech Summit Keynote Host', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=80', 'Hosting 1,500 attendees')
  ) as v(artist_id, media_type, title, media_url, caption)
  where not exists (
    select 1 from public.artist_media m
    where m.artist_id = v.artist_id and m.title = v.title
  );
end $$;
