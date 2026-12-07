// Where a person's photo comes from: a bundled demo photo, a fetched profile's
// base64 JPEG, or my own. One shape for Skia (PhotoCard) and RN (Avatar).

import { useMemo } from 'react';
import type { ImageSourcePropType } from 'react-native';
import { Skia, useImage, type SkImage } from '@shopify/react-native-skia';
import { demoPhoto } from './demo';
import { useProfile } from './peers';
import { addressStore, profileStore } from './me';
import { useStore } from './store';

export type PhotoSrc =
  | { asset: number }
  | { b64: string }
  | undefined;

/** The photo for anyone, including me. */
export function usePhotoSrc(id: string): PhotoSrc {
  const me = useStore(addressStore);
  const mine = useStore(profileStore, p => p?.photo);
  const profile = useProfile(id);
  return useMemo(() => {
    if (id && id === me) return mine ? { b64: mine } : undefined;
    const demo = demoPhoto(id);
    if (typeof demo === 'number') return { asset: demo };
    return profile?.photo ? { b64: profile.photo } : undefined;
  }, [id, me, mine, profile]);
}

/** For React Native <Image>. */
export function imageSource(src: PhotoSrc): ImageSourcePropType | undefined {
  if (!src) return undefined;
  if ('asset' in src) return src.asset;
  return { uri: `data:image/jpeg;base64,${src.b64}` };
}

/** For Skia. */
export function useSkImage(src: PhotoSrc): SkImage | null {
  const fromAsset = useImage(src && 'asset' in src ? src.asset : null);
  const b64 = src && 'b64' in src ? src.b64 : undefined;
  const fromB64 = useMemo(
    () =>
      b64 ? Skia.Image.MakeImageFromEncoded(Skia.Data.fromBase64(b64)) : null,
    [b64],
  );
  return fromB64 ?? fromAsset;
}
