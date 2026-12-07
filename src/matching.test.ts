import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CROSSING_GAP_MS,
  grantLive,
  grantUntil,
  inFeed,
  isMatch,
  likeLocal,
  likeRemote,
  MAX_GRANT_MS,
  passLocal,
  recordSighting,
  unmatchLocal,
  unmatchRemote,
} from './matching.ts';

test('a like is sent and held until it is mutual', () => {
  const a = likeLocal(undefined, 1);
  assert.equal(a.sendLike, true);
  assert.equal(a.matched, undefined);
  assert.equal(isMatch(a.rel), false);
  const b = likeRemote(a.rel, 2);
  assert.equal(b.matched, true);
  assert.equal(b.rel.matchedAt, 2);
  assert.equal(isMatch(b.rel), true);
});

test('liking someone who already liked you matches at once', () => {
  const held = likeRemote(undefined, 1);
  assert.equal(held.matched, undefined);
  const mine = likeLocal(held.rel, 5);
  assert.equal(mine.matched, true);
  assert.equal(mine.sendLike, true);
});

test('likes are idempotent', () => {
  const a = likeLocal(undefined, 1).rel;
  assert.equal(likeLocal(a, 2).sendLike, undefined);
  const m = likeRemote(a, 3).rel;
  assert.equal(likeRemote(m, 4).matched, undefined);
  assert.equal(likeRemote(m, 4).rel.theyLiked, 3);
});

test('passes are local and leave the feed', () => {
  const p = passLocal(undefined, 1);
  assert.equal(p.sendLike, undefined);
  assert.equal(inFeed(p.rel), false);
  assert.equal(inFeed(likeRemote(undefined, 1).rel), true, 'held likes stay hidden');
});

test('unmatch closes the relationship for good', () => {
  const m = likeRemote(likeLocal(undefined, 1).rel, 2).rel;
  const u = unmatchLocal(m, 3);
  assert.equal(u.sendUnmatch, true);
  assert.equal(isMatch(u.rel), false);
  assert.equal(likeRemote(u.rel, 4).rel, u.rel);
  assert.equal(likeLocal(u.rel, 4).sendLike, undefined);
  const r = unmatchRemote(m, 3);
  assert.equal(r.rel.unmatchedBy, 'them');
});

test('unmatching someone who never heard from you sends nothing', () => {
  assert.equal(unmatchLocal(likeRemote(undefined, 1).rel, 2).sendUnmatch, false);
});

test('grants are capped and measured on my clock', () => {
  assert.equal(grantUntil(1000, 60_000), 61_000);
  assert.equal(grantUntil(0, 10 * MAX_GRANT_MS), MAX_GRANT_MS);
  assert.equal(grantUntil(0, -5), 0);
  assert.equal(grantLive(10, 5), true);
  assert.equal(grantLive(10, 10), false);
  assert.equal(grantLive(undefined, 0), false);
});

test('a crossing counts after time out of sight', () => {
  let p = recordSighting(undefined, 0);
  p = recordSighting(p, 60_000);
  assert.equal(p.count, 1);
  p = recordSighting(p, 60_000 + CROSSING_GAP_MS + 1);
  assert.equal(p.count, 2);
  assert.equal(p.firstSeen, 0);
});
