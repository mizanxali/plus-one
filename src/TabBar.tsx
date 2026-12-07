// The floating glass tab bar, with a highlight that slides between tabs.

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { Footprints, Heart, Radio, User, type LucideIcon } from 'lucide-react-native';
import { Glass } from './glass';
import { tap } from './haptics';
import { useUnread } from './chat';
import { BLUR, C, M, R, S, T } from './theme';

const ICONS: Record<string, LucideIcon> = {
  Nearby: Radio,
  Matches: Heart,
  Paths: Footprints,
  Me: User,
};

export const TAB_BAR_HEIGHT = 64;

export function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const unread = useUnread();
  const unreadTotal = Object.values(unread).reduce((a, b) => a + b, 0);
  const tabW = width / state.routes.length;
  const x = useSharedValue(0);

  useEffect(() => {
    x.value = withSpring(state.index * tabW, M.spring);
  }, [state.index, tabW, x]);

  const highlight = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrap, { bottom: Math.max(insets.bottom, S.md) }]}
    >
      <Glass radius={R.pill} blur={BLUR.bar} style={styles.bar}>
        <View
          style={styles.row}
          onLayout={e => setWidth(e.nativeEvent.layout.width)}
        >
          {width > 0 ? (
            <Animated.View
              style={[styles.highlight, { width: tabW - S.sm }, highlight]}
            />
          ) : null}
          {state.routes.map((route, i) => {
            const Icon = ICONS[route.name] ?? Radio;
            const focused = state.index === i;
            const badge = route.name === 'Matches' && unreadTotal > 0;
            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={route.name}
                style={styles.tab}
                onPress={() => {
                  const e = navigation.emit({
                    type: 'tabPress',
                    target: route.key,
                    canPreventDefault: true,
                  });
                  if (!focused && !e.defaultPrevented) {
                    tap();
                    navigation.navigate(route.name);
                  }
                }}
              >
                <View>
                  <Icon
                    size={22}
                    color={focused ? C.ink : C.ink3}
                    strokeWidth={focused ? 2 : 1.6}
                  />
                  {badge ? <View style={styles.badge} /> : null}
                </View>
                <Text style={[styles.label, focused && styles.labelOn]}>
                  {route.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: S.page, right: S.page },
  bar: { height: TAB_BAR_HEIGHT },
  row: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  highlight: {
    position: 'absolute',
    left: S.xs,
    top: S.xs + 2,
    bottom: S.xs + 2,
    borderRadius: R.pill,
    backgroundColor: 'rgba(255,255,255,0.12)',
    boxShadow: `inset 0 1px 0 ${C.glassEdgeTop}`,
  },
  label: { ...T.caption, fontSize: 10, lineHeight: 12, color: C.ink3 },
  labelOn: { color: C.ink },
  badge: {
    position: 'absolute',
    top: -1,
    right: -3,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: C.ember,
  },
});
