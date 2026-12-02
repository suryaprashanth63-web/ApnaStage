-- =============================================================================
-- ApnaStage - V2 Database Upgrade (Playo-Style Open Jams + Gully Boy Journey)
-- Paste this into Supabase Dashboard -> SQL Editor -> Run (safe on top of V1!)
-- =============================================================================

-- 1. Expand profiles.role to allow 'mentor' (Artist / Mentor / Organizer)
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check
  check (role in ('artist', 'mentor', 'organizer'));

-- Update handle_new_user so mentors can also showcase if they want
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
  user_role := coalesce(new.raw_user_meta_data->>'role', 'artist');
  if user_role not in ('artist', 'mentor', 'organizer') then
    user_role := 'artist';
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

  if user_role in ('artist', 'mentor') then
    insert into public.artists (user_id, stage_name, category, city, tagline, bio, base_price)
    values (
      new.id,
      user_name,
      coalesce(nullif(trim(new.raw_user_meta_data->>'category'), ''), 'Rapper / MC'),
      user_city,
      case when user_role = 'mentor' then 'Mentor & Established Artist on ApnaStage' else 'Rising Independent Artist on ApnaStage' end,
      'Building from street cyphers to the main stage. Open to jams, collabs, and live bookings.',
      5000
    )
    on conflict (user_id) where user_id is not null do nothing;
  end if;

  return new;
end;
$$;

