// Hot/cold finder for a match who's letting you find them. The screen heats
// from teal to ember and pulses faster as the signal gets stronger, with
// Geiger-style haptics and a warmer/colder trend. Signal strength only exists
// on a direct Bluetooth link; further away it can only say how many phones
// are in between.

import { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  type SharedValue,
} from 'react-native-reanimated';
import { X } from 'lucide-react-native';
import { usePeers, cachedProfile } from '../peers';
import { useTheirGrant } from '../finder';
import { useNow } from './Chat';
import { imageSource, usePhotoSrc } from '../photos';
import { IconButton } from '../glass';
import { Avatar } from '../ui';
import { frameClock } from '../clock';
import { click } from '../haptics';
import { useCalm } from '../motion';
import type { RootProps } from '../nav';
import { C, M, S, T } from '../theme';

/** -90 dBm (far) → 0, -40 dBm (touching) → 1. */
export const heatOf = (rssi: number) => Math.max(0, Math.min(1, (rssi + 90) / 50));

const TREND_DB = 4;

export function Finder({ route, navigation }: RootProps<'Finder'>) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const calm = useCalm();
  const now = useNow(5_000);
  const grant = useTheirGrant(id, now);
  const peer = usePeers()[id];
  const name = peer?.card.name ?? cachedProfile(id)?.name ?? 'them';
  const src = imageSource(usePhotoSrc(id));
  const rssi = peer && peer.hops === 0 ? peer.rssi : undefined;

  const heat = useSharedValue(0);
  const target = rssi == null ? 0 : heatOf(rssi);
  useEffect(() => {
    heat.value = withSpring(target, M.springSoft);
  }, [target, heat]);

  // Warmer / colder: compare with the reading ~3 s ago.
  const history = useRef<{ at: number; rssi: number }[]>([]);
  const [trend, setTrend] = useState<'warmer' | 'colder' | 'steady'>('steady');
  useEffect(() => {
    if (rssi == null) return;
    const t = Date.now();
    const h = history.current;
    h.push({ at: t, rssi });
    while (h.length && t - h[0].at > 4000) h.shift();
    const old = h.find(x => t - x.at >= 2500);
    if (old) {
      const d = rssi - old.rssi;
      setTrend(d >= TREND_DB ? 'warmer' : d <= -TREND_DB ? 'colder' : 'steady');
    }
  }, [rssi]);

  // Geiger clicks: faster as it heats up.
  const heatRef = useRef(target);
  heatRef.current = target;
  useEffect(() => {
    if (!grant || rssi == null) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      click();
      timer = setTimeout(tick, 1100 - heatRef.current * 950);
    };
    timer = setTimeout(tick, 400);
    return () => clearTimeout(timer);
  }, [grant, rssi == null]); // eslint-disable-line react-hooks/exhaustive-deps

  const bg = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      heat.value,
      [0, 0.5, 1],
      ['rgba(15,118,110,0.55)', 'rgba(139,92,246,0.45)', 'rgba(255,107,53,0.6)'],
    ),
  }));

  // The pulse speeds up with heat: 0.5 Hz cold, 3 Hz hot.
  const phase = useDerivedValue(() => {
    if (calm) return 0;
    const hz = 0.5 + heat.value * 2.5;
    return ((frameClock.value / 1000) * hz) % 1;
  });
  const core = useAnimatedStyle(() => ({ transform: [{ scale: 0.9 + heat.value * 0.35 }] }));

  const headline = !grant
    ? `${name} isn’t sharing right now`
    : rssi == null
      ? peer
        ? `${name} is about ${peer.hops + 1} phones away`
        : `${name} is out of range`
      : target > 0.85
        ? 'Right next to you'
        : trend === 'warmer'
          ? 'Warmer'
          : trend === 'colder'
            ? 'Colder'
            : target > 0.55
              ? 'Close'
              : 'Keep moving';

  const sub = !grant
    ? 'The finder works only while they let you find them.'
    : rssi == null
      ? 'Head toward the crowd and check again. The finder needs a direct Bluetooth link.'
      : 'Walk around slowly. The pulse speeds up as you get closer.';

  return (
    <View style={styles.fill}>
      <Animated.View style={[StyleSheet.absoluteFill, bg]} />
      <View style={[styles.close, { top: insets.top + S.md }]}>
        <IconButton icon={X} size={44} onPress={() => navigation.goBack()} accessibilityLabel="Close" />
      </View>
      <View style={styles.center}>
        <View style={styles.stage}>
          {[0, 0.33, 0.66].map(o => (
            <Ring key={o} phase={phase} heat={heat} offset={o} />
          ))}
          <Animated.View style={core}>
            {src ? <Avatar source={src} size={120} ring /> : null}
          </Animated.View>
        </View>
        <Text style={styles.headline} accessibilityLiveRegion="polite">
          {headline}
        </Text>
        <Text style={styles.sub}>{sub}</Text>
      </View>
    </View>
  );
}

function Ring({
  phase,
  heat,
  offset,
}: {
  phase: SharedValue<number>;
  heat: SharedValue<number>;
  offset: number;
}) {
  const anim = useAnimatedStyle(() => {
    const p = (phase.value + offset) % 1;
    return {
      opacity: (1 - p) * 0.7,
      transform: [{ scale: 0.6 + p * (1.6 + heat.value) }],
    };
  });
  return <Animated.View style={[styles.ring, anim]} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: 'rgba(11,6,20,0.6)' },
  close: { position: 'absolute', right: S.page, zIndex: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: S.xxl, gap: S.lg },
  stage: { width: 280, height: 280, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.8)',
  },
  headline: { ...T.display, fontSize: 40, lineHeight: 46, color: C.ink, textAlign: 'center' },
  sub: { ...T.body, color: C.ink2, textAlign: 'center' },
});
