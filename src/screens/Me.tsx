// Me: my card as others see it, and settings (visibility, contact details,
// demo mode, low power, reset).

import { Alert, Pressable, StyleSheet, Switch, Text, useWindowDimensions, View } from 'react-native';
import { ChevronRight, Contact, Pencil, RotateCcw, Trash2 } from 'lucide-react-native';
import { PhotoCard } from '../graphics/PhotoCard';
import { usePhotoSrc } from '../photos';
import {
  addressStore,
  contactStore,
  profileStore,
  setSettings,
  useMyProfile,
  useSettings,
} from '../me';
import { useStore, storage } from '../store';
import { genderText } from '../model';
import { relStore, resetPasses } from '../likes';
import { clearChats } from '../chat';
import { clearPaths } from '../paths';
import { clearProfiles } from '../peers';
import { grantStore } from '../finder';
import { resetDemo } from '../demo';
import { setLowPower, useLowPower } from '../motion';
import { Glass } from '../glass';
import { KineticText } from '../kinetic';
import { Overline, Screen } from '../ui';
import { TAB_BAR_HEIGHT } from '../TabBar';
import type { TabProps } from '../nav';
import { C, R, S, T } from '../theme';

export function Me({ navigation }: TabProps<'Me'>) {
  const { width } = useWindowDimensions();
  const me = useMyProfile();
  const id = useStore(addressStore);
  const photo = usePhotoSrc(id);
  const settings = useSettings();
  const low = useLowPower();
  if (!me) return null;
  const cardW = Math.min(width - S.page * 2, 340);

  const reset = () =>
    Alert.alert(
      'Start over?',
      'Deletes your profile, likes, matches, chats and crossed paths from this phone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: () => {
            setSettings({ demo: false });
            clearChats();
            clearPaths();
            clearProfiles();
            relStore.set({});
            grantStore.set({ theirs: {}, mine: {} });
            contactStore.set({});
            storage.remove('settings');
            profileStore.set(undefined);
          },
        },
      ],
    );

  return (
    <Screen style={{ paddingBottom: TAB_BAR_HEIGHT + S.xxl * 2 }}>
      <Pressable
        onLongPress={() => navigation.navigate('Kit')}
        delayLongPress={800}
        accessibilityRole="header"
      >
        <KineticText text="Me" style={styles.title} align="left" />
      </Pressable>
      <Text style={styles.hint}>Your dating card, as people nearby see it.</Text>
      <View style={styles.center}>
        <PhotoCard
          photo={photo}
          width={cardW}
          height={cardW * 1.3}
          name={me.name}
          meta={`${me.age} · ${genderText(me)}`}
          tags={me.interests}
          live
        />
      </View>

      <Row icon={Pencil} label="Edit profile" onPress={() => navigation.navigate('EditProfile')} />
      <Row
        icon={Contact}
        label="Contact details"
        sub="What you can share with a date"
        onPress={() => navigation.navigate('Contacts')}
      />

      <Overline>Visibility</Overline>
      <Toggle
        label="Hide me"
        sub="Stop showing your card to people looking for a date. Matches can still message you."
        value={settings.hidden}
        onChange={v => setSettings({ hidden: v })}
      />

      <Overline>App</Overline>
      <Toggle
        label="Demo mode"
        sub="Simulated people looking for a date, to try Plus One alone."
        value={settings.demo}
        onChange={v => setSettings({ demo: v })}
      />
      <Toggle
        label="Low power"
        sub="Stops the moving background and blur. Turns on by itself under 20% battery."
        value={low}
        onChange={setLowPower}
      />
      <Row icon={RotateCcw} label="Bring back people I passed" onPress={resetPasses} />
      {settings.demo ? (
        <Row icon={RotateCcw} label="Reset demo matches and chats" onPress={resetDemo} />
      ) : null}
      <Row icon={Trash2} label="Delete everything" onPress={reset} danger />
    </Screen>
  );
}

function Row({
  icon: Icon,
  label,
  sub,
  onPress,
  danger,
}: {
  icon: typeof Pencil;
  label: string;
  sub?: string;
  onPress: () => void;
  danger?: boolean;
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label}>
      <Glass radius={R.tile} style={styles.row}>
        <Icon size={20} color={danger ? C.ember : C.ink} strokeWidth={1.75} />
        <View style={styles.flex}>
          <Text style={[styles.label, danger && styles.danger]}>{label}</Text>
          {sub ? <Text style={styles.hint}>{sub}</Text> : null}
        </View>
        <ChevronRight size={18} color={C.ink3} />
      </Glass>
    </Pressable>
  );
}

function Toggle({
  label,
  sub,
  value,
  onChange,
}: {
  label: string;
  sub: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Glass radius={R.tile} style={styles.row}>
      <View style={styles.flex}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.hint}>{sub}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </Glass>
  );
}

const styles = StyleSheet.create({
  title: { ...T.title, fontSize: 36, lineHeight: 42, color: C.ink },
  hint: { ...T.caption, color: C.ink3 },
  center: { alignItems: 'center' },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, padding: S.lg },
  label: { ...T.label, fontSize: 15, color: C.ink },
  danger: { color: C.ember },
});
