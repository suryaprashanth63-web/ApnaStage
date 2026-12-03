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

// Default/demo person profiles have been removed so only real ApnaStage users appear.
export const PREVIEW_ARTISTS: Artist[] = [];

export const PREVIEW_MEDIA: Record<string, ArtistMedia[]> = {};

export const PREVIEW_JAMS: Jam[] = [];

export const PREVIEW_DROPS: RawDrop[] = [];

export const PREVIEW_COSIGNS: CoSign[] = [];

export const PREVIEW_CREWS: Crew[] = [];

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

export const PREVIEW_CHANCES: StageChance[] = [];
