// Glass components: frosted panels and pills over the moving background.
// Real native blur normally; a flat translucent fill in low-power mode.

import type { ReactNode } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from '@sbaiahmed1/react-native-blur';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { useLowPower } from './motion';
import { tap } from './haptics';
import { BLUR, C, M, R, S, T } from './theme';
import { RollingNumber } from './kinetic';

// Native blur only on iOS. Android's blur captures the views behind it by
// drawing them into a bitmap, and Skia's GPU surface (the backdrop and every
// photo) draws as black there, so the glass came out grey. Android gets tinted
// glass instead; behind it is mostly the already-soft gradient.
const NATIVE_BLUR = Platform.OS === 'ios';

type GlassProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  radius?: number;
  blur?: number;
  /** A brighter fill, for things that need to read as pressable or selected. */
  strong?: boolean;
};

/** The base glass surface. Children sit on top of the blur and sheen. */
export function Glass({
  children,
  style,
  radius = R.panel,
  blur = BLUR.panel,
  strong,
}: GlassProps) {
  const low = useLowPower();
  return (
    <View style={[styles.glass, { borderRadius: radius }, style]}>
      {low ? (
        <View style={[StyleSheet.absoluteFill, styles.flat]} />
      ) : NATIVE_BLUR ? (
        <BlurView
          style={StyleSheet.absoluteFill}
          blurType="dark"
          blurAmount={blur}
          blurRounds={4}
          overlayColor="transparent"
          reducedTransparencyFallbackColor={C.glassFlat}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.tint]} />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          strong ? styles.sheenStrong : styles.sheen,
          { borderRadius: radius },
        ]}
      />
      {children}
    </View>
  );
}

const PRESS_SCALE = 0.94;

/** Wraps children in a spring-scaled pressable with a light haptic. */
export function Squish({
  children,
  onPress,
  style,
  disabled,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPressIn={() => {
        s.value = withSpring(PRESS_SCALE, M.spring);
      }}
      onPressOut={() => {
        s.value = withSpring(1, M.springBouncy);
      }}
      onPress={() => {
        tap();
        onPress?.();
      }}
    >
      <Animated.View style={[anim, style]}>{children}</Animated.View>
    </Pressable>
  );
}

/** A text pill, optionally with a leading icon. */
export function Pill({
  label,
  icon: Icon,
  onPress,
  strong,
  style,
}: {
  label: string;
  icon?: LucideIcon;
  onPress?: () => void;
  strong?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const body = (
    <Glass radius={R.pill} blur={BLUR.pill} strong={strong} style={style}>
      <View style={styles.pillRow}>
        {Icon ? <Icon size={16} color={C.ink} strokeWidth={1.75} /> : null}
        <Text style={styles.pillText}>{label}</Text>
      </View>
    </Glass>
  );
  return onPress ? (
    <Squish onPress={onPress} accessibilityLabel={label}>
      {body}
    </Squish>
  ) : (
    body
  );
}

/** A "# tag" chip, as on the reference's photo cards. */
export function Chip({
  label,
  style,
}: {
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Glass radius={R.pill} blur={BLUR.pill} style={style}>
      <Text style={styles.chipText} numberOfLines={1}>
        <Text style={styles.chipHash}># </Text>
        {label}
      </Text>
    </Glass>
  );
}

/** An icon plus a rolling number: likes, matches, people nearby. */
export function Counter({
  icon: Icon,
  value,
  onPress,
  accessibilityLabel,
}: {
  icon: LucideIcon;
  value: number;
  onPress?: () => void;
  accessibilityLabel: string;
}) {
  const body = (
    <Glass radius={R.pill} blur={BLUR.pill}>
      <View style={styles.pillRow}>
        <Icon size={17} color={C.ink} fill={C.ink} strokeWidth={0} />
        <RollingNumber value={value} style={styles.counterText} />
      </View>
    </Glass>
  );
  return (
    <Squish onPress={onPress} accessibilityLabel={accessibilityLabel}>
      {body}
    </Squish>
  );
}

/** A round glass button with one icon. */
export function IconButton({
  icon: Icon,
  onPress,
  size = 48,
  accessibilityLabel,
  filled,
}: {
  icon: LucideIcon;
  onPress?: () => void;
  size?: number;
  accessibilityLabel: string;
  filled?: boolean;
}) {
  return (
    <Squish onPress={onPress} accessibilityLabel={accessibilityLabel}>
      <Glass
        radius={size / 2}
        blur={BLUR.pill}
        strong
        style={{ width: size, height: size }}
      >
        <View style={styles.center}>
          <Icon
            size={size * 0.42}
            color={C.ink}
            fill={filled ? C.ink : 'transparent'}
            strokeWidth={1.75}
          />
        </View>
      </Glass>
    </Squish>
  );
}

const styles = StyleSheet.create({
  glass: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.glassEdge,
  },
  flat: { backgroundColor: C.glassFlat },
  tint: { backgroundColor: C.glassTint },
  sheen: {
    backgroundColor: C.glassFill,
    backgroundImage:
      'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 55%)',
    boxShadow: `inset 0 1px 0 ${C.glassEdgeTop}`,
  },
  sheenStrong: {
    backgroundColor: C.glassFillStrong,
    backgroundImage:
      'linear-gradient(180deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 60%)',
    boxShadow: `inset 0 1px 0 ${C.glassEdgeTop}`,
  },
  pillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    paddingHorizontal: S.lg,
    paddingVertical: 10,
  },
  pillText: { ...T.label, color: C.ink },
  chipText: {
    ...T.label,
    color: C.ink,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipHash: { color: C.ink3 },
  counterText: { ...T.heading, color: C.ink },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
