import { decode } from 'base64-arraybuffer';
import { File } from 'expo-file-system';
import {
  PREVIEW_ARTISTS,
  PREVIEW_CHANCES,
  PREVIEW_COSIGNS,
  PREVIEW_CREWS,
  PREVIEW_DROPS,
  PREVIEW_JAMS,
  PREVIEW_MEDIA,
  PREVIEW_VENUES,
} from '@/data/demoArtists';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  Artist,
  ArtistMedia,
  Booking,
  BookingMessage,
  BookingStatus,
  ChanceType,
  CoSign,
  Crew,
  CrewMember,
  DropComment,
  DropType,
  Jam,
  JamParticipant,
  JamType,
  JourneyProgress,
  MediaType,
  NotificationItem,
  Profile,
  RawDrop,
  StageApplication,
  StageChance,
  UserRole,
  Venue,
} from '@/types/database';

export async function fetchProfile(userId: string): Promise<Profile | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as Profile | null;
}

export async function upsertProfile(
  userId: string,
  payload: Partial<Pick<Profile, 'full_name' | 'role' | 'city' | 'bio' | 'avatar_url' | 'email'>>
): Promise<Profile> {
  const { data, error } = await supabase
    .from('profiles')
    .upsert({ id: userId, ...payload }, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) throw error;
  return data as Profile;
}

export async function fetchArtists(filters?: {
  search?: string;
  category?: string;
  city?: string;
}): Promise<Artist[]> {
  if (!isSupabaseConfigured) {
    return filterLocalArtists(PREVIEW_ARTISTS, filters);
  }

  let query = supabase
    .from('artists')
    .select('*')
    .order('is_demo', { ascending: true })
    .order('rating', { ascending: false })
    .order('created_at', { ascending: false });

  if (filters?.category && filters.category !== 'All') {
    query = query.eq('category', filters.category);
  }

  const { data, error } = await query;
  if (error) throw error;

  return filterLocalArtists((data ?? []) as Artist[], {
    search: filters?.search,
    city: filters?.city,
  });
}

function filterLocalArtists(
  artists: Artist[],
  filters?: { search?: string; category?: string; city?: string }
): Artist[] {
  let result = artists;
  if (filters?.category && filters.category !== 'All') {
    result = result.filter((a) => a.category === filters.category);
  }
  if (filters?.city && filters.city !== 'All Cities') {
    result = result.filter(
      (a) => a.city.toLowerCase() === filters.city?.toLowerCase()
    );
  }
  const q = filters?.search?.trim().toLowerCase();
  if (q) {
    result = result.filter(
      (a) =>
        a.stage_name.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.tagline.toLowerCase().includes(q) ||
        a.genres.some((g) => g.toLowerCase().includes(q))
    );
  }
  return result;
}

export async function fetchArtistById(artistId: string): Promise<Artist | null> {
  if (!isSupabaseConfigured) {
    return PREVIEW_ARTISTS.find((a) => a.id === artistId) ?? null;
  }

  const { data, error } = await supabase
    .from('artists')
    .select('*')
    .eq('id', artistId)
    .maybeSingle();

  if (error) throw error;
  return data as Artist | null;
}

export async function fetchMyArtistProfile(userId: string): Promise<Artist | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from('artists')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data as Artist | null;
}

