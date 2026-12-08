// Demo mode: simulated people nearby, for trying Plus One alone and for the
// prototype. They go through the same stores and transport seam as real
// peers: cards arrive, signal strength drifts, some like you back, they reply
// to chat and accept finder requests. Names and details are made up; the
// photos are Unsplash photos of other people (see THIRD_PARTY_NOTICES.md).

import type { ImageSourcePropType } from 'react-native';
import { DEMO_PHOTOS } from './demoPhotos';
import { setFakeTransport, receive, reportDelivery } from './net';
import { removePeers, sawCard, sawRssi, upsertPeer } from './peers';
import { cardOf, type Gender, type Profile } from './model';
import { relStore } from './likes';
import { forgetThread } from './chat';

type Seed = {
  name: string;
  age: number;
  gender: Gender;
  genderLabel?: string;
  showMe: Gender[];
  interests: string[];
  bio: string;
  prompts: { q: string; a: string }[];
  /** Chance they like you back. */
  likesBack: number;
};

// Photo i belongs to SEEDS[i]. Genders follow how each photo's subject
// presents; they're made-up profiles, not claims about the people pictured.
const SEEDS: Seed[] = [
  { name: 'Maya', age: 26, gender: 'w', showMe: ['m', 'x'], interests: ['Natural wine', 'Film photography'], bio: 'Usually the one with a book and a cold brew in the corner.', prompts: [{ q: 'My ideal first date', a: 'a flea market, then wherever we end up for lunch' }], likesBack: 0.8 },
  { name: 'Theo', age: 29, gender: 'm', showMe: ['w'], interests: ['Synths', 'Bouldering', 'Ramen'], bio: 'Will explain modular synths if you let me. You probably shouldn’t.', prompts: [{ q: 'I’m weirdly good at', a: 'finding the best table in any café' }], likesBack: 0.6 },
  { name: 'Rio', age: 31, gender: 'x', showMe: ['w', 'm', 'x'], interests: ['Thrifting', 'Karaoke'], bio: 'Glitter is a lifestyle.', prompts: [{ q: 'Ask me about', a: 'my sunglasses collection' }], likesBack: 0.7 },
  { name: 'Sasha', age: 25, gender: 'w', showMe: ['w', 'x'], interests: ['Dance classes', 'Brunch'], bio: 'Dancer by day, brunch enthusiast on weekends.', prompts: [{ q: 'A perfect Sunday', a: 'long brunch, longer walk' }], likesBack: 0.9 },
  { name: 'Dev', age: 28, gender: 'm', showMe: ['w', 'm'], interests: ['Board games', 'Running'], bio: 'Lost at the self-checkout again. Help.', prompts: [{ q: 'The way to win me over', a: 'challenge me to Catan and let me lose gracefully' }], likesBack: 0.5 },
  { name: 'Lena', age: 30, gender: 'w', showMe: ['m'], interests: ['Pottery', 'Sci-fi'], bio: 'Glasses on, tea in hand.', prompts: [{ q: 'Find me most weekends at', a: 'the pottery studio, covered in clay' }], likesBack: 0.4 },
  { name: 'Kofi', age: 27, gender: 'm', showMe: ['w'], interests: ['Football', 'Cooking', 'Afrobeats'], bio: 'Plaid shirts and good vibes only.', prompts: [{ q: 'My ideal first date', a: 'street food and a walk with no plan' }], likesBack: 0.7 },
  { name: 'Ines', age: 24, gender: 'w', showMe: ['m', 'w'], interests: ['Cinema', 'Swimming', 'Poetry'], bio: 'Front row at every film, back row at every party.', prompts: [{ q: 'Ask me about', a: 'the film I’ve seen eleven times' }], likesBack: 0.8 },
  { name: 'Jules', age: 33, gender: 'x', genderLabel: 'genderqueer', showMe: ['w', 'm', 'x'], interests: ['Drag brunch', 'Vintage'], bio: 'Red lipstick, strong opinions about pastry.', prompts: [{ q: 'I’m weirdly good at', a: 'guessing what you’ll order' }], likesBack: 0.6 },
  { name: 'Marco', age: 32, gender: 'm', showMe: ['w'], interests: ['Cooking', 'Cycling'], bio: 'I will cook for you. That’s the whole pitch.', prompts: [{ q: 'A perfect Sunday', a: 'market in the morning, pasta from scratch by night' }], likesBack: 0.5 },
  { name: 'Ada', age: 27, gender: 'w', showMe: ['m', 'x'], interests: ['Vinyl', 'Hiking'], bio: 'Leather jacket, soft heart.', prompts: [{ q: 'The way to win me over', a: 'a good playlist and a better coffee' }], likesBack: 0.7 },
  { name: 'Arjun', age: 29, gender: 'm', showMe: ['w', 'm'], interests: ['Cricket', 'Street food', 'Chess'], bio: 'Will hold your coffee while you tie your shoe.', prompts: [{ q: 'Find me most weekends at', a: 'the park with a chess board' }], likesBack: 0.9 },
  { name: 'Noor', age: 26, gender: 'w', showMe: ['w', 'm', 'x'], interests: ['Bookshops', 'Yoga'], bio: 'Curls, chaos, good company.', prompts: [{ q: 'My ideal first date', a: 'a bookshop where we pick a book for each other' }], likesBack: 0.6 },
  { name: 'Sam', age: 41, gender: 'm', showMe: ['w', 'm'], interests: ['Gardening', 'Jazz'], bio: 'Grows his own tomatoes and isn’t quiet about it.', prompts: [{ q: 'Ask me about', a: 'the tomato that won a prize' }], likesBack: 0.5 },
  { name: 'Remi', age: 28, gender: 'x', showMe: ['w', 'm', 'x'], interests: ['Music production', 'Coffee'], bio: 'Locs, headphones and long conversations.', prompts: [{ q: 'I’m weirdly good at', a: 'naming the song in a café in two notes' }], likesBack: 0.7 },
  { name: 'Freya', age: 30, gender: 'w', showMe: ['m'], interests: ['Galleries', 'Sea swimming'], bio: 'Mostly here for the view.', prompts: [{ q: 'A perfect Sunday', a: 'a cold swim, then a long lunch' }], likesBack: 0.6 },
];

