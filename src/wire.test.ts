import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeEnvelope, parseEnvelope, type Envelope } from './wire.ts';

test('every kind round-trips', () => {
  const all: Envelope[] = [
    { k: 'like' },
    { k: 'unmatch' },
    { k: 'chat', id: 'a1', text: 'hi' },
    { k: 'contact', id: 'a2', card: { instagram: '@kai' } },
    { k: 'read', upTo: 'a1' },
    { k: 'find_grant', ms: 1800000 },
    { k: 'find_revoke' },
  ];
  for (const e of all) assert.deepEqual(parseEnvelope(encodeEnvelope(e)), e);
});

test('junk is dropped', () => {
  assert.equal(parseEnvelope('nope'), undefined);
  assert.equal(parseEnvelope('null'), undefined);
  assert.equal(parseEnvelope('{"k":"wave"}'), undefined);
  assert.equal(parseEnvelope('{"k":"chat","id":"x","text":""}'), undefined);
  assert.equal(
    parseEnvelope(JSON.stringify({ k: 'chat', id: 'x', text: 'x'.repeat(1001) })),
    undefined,
  );
  assert.equal(parseEnvelope('{"k":"contact","id":"x","card":{}}'), undefined);
  assert.equal(parseEnvelope('{"k":"find_grant","ms":-1}'), undefined);
  assert.equal(parseEnvelope('{"k":"find_grant","ms":"1"}'), undefined);
});

test('extra fields never pass through', () => {
  assert.deepEqual(parseEnvelope('{"k":"like","from":"off1spoof"}'), { k: 'like' });
  assert.deepEqual(
    parseEnvelope('{"k":"contact","id":"x","card":{"phone":"1","evil":"y"}}'),
    { k: 'contact', id: 'x', card: { phone: '1' } },
  );
});
