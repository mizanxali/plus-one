// "It’s a match": the two photos fly in from opposite sides and collide, a
// glass ripple spreads from the impact, and the headline staggers in.

import { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { MessageCircle } from 'lucide-react-native';
import { PhotoCard } from '../graphics/PhotoCard';
import { usePhotoSrc } from '../photos';
import { usePeers, useProfile } from '../peers';
import { addressStore, useMyProfile } from '../me';
import { useStore } from '../store';
import { dismissNewMatch } from '../likes';
import { KineticText, Rise } from '../kinetic';
import { Pill } from '../glass';
import { useCalm } from '../motion';
import type { RootProps } from '../nav';
import { C, M, S, T } from '../theme';

export function MatchMoment({ route, navigation }: RootProps<'Match'>) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const calm = useCalm();
  const me = useMyProfile();
  const myId = useStore(addressStore);
  const mine = usePhotoSrc(myId);
  const theirs = usePhotoSrc(id);
  const profile = useProfile(id);
  const peer = usePeers()[id];
  const name = peer?.card.name ?? profile?.name ?? 'Someone';

  const cardW = width * 0.42;
  const cardH = cardW * 1.32;
  const p = useSharedValue(calm ? 1 : 0);
  const ripple = useSharedValue(calm ? 1 : 0);

  useEffect(() => {
    if (calm) return;
    p.value = withSpring(1, M.springBouncy);
    ripple.value = withDelay(
      260,
      withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })),
    );
  }, [calm, p, ripple]);

  const left = useAnimatedStyle(() => ({
    transform: [
      { translateX: (1 - p.value) * -width },
      { translateX: cardW * 0.22 },
      { rotate: `${-10 + (1 - p.value) * -30}deg` },
    ],
  }));
  const right = useAnimatedStyle(() => ({
    transform: [
      { translateX: (1 - p.value) * width },
      { translateX: -cardW * 0.22 },
      { translateY: 24 },
      { rotate: `${8 + (1 - p.value) * 30}deg` },
    ],
  }));
  const ring = useAnimatedStyle(() => ({
    opacity: (1 - ripple.value) * 0.9,
    transform: [{ scale: 0.3 + ripple.value * 2.6 }],
  }));

  const close = (then?: () => void) => {
    dismissNewMatch(id);
    navigation.goBack();
    then?.();
  };

  return (
    <View style={[styles.fill, { paddingTop: insets.top + S.xxl, paddingBottom: insets.bottom + S.xl }]}>
      <KineticText text="It’s a match" style={styles.hero} delay={250} />
      <Rise delay={700}>
        <Text style={styles.sub}>You and {name} liked each other.</Text>
      </Rise>

      <View style={[styles.stage, { height: cardH + 60 }]}>
        <Animated.View pointerEvents="none" style={[styles.ring, ring]} />
        <Animated.View style={[styles.cardWrap, left]}>
          <PhotoCard photo={mine} width={cardW} height={cardH} name={me?.name ?? 'You'} compact />
        </Animated.View>
        <Animated.View style={[styles.cardWrap, right]}>
          <PhotoCard photo={theirs} width={cardW} height={cardH} name={name} seed={0.7} compact live />
        </Animated.View>
      </View>

      <Rise delay={900} style={styles.actions}>
        <Pill
          icon={MessageCircle}
          label={`Say hi to ${name}`}
          strong
          onPress={() => close(() => navigation.navigate('Chat', { id }))}
        />
        <Pill label="Keep looking" onPress={() => close()} />
      </Rise>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: C.scrim, alignItems: 'center', gap: S.md },
  hero: { ...T.display, fontSize: 60, lineHeight: 66, color: C.ink },
  sub: { ...T.body, color: C.ink2, textAlign: 'center' },
  stage: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: S.xl,
  },
  cardWrap: { boxShadow: '0 20px 40px rgba(0,0,0,0.5)', borderRadius: 24 },
  ring: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 110,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.7)',
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  actions: { gap: S.md, alignItems: 'center', marginTop: 'auto' },
});
