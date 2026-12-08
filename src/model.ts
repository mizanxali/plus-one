// Pure data model: profiles, the public card, the two-way filter and distance
// labels. No React Native imports, so `node --test` can run it.

export type Gender = 'w' | 'm' | 'x'; // woman, man, non-binary

export const GENDERS: { id: Gender; label: string; plural: string }[] = [
  { id: 'w', label: 'Woman', plural: 'Women' },
  { id: 'm', label: 'Man', plural: 'Men' },
  { id: 'x', label: 'Non-binary', plural: 'Non-binary people' },
];

export type Prompt = { q: string; a: string };

/** Everything a person shares with people nearby. */
export type Profile = {
  id: string; // off1… address
  name: string;
  age: number;
  gender: Gender;
  /** Optional words the person uses for themselves, shown instead of the label. */
  genderLabel?: string;
  /** Who they want to see. */
  showMe: Gender[];
  /** Up to 3 things they're into, in their own words. */
  interests: string[];
  bio?: string;
  prompts?: Prompt[];
  /** base64 JPEG, ~320 px wide, ~20 KB. */
  photo?: string;
  updatedAt: number;
};

/**
 * The public card every phone advertises through service discovery. Small, so
 * it spreads quickly; signed by the SDK, not encrypted, so public fields only.
 */
export type Card = {
  id: string;
  name: string;
  age: number;
  gender: Gender;
  genderLabel?: string;
  showMe: Gender[];
  interests: string[];
  photoHash?: string;
  updatedAt: number;
};

export const CARD_VERSION = '1';
export const MAX_INTERESTS = 3;
export const MAX_NAME = 24;
export const MAX_INTEREST = 32;
export const MAX_BIO = 240;
export const MAX_ANSWER = 120;
export const MIN_AGE = 18;
export const MAX_AGE = 99;

/** djb2, base36. Enough to notice a changed photo; not a security hash. */
/* eslint-disable no-bitwise */
export function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}
/* eslint-enable no-bitwise */

const clip = (s: string, n: number) => s.trim().slice(0, n);
const isGender = (g: unknown): g is Gender => g === 'w' || g === 'm' || g === 'x';

export function cardOf(p: Profile): Card {
  return {
    id: p.id,
    name: p.name,
    age: p.age,
    gender: p.gender,
    genderLabel: p.genderLabel,
    showMe: p.showMe,
    interests: p.interests,
    photoHash: p.photo ? hash(p.photo) : undefined,
    updatedAt: p.updatedAt,
  };
}

/** Card → service capabilities (string map with short keys). */
export function toCapabilities(c: Card): Record<string, string> {
  const caps: Record<string, string> = {
    v: CARD_VERSION,
    n: clip(c.name, MAX_NAME),
    a: String(c.age),
    g: c.gender,
    s: c.showMe.join(''),
    i: c.interests
      .slice(0, MAX_INTERESTS)
      .map(a => clip(a, MAX_INTEREST).replace(/\|/g, '/'))
      .join('|'),
    t: String(c.updatedAt),
  };
  if (c.genderLabel) caps.gl = clip(c.genderLabel, MAX_NAME);
  if (c.photoHash) caps.ph = c.photoHash;
  return caps;
}

/**
 * Capabilities → card. Returns undefined for anything malformed or under 18:
 * every field comes from another phone and is untrusted.
 */
export function fromCapabilities(
  id: string,
  caps: Record<string, string> | undefined,
): Card | undefined {
  if (!caps || caps.v !== CARD_VERSION) return undefined;
  const age = Number(caps.a);
  const name = clip(caps.n ?? '', MAX_NAME);
  if (!name || !Number.isInteger(age) || age < MIN_AGE || age > MAX_AGE) return undefined;
  if (!isGender(caps.g)) return undefined;
  const showMe = [...new Set((caps.s ?? '').split(''))].filter(isGender);
  return {
    id,
    name,
    age,
    gender: caps.g,
    genderLabel: caps.gl ? clip(caps.gl, MAX_NAME) : undefined,
    showMe,
    interests: (caps.i ?? '')
      .split('|')
      .map(a => clip(a, MAX_INTEREST))
      .filter(Boolean)
      .slice(0, MAX_INTERESTS),
    photoHash: caps.ph || undefined,
    updatedAt: Number(caps.t) || 0,
  };
}

/**
 * Validates a full profile received from `id`. A peer can only describe
 * itself, and its fields are clipped like the card's.
 */
export function sanitizeProfile(id: string, raw: unknown): Profile | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const p = raw as Partial<Profile>;
  if (p.id !== id) return undefined;
  const card = fromCapabilities(
    id,
    toCapabilities({
      id,
      name: String(p.name ?? ''),
      age: Number(p.age),
      gender: p.gender as Gender,
      genderLabel: p.genderLabel ? String(p.genderLabel) : undefined,
      showMe: Array.isArray(p.showMe) ? (p.showMe as Gender[]) : [],
      interests: Array.isArray(p.interests) ? p.interests.map(String) : [],
      updatedAt: Number(p.updatedAt) || 0,
    }),
  );
  if (!card) return undefined;
  const prompts = Array.isArray(p.prompts)
    ? p.prompts
        .slice(0, 2)
        .filter(x => x && typeof x.q === 'string' && typeof x.a === 'string')
        .map(x => ({ q: clip(x.q, MAX_ANSWER), a: clip(x.a, MAX_ANSWER) }))
        .filter(x => x.a)
    : undefined;
  const photo =
    typeof p.photo === 'string' && /^[A-Za-z0-9+/=]+$/.test(p.photo) && p.photo.length < 60_000
      ? p.photo
      : undefined;
  return {
    ...card,
    bio: p.bio ? clip(String(p.bio), MAX_BIO) : undefined,
    prompts,
    photo,
  };
}

/** Both people would want to see each other. */
export function mutualInterest(
  me: Pick<Card, 'gender' | 'showMe'>,
  them: Pick<Card, 'gender' | 'showMe'>,
): boolean {
  return me.showMe.includes(them.gender) && them.showMe.includes(me.gender);
}

export function genderText(c: Pick<Card, 'gender' | 'genderLabel'>): string {
  return c.genderLabel || GENDERS.find(g => g.id === c.gender)!.label;
}

export type Distance = 'close' | 'nearby' | 'far';

/**
 * Fuzzy distance for the feed. Signal strength is only known for direct
 * Bluetooth links; anyone reached through other phones is "further away".
 */
export function distanceOf(rssi: number | undefined, hops: number): Distance {
  if (hops > 0 || rssi == null) return 'far';
  if (rssi >= -60) return 'close';
  if (rssi >= -80) return 'nearby';
  return 'far';
}

export const DISTANCE_LABEL: Record<Distance, string> = {
  close: 'close',
  nearby: 'nearby',
  far: 'further away',
};

export const DISTANCE_RANK: Record<Distance, number> = { close: 0, nearby: 1, far: 2 };

export const PROMPT_QUESTIONS = [
  'My ideal first date',
  'Find me most weekends at',
  'I’m weirdly good at',
  'The way to win me over',
  'Ask me about',
  'A perfect Sunday',
];
