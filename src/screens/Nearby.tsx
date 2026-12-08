// The feed: people nearby who'd want to see you, as a deck or a grid.

import { useRef } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BluetoothOff, Heart, Info, LayoutGrid, Layers, Users, X } from 'lucide-react-native';
import { resumeMesh, useMeshState } from '../mesh';
import { useFeed, useNearbyCount, useStableOrder } from '../feed';
import { like, pass } from '../likes';
import { setSettings, useMyProfile, useSettings } from '../me';
import { addressStore } from '../me';
import { useStore } from '../store';
import { usePhotoSrc, imageSource } from '../photos';
import { Deck, type DeckHandle } from '../graphics/Deck';
import { Grid } from '../graphics/Grid';
import { Glass, IconButton, Pill } from '../glass';
import { KineticText, Pulse } from '../kinetic';
import { PersonPill } from '../ui';
import { TAB_BAR_HEIGHT } from '../TabBar';
import type { TabProps } from '../nav';
import { C, R, S, T } from '../theme';

export function Nearby({ navigation }: TabProps<'Nearby'>) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const feed = useStableOrder(useFeed());
  const nearby = useNearbyCount();
  const { layout, demo } = useSettings();
  const me = useMyProfile();
  const myId = useStore(addressStore);
  const myPhoto = imageSource(usePhotoSrc(myId));
  const mesh = useMeshState();
  const deck = useRef<DeckHandle>(null);
  const open = (id: string) => navigation.navigate('Person', { id });
  const footerPad = insets.bottom + TAB_BAR_HEIGHT + S.xl;

  const header = (
    <View style={[styles.header, { paddingTop: insets.top + S.sm }]}>
      <View style={styles.topRow}>
        {myPhoto && me ? (
          <PersonPill
            source={myPhoto}
            name={me.name}
            sub={me.interests[0] ? `into ${me.interests[0].toLowerCase()}` : undefined}
          />
        ) : (
          <View />
        )}
        <IconButton
          icon={layout === 'deck' ? LayoutGrid : Layers}
          size={44}
          onPress={() => setSettings({ layout: layout === 'deck' ? 'grid' : 'deck' })}
          accessibilityLabel={layout === 'deck' ? 'Show as grid' : 'Show as cards'}
        />
      </View>
      <KineticText text="Who’s up for a date" style={styles.title} />
      <View style={styles.pills}>
        <Pill icon={Users} label={`${nearby} looking nearby`} />
        {mesh === 'stopped' ? (
          <Pill icon={BluetoothOff} label="Paused · Resume" strong onPress={resumeMesh} />
        ) : null}
      </View>
    </View>
  );

  if (!feed.length) {
    return (
      <View style={styles.fill}>
        {header}
        <Empty demo={demo} hasAnyone={nearby > 0} />
      </View>
    );
  }

  if (layout === 'grid') {
    return (
      <View style={styles.fill}>
        <Grid items={feed} width={width} header={header} footerPad={footerPad} onOpen={open} />
      </View>
    );
  }

  // Deck: fit the card between the header and the action buttons.
  const cardW = Math.min(width - S.page * 2 - S.lg, 360);
  const room = height - insets.top - 190 - footerPad - 96;
  const cardH = Math.max(320, Math.min(cardW * 1.35, room));

  return (
    <View style={styles.fill}>
      {header}
      <View style={styles.deckWrap}>
        <Deck
          ref={deck}
          items={feed}
          width={cardW}
          height={cardH}
          onLike={like}
          onPass={pass}
          onOpen={open}
        />
      </View>
      <View style={[styles.actions, { marginBottom: footerPad }]}>
        <IconButton icon={X} size={60} onPress={() => deck.current?.fling(-1)} accessibilityLabel="Pass" />
        <Pulse amount={0.07}>
          <IconButton
            icon={Heart}
            size={72}
            filled
            onPress={() => deck.current?.fling(1)}
            accessibilityLabel="Like"
          />
        </Pulse>
        <IconButton icon={Info} size={60} onPress={() => open(feed[0].id)} accessibilityLabel="More about them" />
      </View>
    </View>
  );
}

function Empty({ demo, hasAnyone }: { demo: boolean; hasAnyone: boolean }) {
  return (
    <View style={styles.empty}>
      <Pulse amount={0.12}>
        <Glass radius={R.pill} strong style={styles.ring}>
          <View style={styles.center}>
            <Users size={34} color={C.ink} strokeWidth={1.4} />
          </View>
        </Glass>
      </Pulse>
      <Text style={styles.emptyTitle}>
        {hasAnyone ? 'You’ve seen everyone looking' : 'Looking for dates nearby'}
      </Text>
      <Text style={styles.emptyBody}>
        {hasAnyone
          ? 'New people looking for a date show up as they come into range. People you passed come back if you reset them in Me.'
          : demo
            ? 'Simulated people looking for a date arrive in a moment.'
            : 'Keep Plus One open with Bluetooth on. Anyone looking for a date shows up as soon as their phone is in range. Try demo mode in Me to see how it works.'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { paddingHorizontal: S.page, gap: S.md, paddingBottom: S.md },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { ...T.title, fontSize: 36, lineHeight: 42, color: C.ink },
  pills: { flexDirection: 'row', justifyContent: 'center', gap: S.sm },
  deckWrap: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: S.xl,
    paddingTop: S.lg,
  },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: S.lg, padding: S.xxl },
  ring: { width: 96, height: 96 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...T.heading, color: C.ink, textAlign: 'center' },
  emptyBody: { ...T.body, color: C.ink2, textAlign: 'center' },
});
