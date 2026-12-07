// Likes and matches: persists the state machine in matching.ts and talks to
// the other phone through net.ts.

import { createStore, useStore } from './store';
import { on, send } from './net';
import {
  isMatch,
  likeLocal,
  likeRemote,
  passLocal,
  unmatchLocal,
  unmatchRemote,
  type Outcome,
  type Rel,
} from './matching';
import { celebrate } from './haptics';

export const relStore = createStore<Record<string, Rel>>({}, 'rels');

/** Matches waiting for their "it's mutual" moment, oldest first. */
export const newMatchStore = createStore<string[]>([]);

function apply(id: string, out: Outcome) {
  relStore.set(prev => ({ ...prev, [id]: out.rel }));
  if (out.matched) {
    newMatchStore.set(q => (q.includes(id) ? q : [...q, id]));
    celebrate();
  }
  // Sends are queued by the SDK until the other phone is reachable (up to 7
  // days), so a failure here means the mesh isn't running, not "they're away".
  if (out.sendLike) send(id, { k: 'like' }).catch(() => {});
  if (out.sendUnmatch) send(id, { k: 'unmatch' }).catch(() => {});
}

const rel = (id: string) => relStore.get()[id];

export const like = (id: string) => apply(id, likeLocal(rel(id), Date.now()));
export const pass = (id: string) => apply(id, passLocal(rel(id), Date.now()));
export const unmatch = (id: string) =>
  apply(id, unmatchLocal(rel(id), Date.now()));

export function dismissNewMatch(id: string) {
  newMatchStore.set(q => q.filter(x => x !== id));
}

/** Undo every pass, so passed people come back to the feed. */
export function resetPasses() {
  relStore.set(prev => {
    const next: Record<string, Rel> = {};
    for (const [id, r] of Object.entries(prev)) {
      const rest = { ...r };
      delete rest.passed;
      if (Object.keys(rest).length) next[id] = rest;
    }
    return next;
  });
}

on('like', from => apply(from, likeRemote(rel(from), Date.now())));
on('unmatch', from => apply(from, unmatchRemote(rel(from), Date.now())));

export const useRels = () => useStore(relStore);
export const useRel = (id: string) => useStore(relStore, r => r[id]);
export const useNewMatches = () => useStore(newMatchStore);

/** Ids of current matches, newest first. */
export function matchIds(rels: Record<string, Rel>): string[] {
  return Object.entries(rels)
    .filter(([, r]) => isMatch(r))
    .sort(([, a], [, b]) => (b.matchedAt ?? 0) - (a.matchedAt ?? 0))
    .map(([id]) => id);
}
