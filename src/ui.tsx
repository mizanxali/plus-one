// Layout and small shared pieces that aren't glass primitives.

import type { ReactNode } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Glass } from './glass';
import { BLUR, C, R, S, T } from './theme';

/** A transparent scrolling page over the backdrop, padded for safe areas. */
export function Screen({
  children,
  scroll = true,
  style,
}: {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const insets = useSafeAreaInsets();
  const pad = {
    paddingTop: insets.top + S.md,
    paddingBottom: insets.bottom + S.xxl,
  };
  return scroll ? (
    <ScrollView
      style={styles.fill}
      contentContainerStyle={[styles.page, pad, style]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, styles.page, pad, style]}>{children}</View>
  );
}

/** A round photo. */
export function Avatar({
  source,
  size = 40,
  ring,
}: {
  source: ImageSourcePropType;
  size?: number;
  ring?: boolean;
}) {
  return (
    <Image
      source={source}
      style={[
        { width: size, height: size, borderRadius: size / 2 },
        ring && styles.ring,
      ]}
    />
  );
}

/** Overlapping avatars, as in the reference's bottom-left corner. */
export function AvatarStack({
  sources,
  size = 40,
}: {
  sources: ImageSourcePropType[];
  size?: number;
}) {
  return (
    <View style={styles.stack}>
      {sources.map((s, i) => (
        <View
          key={i}
          style={[i > 0 && { marginLeft: -size * 0.32 }, { zIndex: -i }]}
        >
          <Avatar source={s} size={size} ring />
        </View>
      ))}
    </View>
  );
}

/** Avatar, name and a line under it, in a glass pill. */
export function PersonPill({
  source,
  name,
  sub,
}: {
  source: ImageSourcePropType;
  name: string;
  sub?: string;
}) {
  return (
    <Glass radius={R.pill} blur={BLUR.pill} strong>
      <View style={styles.personRow}>
        <Avatar source={source} size={36} />
        <View>
          <Text style={styles.personName}>{name}</Text>
          {sub ? <Text style={styles.personSub}>{sub}</Text> : null}
        </View>
      </View>
    </Glass>
  );
}

/** A small uppercase section label. */
export function Overline({ children }: { children: string }) {
  return <Text style={styles.overline}>{children}</Text>;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  page: { paddingHorizontal: S.page, gap: S.lg },
  ring: { borderWidth: 2, borderColor: 'rgba(255,255,255,0.7)' },
  stack: { flexDirection: 'row' },
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    paddingLeft: 5,
    paddingRight: S.lg,
    paddingVertical: 5,
  },
  personName: { ...T.label, color: C.ink },
  personSub: { ...T.caption, fontSize: 11, lineHeight: 14, color: C.ink3 },
  overline: { ...T.overline, color: C.ink3, marginTop: S.md },
});
