// "Help them find me": consent grants for the hot/cold finder. My finder for
// someone only works while I hold a live grant from them. Enforced by the app,
// not the radio: a modified app could read signal strength anyway.

import { createStore, useStore } from './store';
import { on, send } from './net';
import { grantLive, grantUntil, GRANT_MS, isMatch } from './matching';
import { relStore } from './likes';

type Grants = {
  /** Grants they gave me: peer → expiry (my clock). */
  theirs: Record<string, number>;
  /** Grants I gave them: peer → expiry. */
  mine: Record<string, number>;
};

export const grantStore = createStore<Grants>({ theirs: {}, mine: {} }, 'grants');

export function shareLocation(peer: string, on_: boolean) {
  if (on_ && !isMatch(relStore.get()[peer])) return;
  const until = on_ ? Date.now() + GRANT_MS : undefined;
  grantStore.set(g => {
    const mine = { ...g.mine };
    if (until) mine[peer] = until;
    else delete mine[peer];
    return { ...g, mine };
  });
  send(peer, on_ ? { k: 'find_grant', ms: GRANT_MS } : { k: 'find_revoke' }).catch(
    () => {},
  );
}

on('find_grant', (from, e) => {
  if (!isMatch(relStore.get()[from])) return;
  const until = grantUntil(Date.now(), e.ms);
  grantStore.set(g => ({ ...g, theirs: { ...g.theirs, [from]: until } }));
});

on('find_revoke', from => {
  grantStore.set(g => {
    const theirs = { ...g.theirs };
    delete theirs[from];
    return { ...g, theirs };
  });
});

/** Expiry of their grant to me, if live. Re-render with a ticking `now`. */
export function useTheirGrant(peer: string, now: number) {
  const until = useStore(grantStore, g => g.theirs[peer]);
  return grantLive(until, now) ? until : undefined;
}

export function useMyGrant(peer: string, now: number) {
  const until = useStore(grantStore, g => g.mine[peer]);
  return grantLive(until, now) ? until : undefined;
}

/** Drop everything about a person (unmatch). */
export function forgetGrants(peer: string) {
  grantStore.set(g => {
    const theirs = { ...g.theirs };
    const mine = { ...g.mine };
    delete theirs[peer];
    delete mine[peer];
    return { theirs, mine };
  });
}

// A match ended (either side unmatched): drop any grants with that person.
relStore.subscribe(() => {
  const rels = relStore.get();
  const g = grantStore.get();
  [...Object.keys(g.theirs), ...Object.keys(g.mine)]
    .filter(id => !isMatch(rels[id]))
    .forEach(forgetGrants);
});
