export type UserRole = 'artist' | 'mentor' | 'organizer';

export type BookingStatus =
  | 'pending'
  | 'negotiating'
  | 'confirmed'
  | 'declined'
  | 'cancelled';

export type MediaType = 'photo' | 'audio' | 'video';

export type DropType =
  | 'freestyle'
  | 'beatbox'
  | 'vocal'
  | 'beat'
  | 'poetry';

export type JamType =
  | 'Beatbox'
  | 'Cypher'
  | 'Beat Session'
  | 'Band Practice';

export type VenueType =
  | 'Jam Pad'
  | 'Recording Studio'
  | 'Open-Mic Cafe'
  | 'Street Cypher Spot';

export type ChanceType =
  | 'Open Mic'
  | 'Beatbox Battle'
  | 'Cypher Battle'
  | 'Studio Session'
  | 'Main Stage';

export type ApplicationStatus =
  | 'applied'
  | 'shortlisted'
  | 'selected'
  | 'declined';

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  role: UserRole;
  city: string;
  bio: string;
  avatar_url: string | null;
  last_active_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Artist {
  id: string;
  user_id: string | null;
  stage_name: string;
  category: string;
  genres: string[];
  city: string;
  tagline: string;
  bio: string;
  base_price: number;
  price_label: string;
  rating: number;
  reviews_count: number;
  cover_url: string | null;
  avatar_url: string | null;
  is_available: boolean;
  is_demo: boolean;
  last_active_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArtistMedia {
  id: string;
  artist_id: string;
  media_type: MediaType;
  title: string;
  media_url: string;
  caption: string;
  created_at: string;
}

export interface RawDrop {
  id: string;
  artist_id: string | null;
  user_id: string | null;
  artist_name: string;
  drop_type: DropType;
  title: string;
  neighborhood: string;
  city: string;
  description: string;
  media_url: string | null;
  hypes_count: number;
  created_at: string;
}

export interface DropComment {
  id: string;
  drop_id: string;
  user_id: string;
  author_name: string;
  author_role: string;
  body: string;
  created_at: string;
}

export interface CoSign {
  id: string;
  artist_id: string;
  mentor_user_id: string | null;
  mentor_name: string;
  mentor_badge: string;
  shoutout: string;
  created_at: string;
}

export interface Crew {
  id: string;
  name: string;
  city: string;
  vibe: string;
  bio: string;
  leader_id: string | null;
  leader_name: string;
  cover_url: string | null;
  created_at: string;
}

export interface CrewMember {
  crew_id: string;
  user_id: string;
  member_name: string;
  role_tag: string;
  joined_at: string;
}

export interface Jam {
  id: string;
  host_id: string | null;
  host_name: string;
  title: string;
  jam_type: JamType;
  neighborhood: string;
  city: string;
  date_time: string;
  venue_name: string;
  skill_level: string;
  max_spots: number;
  spots_filled: number;
  fee_split: string;
  looking_for: string;
  notes: string;
  cover_url?: string | null;
  status: 'open' | 'full' | 'completed';
  created_at: string;
}

export interface JamParticipant {
  jam_id: string;
  user_id: string;
  participant_name: string;
  skill_tag: string;
  joined_at: string;
}

export interface Venue {
  id: string;
  name: string;
  venue_type: VenueType;
  neighborhood: string;
  city: string;
  price_per_hour: number;
  gear_highlights: string;
  timing_label: string;
  image_url: string | null;
  created_at: string;
}

export interface StageChance {
  id: string;
  host_id: string | null;
  host_name: string;
  title: string;
  chance_type: ChanceType;
  city: string;
  venue_name: string;
  event_date: string;
  reward_text: string;
  is_paid: boolean;
  slots_total: number;
  description: string;
  cover_url?: string | null;
  created_at: string;
}

export interface StageApplication {
  id: string;
  chance_id: string;
  applicant_user_id: string;
  applicant_name: string;
  artist_id: string | null;
  pitch_note: string;
  status: ApplicationStatus;
  created_at: string;
  chance?: StageChance;
}

export interface Booking {
  id: string;
  artist_id: string;
  organizer_id: string;
  artist_user_id: string | null;
  event_title: string;
  event_date: string;
  venue: string;
  initial_offer: number;
  current_offer: number;
  status: BookingStatus;
  notes: string;
  created_at: string;
  updated_at: string;
  artist?: Pick<
    Artist,
    'id' | 'stage_name' | 'category' | 'city' | 'avatar_url' | 'base_price'
  >;
  organizer?: Pick<Profile, 'id' | 'full_name' | 'city' | 'email'>;
}

export interface BookingMessage {
  id: string;
  booking_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  message: string;
  offer_amount: number | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  booking_id: string | null;
  link_route?: string | null;
  title: string;
  body: string;
  is_read: boolean;
  created_at: string;
}

export interface ArtistFollow {
  follower_id: string;
  following_user_id: string;
  following_artist_id: string;
  created_at: string;
}

export type CollabType =
  | 'Feature / Verse'
  | 'Beat / Stem Swap'
  | 'Cypher / Live Reel'
  | 'Studio Session'
  | 'Duo Battle / Set';

export type CollabStatus = 'pending' | 'accepted' | 'declined' | 'completed';

export interface CollabRequest {
  id: string;
  sender_user_id: string;
  sender_name: string;
  sender_artist_id: string | null;
  recipient_user_id: string;
  recipient_artist_id: string;
  recipient_name: string;
  collab_type: CollabType;
  project_title: string;
  sender_contribution: string;
  split_terms: string;
  reference_url: string | null;
  pitch_notes: string;
  status: CollabStatus;
  created_at: string;
  updated_at: string;
}

export type DirectMessageType = 'text' | 'image' | 'audio' | 'drop_share';

export interface DirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  sender_name: string;
  recipient_name: string;
  body: string;
  message_type?: DirectMessageType;
  media_url?: string | null;
  media_title?: string | null;
  drop_id?: string | null;
  collab_id: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ChatThreadSummary {
  otherUserId: string;
  otherName: string;
  otherArtistId: string | null;
  otherCategory: string | null;
  otherAvatarUrl: string | null;
  otherLastActiveAt: string | null;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
}

export interface JourneyProgress {
  streetDone: boolean;
  coSignedDone: boolean;
  crewStudioDone: boolean;
  mainStageDone: boolean;
  completedCount: number;
  currentLabel: string;
}
