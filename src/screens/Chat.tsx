// Chat with a match: messages, delivery ticks, contact cards, the finder
// consent switch, and unmatch.

import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Clock,
  Contact,
  MapPin,
  MoreHorizontal,
  RotateCw,
  Send,
} from 'lucide-react-native';
import {
  markRead,
  retry,
  sendContact,
  sendText,
  useThread,
  type Message,
} from '../chat';
import { unmatch, useRel } from '../likes';
import { isMatch } from '../matching';
import { forgetGrants, shareLocation, useMyGrant, useTheirGrant } from '../finder';
import { useContacts } from '../me';
import { cachedProfile, usePeers } from '../peers';
import { imageSource, usePhotoSrc } from '../photos';
import { Glass, IconButton, Pill, Squish } from '../glass';
import { Avatar } from '../ui';
import type { RootProps } from '../nav';
import type { ContactCard } from '../wire';
import { BLUR, C, R, S, T } from '../theme';

/** Re-renders every `ms`, for countdowns. */
export function useNow(ms = 15_000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

const minsLeft = (until: number, now: number) => Math.max(1, Math.round((until - now) / 60_000));

export function Chat({ route, navigation }: RootProps<'Chat'>) {
  const { id } = route.params;
  const insets = useSafeAreaInsets();
  const msgs = useThread(id);
  const rel = useRel(id);
  const peer = usePeers()[id];
  const name = peer?.card.name ?? cachedProfile(id)?.name ?? 'Someone';
  const src = imageSource(usePhotoSrc(id));
  const contacts = useContacts();
  const now = useNow();
  const theirGrant = useTheirGrant(id, now);
  const myGrant = useMyGrant(id, now);
  const [text, setText] = useState('');
  const [menu, setMenu] = useState(false);
  const list = useRef<FlatList<Message>>(null);
  const open = isMatch(rel);

  useEffect(() => {
    markRead(id);
  }, [id, msgs.length]);

  const share = () => {
    const card: ContactCard = {};
    if (contacts.phone) card.phone = contacts.phone;
    if (contacts.instagram) card.instagram = contacts.instagram;
    if (contacts.other) card.other = contacts.other;
    if (!Object.keys(card).length) {
      Alert.alert('No contact details yet', 'Add the ones you’d share in Me first.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Add them', onPress: () => navigation.navigate('Contacts') },
      ]);
      return;
    }
    const lines = Object.entries(card).map(([k, v]) => `${k}: ${v}`).join('\n');
    Alert.alert(`Send your details to ${name}?`, lines, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Send', onPress: () => sendContact(id, card) },
    ]);
  };

  const confirmUnmatch = () =>
    Alert.alert(
      `Unmatch ${name}?`,
      'You won’t see each other’s messages again, and they can’t find you.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unmatch',
          style: 'destructive',
          onPress: () => {
            unmatch(id);
            forgetGrants(id);
            navigation.goBack();
          },
        },
      ],
    );

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + S.sm }]}>
        <IconButton icon={ArrowLeft} size={44} onPress={() => navigation.goBack()} accessibilityLabel="Back" />
        <Pressable
          style={styles.who}
          onPress={() => navigation.navigate('Person', { id })}
          accessibilityRole="button"
          accessibilityLabel={`${name}'s profile`}
        >
          {src ? <Avatar source={src} size={40} /> : null}
          <View>
            <Text style={styles.name}>{name}</Text>
            <Text style={styles.status}>{peer ? 'nearby' : 'out of range, messages wait'}</Text>
          </View>
        </Pressable>
        <IconButton icon={MoreHorizontal} size={44} onPress={() => setMenu(m => !m)} accessibilityLabel="More" />
      </View>

      {menu ? (
        <Glass style={styles.menu}>
          <View style={styles.menuRow}>
            <View style={styles.flex}>
              <Text style={styles.menuTitle}>Help {name} find me</Text>
              <Text style={styles.hint}>
                {myGrant
                  ? `On for ${minsLeft(myGrant, now)} more min`
                  : 'Lets their finder work for 30 minutes'}
              </Text>
            </View>
            <Switch
              value={!!myGrant}
              onValueChange={v => shareLocation(id, v)}
              disabled={!open}
              accessibilityLabel={`Help ${name} find me`}
            />
          </View>
          <Pill label={`Unmatch ${name}`} onPress={confirmUnmatch} />
        </Glass>
      ) : null}

      {theirGrant ? (
        <Squish onPress={() => navigation.navigate('Finder', { id })} accessibilityLabel={`Find ${name}`}>
          <Glass radius={R.pill} strong style={styles.findBar}>
            <MapPin size={18} color={C.ink} />
            <Text style={styles.findText}>
              {name} is letting you find them · {minsLeft(theirGrant, now)} min
            </Text>
          </Glass>
        </Squish>
      ) : null}

      <FlatList
        ref={list}
        style={styles.fill}
        data={msgs}
        keyExtractor={m => m.id}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => list.current?.scrollToEnd({ animated: true })}
        ListEmptyComponent={
          <Text style={styles.emptyText}>
            You matched. Say hi, find each other while you’re both here, and
            if it’s going well, swap numbers before one of you leaves: Plus One
            doesn’t use the internet.
          </Text>
        }
        renderItem={({ item }) => <Bubble m={item} peer={id} />}
      />

      {open ? (
        <View style={[styles.composer, { paddingBottom: insets.bottom + S.sm }]}>
          <IconButton icon={Contact} size={44} onPress={share} accessibilityLabel="Share my contact details" />
          <Glass radius={R.pill} blur={BLUR.pill} style={styles.inputWrap}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Message"
              placeholderTextColor={C.ink4}
              selectionColor={C.ember}
              keyboardAppearance="dark"
              style={styles.input}
              multiline
              maxLength={1000}
            />
          </Glass>
          <IconButton
            icon={Send}
            size={44}
            onPress={() => {
              sendText(id, text);
              setText('');
            }}
            accessibilityLabel="Send"
          />
        </View>
      ) : (
        <Text style={[styles.closed, { paddingBottom: insets.bottom + S.lg }]}>
          {rel?.unmatchedBy === 'them' ? `${name} unmatched.` : 'You unmatched.'}
        </Text>
      )}
    </KeyboardAvoidingView>
  );
}

