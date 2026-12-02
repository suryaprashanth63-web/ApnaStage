-- =============================================================================
-- ApnaStage - V3 Upgrade: Beatbox Support + Cover Images for Jams & Stages
-- Paste into Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

-- 1. Expand jam_type to include 'Beatbox'
alter table public.jams drop constraint if exists jams_jam_type_check;
alter table public.jams
  add constraint jams_jam_type_check
  check (jam_type in ('Beatbox', 'Cypher', 'Acoustic Jam', 'Beat Session', 'Dance Circle', 'Band Practice'));

alter table public.jams add column if not exists cover_url text;

-- 2. Expand drop_type to include 'beatbox'
alter table public.raw_drops drop constraint if exists raw_drops_drop_type_check;
alter table public.raw_drops
  add constraint raw_drops_drop_type_check
  check (drop_type in ('freestyle', 'beatbox', 'vocal', 'beat', 'dance', 'poetry'));

-- 3. Expand chance_type to include 'Beatbox Battle' & add cover_url
alter table public.stage_chances drop constraint if exists stage_chances_chance_type_check;
alter table public.stage_chances
  add constraint stage_chances_chance_type_check
  check (chance_type in ('Open Mic', 'Beatbox Battle', 'Cypher Battle', 'Studio Session', 'Main Stage'));

alter table public.stage_chances add column if not exists cover_url text;

-- 4. Update existing rows with related images
update public.jams set cover_url = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80'
where id = '66666666-6666-4666-8666-666666666601';

update public.jams set cover_url = 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=1000&q=80'
where id = '66666666-6666-4666-8666-666666666602';

update public.jams set cover_url = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80'
where id = '66666666-6666-4666-8666-666666666603';

update public.jams set cover_url = 'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=1000&q=80'
where id = '66666666-6666-4666-8666-666666666604';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=1000&q=80'
where id = '88888888-8888-4888-8888-888888888801';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=80'
where id = '88888888-8888-4888-8888-888888888802';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80'
where id = '88888888-8888-4888-8888-888888888803';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1000&q=80'
where id = '88888888-8888-4888-8888-888888888804';

-- 5. Add dedicated Beatbox Jam, Beatbox Raw Drop & Beatbox Battle
insert into public.jams (id, host_name, title, jam_type, neighborhood, city, date_time, venue_name, skill_level, max_spots, spots_filled, fee_split, looking_for, notes, cover_url)
values (
  '66666666-6666-4666-8666-666666666605',
  'Kabir Vocalz',
  'Zero-Mic Beatbox & Loop Jam',
  'Beatbox',
  'Church Street',
  'Bengaluru',
  'Sat, 6:30 PM',
  'Cubbon Park Stone Steps',
  'All Levels',
  8,
  4,
  'Free',
  'Beatboxers, Loopers & Freestyle MCs',
  'Pure vocal percussion jam — beginners & pros trade 8-bar rhythms.',
  'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=1000&q=80'
)
on conflict (id) do nothing;

insert into public.raw_drops (id, artist_id, user_id, artist_name, drop_type, title, neighborhood, city, description, media_url, hypes_count)
values (
  '44444444-4444-4444-8444-444444444404',
  '22222222-2222-4222-8222-222222222203',
  null,
  'Kabir Vocalz',
  'beatbox',
  'Lip-Roll & 808 Bassline Raw Routine',
  'Hauz Khas',
  'Delhi',
  'Zero instruments, 100% mouth percussion recorded outside metro gate 2.',
  'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=900&q=80',
  64
)
on conflict (id) do nothing;

insert into public.stage_chances (id, host_name, title, chance_type, city, venue_name, event_date, reward_text, is_paid, slots_total, description, cover_url)
values (
  '88888888-8888-4888-8888-888888888805',
  'NCR Beatbox League',
  'Street Beatbox 1v1 Knockouts',
  'Beatbox Battle',
  'Delhi',
  'Hauz Khas Social Courtyard',
  '27 Dec 2026, 7 PM',
  '₹10,000 Cash + Pro Studio Reel',
  true,
  16,
  '90-second rounds judged on technicality, bass, musicality & crowd energy.',
  'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=1000&q=80'
)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
