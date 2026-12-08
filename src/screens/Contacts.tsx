// Contact details I can choose to share with a match. Stored only on this
// phone; nothing is sent until I tap "share" in a chat.

import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';
import { Field } from '../form';
import { IconButton } from '../glass';
import { contactStore, useContacts } from '../me';
import type { RootProps } from '../nav';
import { C, S, T } from '../theme';

export function Contacts({ navigation }: RootProps<'Contacts'>) {
  const insets = useSafeAreaInsets();
  const c = useContacts();
  const [phone, setPhone] = useState(c.phone ?? '');
  const [instagram, setInstagram] = useState(c.instagram ?? '');
  const [other, setOther] = useState(c.other ?? '');

  const save = () => {
    contactStore.set({
      phone: phone.trim() || undefined,
      instagram: instagram.trim().replace(/^@/, '') || undefined,
      other: other.trim() || undefined,
    });
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.scrim}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.header, { paddingTop: insets.top + S.sm }]}>
        <IconButton icon={X} size={44} onPress={() => navigation.goBack()} accessibilityLabel="Cancel" />
        <Text style={styles.title}>Contact details</Text>
        <IconButton icon={Check} size={44} onPress={save} accessibilityLabel="Save" />
      </View>
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        <Text style={styles.hint}>
          Plus One never uses the internet, so once you leave, a date can only
          reach you through details you’ve shared. These stay on this phone
          until you share them in a chat, and you confirm each time.
        </Text>
        <Field
          label="Phone"
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
          maxLength={40}
          placeholder="+44 7700 900000"
        />
        <Field
          label="Instagram"
          value={instagram}
          onChangeText={setInstagram}
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={40}
          placeholder="@handle"
        />
        <Field
          label="Anything else"
          value={other}
          onChangeText={setOther}
          maxLength={120}
          placeholder="Email, another app, where to find you tomorrow"
        />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: C.scrim },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.page,
    paddingBottom: S.md,
  },
  title: { ...T.heading, color: C.ink },
  page: { paddingHorizontal: S.page, gap: S.lg },
  hint: { ...T.caption, color: C.ink3 },
});
