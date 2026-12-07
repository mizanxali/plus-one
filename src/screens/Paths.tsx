// Crossed paths: people you've been near, how many separate times, and when.
// Kept on this phone only.

import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Footprints } from 'lucide-react-native';
import { usePaths, type PathEntry } from '../paths';
import { usePeers } from '../peers';
import { imageSource, usePhotoSrc } from '../photos';
import { Glass } from '../glass';
import { KineticText, Rise } from '../kinetic';
import { Avatar, Screen } from '../ui';
import { TAB_BAR_HEIGHT } from '../TabBar';
import { useNow } from './Chat';
import type { TabProps } from '../nav';
import { C, R, S, T } from '../theme';

function ago(ms: number) {
  const m = Math.round(ms / 60_000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export function Paths({ navigation }: TabProps<'Paths'>) {
  const paths = usePaths();
  const peers = usePeers();
  const now = useNow(30_000);
  const list = useMemo(
    () =>
      Object.entries(paths).sort(
        ([, a], [, b]) => b.count - a.count || b.lastSeen - a.lastSeen,
      ),
    [paths],
  );

  return (
    <Screen style={{ paddingBottom: TAB_BAR_HEIGHT + S.xxl * 2 }}>
      <KineticText text="Crossed paths" style={styles.title} align="left" />
      <Text style={styles.hint}>
        Everyone looking for a date you’ve been close to, even with your
        phone in your pocket. A second look at the one you walked past. Only
        on this phone.
      </Text>
      {list.length ? (
        list.map(([id, p], i) => (
          <Rise key={id} delay={Math.min(i, 10) * 40}>
            <Row
              id={id}
              p={p}
              here={!!peers[id]}
              now={now}
              onPress={() => navigation.navigate('Person', { id })}
            />
          </Rise>
        ))
      ) : (
        <Glass style={styles.empty}>
          <Footprints size={28} color={C.ink2} strokeWidth={1.4} />
          <Text style={styles.body}>Nobody yet</Text>
          <Text style={styles.hint}>
            People looking for a date who pass close by show up here, with how
            many times you’ve crossed paths.
          </Text>
        </Glass>
      )}
    </Screen>
  );
}

function Row({
  id,
  p,
  here,
  now,
  onPress,
}: {
  id: string;
  p: PathEntry;
  here: boolean;
  now: number;
  onPress: () => void;
}) {
  const src = imageSource(usePhotoSrc(id));
  return (
    <Pressable
      onPress={here ? onPress : undefined}
      accessibilityRole={here ? 'button' : undefined}
      accessibilityLabel={`${p.name}, crossed ${p.count} times`}
    >
      <Glass radius={R.tile + 4} style={styles.row}>
        {src ? <Avatar source={src} size={48} /> : <View style={styles.blank} />}
        <View style={styles.flex}>
          <Text style={styles.name}>
            {p.name}, {p.age}
          </Text>
          <Text style={styles.sub}>{here ? 'here now' : `last seen ${ago(now - p.lastSeen)}`}</Text>
        </View>
        <View style={styles.count}>
          <Text style={styles.countNum}>{p.count}</Text>
          <Text style={styles.countLabel}>{p.count === 1 ? 'time' : 'times'}</Text>
        </View>
      </Glass>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  title: { ...T.title, fontSize: 36, lineHeight: 42, color: C.ink },
  flex: { flex: 1 },
  hint: { ...T.caption, color: C.ink3 },
  body: { ...T.heading, color: C.ink },
  empty: { padding: S.xl, gap: S.sm, alignItems: 'center', marginTop: S.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, padding: S.md },
  blank: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.glassFillStrong },
  name: { ...T.heading, color: C.ink },
  sub: { ...T.caption, color: C.ink3 },
  count: { alignItems: 'center', minWidth: 44 },
  countNum: { ...T.title, fontSize: 26, lineHeight: 30, color: C.ink },
  countLabel: { ...T.caption, fontSize: 10, color: C.ink3 },
});
