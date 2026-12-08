// Edit profile: the same fields as onboarding, on one screen.

import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Check, X } from 'lucide-react-native';
import { Choice, Field, InterestList, PhotoPicker } from '../form';
import { IconButton } from '../glass';
import { Overline } from '../ui';
import {
  GENDERS,
  MAX_AGE,
  MAX_BIO,
  MAX_NAME,
  MIN_AGE,
  PROMPT_QUESTIONS,
  type Gender,
} from '../model';
import { saveProfile, useMyProfile } from '../me';
import type { RootProps } from '../nav';
import { C, S, T } from '../theme';

export function EditProfile({ navigation }: RootProps<'EditProfile'>) {
  const me = useMyProfile()!;
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [name, setName] = useState(me.name);
  const [age, setAge] = useState(String(me.age));
  const [gender, setGender] = useState<Gender>(me.gender);
  const [genderLabel, setGenderLabel] = useState(me.genderLabel ?? '');
  const [showMe, setShowMe] = useState<Gender[]>(me.showMe);
  const [photo, setPhoto] = useState(me.photo);
  const [interests, setInterests] = useState(me.interests);
  const [bio, setBio] = useState(me.bio ?? '');
  const [promptQ, setPromptQ] = useState(me.prompts?.[0]?.q ?? PROMPT_QUESTIONS[0]);
  const [promptA, setPromptA] = useState(me.prompts?.[0]?.a ?? '');

  const ageN = Number(age);
  const valid =
    !!name.trim() &&
    Number.isInteger(ageN) &&
    ageN >= MIN_AGE &&
    ageN <= MAX_AGE &&
    showMe.length > 0 &&
    interests.length > 0 &&
    !!photo;

  const save = () => {
    if (!valid) return;
    saveProfile({
      name: name.trim(),
      age: ageN,
      gender,
      genderLabel: genderLabel.trim() || undefined,
      showMe,
      interests,
      photo,
      bio: bio.trim() || undefined,
      prompts: promptA.trim() ? [{ q: promptQ, a: promptA.trim() }] : undefined,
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
        <Text style={styles.title}>Edit profile</Text>
        <View style={!valid && styles.disabled}>
          <IconButton icon={Check} size={44} onPress={save} accessibilityLabel="Save" />
        </View>
      </View>
      <ScrollView
        contentContainerStyle={[styles.page, { paddingBottom: insets.bottom + S.xxl }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.center}>
          <PhotoPicker
            value={photo}
            onChange={setPhoto}
            name={name}
            width={Math.min(width - S.page * 2, 280)}
          />
        </View>
        <Field label="First name" value={name} onChangeText={setName} maxLength={MAX_NAME} />
        <Field
          label="Age"
          value={age}
          onChangeText={t => setAge(t.replace(/\D/g, '').slice(0, 2))}
          keyboardType="number-pad"
        />
        <Overline>I am</Overline>
        <View style={styles.wrap}>
          {GENDERS.map(g => (
            <Choice key={g.id} label={g.label} on={gender === g.id} onPress={() => setGender(g.id)} />
          ))}
        </View>
        <Field
          label="In your own words (optional)"
          value={genderLabel}
          onChangeText={setGenderLabel}
          maxLength={MAX_NAME}
        />
        <Overline>I want to date</Overline>
        <View style={styles.wrap}>
          {GENDERS.map(g => (
            <Choice
              key={g.id}
              label={g.plural}
              on={showMe.includes(g.id)}
              onPress={() =>
                setShowMe(s => (s.includes(g.id) ? s.filter(x => x !== g.id) : [...s, g.id]))
              }
            />
          ))}
        </View>
        <Overline>Into</Overline>
        <InterestList value={interests} onChange={setInterests} />
        <Field label="Bio" value={bio} onChangeText={setBio} maxLength={MAX_BIO} multiline />
        <Overline>Prompt</Overline>
        <View style={styles.wrap}>
          {PROMPT_QUESTIONS.map(q => (
            <Choice key={q} label={q} on={promptQ === q} onPress={() => setPromptQ(q)} />
          ))}
        </View>
        <Field value={promptA} onChangeText={setPromptA} maxLength={120} placeholder="Your answer" />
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
  disabled: { opacity: 0.4 },
  page: { paddingHorizontal: S.page, gap: S.lg },
  center: { alignItems: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
});