-- 2. RAW DROPS (Underground Street Performances & Hype)
create table if not exists public.raw_drops (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid references public.artists(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  artist_name text not null,
  drop_type text not null default 'freestyle' check (drop_type in ('freestyle', 'vocal', 'beat', 'dance', 'poetry')),
  title text not null,
  neighborhood text not null default 'Local Street',
  city text not null default 'Bengaluru',
  description text not null default '',
  media_url text,
  hypes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.drop_hypes (
  drop_id uuid not null references public.raw_drops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (drop_id, user_id)
);

create table if not exists public.drop_comments (
  id uuid primary key default gen_random_uuid(),
  drop_id uuid not null references public.raw_drops(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  author_name text not null,
  author_role text not null default 'artist',
  body text not null,
  created_at timestamptz not null default now()
);

create or replace function public.sync_drop_hypes_count()
returns trigger
language plpgsql
security definer
as $$
begin
  if (tg_op = 'INSERT') then
    update public.raw_drops
      set hypes_count = (select count(*) from public.drop_hypes where drop_id = new.drop_id)
      where id = new.drop_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.raw_drops
      set hypes_count = (select count(*) from public.drop_hypes where drop_id = old.drop_id)
      where id = old.drop_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_drop_hypes on public.drop_hypes;
create trigger trg_sync_drop_hypes
  after insert or delete on public.drop_hypes
  for each row execute function public.sync_drop_hypes_count();

-- 3. MENTOR CO-SIGNS (Gully Boy "Recognized by Mentor" Step)
create table if not exists public.co_signs (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  mentor_user_id uuid references public.profiles(id) on delete set null,
  mentor_name text not null,
  mentor_badge text not null default 'Mentor Co-Sign',
  shoutout text not null,
  created_at timestamptz not null default now()
);

create unique index if not exists co_signs_artist_mentor_unique
  on public.co_signs(artist_id, mentor_user_id)
  where mentor_user_id is not null;

-- 4. CREWS / SQUADS (Forming a Team)
create table if not exists public.crews (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  city text not null default 'Bengaluru',
  vibe text not null default 'Hip-Hop & Cypher',
  bio text not null default '',
  leader_id uuid references public.profiles(id) on delete set null,
  leader_name text not null default 'Crew Lead',
  cover_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.crew_members (
  crew_id uuid not null references public.crews(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  member_name text not null,
  role_tag text not null default 'Member',
  joined_at timestamptz not null default now(),
  primary key (crew_id, user_id)
);

-- 5. PLAYO-STYLE OPEN JAMS & CYPHERS ("Jam With Strangers Nearby")
create table if not exists public.jams (
  id uuid primary key default gen_random_uuid(),
  host_id uuid references public.profiles(id) on delete set null,
  host_name text not null,
  title text not null,
  jam_type text not null default 'Cypher' check (jam_type in ('Cypher', 'Acoustic Jam', 'Beat Session', 'Dance Circle', 'Band Practice')),
  neighborhood text not null,
  city text not null default 'Bengaluru',
  date_time text not null,
  venue_name text not null,
  skill_level text not null default 'All Levels',
  max_spots integer not null default 6,
  spots_filled integer not null default 1,
  fee_split text not null default 'Free',
  looking_for text not null default 'Rappers, Beatboxers, Singers',
  notes text not null default '',
  status text not null default 'open' check (status in ('open', 'full', 'completed')),
  created_at timestamptz not null default now()
);

create table if not exists public.jam_participants (
  jam_id uuid not null references public.jams(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  participant_name text not null,
  skill_tag text not null default 'Artist',
  joined_at timestamptz not null default now(),
  primary key (jam_id, user_id)
);

create or replace function public.sync_jam_spots()
returns trigger
language plpgsql
security definer
as $$
begin
  if (tg_op = 'INSERT') then
    update public.jams
      set spots_filled = least(max_spots, spots_filled + 1),
          status = case when spots_filled + 1 >= max_spots then 'full' else 'open' end
      where id = new.jam_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.jams
      set spots_filled = greatest(1, spots_filled - 1),
          status = 'open'
      where id = old.jam_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_sync_jam_spots on public.jam_participants;
create trigger trg_sync_jam_spots
  after insert or delete on public.jam_participants
  for each row execute function public.sync_jam_spots();

-- 6. PLAYO-STYLE LOCAL JAM VENUES & STUDIOS
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  venue_type text not null default 'Jam Pad' check (venue_type in ('Jam Pad', 'Recording Studio', 'Open-Mic Cafe', 'Street Cypher Spot')),
  neighborhood text not null,
  city text not null default 'Bengaluru',
  price_per_hour integer not null default 0,
  gear_highlights text not null default '',
  timing_label text not null default '10 AM – 10 PM',
  image_url text,
  created_at timestamptz not null default now()
);

-- 7. STAGE & STUDIO CHANCES ("Open Mics, Battles, Studio Sessions, Main Stage")
create table if not exists public.stage_chances (
  id uuid primary key default gen_random_uuid(),
  host_id uuid references public.profiles(id) on delete set null,
  host_name text not null,
  title text not null,
  chance_type text not null default 'Open Mic' check (chance_type in ('Open Mic', 'Cypher Battle', 'Studio Session', 'Main Stage')),
  city text not null default 'Bengaluru',
  venue_name text not null,
  event_date text not null,
  reward_text text not null default 'Live Stage Slot + Reel Feature',
  is_paid boolean not null default false,
  slots_total integer not null default 5,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.stage_applications (
  id uuid primary key default gen_random_uuid(),
  chance_id uuid not null references public.stage_chances(id) on delete cascade,
  applicant_user_id uuid not null references public.profiles(id) on delete cascade,
  applicant_name text not null,
  artist_id uuid references public.artists(id) on delete set null,
  pitch_note text not null default '',
  status text not null default 'applied' check (status in ('applied', 'shortlisted', 'selected', 'declined')),
  created_at timestamptz not null default now(),
  unique(chance_id, applicant_user_id)
);

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) FOR V2 TABLES
-- =============================================================================
alter table public.raw_drops enable row level security;
alter table public.drop_hypes enable row level security;
alter table public.drop_comments enable row level security;
alter table public.co_signs enable row level security;
alter table public.crews enable row level security;
alter table public.crew_members enable row level security;
alter table public.jams enable row level security;
alter table public.jam_participants enable row level security;
alter table public.venues enable row level security;
alter table public.stage_chances enable row level security;
alter table public.stage_applications enable row level security;

-- RAW DROPS
drop policy if exists "Raw drops public read" on public.raw_drops;
create policy "Raw drops public read" on public.raw_drops for select using (true);
drop policy if exists "Users post own raw drops" on public.raw_drops;
create policy "Users post own raw drops" on public.raw_drops for insert with check (auth.uid() = user_id);
drop policy if exists "Users delete own raw drops" on public.raw_drops;
create policy "Users delete own raw drops" on public.raw_drops for delete using (auth.uid() = user_id);

-- DROP HYPES & COMMENTS
drop policy if exists "Drop hypes public read" on public.drop_hypes;
create policy "Drop hypes public read" on public.drop_hypes for select using (true);
drop policy if exists "Users toggle own hypes" on public.drop_hypes;
create policy "Users toggle own hypes" on public.drop_hypes for insert with check (auth.uid() = user_id);
drop policy if exists "Users remove own hypes" on public.drop_hypes;
create policy "Users remove own hypes" on public.drop_hypes for delete using (auth.uid() = user_id);

drop policy if exists "Drop comments public read" on public.drop_comments;
create policy "Drop comments public read" on public.drop_comments for select using (true);
drop policy if exists "Authenticated users comment" on public.drop_comments;
create policy "Authenticated users comment" on public.drop_comments for insert with check (auth.uid() = user_id);

-- CO-SIGNS
drop policy if exists "Co-signs public read" on public.co_signs;
create policy "Co-signs public read" on public.co_signs for select using (true);
drop policy if exists "Users can co-sign artists" on public.co_signs;
create policy "Users can co-sign artists" on public.co_signs for insert with check (auth.uid() = mentor_user_id);

-- CREWS & MEMBERS
drop policy if exists "Crews public read" on public.crews;
create policy "Crews public read" on public.crews for select using (true);
drop policy if exists "Users create crews" on public.crews;
create policy "Users create crews" on public.crews for insert with check (auth.uid() = leader_id);

drop policy if exists "Crew members public read" on public.crew_members;
create policy "Crew members public read" on public.crew_members for select using (true);
drop policy if exists "Users join crews" on public.crew_members;
create policy "Users join crews" on public.crew_members for insert with check (auth.uid() = user_id);
drop policy if exists "Users leave crews" on public.crew_members;
create policy "Users leave crews" on public.crew_members for delete using (auth.uid() = user_id);

-- JAMS & PARTICIPANTS
drop policy if exists "Jams public read" on public.jams;
create policy "Jams public read" on public.jams for select using (true);
drop policy if exists "Users host jams" on public.jams;
create policy "Users host jams" on public.jams for insert with check (auth.uid() = host_id);
drop policy if exists "Hosts update own jams" on public.jams;
create policy "Hosts update own jams" on public.jams for update using (auth.uid() = host_id);

drop policy if exists "Jam participants public read" on public.jam_participants;
create policy "Jam participants public read" on public.jam_participants for select using (true);
drop policy if exists "Users join jams" on public.jam_participants;
create policy "Users join jams" on public.jam_participants for insert with check (auth.uid() = user_id);
drop policy if exists "Users leave jams" on public.jam_participants;
create policy "Users leave jams" on public.jam_participants for delete using (auth.uid() = user_id);

-- VENUES
drop policy if exists "Venues public read" on public.venues;
create policy "Venues public read" on public.venues for select using (true);

-- STAGE CHANCES & APPLICATIONS
drop policy if exists "Stage chances public read" on public.stage_chances;
create policy "Stage chances public read" on public.stage_chances for select using (true);
drop policy if exists "Users post stage chances" on public.stage_chances;
create policy "Users post stage chances" on public.stage_chances for insert with check (auth.uid() = host_id);

drop policy if exists "Applications visible to applicant and host" on public.stage_applications;
create policy "Applications visible to applicant and host" on public.stage_applications
  for select using (
    auth.uid() = applicant_user_id
    or exists (select 1 from public.stage_chances c where c.id = chance_id and c.host_id = auth.uid())
  );
drop policy if exists "Users apply to stage chances" on public.stage_applications;
create policy "Users apply to stage chances" on public.stage_applications
  for insert with check (auth.uid() = applicant_user_id);
drop policy if exists "Hosts update application status" on public.stage_applications;
create policy "Hosts update application status" on public.stage_applications
  for update using (
    exists (select 1 from public.stage_chances c where c.id = chance_id and c.host_id = auth.uid())
  );

-- =============================================================================
-- SEED DATA: UNDERGROUND ARTISTS, JAMS, RAW DROPS, CREWS, VENUES & STAGE CHANCES
-- =============================================================================
do $$
declare
  g1 uuid := '22222222-2222-4222-8222-222222222201';
  g2 uuid := '22222222-2222-4222-8222-222222222202';
  g3 uuid := '22222222-2222-4222-8222-222222222203';
  g4 uuid := '22222222-2222-4222-8222-222222222204';
begin
  insert into public.artists (id, user_id, stage_name, category, genres, city, tagline, bio, base_price, price_label, rating, reviews_count, cover_url, avatar_url, is_available, is_demo)
  values
    (
      g1, null, 'MC Zafar', 'Rapper / MC',
      array['Gully Rap', 'Hindi Hip-Hop', 'Freestyle'],
      'Mumbai',
      'Dharavi street poet turning everyday struggle into bars',
      'Started spitting 16-bar freestyles near Mahim station. Looking for beatmakers, cypher crews, and real live stages.',
      5000, 'per live set', 4.9, 18,
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
      true, true
    ),
    (
      g2, null, 'Rani Beats', 'Producer / Beatmaker',
      array['Boom Bap', 'Trap', 'Desi Lo-Fi'],
      'Bengaluru',
      'Bedroom beatmaker producing raw desi boom-bap instrumentals',
      'Making gritty beats on a budget laptop in Shivajinagar. Open to free studio collabs with hungry lyricists.',
      4000, 'per beat / session', 4.9, 21,
      'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=400&q=80',
      true, true
    ),
    (
      g3, null, 'Kabir Vocalz', 'Beatboxer',
      array['Beatbox', 'Loopstation', 'Street Cypher'],
      'Delhi',
      'Human drum machine anchoring street cyphers across NCR',
      'Zero gear needed — just a mic and a crowd. Ready to back up MCs in battles and college jams.',
      3500, 'per jam / gig', 4.8, 14,
      'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
      true, true
    ),
    (
      g4, null, 'Noor & Strings', 'Singer',
      array['Indie Soul', 'Urdu Poetry', 'Acoustic'],
      'Bengaluru',
      'Original acoustic hooks & late-night street ballads',
      'Looking to blend acoustic soul choruses with hip-hop verses. Always down for evening rooftop jams.',
      6000, 'per show', 4.9, 16,
      'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1000&q=80',
      'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80',
      true, true
    )
  on conflict (id) do nothing;

  insert into public.co_signs (id, artist_id, mentor_user_id, mentor_name, mentor_badge, shoutout)
  values
    ('33333333-3333-4333-8333-333333333301', g1, null, 'MC Sher (Mentor)', 'Senior Scout Co-Sign', 'Raw flow and real hunger. Heard him at Mahim cypher — he is ready for studio time.'),
    ('33333333-3333-4333-8333-333333333302', g2, null, 'DJ Kairo', 'Producer Co-Sign', 'Her desi boom-bap drums hit harder than big label tracks.')
  on conflict (id) do nothing;

  insert into public.raw_drops (id, artist_id, user_id, artist_name, drop_type, title, neighborhood, city, description, media_url, hypes_count)
  values
    ('44444444-4444-4444-8444-444444444401', g1, null, 'MC Zafar', 'freestyle', '16 Bars on the 9:15 Local Train', 'Dharavi / Mahim', 'Mumbai', 'Written on my phone while coming home from night shift. No studio, just phone mic.', 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80', 48),
    ('44444444-4444-4444-8444-444444444402', g2, null, 'Rani Beats', 'beat', 'Free Boom-Bap Beat #07 (92 BPM)', 'Shivajinagar', 'Bengaluru', 'Any lyricist can drop a verse on this! DM or join my Beat Session jam.', 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80', 37),
    ('44444444-4444-4444-8444-444444444403', g3, null, 'Kabir Vocalz', 'freestyle', 'One-Take Loopstation Cypher Warmup', 'Hauz Khas', 'Delhi', 'Mouth drums + bassline ready for Friday street cypher.', 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=900&q=80', 29)
  on conflict (id) do nothing;

  insert into public.crews (id, name, city, vibe, bio, leader_name, cover_url)
  values
    ('55555555-5555-4555-8555-555555555501', 'Basti Cypher Crew', 'Mumbai', 'Underground Hip-Hop', 'Weekly street cyphers & collaborative mixtapes. Open to hungry MCs and beatboxers.', 'MC Zafar', 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80'),
    ('55555555-5555-4555-8555-555555555502', 'Indiranagar Beat Lab', 'Bengaluru', 'Indie + Lo-Fi + Rap', 'Producers, vocalists & acoustic players teaming up for weekend studio sessions.', 'Rani Beats', 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80'),
    ('55555555-5555-4555-8555-555555555503', 'NCR Street Jam', 'Delhi', 'Beatbox & Dance Cypher', 'Open circle every weekend at Connaught Place & Hauz Khas.', 'Kabir Vocalz', 'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=900&q=80')
  on conflict (id) do nothing;

  insert into public.jams (id, host_name, title, jam_type, neighborhood, city, date_time, venue_name, skill_level, max_spots, spots_filled, fee_split, looking_for, notes)
  values
    ('66666666-6666-4666-8666-666666666601', 'Rani Beats', 'Friday Night Rooftop Cypher', 'Cypher', 'Indiranagar', 'Bengaluru', 'Fri, 7:30 PM', '100ft Rd Acoustic Terrace', 'All Levels', 6, 3, 'Free', '2 Rappers, 1 Beatboxer', 'Bring 16 bars! Beat speaker & mic ready on spot.'),
    ('66666666-6666-4666-8666-666666666602', 'MC Zafar', 'Dharavi Raw Bars Circle', 'Cypher', 'Mahim / Dharavi', 'Mumbai', 'Sat, 6:00 PM', 'Crossroads Community Ground', 'Beginner', 8, 5, 'Free', 'Freestyle MCs & Poets', 'No judgment zone — everyone gets 2 minutes on the beat.'),
    ('66666666-6666-4666-8666-666666666603', 'Noor & Strings', 'Indie Hook + Rap Collab Jam', 'Acoustic Jam', 'Koramangala', 'Bengaluru', 'Sun, 5:00 PM', 'Echo Jam Pad Room B', 'Intermediate', 4, 2, '₹200 split', '1 Guitarist, 1 Melodic Rapper', 'Testing original hooks for an upcoming studio reel.'),
    ('66666666-6666-4666-8666-666666666604', 'Kabir Vocalz', 'Beatbox & Breakdance Throwdown', 'Dance Circle', 'Hauz Khas', 'Delhi', 'Sat, 8:00 PM', 'Deer Park Amphitheater', 'All Levels', 10, 6, 'Free', 'B-Boys, Poppers & Beatboxers', 'Open circle with portable speaker.')
  on conflict (id) do nothing;

  insert into public.venues (id, name, venue_type, neighborhood, city, price_per_hour, gear_highlights, timing_label, image_url)
  values
    ('77777777-7777-4777-8777-777777777701', 'Echo Jam Pad', 'Jam Pad', 'Koramangala 4th Block', 'Bengaluru', 450, 'Full Drum Kit, 2 Guitar Amps, 3 Mics, PA', '9 AM – 11 PM', 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80'),
    ('77777777-7777-4777-8777-777777777702', 'Basti Booth Indie Studio', 'Recording Studio', 'Bandra West', 'Mumbai', 700, 'Vocal Booth, Condenser Mic, Mixing Engineer', '11 AM – 10 PM', 'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=900&q=80'),
    ('77777777-7777-4777-8777-777777777703', 'Verse & Chai Open Cafe', 'Open-Mic Cafe', 'Indiranagar', 'Bengaluru', 0, 'Free Open Mic Stage, Acoustic PA, 60 Seats', 'Thu–Sun 6 PM+', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80'),
    ('77777777-7777-4777-8777-777777777704', 'Cubbon Amphitheater Spot', 'Street Cypher Spot', 'MG Road / Church St', 'Bengaluru', 0, 'Open Concrete Circle, Street Crowd Vibe', 'Daily 5 PM – 9 PM', 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80')
  on conflict (id) do nothing;

  insert into public.stage_chances (id, host_name, title, chance_type, city, venue_name, event_date, reward_text, is_paid, slots_total, description)
  values
    ('88888888-8888-4888-8888-888888888801', 'Verse & Chai Cafe', 'Underground Raw Mic Night', 'Open Mic', 'Bengaluru', 'Verse & Chai Open Cafe', 'Next Thursday, 7 PM', 'Free Stage + 4K Performance Reel', false, 8, 'Zero entry fee. 5-minute raw slot for unsigned rappers, singers & poets.'),
    ('88888888-8888-4888-8888-888888888802', 'Rani Beats Studio', 'Free Studio Vocal Session (1 Track)', 'Studio Session', 'Bengaluru', 'Indiranagar Beat Lab', 'This Weekend', 'Free 3-Hr Recording + Mixed Master', false, 2, 'Looking for 2 rising street lyricists to record an original track on custom beats.'),
    ('88888888-8888-4888-8888-888888888803', 'Mumbai Street Culture', 'Gully Cypher Knockouts 2026', 'Cypher Battle', 'Mumbai', 'Carter Road Amphitheater', '20 Dec 2026, 6 PM', '₹15,000 Prize + Studio Feature', true, 16, '1v1 freestyle battle judged by underground mentors.'),
    ('88888888-8888-4888-8888-888888888804', 'Horizon Indie Fest', 'Apna Time Main Stage Opener', 'Main Stage', 'Bengaluru', 'Palace Grounds Stage 2', '31 Dec 2026, 8 PM', '₹25,000 Paid Gig + 3,000 Crowd', true, 2, 'Opening act slot for independent artists who came up from street cyphers.')
  on conflict (id) do nothing;
end $$;

-- Refresh PostgREST schema cache immediately
notify pgrst, 'reload schema';
