// Matches, newest first, with the last message and unread counts. People
// you've liked who haven't liked you back sit in a row at the top.

import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Heart } from 'lucide-react-native';
import { matchIds, useRels } from '../likes';
import { useLastMessage, useUnread } from '../chat';
import { cachedProfile, usePeers } from '../peers';
import { imageSource, usePhotoSrc } from '../photos';
import { Glass } from '../glass';
import { KineticText, Rise } from '../kinetic';
import { Avatar, Overline, Screen } from '../ui';
import { TAB_BAR_HEIGHT } from '../TabBar';
import type { TabProps } from '../nav';
import { C, R, S, T } from '../theme';

export function Matches({ navigation }: TabProps<'Matches'>) {
  const rels = useRels();
  const unread = useUnread();
  const matches = useMemo(() => matchIds(rels), [rels]);
  const waiting = useMemo(
    () =>
      Object.entries(rels)
        .filter(([, r]) => r.iLiked && !r.matchedAt && !r.unmatchedAt)
        .sort(([, a], [, b]) => (b.iLiked ?? 0) - (a.iLiked ?? 0))
        .map(([id]) => id),
    [rels],
  );

  return (
    <Screen style={{ paddingBottom: TAB_BAR_HEIGHT + S.xxl * 2 }}>
      <KineticText text="Matches" style={styles.title} align="left" />

      {waiting.length ? (
        <>
          <Overline>{`You liked · ${waiting.length}`}</Overline>
          <View style={styles.waiting}>
            {waiting.slice(0, 12).map(id => (
              <Face key={id} id={id} onPress={() => navigation.navigate('Person', { id })} />
            ))}
          </View>
          <Text style={styles.hint}>
            They’ll only find out if they like you too.
          </Text>
        </>
      ) : null}

      <Overline>{matches.length ? `Mutual · ${matches.length}` : 'Mutual'}</Overline>
      {matches.length ? (
        matches.map((id, i) => (
          <Rise key={id} delay={i * 40}>
            <Row
              id={id}
              unread={unread[id] ?? 0}
              onPress={() => navigation.navigate('Chat', { id })}
            />
          </Rise>
        ))
      ) : (
        <Glass style={styles.empty}>
          <Heart size={28} color={C.ink2} strokeWidth={1.4} />
          <Text style={styles.body}>No matches yet</Text>
          <Text style={styles.hint}>
            Like the people you’d date in Nearby. When someone likes you back,
            it’s a match: they show up here and you can chat.
          </Text>
        </Glass>
      )}
    </Screen>
  );
}

function useName(id: string) {
  const peer = usePeers()[id];
  return peer?.card.name ?? cachedProfile(id)?.name ?? 'Someone';
}

function Face({ id, onPress }: { id: string; onPress: () => void }) {
  const src = imageSource(usePhotoSrc(id));
  const name = useName(id);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={name} style={styles.face}>
      {src ? <Avatar source={src} size={56} ring /> : <View style={styles.blank} />}
      <Text style={styles.faceName} numberOfLines={1}>
        {name}
      </Text>
    </Pressable>
  );
}

function Row({ id, unread, onPress }: { id: string; unread: number; onPress: () => void }) {
  const src = imageSource(usePhotoSrc(id));
  const name = useName(id);
  const inRange = !!usePeers()[id];
  const last = useLastMessage(id);
  const preview = last
    ? `${last.mine ? 'You: ' : ''}${last.card ? 'Shared contact details' : last.text}`
    : 'Say hi';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Chat with ${name}`}>
      <Glass radius={R.tile + 4} style={styles.row}>
        <View>
          {src ? <Avatar source={src} size={52} /> : <View style={styles.blank} />}
          {inRange ? <View style={styles.live} /> : null}
        </View>
        <View style={styles.flex}>
          <Text style={styles.name}>{name}</Text>
          <Text style={[styles.preview, unread > 0 && styles.previewOn]} numberOfLines={1}>
            {preview}
          </Text>
        </View>
        {unread > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unread}</Text>
          </View>
        ) : null}
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { ...T.title, fontSize: 36, lineHeight: 42, color: C.ink },
  flex: { flex: 1 },
  waiting: { flexDirection: 'row', flexWrap: 'wrap', gap: S.md },
  face: { alignItems: 'center', width: 64, gap: 4 },
  faceName: { ...T.caption, color: C.ink2 },
  blank: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.glassFillStrong },
  hint: { ...T.caption, color: C.ink3 },
  body: { ...T.heading, color: C.ink },
  empty: { padding: S.xl, gap: S.sm, alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, padding: S.md },
  name: { ...T.heading, color: C.ink },
  preview: { ...T.caption, fontSize: 13, color: C.ink3 },
  previewOn: { color: C.ink },
  live: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: C.teal,
    borderWidth: 2,
    borderColor: C.night,
  },
  badge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    backgroundColor: C.ember,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { ...T.label, fontSize: 12, color: C.ink },
});
