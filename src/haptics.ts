// Haptics. One place so the feel stays consistent.

import Haptics from 'react-native-haptic-feedback';

const opts = {
  enableVibrateFallback: false,
  ignoreAndroidSystemSettings: false,
};

/** A light tick for presses. */
export const tap = () => Haptics.trigger('impactLight', opts);
/** A firmer thud: a card committed (liked or passed). */
export const thud = () => Haptics.trigger('impactMedium', opts);
/** Success: a match. */
export const celebrate = () => Haptics.trigger('notificationSuccess', opts);
/** One Geiger click for the finder. */
export const click = () => Haptics.trigger('soft', opts);
