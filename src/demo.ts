// Demo mode: simulated people nearby, for trying Offbeat alone and for the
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
  hereFor: string[];
  bio: string;
  prompts: { q: string; a: string }[];
  /** Chance they like you back. */
  into: number;
};

// Photo i belongs to SEEDS[i]. Genders follow how each photo's subject
// presents; they're made-up profiles, not claims about the people pictured.
const SEEDS: Seed[] = [
  { name: 'Maya', age: 26, gender: 'w', showMe: ['m', 'x'], hereFor: ['Peggy Gou', 'Floating Points'], bio: 'Here for the 2am set and the sunrise after it.', prompts: [{ q: 'Find me at the', a: 'front left, always front left' }], into: 0.8 },
  { name: 'Theo', age: 29, gender: 'm', showMe: ['w'], hereFor: ['Bicep', 'Four Tet', 'Fred again..'], bio: 'Synth nerd. Will explain modular if you let me.', prompts: [{ q: 'Best gig of my life', a: 'Bicep live at Ally Pally, 2022' }], into: 0.6 },
  { name: 'Rio', age: 31, gender: 'x', showMe: ['w', 'm', 'x'], hereFor: ['Charli xcx', 'SOPHIE'], bio: 'Glitter is a lifestyle.', prompts: [{ q: 'Ask me about', a: 'my sunglasses collection' }], into: 0.7 },
  { name: 'Sasha', age: 25, gender: 'w', showMe: ['w', 'x'], hereFor: ['Kaytranada', 'Jamie xx'], bio: 'Dancer by day, also dancer by night.', prompts: [{ q: 'The set I’d cry at', a: 'Jamie xx, every time' }], into: 0.9 },
  { name: 'Dev', age: 28, gender: 'm', showMe: ['w', 'm'], hereFor: ['Fred again..', 'Overmono'], bio: 'Lost my group three songs ago. Help.', prompts: [{ q: 'My festival survival kit', a: 'earplugs, a poncho and blind optimism' }], into: 0.5 },
  { name: 'Lena', age: 30, gender: 'w', showMe: ['m'], hereFor: ['Caribou', 'Bonobo'], bio: 'Glasses on, bass up.', prompts: [{ q: 'After the encore, I', a: 'find the nearest falafel' }], into: 0.4 },
  { name: 'Kofi', age: 27, gender: 'm', showMe: ['w'], hereFor: ['Burna Boy', 'Little Simz'], bio: 'Plaid shirts and good vibes only.', prompts: [{ q: 'Find me at the', a: 'second stage, by the speakers' }], into: 0.7 },
  { name: 'Ines', age: 24, gender: 'w', showMe: ['m', 'w'], hereFor: ['Fred again..', 'Skrillex', 'Four Tet'], bio: 'Arms up for the whole set.', prompts: [{ q: 'Best gig of my life', a: 'this one, hopefully' }], into: 0.8 },
  { name: 'Jules', age: 33, gender: 'x', genderLabel: 'genderqueer', showMe: ['w', 'm', 'x'], hereFor: ['Róisín Murphy', 'Arca'], bio: 'Red lipstick, green lasers.', prompts: [{ q: 'Ask me about', a: 'the best drag brunch in town' }], into: 0.6 },
  { name: 'Marco', age: 32, gender: 'm', showMe: ['w'], hereFor: ['Peggy Gou', 'Honey Dijon'], bio: 'House music, home cooking.', prompts: [{ q: 'After the encore, I', a: 'cook for whoever is still awake' }], into: 0.5 },
  { name: 'Ada', age: 27, gender: 'w', showMe: ['m', 'x'], hereFor: ['Little Simz', 'Sault'], bio: 'Leather jacket, soft heart.', prompts: [{ q: 'The set I’d cry at', a: 'Sault, if they ever play live' }], into: 0.7 },
  { name: 'Arjun', age: 29, gender: 'm', showMe: ['w', 'm'], hereFor: ['Anyma', 'Bicep'], bio: 'Will hold your drink while you dance.', prompts: [{ q: 'My festival survival kit', a: 'portable charger for the whole crew' }], into: 0.9 },
  { name: 'Noor', age: 26, gender: 'w', showMe: ['w', 'm', 'x'], hereFor: ['Jamie xx', 'Romy'], bio: 'Curls, chaos, good company.', prompts: [{ q: 'Find me at the', a: 'glitter tent' }], into: 0.6 },
  { name: 'Sam', age: 41, gender: 'm', showMe: ['w', 'm'], hereFor: ['Underworld', 'Leftfield'], bio: 'Been raving since before you were born. Still going.', prompts: [{ q: 'Best gig of my life', a: 'Underworld, Glastonbury 1999' }], into: 0.5 },
  { name: 'Remi', age: 28, gender: 'x', showMe: ['w', 'm', 'x'], hereFor: ['Moderat', 'Bonobo'], bio: 'Locs, lasers and long conversations.', prompts: [{ q: 'Ask me about', a: 'the record I’m making' }], into: 0.7 },
  { name: 'Freya', age: 30, gender: 'w', showMe: ['m'], hereFor: ['Caribou', 'Fred again..'], bio: 'Mostly here for the visuals.', prompts: [{ q: 'After the encore, I', a: 'sit on the hill and watch everyone leave' }], into: 0.6 },
];

const REPLIES = [
  'haha yes',
  'where are you right now?',
  'omg same',
  'ok that’s actually so good',
  'I’m by the big screen near the bar',
  'want to catch the next set together?',
  'I lost my group again lol',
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
    hereFor: s.hereFor,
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
          if (seed.into >= 0.6) from({ k: 'like' }, 1200 + i * 150);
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

/** Starts (or stops) the simulated crowd. */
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
    if (s.into >= 0.85) {
      const r = relStore.get()[PREFIX + i];
      if (!r?.theyLiked && !r?.unmatchedAt) receive(PREFIX + i, { k: 'like' });
    }
  });

  // People arrive a few at a time, like a crowd filling in.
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
