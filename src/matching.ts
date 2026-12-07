// Pure like/match state machine, finder grants and crossed-paths counting.
// The stores in likes.ts / finder.ts / paths.ts persist these; this file only
// decides. No React Native imports, so `node --test` can run it.

/** My relationship with one other person. */
export type Rel = {
  iLiked?: number;
  theyLiked?: number;
  passed?: number;
  matchedAt?: number;
  unmatchedAt?: number;
  unmatchedBy?: 'me' | 'them';
};

export const isMatch = (r: Rel | undefined) =>
  !!r?.matchedAt && !r.unmatchedAt;

/** Closed: one of us unmatched. Nothing more is sent or accepted. */
export const isClosed = (r: Rel | undefined) => !!r?.unmatchedAt;

export type Outcome = {
  rel: Rel;
  /** Send a `like` to them. */
  sendLike?: boolean;
  /** Send an `unmatch` to them. */
  sendUnmatch?: boolean;
  /** This step made it mutual. */
  matched?: boolean;
};

function settle(rel: Rel, now: number): Outcome {
  if (rel.iLiked && rel.theyLiked && !rel.matchedAt) {
    return { rel: { ...rel, matchedAt: now }, matched: true };
  }
  return { rel };
}

/** I liked them. Always tells them; it's a match if they'd already liked me. */
export function likeLocal(rel: Rel = {}, now: number): Outcome {
  if (isClosed(rel) || rel.iLiked) return { rel };
  const out = settle({ ...rel, iLiked: now, passed: undefined }, now);
  return { ...out, sendLike: true };
}

/**
 * A like arrived from them. Held silently unless I'd already liked them.
 * Ignored after an unmatch.
 */
export function likeRemote(rel: Rel = {}, now: number): Outcome {
  if (isClosed(rel) || rel.theyLiked) return { rel };
  return settle({ ...rel, theyLiked: now }, now);
}

/** I passed. Local only: they never hear about it. */
export function passLocal(rel: Rel = {}, now: number): Outcome {
  if (rel.iLiked || isClosed(rel)) return { rel };
  return { rel: { ...rel, passed: now } };
}

export function unmatchLocal(rel: Rel = {}, now: number): Outcome {
  if (isClosed(rel)) return { rel };
  return {
    rel: { ...rel, unmatchedAt: now, unmatchedBy: 'me' },
    sendUnmatch: !!(rel.iLiked || rel.matchedAt),
  };
}

export function unmatchRemote(rel: Rel = {}, now: number): Outcome {
  if (isClosed(rel)) return { rel };
  return { rel: { ...rel, unmatchedAt: now, unmatchedBy: 'them' } };
}

/** Whether a person still belongs in the feed. */
export const inFeed = (r: Rel | undefined) =>
  !r || (!r.iLiked && !r.passed && !r.unmatchedAt);

// ---- finder grants ----------------------------------------------------------

export const GRANT_MS = 30 * 60 * 1000;
/** Ignore grants claiming to last longer than this (clock skew, bad peers). */
export const MAX_GRANT_MS = 2 * 60 * 60 * 1000;

/** A grant's expiry as I'll honour it: capped, and measured on my clock. */
export function grantUntil(receivedAt: number, durationMs: number): number {
  const d = Math.max(0, Math.min(durationMs, MAX_GRANT_MS));
  return receivedAt + d;
}

export const grantLive = (until: number | undefined, now: number) =>
  !!until && until > now;

// ---- crossed paths ----------------------------------------------------------

export type Path = { count: number; firstSeen: number; lastSeen: number };

/** A new crossing counts only after this long out of sight. */
export const CROSSING_GAP_MS = 20 * 60 * 1000;

export function recordSighting(p: Path | undefined, now: number): Path {
  if (!p) return { count: 1, firstSeen: now, lastSeen: now };
  const crossed = now - p.lastSeen > CROSSING_GAP_MS;
  return { ...p, count: p.count + (crossed ? 1 : 0), lastSeen: now };
}
