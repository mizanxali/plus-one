// App start: the mesh (or a local stand-in when it can't start, such as on a
// simulator), demo mode, crossed-paths logging and stale-peer sweeping.

import { addressStore, settingsStore } from './me';
import { dropStale, peerStore } from './peers';
import { sighted } from './paths';
import { setDemo } from './demo';
import { startMesh } from './mesh';
import { storage } from './store';

let booted = false;

export async function boot() {
  if (booted) return;
  booted = true;

  // Crossed paths: anyone on a direct link is physically near.
  peerStore.subscribe(() => {
    const peers = peerStore.get();
    for (const [id, p] of Object.entries(peers)) {
      if (p.hops === 0) sighted(id, p.card.name, p.card.age);
    }
  });
  setInterval(() => dropStale(), 10_000);

  let demoOn = settingsStore.get().demo;
  settingsStore.subscribe(() => {
    const on = settingsStore.get().demo;
    if (on !== demoOn) {
      demoOn = on;
      setDemo(on);
    }
  });

  try {
    addressStore.set(await startMesh());
  } catch (e) {
    // No mesh (simulator, Bluetooth off, permissions denied): keep a stable
    // local address so the app and demo mode still work.
    console.warn('mesh failed to start', e);
    const local =
      storage.getString('localAddress') ??
      'off1local' + Math.random().toString(36).slice(2, 12);
    storage.set('localAddress', local);
    addressStore.set(local);
  }
  if (demoOn) setDemo(true);
}
