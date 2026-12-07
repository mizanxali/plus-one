// Every design-system component on one screen, for tuning on real phones.
// Hidden in the shipped app; reachable from the prototype's dev menu.

import { useState } from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Heart,
  MapPin,
  MessageCircle,
  RotateCcw,
  Sparkles,
  Users,
  X,
} from 'lucide-react-native';
import { Chip, Counter, Glass, IconButton, Pill } from '../glass';
import { KineticText, Pulse, RollingNumber } from '../kinetic';
import { PhotoCard } from '../graphics/PhotoCard';
import { setLowPower, useLowPower } from '../motion';
import { AvatarStack, Overline, PersonPill, Screen } from '../ui';
import { DEMO_PHOTOS } from '../demoPhotos';
import { C, R, S, T } from '../theme';

const STRENGTHS = [0, 0.5, 1] as const;

export function Kit() {
  const { width } = useWindowDimensions();
  const [replay, setReplay] = useState(0);
  const [likes, setLikes] = useState(563);
  const [strength, setStrength] = useState<number>(1);
  const low = useLowPower();
  const cardW = width - S.page * 2;
  const p = DEMO_PHOTOS;

  return (
    <Screen>
      <View style={styles.center}>
        <PersonPill source={p[0]} name="Kai" sub="here for Fred again.." />
      </View>

      <KineticText
        key={replay}
        text="Who’s up for a date"
        style={styles.display}
      />

      <View style={styles.rowCenter}>
        <Pill icon={Users} label="24 nearby" />
        <Pill icon={Sparkles} label="2 matches" strong />
      </View>

      <View style={styles.rowCenter}>
        <Pill
          icon={RotateCcw}
          label="Replay type"
          onPress={() => setReplay(r => r + 1)}
        />
      </View>

      <Overline>Photo card</Overline>
      <View style={styles.rowCenter}>
        {STRENGTHS.map(s => (
          <Pill
            key={s}
            label={s === 0 ? 'Plain' : s === 1 ? 'Full' : 'Half'}
            strong={strength === s}
            onPress={() => setStrength(s)}
          />
        ))}
      </View>
      <PhotoCard
        photo={{ asset: p[1] }}
        width={cardW}
        height={cardW * 1.3}
        name="Nova"
        meta="27 · close"
        tags={['Peggy Gou', 'Bicep']}
        strength={strength}
        seed={0.3}
        live
      />
      <View style={styles.row}>
        {[2, 3].map(i => (
          <PhotoCard
            key={i}
            photo={{ asset: p[i] }}
            width={(cardW - S.md) / 2}
            height={((cardW - S.md) / 2) * 1.35}
            name={i === 2 ? 'Rio' : 'Sasha'}
            meta={i === 2 ? '31 · nearby' : '25 · in the crowd'}
            strength={strength}
            seed={i / 5}
            radius={R.tile + 4}
            compact
          />
        ))}
      </View>

      <Overline>Counters and actions</Overline>
      <View style={styles.rowBetween}>
        <AvatarStack sources={[p[4], p[5], p[6]]} />
        <View style={styles.row}>
          <Counter
            icon={Heart}
            value={likes}
            onPress={() => setLikes(l => l + 1)}
            accessibilityLabel="Add a like"
          />
          <Counter icon={MessageCircle} value={25} accessibilityLabel="Chats" />
        </View>
      </View>
      <View style={styles.rowCenter}>
        <IconButton icon={X} size={64} accessibilityLabel="Pass" />
        <Pulse amount={0.08}>
          <IconButton icon={Heart} size={76} filled accessibilityLabel="Like" />
        </Pulse>
        <IconButton icon={MapPin} size={64} accessibilityLabel="Finder" />
      </View>

      <Overline>Chips</Overline>
      <View style={styles.wrap}>
        {['Fred again..', 'Bicep', 'Peggy Gou', 'Four Tet', 'Charli xcx'].map(
          t => (
            <Chip key={t} label={t} />
          ),
        )}
      </View>

      <Overline>Glass panel</Overline>
      <Glass style={styles.panel}>
        <Text style={styles.heading}>It’s a match</Text>
        <Text style={styles.body}>
          You both liked each other. Say hi, and if you want, let them find you
          in the crowd.
        </Text>
        <View style={styles.rowBetween}>
          <Text style={styles.body}>Low power</Text>
          <Switch value={low} onValueChange={setLowPower} />
        </View>
      </Glass>

      <Overline>Type</Overline>
      <Glass style={styles.panel}>
        <Text style={[T.display, styles.ink]}>Display</Text>
        <Text style={[T.title, styles.ink]}>Title</Text>
        <Text style={[T.name, styles.ink]}>Name</Text>
        <Text style={[T.heading, styles.ink]}>Heading</Text>
        <Text style={[T.body, styles.ink]}>
          Body text that runs a little longer.
        </Text>
        <Text style={[T.label, styles.ink]}>Label</Text>
        <Text style={[T.caption, styles.ink2]}>Caption</Text>
        <Text style={[T.overline, styles.ink3]}>Overline</Text>
        <RollingNumber value={likes} style={[T.title, styles.ink]} />
      </Glass>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center' },
  display: { ...T.display, color: C.ink },
  row: { flexDirection: 'row', gap: S.md },
  rowCenter: {
    flexDirection: 'row',
    gap: S.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  panel: { padding: S.xl, gap: S.md },
  heading: { ...T.title, color: C.ink },
  body: { ...T.body, color: C.ink2 },
  ink: { color: C.ink },
  ink2: { color: C.ink2 },
  ink3: { color: C.ink3 },
});
