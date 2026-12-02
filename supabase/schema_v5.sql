-- =============================================================================
-- ApnaStage - V5 Upgrade: Replace Demo Artist Human Face Avatars with Music
-- Element Photos (Mics, Beatpads, Turntables, Guitars, Stage Lights)
-- IMPORTANT: Only touches seeded demo artists (is_demo = true and user_id is null).
-- Real user accounts (including Adam and all signed-up users) stay 100% untouched!
-- =============================================================================

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80'
where id = '22222222-2222-4222-8222-222222222201'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=80'
where id = '22222222-2222-4222-8222-222222222202'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=1000&q=80'
where id = '22222222-2222-4222-8222-222222222203'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1000&q=80'
where id = '22222222-2222-4222-8222-222222222204'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1571266028243-d220c6e2e8e2?auto=format&fit=crop&w=1000&q=80'
where id = '11111111-1111-4111-8111-111111111101'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=1000&q=80'
where id = '11111111-1111-4111-8111-111111111102'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=1000&q=80'
where id = '11111111-1111-4111-8111-111111111103'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=1000&q=80'
where id = '11111111-1111-4111-8111-111111111104'
  and is_demo = true and user_id is null;

update public.artists
set
  avatar_url = 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=600&q=80',
  cover_url  = 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=1000&q=80'
where id = '11111111-1111-4111-8111-111111111105'
  and is_demo = true and user_id is null;

notify pgrst, 'reload schema';