function Bubble({ m, peer }: { m: Message; peer: string }) {
  const Tick =
    m.status === 'read' || m.status === 'delivered'
      ? CheckCheck
      : m.status === 'sent'
        ? Check
        : Clock;
  return (
    <View style={[styles.bubbleRow, m.mine && styles.mineRow]}>
      <Glass
        radius={22}
        blur={BLUR.pill}
        strong={m.mine}
        style={[styles.bubble, m.mine ? styles.mine : styles.theirs]}
      >
        {m.card ? <CardBody card={m.card} mine={m.mine} /> : <Text style={styles.msg}>{m.text}</Text>}
        {m.mine ? (
          <View style={styles.meta}>
            {m.status === 'failed' ? (
              <Pressable onPress={() => retry(peer, m.id)} accessibilityRole="button" accessibilityLabel="Retry">
                <View style={styles.metaRow}>
                  <RotateCw size={12} color={C.ember} />
                  <Text style={styles.failed}>Not sent. Tap to retry</Text>
                </View>
              </Pressable>
            ) : (
              <Tick size={13} color={m.status === 'read' ? C.teal : C.ink3} />
            )}
          </View>
        ) : null}
      </Glass>
    </View>
  );
}

function CardBody({ card, mine }: { card: ContactCard; mine: boolean }) {
  const open = (url: string) => Linking.openURL(url).catch(() => {});
  const handle = card.instagram?.replace(/^@/, '');
  return (
    <View style={styles.cardBody}>
      <Text style={styles.cardTitle}>{mine ? 'You shared your details' : 'Contact details'}</Text>
      {card.phone ? (
        <Text style={styles.link} onPress={() => open(`tel:${card.phone}`)}>
          {card.phone}
        </Text>
      ) : null}
      {handle ? (
        <Text style={styles.link} onPress={() => open(`https://instagram.com/${encodeURIComponent(handle)}`)}>
          @{handle}
        </Text>
      ) : null}
      {card.other ? <Text style={styles.msg}>{card.other}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    paddingHorizontal: S.page,
    paddingBottom: S.md,
  },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: S.sm },
  name: { ...T.heading, color: C.ink },
  status: { ...T.caption, color: C.ink3 },
  menu: { marginHorizontal: S.page, padding: S.lg, gap: S.md, marginBottom: S.sm },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: S.md },
  menuTitle: { ...T.label, color: C.ink },
  hint: { ...T.caption, color: C.ink3 },
  findBar: {
    marginHorizontal: S.page,
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.sm,
    paddingHorizontal: S.lg,
    paddingVertical: 12,
    borderColor: C.teal,
  },
  findText: { ...T.label, color: C.ink, flex: 1 },
  list: { padding: S.page, gap: S.sm, flexGrow: 1, justifyContent: 'flex-end' },
  emptyText: { ...T.body, color: C.ink2, textAlign: 'center', paddingHorizontal: S.xl },
  bubbleRow: { flexDirection: 'row' },
  mineRow: { justifyContent: 'flex-end' },
  bubble: { maxWidth: '80%', paddingHorizontal: S.lg, paddingVertical: 10 },
  mine: { borderBottomRightRadius: 6 },
  theirs: { borderBottomLeftRadius: 6 },
  msg: { ...T.body, color: C.ink },
  meta: { alignSelf: 'flex-end', marginTop: 2 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  failed: { ...T.caption, color: C.ember },
  cardBody: { gap: 4 },
  cardTitle: { ...T.overline, color: C.ink3 },
  link: { ...T.body, color: C.ink, textDecorationLine: 'underline' },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: S.sm,
    paddingHorizontal: S.page,
    paddingTop: S.sm,
  },
  inputWrap: { flex: 1 },
  input: {
    ...T.body,
    color: C.ink,
    paddingHorizontal: S.lg,
    paddingTop: 12,
    paddingBottom: 12,
    maxHeight: 120,
  },
  closed: { ...T.body, color: C.ink3, textAlign: 'center' },
});