export async function upsertMyArtistProfile(
  userId: string,
  payload: {
    stage_name: string;
    category: string;
    genres: string[];
    city: string;
    tagline: string;
    bio: string;
    base_price: number;
    price_label: string;
    is_available: boolean;
    cover_url?: string | null;
    avatar_url?: string | null;
  }
): Promise<Artist> {
  const existing = await fetchMyArtistProfile(userId);

  if (existing) {
    const { data, error } = await supabase
      .from('artists')
      .update(payload)
      .eq('id', existing.id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Artist;
  }

  const { data, error } = await supabase
    .from('artists')
    .insert({ user_id: userId, ...payload })
    .select('*')
    .single();
  if (error) throw error;
  return data as Artist;
}

export async function fetchArtistMedia(artistId: string): Promise<ArtistMedia[]> {
  if (!isSupabaseConfigured) {
    return PREVIEW_MEDIA[artistId] ?? [];
  }

  const { data, error } = await supabase
    .from('artist_media')
    .select('*')
    .eq('artist_id', artistId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as ArtistMedia[];
}

export async function addArtistMedia(payload: {
  artist_id: string;
  media_type: MediaType;
  title: string;
  media_url: string;
  caption?: string;
}): Promise<ArtistMedia> {
  const { data, error } = await supabase
    .from('artist_media')
    .insert({
      artist_id: payload.artist_id,
      media_type: payload.media_type,
      title: payload.title,
      media_url: payload.media_url,
      caption: payload.caption ?? '',
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as ArtistMedia;
}

export async function deleteArtistMedia(mediaId: string): Promise<void> {
  const { error } = await supabase.from('artist_media').delete().eq('id', mediaId);
  if (error) throw error;
}

export async function uploadImageToStorage(
  userId: string,
  base64Data: string,
  mimeType = 'image/jpeg',
  folder = 'gallery'
): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error('Connect your Supabase project in .env to upload media.');
  }

  const ext = mimeType.includes('png') ? 'png' : 'jpg';
  const filePath = `${userId}/${folder}_${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('stageconnect-media')
    .upload(filePath, decode(base64Data), {
      contentType: mimeType,
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from('stageconnect-media')
    .getPublicUrl(filePath);

  return data.publicUrl;
}

async function readLocalUriAsArrayBuffer(localUri: string): Promise<ArrayBuffer> {
  try {
    const file = new File(localUri);
    const data = await file.bytes();
    return data.buffer.slice(
      data.byteOffset,
      data.byteOffset + data.byteLength
    ) as ArrayBuffer;
  } catch {
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = () => {
        if (xhr.response instanceof ArrayBuffer) {
          resolve(xhr.response);
        } else {
          reject(new Error('Could not read audio bytes from selected file.'));
        }
      };
      xhr.onerror = () => {
        reject(new Error('Could not read audio file from device storage.'));
      };
      xhr.responseType = 'arraybuffer';
      xhr.open('GET', localUri, true);
      xhr.send(null);
    });
  }
}

export async function uploadAudioToStorage(
  userId: string,
  localUri: string,
  mimeType = 'audio/mp4',
  folder = 'tracks',
  fileName?: string
): Promise<string> {
  if (!isSupabaseConfigured) {
    throw new Error('Connect your Supabase project in .env to upload audio.');
  }

  const fileBytes = await readLocalUriAsArrayBuffer(localUri);
  const lower = (fileName || localUri).toLowerCase();
  const mime = mimeType.toLowerCase();
  const ext =
    mime.includes('mpeg') || mime.includes('mp3') || lower.endsWith('.mp3')
      ? 'mp3'
      : mime.includes('wav') || lower.endsWith('.wav')
      ? 'wav'
      : mime.includes('aac') || lower.endsWith('.aac')
      ? 'aac'
      : mime.includes('ogg') || lower.endsWith('.ogg')
      ? 'ogg'
      : 'm4a';

  const filePath = `${userId}/${folder}_${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('stageconnect-media')
    .upload(filePath, fileBytes, {
      contentType: mimeType || 'audio/mp4',
      upsert: true,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from('stageconnect-media')
    .getPublicUrl(filePath);

  return data.publicUrl;
}

// =============================================================================
// PLAYO-STYLE OPEN JAMS & CYPHERS
// =============================================================================
export async function fetchJams(filters?: {
  search?: string;
  jamType?: string;
  city?: string;
}): Promise<Jam[]> {
  if (!isSupabaseConfigured) {
    return filterLocalJams(PREVIEW_JAMS, filters);
  }
  const { data, error } = await supabase
    .from('jams')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return filterLocalJams((data ?? []) as Jam[], filters);
}

function filterLocalJams(
  jams: Jam[],
  filters?: { search?: string; jamType?: string; city?: string }
): Jam[] {
  let res = jams;
  if (filters?.jamType && filters.jamType !== 'All') {
    res = res.filter((j) => j.jam_type === filters.jamType);
  }
  if (filters?.city && filters.city !== 'All Cities') {
    res = res.filter(
      (j) => j.city.toLowerCase() === filters.city?.toLowerCase()
    );
  }
  const q = filters?.search?.trim().toLowerCase();
  if (q) {
    res = res.filter(
      (j) =>
        j.title.toLowerCase().includes(q) ||
        j.city.toLowerCase().includes(q) ||
        j.neighborhood.toLowerCase().includes(q) ||
        j.looking_for.toLowerCase().includes(q)
    );
  }
  return res;
}

export async function fetchJamById(jamId: string): Promise<Jam | null> {
  if (!isSupabaseConfigured) {
    return PREVIEW_JAMS.find((j) => j.id === jamId) ?? null;
  }
  const { data, error } = await supabase
    .from('jams')
    .select('*')
    .eq('id', jamId)
    .maybeSingle();
  if (error) throw error;
  return data as Jam | null;
}

export async function fetchJamParticipants(jamId: string): Promise<JamParticipant[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('jam_participants')
    .select('*')
    .eq('jam_id', jamId)
    .order('joined_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as JamParticipant[];
}

export async function fetchMyJoinedJamIds(userId: string): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('jam_participants')
    .select('jam_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((r: { jam_id: string }) => r.jam_id);
}

export async function createJam(payload: {
  hostId: string;
  hostName: string;
  title: string;
  jamType: JamType;
  neighborhood: string;
  city: string;
  dateTime: string;
  venueName: string;
  skillLevel: string;
  maxSpots: number;
  feeSplit: string;
  lookingFor: string;
  notes: string;
}): Promise<Jam> {
  const { data, error } = await supabase
    .from('jams')
    .insert({
      host_id: payload.hostId,
      host_name: payload.hostName,
      title: payload.title,
      jam_type: payload.jamType,
      neighborhood: payload.neighborhood,
      city: payload.city,
      date_time: payload.dateTime,
      venue_name: payload.venueName,
      skill_level: payload.skillLevel,
      max_spots: payload.maxSpots,
      spots_filled: 0,
      fee_split: payload.feeSplit,
      looking_for: payload.lookingFor,
      notes: payload.notes,
      status: 'open',
    })
    .select('*')
    .single();
  if (error) throw error;

  const created = data as Jam;
  await supabase.from('jam_participants').insert({
    jam_id: created.id,
    user_id: payload.hostId,
    participant_name: payload.hostName,
    skill_tag: 'Host',
  });
  return { ...created, spots_filled: Math.max(1, created.spots_filled) };
}

export async function joinJam(payload: {
  jam: Jam;
  userId: string;
  participantName: string;
  skillTag: string;
}): Promise<void> {
  const { error } = await supabase.from('jam_participants').insert({
    jam_id: payload.jam.id,
    user_id: payload.userId,
    participant_name: payload.participantName,
    skill_tag: payload.skillTag,
  });
  if (error) throw error;

  if (payload.jam.host_id && payload.jam.host_id !== payload.userId) {
    await supabase.from('notifications').insert({
      user_id: payload.jam.host_id,
      booking_id: null,
      title: `New Jammer Joined: ${payload.jam.title}`,
      body: `${payload.participantName} (${payload.skillTag}) grabbed a spot in your jam!`,
    });
  }
}

export async function leaveJam(jamId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('jam_participants')
    .delete()
    .eq('jam_id', jamId)
    .eq('user_id', userId);
  if (error) throw error;
}

// =============================================================================
// RAW DROPS, HYPES, COMMENTS & MENTOR CO-SIGNS (GULLY BOY LAYER)
// =============================================================================
export async function fetchRawDrops(
  search?: string,
  city?: string
): Promise<RawDrop[]> {
  if (!isSupabaseConfigured) return PREVIEW_DROPS;
  const { data, error } = await supabase
    .from('raw_drops')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;

  let list = (data ?? []) as RawDrop[];
  if (city && city !== 'All Cities') {
    list = list.filter((d) => d.city.toLowerCase() === city.toLowerCase());
  }
  const q = search?.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (d) =>
      d.title.toLowerCase().includes(q) ||
      d.artist_name.toLowerCase().includes(q) ||
      d.city.toLowerCase().includes(q) ||
      d.neighborhood.toLowerCase().includes(q) ||
      d.drop_type.toLowerCase().includes(q)
  );
}

export async function fetchMyHypedDropIds(userId: string): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('drop_hypes')
    .select('drop_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((r: { drop_id: string }) => r.drop_id);
}

export async function toggleDropHype(
  dropId: string,
  userId: string,
  currentlyHyped: boolean
): Promise<void> {
  if (currentlyHyped) {
    const { error } = await supabase
      .from('drop_hypes')
      .delete()
      .eq('drop_id', dropId)
      .eq('user_id', userId);
    if (error) throw error;
  } else {
    const { error } = await supabase
      .from('drop_hypes')
      .insert({ drop_id: dropId, user_id: userId });
    if (error) throw error;
  }
}

export async function createRawDrop(payload: {
  artistId: string | null;
  userId: string;
  artistName: string;
  dropType: DropType;
  title: string;
  neighborhood: string;
  city: string;
  description: string;
  mediaUrl: string | null;
}): Promise<RawDrop> {
  const { data, error } = await supabase
    .from('raw_drops')
    .insert({
      artist_id: payload.artistId,
      user_id: payload.userId,
      artist_name: payload.artistName,
      drop_type: payload.dropType,
      title: payload.title,
      neighborhood: payload.neighborhood,
      city: payload.city,
      description: payload.description,
      media_url: payload.mediaUrl,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as RawDrop;
}

export async function fetchDropComments(dropId: string): Promise<DropComment[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('drop_comments')
    .select('*')
    .eq('drop_id', dropId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as DropComment[];
}

export async function addDropComment(payload: {
  dropId: string;
  userId: string;
  authorName: string;
  authorRole: string;
  body: string;
}): Promise<DropComment> {
  const { data, error } = await supabase
    .from('drop_comments')
    .insert({
      drop_id: payload.dropId,
      user_id: payload.userId,
      author_name: payload.authorName,
      author_role: payload.authorRole,
      body: payload.body,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as DropComment;
}

export async function fetchArtistCoSigns(artistId: string): Promise<CoSign[]> {
  if (!isSupabaseConfigured) {
    return PREVIEW_COSIGNS.filter((c) => c.artist_id === artistId);
  }
  const { data, error } = await supabase
    .from('co_signs')
    .select('*')
    .eq('artist_id', artistId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as CoSign[];
}

export async function giveArtistCoSign(payload: {
  artist: Artist;
  mentorUserId: string;
  mentorName: string;
  mentorBadge: string;
  shoutout: string;
}): Promise<CoSign> {
  const { data, error } = await supabase
    .from('co_signs')
    .insert({
      artist_id: payload.artist.id,
      mentor_user_id: payload.mentorUserId,
      mentor_name: payload.mentorName,
      mentor_badge: payload.mentorBadge,
      shoutout: payload.shoutout,
    })
    .select('*')
    .single();
  if (error) throw error;

  if (payload.artist.user_id && payload.artist.user_id !== payload.mentorUserId) {
    await supabase.from('notifications').insert({
      user_id: payload.artist.user_id,
      booking_id: null,
      title: `You got Co-Signed by ${payload.mentorName}!`,
      body: `"${payload.shoutout}" — Stage 2 unlocked on your ApnaStage Journey!`,
    });
  }
  return data as CoSign;
}

// =============================================================================
// CREWS / SQUADS
// =============================================================================
export async function fetchCrews(): Promise<Crew[]> {
  if (!isSupabaseConfigured) return PREVIEW_CREWS;
  const { data, error } = await supabase
    .from('crews')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as Crew[];
}

export async function fetchMyCrewIds(userId: string): Promise<string[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('crew_members')
    .select('crew_id')
    .eq('user_id', userId);
  if (error) throw error;
  return (data ?? []).map((r: { crew_id: string }) => r.crew_id);
}

export async function fetchCrewMembers(crewId: string): Promise<CrewMember[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('crew_members')
    .select('*')
    .eq('crew_id', crewId);
  if (error) throw error;
  return (data ?? []) as CrewMember[];
}

export async function createCrew(payload: {
  name: string;
  city: string;
  vibe: string;
  bio: string;
  leaderId: string;
  leaderName: string;
}): Promise<Crew> {
  const { data, error } = await supabase
    .from('crews')
    .insert({
      name: payload.name,
      city: payload.city,
      vibe: payload.vibe,
      bio: payload.bio,
      leader_id: payload.leaderId,
      leader_name: payload.leaderName,
    })
    .select('*')
    .single();
  if (error) throw error;

  const created = data as Crew;
  await supabase.from('crew_members').insert({
    crew_id: created.id,
    user_id: payload.leaderId,
    member_name: payload.leaderName,
    role_tag: 'Founder',
  });
  return created;
}

export async function joinCrew(
  crewId: string,
  userId: string,
  memberName: string,
  roleTag: string
): Promise<void> {
  const { error } = await supabase.from('crew_members').insert({
    crew_id: crewId,
    user_id: userId,
    member_name: memberName,
    role_tag: roleTag,
  });
  if (error) throw error;
}

export async function leaveCrew(crewId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('crew_members')
    .delete()
    .eq('crew_id', crewId)
    .eq('user_id', userId);
  if (error) throw error;
}

// =============================================================================
// VENUES & STAGE / STUDIO CHANCES
// =============================================================================
export async function fetchVenues(search?: string): Promise<Venue[]> {
  if (!isSupabaseConfigured) return PREVIEW_VENUES;
  const { data, error } = await supabase
    .from('venues')
    .select('*')
    .order('price_per_hour', { ascending: true });
  if (error) throw error;
  const list = (data ?? []) as Venue[];
  const q = search?.trim().toLowerCase();
  if (!q) return list;
  return list.filter(
    (v) =>
      v.name.toLowerCase().includes(q) ||
      v.city.toLowerCase().includes(q) ||
      v.neighborhood.toLowerCase().includes(q) ||
      v.venue_type.toLowerCase().includes(q)
  );
}

export async function fetchStageChances(chanceType?: string): Promise<StageChance[]> {
  if (!isSupabaseConfigured) return PREVIEW_CHANCES;
  let query = supabase
    .from('stage_chances')
    .select('*')
    .order('created_at', { ascending: false });
  if (chanceType && chanceType !== 'All') {
    query = query.eq('chance_type', chanceType);
  }
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as StageChance[];
}

export async function createStageChance(payload: {
  hostId: string;
  hostName: string;
  title: string;
  chanceType: ChanceType;
  city: string;
  venueName: string;
  eventDate: string;
  rewardText: string;
  isPaid: boolean;
  slotsTotal: number;
  description: string;
}): Promise<StageChance> {
  const { data, error } = await supabase
    .from('stage_chances')
    .insert({
      host_id: payload.hostId,
      host_name: payload.hostName,
      title: payload.title,
      chance_type: payload.chanceType,
      city: payload.city,
      venue_name: payload.venueName,
      event_date: payload.eventDate,
      reward_text: payload.rewardText,
      is_paid: payload.isPaid,
      slots_total: payload.slotsTotal,
      description: payload.description,
    })
    .select('*')
    .single();
  if (error) throw error;
  return data as StageChance;
}

export async function applyToStageChance(payload: {
  chance: StageChance;
  applicantUserId: string;
  applicantName: string;
  artistId: string | null;
  pitchNote: string;
}): Promise<StageApplication> {
  const { data, error } = await supabase
    .from('stage_applications')
    .insert({
      chance_id: payload.chance.id,
      applicant_user_id: payload.applicantUserId,
      applicant_name: payload.applicantName,
      artist_id: payload.artistId,
      pitch_note: payload.pitchNote,
    })
    .select('*')
    .single();
  if (error) throw error;

  if (payload.chance.host_id && payload.chance.host_id !== payload.applicantUserId) {
    await supabase.from('notifications').insert({
      user_id: payload.chance.host_id,
      booking_id: null,
      title: `New Pitch: ${payload.chance.title}`,
      body: `${payload.applicantName} pitched for your ${payload.chance.chance_type}: "${payload.pitchNote}"`,
    });
  }
  return data as StageApplication;
}

export async function fetchMyApplications(userId: string): Promise<StageApplication[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('stage_applications')
    .select('*, chance:stage_chances(*)')
    .eq('applicant_user_id', userId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as StageApplication[];
}

// =============================================================================
// 4-STAGE "APNA TIME AAYEGA" JOURNEY CALCULATOR
// =============================================================================
export async function fetchMyJourneyProgress(
  userId: string | null,
  artistId: string | null
): Promise<JourneyProgress> {
  if (!isSupabaseConfigured || (!userId && !artistId)) {
    return {
      streetDone: false,
      coSignedDone: false,
      crewStudioDone: false,
      mainStageDone: false,
      completedCount: 0,
      currentLabel: 'Street / Raw Drop',
    };
  }

  const [dropsRes, jamsRes, coSignsRes, crewRes, appsRes, bookingsRes] =
    await Promise.all([
      artistId
        ? supabase
            .from('raw_drops')
            .select('id', { count: 'exact', head: true })
            .eq('artist_id', artistId)
        : Promise.resolve({ count: 0 }),
      userId
        ? supabase
            .from('jam_participants')
            .select('jam_id', { count: 'exact', head: true })
            .eq('user_id', userId)
        : Promise.resolve({ count: 0 }),
      artistId
        ? supabase
            .from('co_signs')
            .select('id', { count: 'exact', head: true })
            .eq('artist_id', artistId)
        : Promise.resolve({ count: 0 }),
      userId
        ? supabase
            .from('crew_members')
            .select('crew_id', { count: 'exact', head: true })
            .eq('user_id', userId)
        : Promise.resolve({ count: 0 }),
      userId
        ? supabase
            .from('stage_applications')
            .select('id, status, chance:stage_chances(chance_type)')
            .eq('applicant_user_id', userId)
        : Promise.resolve({ data: [] }),
      artistId
        ? supabase
            .from('bookings')
            .select('id, status')
            .eq('artist_id', artistId)
            .eq('status', 'confirmed')
        : Promise.resolve({ data: [] }),
    ]);

  const streetDone =
    ((dropsRes as { count?: number | null }).count ?? 0) > 0 ||
    ((jamsRes as { count?: number | null }).count ?? 0) > 0;
  const coSignedDone = ((coSignsRes as { count?: number | null }).count ?? 0) > 0;

  const apps = ((appsRes as { data?: Array<{ status: string; chance?: { chance_type?: string } | null }> | null }).data ?? []);
  const hasStudioApp = apps.some(
    (a) => a.chance?.chance_type === 'Studio Session'
  );
  const crewStudioDone =
    ((crewRes as { count?: number | null }).count ?? 0) > 0 || hasStudioApp;

  const hasConfirmedBooking =
    ((bookingsRes as { data?: unknown[] | null }).data ?? []).length > 0;
  const hasMainStageApp = apps.some(
    (a) =>
      a.chance?.chance_type === 'Main Stage' ||
      a.status === 'selected'
  );
  const mainStageDone = hasConfirmedBooking || hasMainStageApp;

  const completedCount = [
    streetDone,
    coSignedDone,
    crewStudioDone,
    mainStageDone,
  ].filter(Boolean).length;

  const currentLabel = mainStageDone
    ? 'Main Stage (Apna Time Aayega)'
    : crewStudioDone
    ? 'Crew & Studio Ready'
    : coSignedDone
    ? 'Co-Signed & Spotted'
    : 'Street / Raw Drop';

  return {
    streetDone,
    coSignedDone,
    crewStudioDone,
    mainStageDone,
    completedCount,
    currentLabel,
  };
}

// =============================================================================
// DIRECT BOOKINGS, NEGOTIATIONS & NOTIFICATIONS
// =============================================================================
export async function createBookingRequest(payload: {
  artist: Artist;
  organizerId: string;
  organizerName: string;
  eventTitle: string;
  eventDate: string;
  venue: string;
  offerAmount: number;
  notes: string;
}): Promise<Booking> {
  if (!isSupabaseConfigured) {
    throw new Error('Connect Supabase first to submit live booking requests.');
  }

  const { data: booking, error } = await supabase
    .from('bookings')
    .insert({
      artist_id: payload.artist.id,
      organizer_id: payload.organizerId,
      artist_user_id: payload.artist.user_id,
      event_title: payload.eventTitle,
      event_date: payload.eventDate,
      venue: payload.venue,
      initial_offer: payload.offerAmount,
      current_offer: payload.offerAmount,
      status: 'pending',
      notes: payload.notes,
    })
    .select('*')
    .single();

  if (error) throw error;

  const created = booking as Booking;

  await supabase.from('booking_messages').insert({
    booking_id: created.id,
    sender_id: payload.organizerId,
    sender_name: payload.organizerName,
    sender_role: 'organizer',
    message:
      payload.notes.trim() ||
      `Sent a booking request for ${payload.eventTitle} on ${payload.eventDate}.`,
    offer_amount: payload.offerAmount,
  });

  if (payload.artist.user_id && payload.artist.user_id !== payload.organizerId) {
    await supabase.from('notifications').insert({
      user_id: payload.artist.user_id,
      booking_id: created.id,
      title: `New Booking Request: ${payload.eventTitle}`,
      body: `${payload.organizerName} offered ₹${payload.offerAmount.toLocaleString('en-IN')} for ${payload.eventDate} at ${payload.venue}.`,
    });
  }

  return created;
}

export async function fetchMyBookings(userId: string): Promise<Booking[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('bookings')
    .select(
      `
      *,
      artist:artists(id, stage_name, category, city, avatar_url, base_price),
      organizer:profiles!bookings_organizer_id_fkey(id, full_name, city, email)
    `
    )
    .or(`organizer_id.eq.${userId},artist_user_id.eq.${userId}`)
    .order('updated_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as Booking[];
}

export async function fetchBookingById(bookingId: string): Promise<Booking | null> {
  if (!isSupabaseConfigured) return null;

  const { data, error } = await supabase
    .from('bookings')
    .select(
      `
      *,
      artist:artists(id, stage_name, category, city, avatar_url, base_price),
      organizer:profiles!bookings_organizer_id_fkey(id, full_name, city, email)
    `
    )
    .eq('id', bookingId)
    .maybeSingle();

  if (error) throw error;
  return data as Booking | null;
}

export async function fetchBookingMessages(
  bookingId: string
): Promise<BookingMessage[]> {
  if (!isSupabaseConfigured) return [];

  const { data, error } = await supabase
    .from('booking_messages')
    .select('*')
    .eq('booking_id', bookingId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as BookingMessage[];
}

export async function sendNegotiationMessage(payload: {
  booking: Booking;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  offerAmount: number | null;
}): Promise<BookingMessage> {
  const { data, error } = await supabase
    .from('booking_messages')
    .insert({
      booking_id: payload.booking.id,
      sender_id: payload.senderId,
      sender_name: payload.senderName,
      sender_role: payload.senderRole,
      message: payload.message,
      offer_amount: payload.offerAmount,
    })
    .select('*')
    .single();

  if (error) throw error;

  const nextStatus: BookingStatus =
    payload.booking.status === 'pending' || payload.offerAmount !== null
      ? 'negotiating'
      : payload.booking.status;

  const updateFields: Partial<Booking> = {
    status: nextStatus,
  };
  if (payload.offerAmount !== null) {
    updateFields.current_offer = payload.offerAmount;
  }

  await supabase.from('bookings').update(updateFields).eq('id', payload.booking.id);

  const recipientId =
    payload.senderId === payload.booking.organizer_id
      ? payload.booking.artist_user_id
      : payload.booking.organizer_id;

  if (recipientId && recipientId !== payload.senderId) {
    const offerText =
      payload.offerAmount !== null
        ? ` (Counter-offer: ₹${payload.offerAmount.toLocaleString('en-IN')})`
        : '';
    await supabase.from('notifications').insert({
      user_id: recipientId,
      booking_id: payload.booking.id,
      title: `Negotiation update: ${payload.booking.event_title}`,
      body: `${payload.senderName}: ${payload.message}${offerText}`,
    });
  }

  return data as BookingMessage;
}

export async function updateBookingStatus(payload: {
  booking: Booking;
  status: BookingStatus;
  actorId: string;
  actorName: string;
}): Promise<Booking> {
  const { data, error } = await supabase
    .from('bookings')
    .update({ status: payload.status })
    .eq('id', payload.booking.id)
    .select('*')
    .single();

  if (error) throw error;

  const actorRole: UserRole =
    payload.actorId === payload.booking.organizer_id ? 'organizer' : 'artist';

  const statusLabel =
    payload.status === 'confirmed'
      ? `Confirmed the booking at ₹${payload.booking.current_offer.toLocaleString('en-IN')}!`
      : payload.status === 'declined'
      ? 'Declined the booking request.'
      : 'Cancelled the booking request.';

  await supabase.from('booking_messages').insert({
    booking_id: payload.booking.id,
    sender_id: payload.actorId,
    sender_name: payload.actorName,
    sender_role: actorRole,
    message: statusLabel,
    offer_amount: null,
  });

  const recipientId =
    payload.actorId === payload.booking.organizer_id
      ? payload.booking.artist_user_id
      : payload.booking.organizer_id;

  if (recipientId && recipientId !== payload.actorId) {
    await supabase.from('notifications').insert({
      user_id: recipientId,
      booking_id: payload.booking.id,
      title: `Booking ${payload.status.toUpperCase()}: ${payload.booking.event_title}`,
      body: `${payload.actorName} ${statusLabel.toLowerCase()}`,
    });
  }

  return data as Booking;
}

export async function fetchNotifications(userId: string): Promise<NotificationItem[]> {
  if (!isSupabaseConfigured) return [];
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return (data ?? []) as NotificationItem[];
}

export async function markNotificationRead(id: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', id);
  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  if (!isSupabaseConfigured) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}
