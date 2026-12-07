// Who shows up in the feed: people nearby who'd want to see me and whom I'd
// want to see, that I haven't liked, passed or unmatched. Nearest first.

import { useMemo, useRef } from 'react';
import { usePeers, distanceOfPeer, type Peer } from './peers';
import { useRels } from './likes';
import { inFeed } from './matching';
import { mutualInterest, DISTANCE_RANK, type Distance } from './model';
import { useMyProfile } from './me';

export type FeedItem = Peer & { id: string; distance: Distance };

export function useFeed(): FeedItem[] {
  const peers = usePeers();
  const rels = useRels();
  const me = useMyProfile();
  return useMemo(() => {
    if (!me) return [];
    return Object.entries(peers)
      .filter(([id, p]) => inFeed(rels[id]) && mutualInterest(me, p.card))
      .map(([id, p]) => ({ ...p, id, distance: distanceOfPeer(p) }))
      .sort(
        (a, b) =>
          DISTANCE_RANK[a.distance] - DISTANCE_RANK[b.distance] ||
          a.hops - b.hops ||
          a.id.localeCompare(b.id),
      );
  }, [peers, rels, me]);
}

/**
 * Keeps people where they are once they're on screen. Signal strength drifts
 * every second, and re-sorting would swap the deck's top card under a finger
 * or shuffle the grid. New arrivals join at the end, nearest first.
 */
export function useStableOrder(items: FeedItem[]): FeedItem[] {
  const order = useRef<string[]>([]);
  return useMemo(() => {
    const byId = new Map(items.map(i => [i.id, i]));
    const kept = order.current.filter(id => byId.has(id));
    const seen = new Set(kept);
    const ids = [...kept, ...items.filter(i => !seen.has(i.id)).map(i => i.id)];
    order.current = ids;
    return ids.map(id => byId.get(id)!);
  }, [items]);
}

/** Everyone nearby I could see, regardless of likes (for counts). */
export function useNearbyCount(): number {
  const peers = usePeers();
  const me = useMyProfile();
  return useMemo(
    () =>
      me
        ? Object.values(peers).filter(p => mutualInterest(me, p.card)).length
        : 0,
    [peers, me],
  );
}
