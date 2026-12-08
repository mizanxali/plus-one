// A profile photo card: the photo drawn in Skia with the Plus One treatment,
// a bottom scrim, then the name, details and "# tag" chips in glass on top.

import type { ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Fill, ImageShader, Shader } from '@shopify/react-native-skia';
import { useDerivedValue } from 'react-native-reanimated';
import { CANVAS_DENSITY, LOW_RES, LowResCanvas } from './LowResCanvas';
import { photoEffect } from './shaders';
import { frameClock } from '../clock';
import { Chip } from '../glass';
import { useCalm } from '../motion';
import { useSkImage, type PhotoSrc } from '../photos';
import { C, R, S, T } from '../theme';

export type PhotoCardProps = {
  photo: PhotoSrc;
  width: number;
  height: number;
  name: string;
  /** e.g. "27 · close". */
  meta?: string;
  tags?: string[];
  /** Treatment strength, 0 (plain photo) to 1. */
  strength?: number;
  /** 0–1, varies the streak direction per person. */
  seed?: number;
  /** Animate the grain. Only for the one card in focus; it redraws every frame. */
  live?: boolean;
  radius?: number;
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
};

export function PhotoCard({
  photo,
  width,
  height,
  name,
  meta,
  tags = [],
  strength = 1,
  seed = 0.5,
  live = false,
  radius = R.card,
  compact = false,
  style,
  children,
}: PhotoCardProps) {
  const image = useSkImage(photo);
  const calm = useCalm();
  const animate = live && !calm;
  // Photos are ~320 px, so the card renders at one pixel per point.
  const w = width * LOW_RES;
  const h = height * LOW_RES;

  const uniforms = useDerivedValue(() => ({
    size: [w, h],
    strength,
    seed,
    density: CANVAS_DENSITY,
    // Only a live card reads the clock, so the rest never redraw.
    time: animate ? frameClock.value / 1000 : seed * 10,
  }));

  return (
    <View
      style={[styles.card, { width, height, borderRadius: radius }, style]}
      accessible
      accessibilityLabel={[name, meta].filter(Boolean).join(', ')}
    >
      <LowResCanvas
        width={width}
        height={height}
        style={StyleSheet.absoluteFill}
      >
        {image ? (
          <Fill>
            <Shader source={photoEffect} uniforms={uniforms}>
              <ImageShader
                image={image}
                fit="cover"
                rect={{ x: 0, y: 0, width: w, height: h }}
              />
            </Shader>
          </Fill>
        ) : (
          <Fill color={C.glassFlat} />
        )}
      </LowResCanvas>
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, styles.scrim]}
      />
      <View style={[styles.info, compact && styles.infoCompact]}>
        <Text
          style={compact ? styles.nameCompact : styles.name}
          numberOfLines={1}
        >
          {name}
        </Text>
        {meta ? (
          <Text
            style={compact ? styles.metaCompact : styles.meta}
            numberOfLines={1}
          >
            {meta}
          </Text>
        ) : null}
        {tags.length && !compact ? (
          <View style={styles.tags}>
            {tags.map(t => (
              <Chip key={t} label={t} />
            ))}
          </View>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { overflow: 'hidden', backgroundColor: C.night },
  scrim: {
    backgroundImage:
      'linear-gradient(180deg, rgba(11,6,20,0) 45%, rgba(11,6,20,0.35) 70%, rgba(11,6,20,0.85) 100%)',
  },
  info: {
    position: 'absolute',
    left: S.xl,
    right: S.xl,
    bottom: S.xl,
    gap: S.xs,
  },
  infoCompact: { left: S.lg, right: S.lg, bottom: S.lg, gap: 2 },
  name: { ...T.name, color: C.ink },
  nameCompact: { ...T.heading, fontFamily: T.name.fontFamily, color: C.ink },
  meta: { ...T.caption, color: C.ink2 },
  metaCompact: { ...T.caption, fontSize: 11, color: C.ink2 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm, marginTop: S.md },
});
