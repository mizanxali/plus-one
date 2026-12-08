// The tilted card deck. The top card follows your finger with physics and
// rotates with drag speed; fling right to like, left to pass. The cards
// behind peek out tilted, and slide up when the top one leaves.

import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  runOnUI,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { PhotoCard } from './PhotoCard';
import { usePhotoSrc } from '../photos';
import { DISTANCE_LABEL, genderText, hash } from '../model';
import type { FeedItem } from '../feed';
import { useProfile } from '../peers';
import { Glass } from '../glass';
import { thud } from '../haptics';
import { C, M, R, S, T } from '../theme';

const VISIBLE = 3;

export type DeckHandle = { fling: (dir: 1 | -1) => void };

type Props = {
  items: FeedItem[];
  width: number;
  height: number;
  onLike: (id: string) => void;
  onPass: (id: string) => void;
  onOpen: (id: string) => void;
};

/** A stable tilt per person, so the pile looks hand-stacked. */
const tiltOf = (id: string) => ((parseInt(hash(id), 36) % 7) - 3) * 1.4;

export const Deck = forwardRef<DeckHandle, Props>(function DeckInner(
  { items, width, height, onLike, onPass, onOpen },
  ref,
) {
  const top = useRef<DeckHandle>(null);
  useImperativeHandle(ref, () => ({ fling: d => top.current?.fling(d) }), []);
  const shown = items.slice(0, VISIBLE);
  return (
    <View style={{ width, height }}>
      {shown
        .map((item, index) => (
          <DeckCard
            key={item.id}
            ref={index === 0 ? top : undefined}
            item={item}
            index={index}
            width={width}
            height={height}
            onDone={dir => (dir > 0 ? onLike(item.id) : onPass(item.id))}
            onOpen={() => onOpen(item.id)}
          />
        ))
        .reverse()}
    </View>
  );
});

type CardProps = {
  item: FeedItem;
  index: number;
  width: number;
  height: number;
  onDone: (dir: 1 | -1) => void;
  onOpen: () => void;
};

const DeckCard = forwardRef<DeckHandle, CardProps>(function DeckCardInner(
  { item, index, width, height, onDone, onOpen },
  ref,
) {
  const photo = usePhotoSrc(item.id);
  const profile = useProfile(item.id);
  const x = useSharedValue(0);
  const y = useSharedValue(0);
  const pos = useSharedValue(index + 0.6); // arrives from slightly behind
  const tilt = tiltOf(item.id);
  const leaving = useSharedValue(false);

  useEffect(() => {
    pos.value = withSpring(index, M.springSoft);
  }, [index, pos]);

  const fly = (dir: 1 | -1, vx = 0) => {
    'worklet';
    if (leaving.value) return;
    leaving.value = true;
    runOnJS(thud)();
    x.value = withSpring(
      dir * width * 1.6,
      { ...M.spring, velocity: vx },
      () => runOnJS(onDone)(dir),
    );
    y.value = withTiming(y.value + 60, { duration: 400 });
  };

  useImperativeHandle(ref, () => ({ fling: d => runOnUI(fly)(d) }));

  const pan = Gesture.Pan()
    .enabled(index === 0)
    .onChange(e => {
      x.value += e.changeX;
      y.value += e.changeY;
    })
    .onEnd(e => {
      const far = Math.abs(x.value) > width * 0.32;
      const fast = Math.abs(e.velocityX) > 900;
      if (far || fast) {
        fly(x.value + e.velocityX * 0.1 > 0 ? 1 : -1, e.velocityX);
      } else {
        x.value = withSpring(0, M.springBouncy);
        y.value = withSpring(0, M.springBouncy);
      }
    });

  const tapG = Gesture.Tap()
    .enabled(index === 0)
    .onEnd(() => runOnJS(onOpen)());

  const anim = useAnimatedStyle(() => {
    const p = pos.value;
    return {
      zIndex: 10 - index,
      transform: [
        { translateX: x.value + p * 10 * Math.sign(tilt || 1) },
        { translateY: y.value - p * 14 },
        { scale: 1 - p * 0.05 },
        {
          rotate: `${
            interpolate(x.value, [-width, 0, width], [-16, 0, 16]) +
            tilt * (0.35 + Math.min(p, 1.5) * 0.65)
          }deg`,
        },
      ],
      opacity: interpolate(p, [0, 2, 3], [1, 0.9, 0]),
    };
  });

  const age = profile?.age ?? item.card.age;
  const meta = [age, genderText(item.card), DISTANCE_LABEL[item.distance]].join(' · ');

  return (
    <GestureDetector gesture={Gesture.Exclusive(pan, tapG)}>
      <Animated.View style={[StyleSheet.absoluteFill, anim]}>
        <PhotoCard
          photo={photo}
          width={width}
          height={height}
          name={item.card.name}
          meta={meta}
          tags={item.card.interests}
          seed={(parseInt(hash(item.id), 36) % 100) / 100}
          live={index === 0}
          style={styles.shadow}
        >
          <Stamp x={x} width={width} dir={1} label="LIKE" />
          <Stamp x={x} width={width} dir={-1} label="PASS" />
        </PhotoCard>
      </Animated.View>
    </GestureDetector>
  );
});

function Stamp({
  x,
  width,
  dir,
  label,
}: {
  x: SharedValue<number>;
  width: number;
  dir: 1 | -1;
  label: string;
}) {
  const anim = useAnimatedStyle(() => {
    const o = interpolate(x.value * dir, [width * 0.05, width * 0.3], [0, 1], 'clamp');
    return {
      opacity: o,
      transform: [{ scale: 0.8 + o * 0.2 }, { rotate: `${-dir * 12}deg` }],
    };
  });
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.stamp, dir > 0 ? styles.stampLeft : styles.stampRight, anim]}
    >
      <Glass radius={R.pill} strong style={dir > 0 ? styles.likeEdge : undefined}>
        <Text style={styles.stampText}>{label}</Text>
      </Glass>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  shadow: { boxShadow: '0 18px 40px rgba(0,0,0,0.45)' },
  stamp: { position: 'absolute', top: S.xxl },
  stampLeft: { left: S.xl },
  stampRight: { right: S.xl },
  likeEdge: { borderColor: C.ember },
  stampText: {
    ...T.overline,
    fontSize: 16,
    lineHeight: 20,
    letterSpacing: 3,
    color: C.ink,
    paddingHorizontal: S.xl,
    paddingVertical: 10,
  },
});
