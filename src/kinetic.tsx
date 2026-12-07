// Kinetic type and motion helpers: staggered headlines, rolling numbers, and
// the off-beat pulse wrapper.

import { useEffect, type ReactNode } from 'react';
import {
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useBeat, useCalm } from './motion';
import { M } from './theme';

/**
 * A headline whose letters rise and un-blur one after another. Change `key`
 * on the parent to replay it.
 */
export function KineticText({
  text,
  style,
  align = 'center',
  delay = 0,
}: {
  text: string;
  style: StyleProp<TextStyle>;
  align?: 'left' | 'center';
  delay?: number;
}) {
  const calm = useCalm();
  const words = text.split(' ');
  let index = 0;
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel={text}
      style={[styles.wrap, align === 'center' && styles.wrapCenter]}
    >
      {words.map((word, w) => (
        <View key={w} style={styles.word}>
          {[...word, w < words.length - 1 ? ' ' : ''].map((ch, c) => {
            const i = index++;
            return (
              <Letter
                key={c}
                ch={ch}
                style={style}
                delay={calm ? 0 : delay + i * M.stagger}
                calm={calm}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

function Letter({
  ch,
  style,
  delay,
  calm,
}: {
  ch: string;
  style: StyleProp<TextStyle>;
  delay: number;
  calm: boolean;
}) {
  const p = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    if (!calm) p.value = withDelay(delay, withSpring(1, M.springSoft));
  }, [calm, delay, p]);
  const anim = useAnimatedStyle(() => ({
    opacity: Math.min(1, p.value * 1.4),
    transform: [
      { translateY: (1 - p.value) * 22 },
      { rotate: `${(1 - p.value) * 8}deg` },
    ],
  }));
  return (
    <Animated.View style={anim} importantForAccessibility="no-hide-descendants">
      <Text style={style}>{ch}</Text>
    </Animated.View>
  );
}

const DIGITS = '0123456789';

/** An odometer: each digit rolls to its new value. */
export function RollingNumber({
  value,
  style,
}: {
  value: number;
  style: StyleProp<TextStyle>;
}) {
  const flat = StyleSheet.flatten(style) ?? {};
  const lineHeight = flat.lineHeight ?? (flat.fontSize ?? 16) * 1.3;
  const digits = String(Math.max(0, Math.round(value))).split('');
  return (
    <View
      style={[styles.row, { height: lineHeight }]}
      accessible
      accessibilityLabel={String(value)}
    >
      {digits.map((d, i) => (
        // Keyed from the right so units stay units when the number grows.
        <Digit
          key={digits.length - i}
          digit={Number(d)}
          lineHeight={lineHeight}
          style={style}
        />
      ))}
    </View>
  );
}

function Digit({
  digit,
  lineHeight,
  style,
}: {
  digit: number;
  lineHeight: number;
  style: StyleProp<TextStyle>;
}) {
  const y = useSharedValue(-digit * lineHeight);
  useEffect(() => {
    y.value = withSpring(-digit * lineHeight, M.spring);
  }, [digit, lineHeight, y]);
  const anim = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }],
  }));
  return (
    <View style={[styles.clip, { height: lineHeight }]}>
      <Animated.View style={anim}>
        {[...DIGITS].map(n => (
          <Text key={n} style={[style, { lineHeight, height: lineHeight }]}>
            {n}
          </Text>
        ))}
      </Animated.View>
    </View>
  );
}

/** Scales its children slightly on every off-beat. */
export function Pulse({
  children,
  amount = 0.06,
  style,
}: {
  children: ReactNode;
  amount?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const beat = useBeat();
  const anim = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + beat.value * amount }],
  }));
  return <Animated.View style={[anim, style]}>{children}</Animated.View>;
}

/** Fades and lifts children in once, after `delay` ms. */
export function Rise({
  children,
  delay = 0,
  style,
}: {
  children: ReactNode;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const calm = useCalm();
  const p = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    if (!calm)
      p.value = withDelay(
        delay,
        withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) }),
      );
  }, [calm, delay, p]);
  const anim = useAnimatedStyle(() => ({
    opacity: p.value,
    transform: [{ translateY: (1 - p.value) * 16 }],
  }));
  return <Animated.View style={[anim, style]}>{children}</Animated.View>;
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap' },
  wrapCenter: { justifyContent: 'center' },
  word: { flexDirection: 'row' },
  row: { flexDirection: 'row' },
  clip: { overflow: 'hidden' },
});
