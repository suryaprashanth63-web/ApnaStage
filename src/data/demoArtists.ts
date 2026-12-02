import {
  Artist,
  ArtistMedia,
  CoSign,
  Crew,
  Jam,
  RawDrop,
  StageChance,
  Venue,
} from '@/types/database';

export const PREVIEW_ARTISTS: Artist[] = [
  {
    id: '22222222-2222-4222-8222-222222222201',
    user_id: null,
    stage_name: 'MC Zafar',
    category: 'Rapper / MC',
    genres: ['Gully Rap', 'Hindi Hip-Hop', 'Freestyle'],
    city: 'Mumbai',
    tagline: 'Dharavi street poet turning everyday struggle into bars',
    bio: 'Started spitting 16-bar freestyles near Mahim station. Looking for beatmakers, cypher crews, and real live stages.',
    base_price: 5000,
    price_label: 'per live set',
    rating: 4.9,
    reviews_count: 18,
    cover_url:
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80',
    avatar_url:
      'https://images.unsplash.com/photo-1478737270239-2f02b77fc618?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    is_demo: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    user_id: null,
    stage_name: 'Rani Beats',
    category: 'Producer / Beatmaker',
    genres: ['Boom Bap', 'Trap', 'Desi Lo-Fi'],
    city: 'Bengaluru',
    tagline: 'Bedroom beatmaker producing raw desi boom-bap instrumentals',
    bio: 'Making gritty beats on a budget laptop in Shivajinagar. Open to free studio collabs with hungry lyricists.',
    base_price: 4000,
    price_label: 'per beat / session',
    rating: 4.9,
    reviews_count: 21,
    cover_url:
      'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=1000&q=80',
    avatar_url:
      'https://images.unsplash.com/photo-1598653222000-6b7b7a552625?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    is_demo: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    user_id: null,
    stage_name: 'Kabir Vocalz',
    category: 'Beatboxer',
    genres: ['Beatbox', 'Loopstation', 'Street Cypher'],
    city: 'Delhi',
    tagline: 'Human drum machine anchoring street cyphers across NCR',
    bio: 'Zero gear needed — just a mic and a crowd. Ready to back up MCs in battles and college jams.',
    base_price: 3500,
    price_label: 'per jam / gig',
    rating: 4.8,
    reviews_count: 14,
    cover_url:
      'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=1000&q=80',
    avatar_url:
      'https://images.unsplash.com/photo-1589903308904-1010c2294adc?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    is_demo: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '11111111-1111-4111-8111-111111111101',
    user_id: null,
    stage_name: 'DJ Kairo',
    category: 'DJ',
    genres: ['Electronic', 'Bollywood', 'House'],
    city: 'Bengaluru',
    tagline: 'High-energy club, college fest & rooftop DJ sets',
    bio: '6+ years headlining college fests and underground after-parties.',
    base_price: 18000,
    price_label: 'per 3-hr set',
    rating: 4.9,
    reviews_count: 42,
    cover_url:
      'https://images.unsplash.com/photo-1571266028243-d220c6e2e8e2?auto=format&fit=crop&w=1000&q=80',
    avatar_url:
      'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=600&q=80',
    is_available: true,
    is_demo: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

export const PREVIEW_MEDIA: Record<string, ArtistMedia[]> = {};

export const PREVIEW_JAMS: Jam[] = [
  {
    id: '66666666-6666-4666-8666-666666666601',
    host_id: null,
    host_name: 'Rani Beats',
    title: 'Friday Night Rooftop Cypher',
    jam_type: 'Cypher',
    neighborhood: 'Indiranagar',
    city: 'Bengaluru',
    date_time: 'Fri, 7:30 PM',
    venue_name: '100ft Rd Acoustic Terrace',
    skill_level: 'All Levels',
    max_spots: 6,
    spots_filled: 3,
    fee_split: 'Free',
    looking_for: '2 Rappers, 1 Beatboxer',
    notes: 'Bring 16 bars! Beat speaker & mic ready on spot.',
    cover_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80',
    status: 'open',
    created_at: new Date().toISOString(),
  },
  {
    id: '66666666-6666-4666-8666-666666666605',
    host_id: null,
    host_name: 'Kabir Vocalz',
    title: 'Zero-Mic Beatbox & Loop Jam',
    jam_type: 'Beatbox',
    neighborhood: 'Church Street',
    city: 'Bengaluru',
    date_time: 'Sat, 6:30 PM',
    venue_name: 'Cubbon Park Stone Steps',
    skill_level: 'All Levels',
    max_spots: 8,
    spots_filled: 4,
    fee_split: 'Free',
    looking_for: 'Beatboxers, Loopers & Freestyle MCs',
    notes: 'Pure vocal percussion jam — beginners & pros trade 8-bar rhythms.',
    cover_url: 'https://images.unsplash.com/photo-1514320291840-2e0a9bf2a9ae?auto=format&fit=crop&w=1000&q=80',
    status: 'open',
    created_at: new Date().toISOString(),
  },
  {
    id: '66666666-6666-4666-8666-666666666602',
    host_id: null,
    host_name: 'MC Zafar',
    title: 'Dharavi Raw Bars Circle',
    jam_type: 'Cypher',
    neighborhood: 'Mahim / Dharavi',
    city: 'Mumbai',
    date_time: 'Sat, 6:00 PM',
    venue_name: 'Crossroads Community Ground',
    skill_level: 'Beginner',
    max_spots: 8,
    spots_filled: 5,
    fee_split: 'Free',
    looking_for: 'Freestyle MCs & Poets',
    notes: 'No judgment zone — everyone gets 2 minutes on the beat.',
    status: 'open',
    created_at: new Date().toISOString(),
  },
];

export const PREVIEW_DROPS: RawDrop[] = [
  {
    id: '44444444-4444-4444-8444-444444444401',
    artist_id: '22222222-2222-4222-8222-222222222201',
    user_id: null,
    artist_name: 'MC Zafar',
    drop_type: 'freestyle',
    title: '16 Bars on the 9:15 Local Train',
    neighborhood: 'Dharavi / Mahim',
    city: 'Mumbai',
    description:
      'Written on my phone while coming home from night shift. No studio, just phone mic.',
    media_url:
      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80',
    hypes_count: 48,
    created_at: new Date().toISOString(),
  },
];

export const PREVIEW_COSIGNS: CoSign[] = [
  {
    id: '33333333-3333-4333-8333-333333333301',
    artist_id: '22222222-2222-4222-8222-222222222201',
    mentor_user_id: null,
    mentor_name: 'MC Sher (Mentor)',
    mentor_badge: 'Senior Scout Co-Sign',
    shoutout:
      'Raw flow and real hunger. Heard him at Mahim cypher — he is ready for studio time.',
    created_at: new Date().toISOString(),
  },
];

export const PREVIEW_CREWS: Crew[] = [
  {
    id: '55555555-5555-4555-8555-555555555501',
    name: 'Basti Cypher Crew',
    city: 'Mumbai',
    vibe: 'Underground Hip-Hop',
    bio: 'Weekly street cyphers & collaborative mixtapes. Open to hungry MCs and beatboxers.',
    leader_id: null,
    leader_name: 'MC Zafar',
    cover_url: null,
    created_at: new Date().toISOString(),
  },
];

export const PREVIEW_VENUES: Venue[] = [
  {
    id: '77777777-7777-4777-8777-777777777701',
    name: 'Echo Jam Pad',
    venue_type: 'Jam Pad',
    neighborhood: 'Koramangala 4th Block',
    city: 'Bengaluru',
    price_per_hour: 450,
    gear_highlights: 'Full Drum Kit, 2 Guitar Amps, 3 Mics, PA',
    timing_label: '9 AM – 11 PM',
    image_url:
      'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&w=900&q=80',
    created_at: new Date().toISOString(),
  },
];

export const PREVIEW_CHANCES: StageChance[] = [
  {
    id: '88888888-8888-4888-8888-888888888801',
    host_id: null,
    host_name: 'Verse & Chai Cafe',
    title: 'Underground Raw Mic Night',
    chance_type: 'Open Mic',
    city: 'Bengaluru',
    venue_name: 'Verse & Chai Open Cafe',
    event_date: 'Next Thursday, 7 PM',
    reward_text: 'Free Stage + 4K Performance Reel',
    is_paid: false,
    slots_total: 8,
    description: 'Zero entry fee. 5-minute raw slot for unsigned rappers & singers.',
    created_at: new Date().toISOString(),
  },
];
