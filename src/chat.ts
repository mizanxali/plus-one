// Chat with matches: messages persisted per match, delivery and read states,
// and contact cards. Only matches can chat; anything else is dropped.

import { useEffect } from 'react';
import { createStore, storage, uid, useStore } from './store';
import { on, onDelivery, send, type Delivery } from './net';
import { isMatch } from './matching';
import { relStore } from './likes';
import type { ContactCard } from './wire';

export type Status = 'sending' | 'sent' | 'delivered' | 'read' | 'failed';

export type Message = {
  id: string;
  mine: boolean;
  at: number;
  text?: string;
  card?: ContactCard;
  status?: Status; // mine only
};

/** Every thread, keyed by the other person's address. Loaded lazily. */
const threads = createStore<Record<string, Message[]>>({});
/** Unread counts per thread. */
export const unreadStore = createStore<Record<string, number>>({}, 'unread');

/**
 * SDK message id → [peer, my message id], for delivery updates. Persisted:
 * the SDK holds a message for an absent match and may report it delivered
 * hours later, after the app restarted.
 */
const OUTBOUND_KEY = 'outbound';
const OUTBOUND_MAX = 500;
const outbound: Record<string, [string, string]> = JSON.parse(
  storage.getString(OUTBOUND_KEY) ?? '{}',
);
const saveOutbound = () => {
  const ids = Object.keys(outbound);
  // Oldest first (insertion order); drop the oldest past the cap.
  ids.slice(0, Math.max(0, ids.length - OUTBOUND_MAX)).forEach(k => delete outbound[k]);
  storage.set(OUTBOUND_KEY, JSON.stringify(outbound));
};
/** Delivery events that arrived before sendMessage resolved with their id. */
const early = new Map<string, Delivery>();

/** Anything still "sending" from before this launch never reached the SDK. */
const sessionStart = Date.now();

function load(id: string): Message[] {
  const have = threads.get()[id];
  if (have) return have;
  const raw = storage.getString(`chat:${id}`);
  const msgs: Message[] = (raw ? (JSON.parse(raw) as Message[]) : []).map(m =>
    m.mine && m.status === 'sending' && m.at < sessionStart ? { ...m, status: 'failed' } : m,
  );
  threads.set(prev => ({ ...prev, [id]: msgs }));
  return msgs;
}

function write(id: string, f: (m: Message[]) => Message[]) {
  const next = f(load(id));
  storage.set(`chat:${id}`, JSON.stringify(next));
  threads.set(prev => ({ ...prev, [id]: next }));
}

function setStatus(peer: string, msgId: string, status: Status) {
  const rank: Status[] = ['failed', 'sending', 'sent', 'delivered', 'read'];
  write(peer, ms =>
    ms.map(m =>
      m.id === msgId &&
      m.mine &&
      // Never go backwards (a late "sent" after "read").
      (status === 'failed' || rank.indexOf(status) > rank.indexOf(m.status ?? 'sending'))
        ? { ...m, status }
        : m,
    ),
  );
}

async function deliver(peer: string, m: Message) {
  try {
    const sdkId = await send(
      peer,
      m.card
        ? { k: 'contact', id: m.id, card: m.card }
        : { k: 'chat', id: m.id, text: m.text! },
    );
    setStatus(peer, m.id, 'sent');
    const got = early.get(sdkId);
    early.delete(sdkId);
    if (got && got !== 'sent') {
      setStatus(peer, m.id, got);
    } else {
      outbound[sdkId] = [peer, m.id];
      saveOutbound();
    }
  } catch {
    setStatus(peer, m.id, 'failed');
  }
}

export function sendText(peer: string, text: string) {
  const t = text.trim();
  if (!t || !isMatch(relStore.get()[peer])) return;
  const m: Message = { id: uid(), mine: true, at: Date.now(), text: t, status: 'sending' };
  write(peer, ms => [...ms, m]);
  void deliver(peer, m);
}

export function sendContact(peer: string, card: ContactCard) {
  if (!Object.values(card).some(Boolean) || !isMatch(relStore.get()[peer])) return;
  const m: Message = { id: uid(), mine: true, at: Date.now(), card, status: 'sending' };
  write(peer, ms => [...ms, m]);
  void deliver(peer, m);
}

export function retry(peer: string, msgId: string) {
  const m = load(peer).find(x => x.id === msgId);
  if (m?.mine && m.status === 'failed') {
    setStatus(peer, msgId, 'sending');
    void deliver(peer, m);
  }
}

/**
 * I opened the thread: clear unread and tell them the newest of their messages
 * I've now seen (their id, which is "mine" on their phone).
 */
export function markRead(peer: string) {
  unreadStore.set(prev => (prev[peer] ? { ...prev, [peer]: 0 } : prev));
  const last = [...load(peer)].reverse().find(m => !m.mine);
  if (last && storage.getString(`readSent:${peer}`) !== last.id) {
    storage.set(`readSent:${peer}`, last.id);
    send(peer, { k: 'read', upTo: last.id }).catch(() => {});
  }
}

function incoming(from: string, m: Message) {
  if (!isMatch(relStore.get()[from])) return;
  if (load(from).some(x => !x.mine && x.id === m.id)) return; // dedupe retries
  write(from, ms => [...ms, m]);
  unreadStore.set(prev => ({ ...prev, [from]: (prev[from] ?? 0) + 1 }));
}

on('chat', (from, e) =>
  incoming(from, { id: e.id, mine: false, at: Date.now(), text: e.text }),
);
on('contact', (from, e) =>
  incoming(from, { id: e.id, mine: false, at: Date.now(), card: e.card }),
);
on('read', (from, e) => {
  // They've seen my message `upTo`, and so everything of mine before it.
  const ms = load(from);
  const upTo = ms.findIndex(m => m.mine && m.id === e.upTo);
  if (upTo < 0) return;
  ms.slice(0, upTo + 1)
    .filter(m => m.mine && m.status !== 'read' && m.status !== 'failed')
    .forEach(m => setStatus(from, m.id, 'read'));
});

onDelivery((sdkId, d) => {
  const ref = outbound[sdkId];
  if (!ref) {
    if (early.size > 100) early.clear();
    early.set(sdkId, d);
    return;
  }
  if (d !== 'sent') {
    delete outbound[sdkId];
    saveOutbound();
  }
  setStatus(ref[0], ref[1], d);
});

const EMPTY: Message[] = [];

export function useThread(peer: string): Message[] {
  useEffect(() => {
    load(peer);
  }, [peer]);
  return useStore(threads, t => t[peer] ?? EMPTY);
}

export const useUnread = () => useStore(unreadStore);

/** The newest message in a thread; re-renders when it changes. */
export function useLastMessage(peer: string): Message | undefined {
  const ms = useThread(peer);
  return ms[ms.length - 1];
}

/** Deletes one thread (demo reset). */
export function forgetThread(peer: string) {
  storage.remove(`chat:${peer}`);
  storage.remove(`readSent:${peer}`);
  threads.set(prev => {
    const next = { ...prev };
    delete next[peer];
    return next;
  });
  unreadStore.set(prev => {
    const next = { ...prev };
    delete next[peer];
    return next;
  });
}

export function clearChats() {
  storage
    .getAllKeys()
    .filter(k => k.startsWith('chat:') || k.startsWith('readSent:'))
    .forEach(k => storage.remove(k));
  Object.keys(outbound).forEach(k => delete outbound[k]);
  storage.remove(OUTBOUND_KEY);
  threads.set({});
  unreadStore.set({});
}
