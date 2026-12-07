// Who shows up in the feed: people nearby who'd want to see me and whom I'd
// want to see, that I haven't liked, passed or unmatched. Nearest first.

import { useMemo } from 'react';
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
