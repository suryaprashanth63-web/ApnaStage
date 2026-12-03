export const Colors = {
  // Theme: Obsidian & Burnished Stage Gold (Neutral dark studio + warm spotlight)
  background: '#0B0B0E',
  surface: '#16161B',
  surfaceElevated: '#222229',
  surfaceTile: '#2B2B34',

  primary: '#E59A3C', // Burnished Stage Gold
  primaryLight: '#F3B768',
  primaryDark: '#B87320',
  primarySoft: 'rgba(229, 154, 60, 0.15)',

  volt: '#E59A3C',
  voltSoft: 'rgba(229, 154, 60, 0.15)',

  // Harmonized palette tokens
  ghost: '#F5F5F7',
  mauve: '#9E9EA9',
  bieber: '#E59A3C',
  graphite: '#2C2C35',
  border: '#2C2C35',
  borderSubtle: 'rgba(255, 255, 255, 0.08)',

  accent: '#E59A3C',
  accentGold: '#E59A3C',
  accentSoft: 'rgba(229, 154, 60, 0.15)',

  success: '#22C55E',
  successSoft: 'rgba(34, 197, 94, 0.16)',
  warning: '#E59A3C',
  warningSoft: 'rgba(229, 154, 60, 0.15)',
  danger: '#EF4444',
  dangerSoft: 'rgba(239, 68, 68, 0.16)',
  info: '#38BDF8',
  infoSoft: 'rgba(56, 189, 248, 0.16)',

  text: '#E5E5EA',
  textBright: '#F5F5F7',
  textSecondary: '#9E9EA9',
  textMuted: '#8E8E98',
  white: '#FFFFFF',
  black: '#0B0B0E',
};

export const ARTIST_CATEGORIES = [
  'All',
  'Beatboxer',
  'Rapper / MC',
  'Singer',
  'Producer / Beatmaker',
  'Live Band',
  'DJ',
  'Spoken Word',
] as const;

export const JAM_TYPES = [
  'All',
  'Beatbox',
  'Cypher',
  'Beat Session',
  'Band Practice',
] as const;

export const COLLAB_TYPES = [
  'Feature / Verse',
  'Beat / Stem Swap',
  'Cypher / Live Reel',
  'Studio Session',
  'Duo Battle / Set',
] as const;

export const CHANCE_TYPES = [
  'All',
  'Open Mic',
  'Beatbox Battle',
  'Cypher Battle',
  'Studio Session',
  'Main Stage',
] as const;

export const CITIES = [
  'All Cities',
  'Bengaluru',
  'Mumbai',
  'Delhi',
  'Hyderabad',
  'Pune',
  'Chennai',
  'Kolkata',
  'Chandigarh',
  'Jaipur',
  'Kochi',
] as const;

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatActiveStatus(
  lastActiveAt?: string | null,
  fallbackUpdatedAt?: string | null
): { isOnline: boolean; label: string } {
  const ts = lastActiveAt || fallbackUpdatedAt;
  if (!ts) return { isOnline: false, label: 'Offline' };
  const ms = new Date(ts).getTime();
  if (Number.isNaN(ms)) return { isOnline: false, label: 'Offline' };

  const diffMin = Math.floor((Date.now() - ms) / 60000);
  if (diffMin < 5) return { isOnline: true, label: 'Active now' };
  if (diffMin < 60) return { isOnline: false, label: `Active ${diffMin}m ago` };
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return { isOnline: false, label: `Active ${diffHr}h ago` };
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays <= 7) return { isOnline: false, label: `Active ${diffDays}d ago` };
  return { isOnline: false, label: 'Active recently' };
}

export function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (typeof err === 'string' && err.trim()) return err;
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = (err as { message?: unknown }).message;
    if (typeof msg === 'string' && msg.trim()) return msg;
  }
  return fallback;
}
