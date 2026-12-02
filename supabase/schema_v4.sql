-- =============================================================================
-- ApnaStage - V4 Upgrade: Unique Non-Repeating Images Across Every Card
-- Paste into Supabase Dashboard -> SQL Editor -> Run
-- =============================================================================

-- Unique cover images for every Jam
update public.jams set cover_url = 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80'
where id = '66666666-6666-4666-8666-666666666601';

update public.jams set cover_url = 'https://images.unsplash.com/photo-1508700115892-45ecd05ae2ad?auto=format&fit=crop&w=900&q=80'
where id = '66666666-6666-4666-8666-666666666602';

update public.jams set cover_url = 'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=900&q=80'
where id = '66666666-6666-4666-8666-666666666603';

update public.jams set cover_url = 'https://images.unsplash.com/photo-1524650359799-842906ca1c06?auto=format&fit=crop&w=900&q=80'
where id = '66666666-6666-4666-8666-666666666604';

update public.jams set cover_url = 'https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=900&q=80'
where id = '66666666-6666-4666-8666-666666666605';

-- Unique artwork for every Raw Drop
update public.raw_drops set media_url = 'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=900&q=80'
where id = '44444444-4444-4444-8444-444444444401';

update public.raw_drops set media_url = 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80'
where id = '44444444-4444-4444-8444-444444444402';

update public.raw_drops set media_url = 'https://images.unsplash.com/photo-1487180144351-b8472da7d491?auto=format&fit=crop&w=900&q=80'
where id = '44444444-4444-4444-8444-444444444403';

update public.raw_drops set media_url = 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80'
where id = '44444444-4444-4444-8444-444444444404';

-- Unique cover images for every Stage Chance
update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?auto=format&fit=crop&w=900&q=80'
where id = '88888888-8888-4888-8888-888888888801';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=900&q=80'
where id = '88888888-8888-4888-8888-888888888802';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?auto=format&fit=crop&w=900&q=80'
where id = '88888888-8888-4888-8888-888888888803';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=900&q=80'
where id = '88888888-8888-4888-8888-888888888804';

update public.stage_chances set cover_url = 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?auto=format&fit=crop&w=900&q=80'
where id = '88888888-8888-4888-8888-888888888805';

-- Unique images for Crews & Venues
update public.crews set cover_url = 'https://images.unsplash.com/photo-1524368535928-5b5e00ddc76b?auto=format&fit=crop&w=900&q=80'
where id = '55555555-5555-4555-8555-555555555501';

update public.crews set cover_url = 'https://images.unsplash.com/photo-1506157786151-b8491531f063?auto=format&fit=crop&w=900&q=80'
where id = '55555555-5555-4555-8555-555555555502';

update public.crews set cover_url = 'https://images.unsplash.com/photo-1508700929628-666bc8bd84ea?auto=format&fit=crop&w=900&q=80'
where id = '55555555-5555-4555-8555-555555555503';

update public.venues set image_url = 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?auto=format&fit=crop&w=900&q=80'
where id = '77777777-7777-4777-8777-777777777701';

update public.venues set image_url = 'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=900&q=80'
where id = '77777777-7777-4777-8777-777777777702';

update public.venues set image_url = 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?auto=format&fit=crop&w=900&q=80'
where id = '77777777-7777-4777-8777-777777777703';

update public.venues set image_url = 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?auto=format&fit=crop&w=900&q=80'
where id = '77777777-7777-4777-8777-777777777704';

notify pgrst, 'reload schema';
