// People nearby: their public cards (from service discovery), signal strength,
// and full profiles fetched in the background, nearest first.

import { useMemo } from 'react';
import { createStore, storage, useStore } from './store';
import { fetchProfileJson } from './net';
import {
  distanceOf,
  DISTANCE_RANK,
  hash,
  mutualInterest,
  sanitizeProfile,
  type Card,
  type Distance,
  type Profile,
} from './model';
import { myCard } from './me';

export type Peer = {
  card: Card;
  /** 0 = direct link; more = reached through other phones. */
  hops: number;
  /** Smoothed dBm, direct Bluetooth links only. */
  rssi?: number;
  lastSeen: number;
};

export const STALE_MS = 90_000;

export const peerStore = createStore<Record<string, Peer>>({});

/** Bumped when a cached profile changes, so views re-read it. */
export const profileVersion = createStore(0);

export const distanceOfPeer = (p: Peer): Distance => distanceOf(p.rssi, p.hops);

export function upsertPeer(
  id: string,
  f: (p: Peer | undefined) => Peer | undefined,
) {
  peerStore.set(prev => {
    const next = f(prev[id]);
    if (!next) return prev;
    return { ...prev, [id]: next };
  });
}

export function removePeers(ids: string[]) {
  if (!ids.length) return;
  peerStore.set(prev => {
    const next = { ...prev };
    ids.forEach(id => delete next[id]);
    return next;
  });
}

/** A card was discovered (or rediscovered). */
export function sawCard(card: Card, hops: number) {
  upsertPeer(card.id, p => ({
    card,
    hops,
    rssi: hops === 0 ? p?.rssi : undefined,
    lastSeen: Date.now(),
  }));
  prefetch(card);
}

/** A signal-strength sample from a direct Bluetooth link. */
export function sawRssi(id: string, rssi: number) {
  upsertPeer(
    id,
    p =>
      p && {
        ...p,
        hops: 0,
        // EMA: raw BLE RSSI swings ±8 dB between samples.
        rssi: p.rssi == null ? rssi : Math.round(p.rssi * 0.7 + rssi * 0.3),
        lastSeen: Date.now(),
      },
  );
}

export function dropStale(now = Date.now()) {
  const peers = peerStore.get();
  removePeers(Object.keys(peers).filter(id => now - peers[id].lastSeen > STALE_MS));
}

// ---- full profiles ------------------------------------------------------------

export function cachedProfile(id: string): Profile | undefined {
  const raw = storage.getString(`peer:${id}`);
  return raw ? (JSON.parse(raw) as Profile) : undefined;
}

export function useProfile(id: string): Profile | undefined {
  const v = useStore(profileVersion);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => cachedProfile(id), [id, v]);
}

function fresh(card: Card) {
  const c = cachedProfile(card.id);
  return (
    !!c &&
    c.updatedAt >= card.updatedAt &&
    (c.photo ? hash(c.photo) : undefined) === card.photoHash
  );
}

async function fetchOne(id: string) {
  const p = sanitizeProfile(id, JSON.parse(await fetchProfileJson(id)));
  if (!p) return;
  storage.set(`peer:${id}`, JSON.stringify(p));
  profileVersion.set(v => v + 1);
}

// One fetch at a time so a busy room doesn't flood the Bluetooth links. A ~20 KB
// photo takes several seconds per hop, so the queue always takes the nearest
// person first.
const queued = new Set<string>();
let fetching = false;

function prefetch(card: Card) {
  if (fresh(card)) return;
  const me = myCard();
  if (me && !mutualInterest(me, card)) return; // never shown, never fetched
  queued.add(card.id);
  void drain();
}

function nextInQueue(): string | undefined {
  const peers = peerStore.get();
  let best: string | undefined;
  let bestScore = Infinity;
  for (const id of queued) {
    const p = peers[id];
    if (!p) {
      queued.delete(id);
      continue;
    }
    const score =
      DISTANCE_RANK[distanceOfPeer(p)] * 1000 + p.hops * 10 - (p.rssi ?? -100) / 10;
    if (score < bestScore) {
      bestScore = score;
      best = id;
    }
  }
  return best;
}

async function drain() {
  if (fetching) return;
  fetching = true;
  for (let id = nextInQueue(); id; id = nextInQueue()) {
    queued.delete(id);
    await fetchOne(id).catch(() => {});
  }
  fetching = false;
}

/** Forget every cached profile (reset). */
export function clearProfiles() {
  storage
    .getAllKeys()
    .filter(k => k.startsWith('peer:'))
    .forEach(k => storage.remove(k));
  profileVersion.set(v => v + 1);
}

export const usePeers = () => useStore(peerStore);
