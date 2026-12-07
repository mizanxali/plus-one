// A tiny external store for useSyncExternalStore, optionally persisted to MMKV.

import { useSyncExternalStore } from 'react';
import { createMMKV } from 'react-native-mmkv';

export const storage = createMMKV();

export type Store<T> = {
  get: () => T;
  set: (next: T | ((prev: T) => T)) => void;
  subscribe: (l: () => void) => () => void;
};

export function createStore<T>(initial: T, persistKey?: string): Store<T> {
  let value = initial;
  if (persistKey) {
    const raw = storage.getString(persistKey);
    if (raw) {
      try {
        value = JSON.parse(raw);
      } catch {}
    }
  }
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set(next) {
      const v =
        typeof next === 'function' ? (next as (p: T) => T)(value) : next;
      if (Object.is(v, value)) return;
      value = v;
      if (persistKey) {
        if (v === undefined) storage.remove(persistKey);
        else storage.set(persistKey, JSON.stringify(v));
      }
      listeners.forEach(l => l());
    },
    subscribe(l) {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
  };
}

export function useStore<T>(s: Store<T>): T;
export function useStore<T, U>(s: Store<T>, select: (v: T) => U): U;
export function useStore<T, U>(s: Store<T>, select?: (v: T) => U) {
  return useSyncExternalStore(s.subscribe, () =>
    select ? select(s.get()) : s.get(),
  );
}

/** Short random id for messages. */
export const uid = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
