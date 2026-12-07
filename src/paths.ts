// Crossed paths: a local log of people I've been near, with how many separate
// times. Never leaves the phone.

import { createStore, useStore } from './store';
import { recordSighting, type Path } from './matching';

export type PathEntry = Path & { name: string; age: number };

export const pathStore = createStore<Record<string, PathEntry>>({}, 'paths');

// Writes are throttled: a sighting only matters at minute resolution.
const lastWrite = new Map<string, number>();

/** Someone was seen over a direct link (physically near). */
export function sighted(id: string, name: string, age: number, now = Date.now()) {
  if (now - (lastWrite.get(id) ?? 0) < 60_000) return;
  lastWrite.set(id, now);
  pathStore.set(prev => ({
    ...prev,
    [id]: { ...recordSighting(prev[id], now), name, age },
  }));
}

export const usePaths = () => useStore(pathStore);

export function clearPaths() {
  pathStore.set({});
  lastWrite.clear();
}
