// The grid: two offset columns of photo cards, like the reference's right
// screen. The right column lags behind the scroll for parallax.

import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { PhotoCard } from './PhotoCard';
import { usePhotoSrc } from '../photos';
import { DISTANCE_LABEL, hash } from '../model';
import type { FeedItem } from '../feed';
import { Rise } from '../kinetic';
import { useCalm } from '../motion';
import { R, S } from '../theme';

const PARALLAX = 0.12;

export function Grid({
  items,
  width,
  header,
  footerPad,
  onOpen,
}: {
  items: FeedItem[];
  width: number;
  header: ReactNode;
  footerPad: number;
  onOpen: (id: string) => void;
}) {
  const calm = useCalm();
  const y = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(e => {
    y.value = e.contentOffset.y;
  });
  const lag = useAnimatedStyle(() => ({
    transform: [{ translateY: calm ? 0 : -y.value * PARALLAX }],
  }));

  const colW = (width - S.page * 2 - S.md) / 2;
  const left = items.filter((_, i) => i % 2 === 0);
  const right = items.filter((_, i) => i % 2 === 1);

  return (
    <Animated.ScrollView
      onScroll={onScroll}
      scrollEventThrottle={16}
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingBottom: footerPad }}
    >
      {header}
      <View style={styles.cols}>
        <View style={styles.col}>
          {left.map((it, i) => (
            <Tile key={it.id} item={it} w={colW} i={i * 2} onOpen={onOpen} />
          ))}
        </View>
        <Animated.View style={[styles.col, styles.offset, lag]}>
          {right.map((it, i) => (
            <Tile key={it.id} item={it} w={colW} i={i * 2 + 1} onOpen={onOpen} />
          ))}
        </Animated.View>
      </View>
    </Animated.ScrollView>
  );
}

function Tile({
  item,
  w,
  i,
  onOpen,
}: {
  item: FeedItem;
  w: number;
  i: number;
  onOpen: (id: string) => void;
}) {
  const photo = usePhotoSrc(item.id);
  // Heights vary a little so the columns don't line up.
  const h = w * (i % 3 === 0 ? 1.45 : 1.3);
  return (
    <Rise delay={Math.min(i, 8) * 50}>
      <Pressable
        onPress={() => onOpen(item.id)}
        accessibilityRole="button"
        accessibilityLabel={`${item.card.name}, ${item.card.age}`}
      >
        <PhotoCard
          photo={photo}
          width={w}
          height={h}
          name={item.card.name}
          meta={`${item.card.age} · ${DISTANCE_LABEL[item.distance]}`}
          seed={(parseInt(hash(item.id), 36) % 100) / 100}
          radius={R.tile + 6}
          compact
        />
      </Pressable>
    </Rise>
  );
}

const styles = StyleSheet.create({
  cols: { flexDirection: 'row', gap: S.md, paddingHorizontal: S.page },
  col: { flex: 1, gap: S.md },
  offset: { marginTop: S.xxl * 2 },
});
