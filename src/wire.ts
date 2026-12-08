// What phones send each other in direct (end-to-end encrypted) messages.
// The outer content type is plaintext, so every kind travels as plain `text`
// (what any chat message looks like) with the kind inside the encrypted body:
// phones relaying the message can't tell a like from a chat, or Plus One from
// any other mesh app. Pure, so `node --test` can run it.

export const CONTENT_TYPE = 'text';
export const MAX_TEXT = 1000;

export type ContactCard = {
  phone?: string;
  instagram?: string;
  other?: string;
};

export type Envelope =
  | { k: 'like' }
  | { k: 'unmatch' }
  | { k: 'chat'; id: string; text: string }
  | { k: 'contact'; id: string; card: ContactCard }
  | { k: 'read'; upTo: string }
  | { k: 'find_grant'; ms: number }
  | { k: 'find_revoke' };

const str = (v: unknown, max: number) =>
  typeof v === 'string' && v.length > 0 && v.length <= max;
const optStr = (v: unknown, max: number) =>
  v === undefined || (typeof v === 'string' && v.length <= max);

/** Parses and validates an incoming body. Anything unexpected is dropped. */
export function parseEnvelope(body: string): Envelope | undefined {
  let v: any;
  try {
    v = JSON.parse(body);
  } catch {
    return undefined;
  }
  if (!v || typeof v !== 'object') return undefined;
  switch (v.k) {
    case 'like':
    case 'unmatch':
    case 'find_revoke':
      return { k: v.k };
    case 'chat':
      return str(v.id, 64) && str(v.text, MAX_TEXT)
        ? { k: 'chat', id: v.id, text: v.text }
        : undefined;
    case 'contact': {
      const c = v.card;
      if (!str(v.id, 64) || !c || typeof c !== 'object') return undefined;
      if (!optStr(c.phone, 40) || !optStr(c.instagram, 40) || !optStr(c.other, 120))
        return undefined;
      const card: ContactCard = {};
      if (c.phone) card.phone = c.phone;
      if (c.instagram) card.instagram = c.instagram;
      if (c.other) card.other = c.other;
      return Object.keys(card).length ? { k: 'contact', id: v.id, card } : undefined;
    }
    case 'read':
      return str(v.upTo, 64) ? { k: 'read', upTo: v.upTo } : undefined;
    case 'find_grant':
      return typeof v.ms === 'number' && v.ms > 0 && Number.isFinite(v.ms)
        ? { k: 'find_grant', ms: v.ms }
        : undefined;
    default:
      return undefined;
  }
}

export const encodeEnvelope = (e: Envelope) => JSON.stringify(e);
