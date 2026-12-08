// One person in full: photo, details, bio and prompts, and like or pass.

import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Heart, MessageCircle, X } from 'lucide-react-native';
import { PhotoCard } from '../graphics/PhotoCard';
import { usePhotoSrc } from '../photos';
import { useProfile, usePeers, distanceOfPeer } from '../peers';
import { like, pass, useRel } from '../likes';
import { inFeed, isMatch } from '../matching';
import { DISTANCE_LABEL, genderText, hash } from '../model';
import { Glass, IconButton, Pill } from '../glass';
import { Rise } from '../kinetic';
import { Overline } from '../ui';
import type { RootProps } from '../nav';
import { C, S, T } from '../theme';

export function Person({ route, navigation }: RootProps<'Person'>) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const profile = useProfile(id);
  const peer = usePeers()[id];
  const rel = useRel(id);
  const photo = usePhotoSrc(id);
  const card = peer?.card ?? profile;

  if (!card) {
    return (
      <View style={[styles.scrim, styles.center]}>
        <Text style={styles.body}>They’re out of range.</Text>
        <Pill label="Close" onPress={() => navigation.goBack()} />
      </View>
    );
  }

  const distance = peer ? DISTANCE_LABEL[distanceOfPeer(peer)] : 'out of range';
  const cardW = width - S.page * 2;
  const matched = isMatch(rel);
  const canDecide = inFeed(rel);

  return (
    <View style={styles.scrim}>
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingTop: insets.top + S.md, paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <PhotoCard
          photo={photo}
          width={cardW}
          height={cardW * 1.3}
          name={card.name}
          meta={[card.age, genderText(card), distance].join(' · ')}
          tags={card.interests}
          seed={(parseInt(hash(id), 36) % 100) / 100}
          strength={0.75}
          live
        />
        {!profile ? (
          <Text style={styles.hint}>Getting the rest of their profile…</Text>
        ) : null}
        {profile?.bio ? (
          <Rise delay={80}>
            <Glass style={styles.panel}>
              <Overline>About</Overline>
              <Text style={styles.body}>{profile.bio}</Text>
            </Glass>
          </Rise>
        ) : null}
        {profile?.prompts?.map((p, i) => (
          <Rise key={p.q} delay={140 + i * 60}>
            <Glass style={styles.panel}>
              <Overline>{p.q}</Overline>
              <Text style={styles.answer}>{p.a}</Text>
            </Glass>
          </Rise>
        ))}
      </ScrollView>

      <View style={[styles.close, { top: insets.top + S.md + S.md }]}>
        <IconButton icon={X} size={44} onPress={() => navigation.goBack()} accessibilityLabel="Close" />
      </View>

      <View style={[styles.actions, { paddingBottom: insets.bottom + S.lg }]}>
        {matched ? (
          <Pill
            icon={MessageCircle}
            label={`Chat with ${card.name}`}
            strong
            onPress={() => navigation.replace('Chat', { id })}
          />
        ) : canDecide ? (
          <>
            <IconButton
              icon={X}
              size={60}
              onPress={() => {
                pass(id);
                navigation.goBack();
              }}
              accessibilityLabel="Pass"
            />
            <IconButton
              icon={Heart}
              size={72}
              filled
              onPress={() => {
                like(id);
                navigation.goBack();
              }}
              accessibilityLabel="Like"
            />
          </>
        ) : rel?.iLiked ? (
          <Pill icon={Heart} label="You liked them" />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: C.scrim },
  center: { alignItems: 'center', justifyContent: 'center', gap: S.lg },
  page: { paddingHorizontal: S.page, gap: S.md },
  panel: { padding: S.xl, gap: S.sm },
  body: { ...T.body, color: C.ink },
  answer: { ...T.title, fontSize: 24, lineHeight: 30, color: C.ink },
  hint: { ...T.caption, color: C.ink3, textAlign: 'center' },
  close: { position: 'absolute', right: S.page + S.md },
  actions: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: S.xl,
  },
});
