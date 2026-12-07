// A Skia canvas rendered at one pixel per point and scaled up by the GPU.
// For soft content (the gradient mesh, 320 px profile photos) this looks the
// same as full resolution with about a ninth of the pixels on a 3x screen.

import type { ReactNode } from 'react';
import {
  PixelRatio,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Canvas } from '@shopify/react-native-skia';

/** Canvas units per point. Draw in a `width * LOW_RES` by `height * LOW_RES` space. */
export const LOW_RES = 1 / PixelRatio.get();

/**
 * Rendered pixels per canvas unit (Skia draws at the screen's pixel ratio).
 * Shaders that quantise to pixels, like grain, multiply by this.
 */
export const CANVAS_DENSITY = PixelRatio.get();

export function LowResCanvas({
  width,
  height,
  children,
  style,
}: {
  width: number;
  height: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View pointerEvents="none" style={[styles.clip, { width, height }, style]}>
      <Canvas
        style={[
          styles.origin,
          {
            width: width * LOW_RES,
            height: height * LOW_RES,
            transform: [{ scale: 1 / LOW_RES }],
          },
        ]}
      >
        {children}
      </Canvas>
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  origin: { transformOrigin: 'top left' },
});
