// Shared motion state: the off-beat pulse, and "calm" mode (system Reduce
// Motion, or low power) that freezes ambient animation and swaps blur for flat
// glass.

import { useSyncExternalStore } from 'react';
import { useDerivedValue, useReducedMotion } from 'react-native-reanimated';
import { frameClock } from './clock';
import { M } from './theme';

// Low power: a manual switch on the Me screen, and switched on by itself when
// the battery runs low (src/mesh.ts reads it). A manual choice always wins.
let lowPower = false;
let auto = false;
let batteryWasLow = false;
const listeners = new Set<() => void>();

function set(v: boolean) {
  if (v === lowPower) return;
  lowPower = v;
  listeners.forEach(l => l());
}

export function setLowPower(v: boolean) {
  auto = false;
  set(v);
}

/** Battery crossed the low line: turn low power on, or back off if we did. */
export function setBatteryLow(low: boolean) {
  if (low === batteryWasLow) return;
  batteryWasLow = low;
  if (low && !lowPower) {
    auto = true;
    set(true);
  } else if (!low && auto) {
    auto = false;
    set(false);
  }
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useLowPower() {
  return useSyncExternalStore(subscribe, () => lowPower);
}

/** True when ambient motion should stop: Reduce Motion or low power. */
export function useCalm() {
  const reduced = useReducedMotion();
  const low = useLowPower();
  return reduced || low;
}

const BEAT_MS = M.beatMs;

/** Pure: pulse 0–1 at time `ms`, peaking on beats 2 and 4 and decaying fast. */
export function beatPulse(ms: number, beatMs?: number) {
  'worklet';
  // Default inside the body: worklets don't capture identifiers used only in
  // default parameters.
  const beat = beatMs ?? BEAT_MS;
  const bar = beat * 2;
  const phase = (((ms - beat) % bar) + bar) % bar; // 0 at each off-beat
  return Math.exp(-phase / (beat * 0.18));
}

/** A shared value that pulses on the off-beat; 0 in calm mode. */
export function useBeat() {
  const calm = useCalm();
  return useDerivedValue(() => (calm ? 0 : beatPulse(frameClock.value)));
}