const REPLIES = [
  'haha yes',
  'where are you right now?',
  'omg same',
  'ok that’s actually so good',
  'I’m by the window, green jacket',
  'want to grab a coffee while we’re both here?',
  'ok I’m slightly nervous now lol',
  'that’s the best thing I’ve heard all day',
  'coming over 👀',
];

const PREFIX = 'off1demo';
export const isDemoId = (id: string) => id.startsWith(PREFIX);

const demoIndex = (id: string) => Number(id.slice(PREFIX.length));

/** The bundled photo for a demo person. */
export function demoPhoto(id: string): ImageSourcePropType | undefined {
  return isDemoId(id) ? DEMO_PHOTOS[demoIndex(id)] : undefined;
}

function profileOf(i: number, t: number): Profile {
  const s = SEEDS[i];
  return {
    id: PREFIX + i,
    name: s.name,
    age: s.age,
    gender: s.gender,
    genderLabel: s.genderLabel,
    showMe: s.showMe,
    interests: s.interests,
    bio: s.bio,
    prompts: s.prompts,
    updatedAt: t,
  };
}

const later = (ms: number, f: () => void) => {
  const t = setTimeout(f, ms);
  timers.add(t);
};
const timers = new Set<ReturnType<typeof setTimeout>>();
let ticker: ReturnType<typeof setInterval> | undefined;
let msgSeq = 0;

function fakeTransport(i: number) {
  const id = PREFIX + i;
  const seed = SEEDS[i];
  const from = (e: Parameters<typeof receive>[1], ms: number) =>
    later(ms, () => receive(id, e));
  return {
    fetchProfile: async () => {
      // Feel like Bluetooth: a profile with a photo takes a few seconds.
      await new Promise(r => later(600 + Math.random() * 1800, () => r(null)));
      return JSON.stringify(profileOf(i, 1));
    },
    send: async (_to: string, e: Parameters<typeof receive>[1]) => {
      // Unique across launches: chat drops a reply id it has seen before.
      const sdkId = `demo-${Date.now().toString(36)}-${++msgSeq}`;
      later(400, () => reportDelivery(sdkId, 'delivered'));
      switch (e.k) {
        case 'like':
          // Deterministic per person, so a demo is repeatable.
          if (seed.likesBack >= 0.6) from({ k: 'like' }, 1200 + i * 150);
          break;
        case 'chat':
        case 'contact':
          from({ k: 'read', upTo: e.id }, 1500);
          from(
            {
              k: 'chat',
              id: `r${sdkId}`,
              text: REPLIES[(msgSeq + i) % REPLIES.length],
            },
            3500 + Math.random() * 3000,
          );
          break;
        case 'find_grant':
          from({ k: 'find_grant', ms: 30 * 60 * 1000 }, 2000);
          break;
      }
      return sdkId;
    },
  };
}

/** Starts (or stops) the simulated people nearby. */
export function setDemo(on: boolean) {
  timers.forEach(clearTimeout);
  timers.clear();
  if (ticker) clearInterval(ticker);
  ticker = undefined;
  const ids = SEEDS.map((_, i) => PREFIX + i);
  if (!on) {
    ids.forEach(id => setFakeTransport(id, undefined));
    removePeers(ids);
    return;
  }

  // Liked-you-first people, so a like can match at once.
  SEEDS.forEach((s, i) => {
    setFakeTransport(PREFIX + i, fakeTransport(i));
    if (s.likesBack >= 0.85) {
      const r = relStore.get()[PREFIX + i];
      if (!r?.theyLiked && !r?.unmatchedAt) receive(PREFIX + i, { k: 'like' });
    }
  });

  // People arrive a few at a time, like a room filling up.
  SEEDS.forEach((_, i) => {
    later(300 + i * 420, () => {
      const p = profileOf(i, 1);
      const card = { ...cardOf(p), photoHash: 'demo' };
      const hops = i % 4 === 3 ? 1 + (i % 3) : 0;
      sawCard(card, hops);
      if (hops === 0) sawRssi(card.id, -50 - ((i * 7) % 40));
    });
  });

  // Signal strength drifts, as people move around.
  ticker = setInterval(() => {
    ids.forEach((id, i) =>
      upsertPeer(id, p => {
        if (!p) return p;
        const now = Date.now();
        if (p.hops > 0) return { ...p, lastSeen: now };
        const wobble = Math.sin(now / 9000 + i) * 12;
        return { ...p, rssi: Math.round(-66 + wobble - (i % 5) * 3), lastSeen: now };
      }),
    );
  }, 1000);
}

/** Demo people have bundled photos instead of fetched ones. */
export function isDemoPhotoHash(h: string | undefined) {
  return h === 'demo';
}

export const DEMO_COUNT = SEEDS.length;

/** Wipes demo relationships and chats (keeps real ones). */
export function resetDemo() {
  const ids = SEEDS.map((_, i) => PREFIX + i);
  relStore.set(prev => {
    const next = { ...prev };
    ids.forEach(id => delete next[id]);
    return next;
  });
  ids.forEach(forgetThread);
}
