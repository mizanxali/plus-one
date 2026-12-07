// One frame clock for the whole app. Every ambient animation (the mesh, the
// beat pulse, live grain) reads this instead of starting its own clock, and in
// calm mode it stops, so nothing ticks at all.

import { useEffect } from 'react';
import { makeMutable, useFrameCallback } from 'react-native-reanimated';

/** Milliseconds of animation time. Frozen while calm. */
export const frameClock = makeMutable(0);

/** Drives `frameClock`. Mount once, at the root. */
export function useFrameClockDriver(calm: boolean) {
  // Accumulate frame deltas rather than reading an absolute time, so resuming
  // after calm carries on where it stopped (no jump), and the value stays small
  // enough for float shader uniforms.
  const cb = useFrameCallback(frame => {
    frameClock.value += Math.min(frame.timeSincePreviousFrame ?? 0, 100);
  }, false);
  useEffect(() => {
    cb.setActive(!calm);
  }, [calm, cb]);
}
