// The transport seam. Features send envelopes and fetch profiles through here;
// the mesh (src/mesh.ts) or demo mode (src/demo.ts) plugs in underneath.
// Incoming envelopes are dispatched to the feature that registered the kind.

import type { Envelope } from './wire';

export type Delivery = 'sent' | 'delivered' | 'failed';

export type Transport = {
  /** Sends one end-to-end encrypted envelope. Resolves with a message id. */
  send: (to: string, e: Envelope) => Promise<string>;
  /** Asks a peer for its full profile (JSON). */
  fetchProfile: (id: string) => Promise<string>;
};

let mesh: Transport | undefined;
const fakes = new Map<string, Transport>();

export function setMeshTransport(t: Transport) {
  mesh = t;
}

/** Demo mode: route a simulated peer's traffic in-process. */
export function setFakeTransport(id: string, t: Transport | undefined) {
  if (t) fakes.set(id, t);
  else fakes.delete(id);
}

const route = (id: string) => fakes.get(id) ?? mesh;

export async function send(to: string, e: Envelope): Promise<string> {
  const t = route(to);
  if (!t) throw new Error('mesh not started');
  return t.send(to, e);
}

export async function fetchProfileJson(id: string): Promise<string> {
  const t = route(id);
  if (!t) throw new Error('mesh not started');
  return t.fetchProfile(id);
}

// ---- incoming ---------------------------------------------------------------

type Handler<K extends Envelope['k']> = (
  from: string,
  e: Extract<Envelope, { k: K }>,
) => void;

const handlers: { [K in Envelope['k']]?: Handler<K> } = {};

export function on<K extends Envelope['k']>(kind: K, h: Handler<K>) {
  (handlers as Record<string, unknown>)[kind] = h;
}

/** Called by the transport for each authenticated, parsed envelope. */
export function receive(from: string, e: Envelope) {
  const h = handlers[e.k] as Handler<typeof e.k> | undefined;
  h?.(from, e as never);
}

// ---- delivery status ----------------------------------------------------------

const deliveryListeners = new Set<(messageId: string, d: Delivery) => void>();

export function onDelivery(l: (messageId: string, d: Delivery) => void) {
  deliveryListeners.add(l);
}

export function reportDelivery(messageId: string, d: Delivery) {
  deliveryListeners.forEach(l => l(messageId, d));
}
