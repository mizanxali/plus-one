// My own profile, private contact card and settings.

import { createStore, useStore } from './store';
import { cardOf, type Profile } from './model';
import type { ContactCard } from './wire';

/** My profile, without `id` until the mesh gives me an address. */
export type Draft = Omit<Profile, 'id'>;

export const profileStore = createStore<Draft | undefined>(
  undefined,
  'profile',
);

/** Contact details I can choose to share in a chat. Never sent otherwise. */
export const contactStore = createStore<ContactCard>({}, 'contacts');

export type Settings = {
  /** Unregisters my card so it stops spreading. */
  hidden: boolean;
  /** Simulated people nearby, for trying the app alone. */
  demo: boolean;
  /** Feed layout. */
  layout: 'deck' | 'grid';
};

export const settingsStore = createStore<Settings>(
  { hidden: false, demo: false, layout: 'deck' },
  'settings',
);

/** My off1… address, once the mesh (or demo mode) has one. */
export const addressStore = createStore<string>('');

export const useMyProfile = () => useStore(profileStore);
export const useSettings = () => useStore(settingsStore);
export const useContacts = () => useStore(contactStore);

export function myProfile(): Profile | undefined {
  const d = profileStore.get();
  const id = addressStore.get();
  return d && id ? { ...d, id } : undefined;
}

export function myCard() {
  const p = myProfile();
  return p ? cardOf(p) : undefined;
}

export function saveProfile(patch: Partial<Draft>) {
  profileStore.set(prev =>
    prev ? { ...prev, ...patch, updatedAt: Date.now() } : prev,
  );
}

export function setSettings(patch: Partial<Settings>) {
  settingsStore.set(prev => ({ ...prev, ...patch }));
}
