import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  cardOf,
  distanceOf,
  fromCapabilities,
  mutualInterest,
  sanitizeProfile,
  toCapabilities,
  type Profile,
} from './model.ts';

const me: Profile = {
  id: 'off1me',
  name: 'Kai',
  age: 27,
  gender: 'x',
  genderLabel: 'genderfluid',
  showMe: ['w', 'x'],
  interests: ['Bouldering', 'Natural wine', 'Cinema'],
  photo: 'aGVsbG8=',
  updatedAt: 1700000000000,
};

test('card round-trips through capabilities', () => {
  const card = cardOf(me);
  assert.deepEqual(fromCapabilities(me.id, toCapabilities(card)), card);
});

test('capabilities are strings with short keys', () => {
  const caps = toCapabilities(cardOf(me));
  for (const v of Object.values(caps)) assert.equal(typeof v, 'string');
  assert.equal(caps.s, 'wx');
  assert.equal(caps.i, 'Bouldering|Natural wine|Cinema');
});

test('interests cannot smuggle in extra entries', () => {
  const caps = toCapabilities({ ...cardOf(me), interests: ['A|B|C|D'] });
  assert.deepEqual(fromCapabilities(me.id, caps)?.interests, ['A/B/C/D']);
});

test('cards from other phones are validated', () => {
  const good = toCapabilities(cardOf(me));
  assert.equal(fromCapabilities('x', undefined), undefined);
  assert.equal(fromCapabilities('x', { ...good, v: '2' }), undefined);
  assert.equal(fromCapabilities('x', { ...good, a: '17' }), undefined);
  assert.equal(fromCapabilities('x', { ...good, a: 'old' }), undefined);
  assert.equal(fromCapabilities('x', { ...good, g: 'q' }), undefined);
  assert.equal(fromCapabilities('x', { ...good, n: '  ' }), undefined);
  assert.deepEqual(fromCapabilities('x', { ...good, s: 'wwqz' })?.showMe, ['w']);
  assert.equal(fromCapabilities('x', { ...good, n: 'x'.repeat(99) })?.name.length, 24);
});

test('a peer can only describe itself', () => {
  assert.equal(sanitizeProfile('off1other', me), undefined);
  assert.equal(sanitizeProfile(me.id, me)?.name, 'Kai');
});

test('profiles drop bad photos and clip prompts', () => {
  const p = sanitizeProfile(me.id, {
    ...me,
    photo: 'not base64 <script>',
    prompts: [{ q: 'Q', a: 'x'.repeat(500) }, { q: 'Q2', a: '' }, { q: 1 }],
  });
  assert.equal(p?.photo, undefined);
  assert.equal(p?.prompts?.length, 1);
  assert.equal(p?.prompts?.[0].a.length, 120);
});

test('interest has to go both ways', () => {
  const w = { gender: 'w' as const, showMe: ['m' as const] };
  const m = { gender: 'm' as const, showMe: ['w' as const] };
  const m2 = { gender: 'm' as const, showMe: ['m' as const] };
  assert.equal(mutualInterest(w, m), true);
  assert.equal(mutualInterest(m, w), true);
  assert.equal(mutualInterest(w, m2), false);
  assert.equal(mutualInterest(m2, w), false);
});

test('distance is fuzzy and only uses direct links', () => {
  assert.equal(distanceOf(-50, 0), 'close');
  assert.equal(distanceOf(-60, 0), 'close');
  assert.equal(distanceOf(-70, 0), 'nearby');
  assert.equal(distanceOf(-85, 0), 'far');
  assert.equal(distanceOf(undefined, 0), 'far');
  assert.equal(distanceOf(-40, 2), 'far');
});
