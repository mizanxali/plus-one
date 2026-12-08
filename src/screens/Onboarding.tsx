// First run: what Plus One is, the rules, then the profile, one step a screen.

import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, ArrowRight, Bluetooth, EyeOff, Heart, ShieldCheck } from 'lucide-react-native';
import { Glass, IconButton, Pill } from '../glass';
import { KineticText, Pulse, Rise } from '../kinetic';
import { Choice, Field, InterestList, PhotoPicker } from '../form';
import {
  GENDERS,
  MAX_AGE,
  MAX_BIO,
  MAX_NAME,
  MIN_AGE,
  PROMPT_QUESTIONS,
  type Gender,
} from '../model';
import { profileStore, setSettings, type Draft } from '../me';
import { C, R, S, T } from '../theme';

const STEPS = ['welcome', 'rules', 'name', 'gender', 'photo', 'interests', 'about'] as const;
type Step = (typeof STEPS)[number];

export function Onboarding() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [i, setI] = useState(0);
  const step: Step = STEPS[i];

  const [adult, setAdult] = useState(false);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<Gender | undefined>();
  const [genderLabel, setGenderLabel] = useState('');
  const [showMe, setShowMe] = useState<Gender[]>([]);
  const [photo, setPhoto] = useState<string | undefined>();
  const [interests, setInterests] = useState<string[]>([]);
  const [bio, setBio] = useState('');
  const [promptQ, setPromptQ] = useState(PROMPT_QUESTIONS[0]);
  const [promptA, setPromptA] = useState('');
  const [demo, setDemo] = useState(true);

  const ageN = Number(age);
  const ok: Record<Step, boolean> = {
    welcome: true,
    rules: adult,
    name: !!name.trim() && Number.isInteger(ageN) && ageN >= MIN_AGE && ageN <= MAX_AGE,
    gender: !!gender && showMe.length > 0,
    photo: !!photo,
    interests: interests.length > 0,
    about: true,
  };

  const finish = () => {
    const draft: Draft = {
      name: name.trim(),
      age: ageN,
      gender: gender!,
      genderLabel: genderLabel.trim() || undefined,
      showMe,
      interests,
      bio: bio.trim() || undefined,
      prompts: promptA.trim() ? [{ q: promptQ, a: promptA.trim() }] : undefined,
      photo,
      updatedAt: Date.now(),
    };
    setSettings({ demo });
    profileStore.set(draft);
  };

  const next = () => (i === STEPS.length - 1 ? finish() : setI(i + 1));
  const toggleShow = (g: Gender) =>
    setShowMe(s => (s.includes(g) ? s.filter(x => x !== g) : [...s, g]));

  return (
    <KeyboardAvoidingView
      style={styles.fill}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingTop: insets.top + S.xl, paddingBottom: S.xl },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {step === 'welcome' ? (
          <View style={styles.welcome}>
            <Pulse amount={0.05}>
              <Glass radius={R.pill} strong style={styles.badge}>
                <Text style={styles.badgeText}>no signal needed</Text>
              </Glass>
            </Pulse>
            <KineticText text="Find a date right where you are" style={styles.hero} />
            <Rise delay={900}>
              <Text style={styles.lede}>
                Plus One is a dating app for wherever you are: a coffee shop,
                a park, the cinema, a gig. It shows you who’s around you right
                now and looking for a date, phone to phone over Bluetooth. No
                accounts, no servers, no signal needed.
              </Text>
            </Rise>
          </View>
        ) : null}

        {step === 'rules' ? (
          <View style={styles.block}>
            <KineticText text="How it works" style={styles.title} align="left" />
            <Rule icon={Bluetooth} title="Your card is public">
              Anyone nearby looking for a date on Plus One can see your first
              name, age, photo and what you’re into.
            </Rule>
            <Rule icon={Heart} title="Likes are private">
              Nobody hears about a like unless it’s mutual. Then you match and
              can chat.
            </Rule>
            <Rule icon={EyeOff} title="You choose who finds you">
              Everyone sees a rough distance only. A match can find you in the
              room only while you let them.
            </Rule>
            <Rule icon={ShieldCheck} title="Swap numbers before you leave">
              Plus One never uses the internet. If a date is going somewhere,
              swap numbers before one of you leaves.
            </Rule>
            <Glass style={styles.row}>
              <Text style={styles.body}>I’m 18 or older</Text>
              <Switch
                value={adult}
                onValueChange={setAdult}
                accessibilityLabel="I'm 18 or older"
              />
            </Glass>
          </View>
        ) : null}

        {step === 'name' ? (
          <View style={styles.block}>
            <KineticText text="What should your dates call you?" style={styles.title} align="left" />
            <Field
              label="First name"
              value={name}
              onChangeText={setName}
              maxLength={MAX_NAME}
              autoCapitalize="words"
              autoFocus
              placeholder="Your first name"
            />
            <Field
              label="Age"
              value={age}
              onChangeText={t => setAge(t.replace(/\D/g, '').slice(0, 2))}
              keyboardType="number-pad"
              placeholder="18+"
              hint={age && !ok.name && name.trim() ? 'Plus One is a dating app for people 18 and over.' : undefined}
            />
          </View>
        ) : null}

        {step === 'gender' ? (
          <View style={styles.block}>
            <KineticText text="About you" style={styles.title} align="left" />
            <Text style={styles.label}>I am</Text>
            <View style={styles.wrap}>
              {GENDERS.map(g => (
                <Choice
                  key={g.id}
                  label={g.label}
                  on={gender === g.id}
                  onPress={() => setGender(g.id)}
                />
              ))}
            </View>
            <Field
              label="In your own words (optional)"
              value={genderLabel}
              onChangeText={setGenderLabel}
              maxLength={MAX_NAME}
              placeholder="Shown instead of the option above"
            />
            <Text style={styles.label}>I want to date</Text>
            <View style={styles.wrap}>
              {GENDERS.map(g => (
                <Choice
                  key={g.id}
                  label={g.plural}
                  on={showMe.includes(g.id)}
                  onPress={() => toggleShow(g.id)}
                />
              ))}
            </View>
            <Text style={styles.hint}>
              You’ll only see people who’d also want to date someone like you.
            </Text>
          </View>
        ) : null}

        {step === 'photo' ? (
          <View style={styles.block}>
            <KineticText text="Your photo" style={styles.title} align="left" />
            <View style={styles.center}>
              <PhotoPicker
                value={photo}
                onChange={setPhoto}
                name={name}
                width={Math.min(width - S.page * 2, 320)}
              />
            </View>
            <Text style={styles.hint}>
              It’s kept small so it travels quickly between phones, and gets
              Plus One’s look on everyone’s screen.
            </Text>
          </View>
        ) : null}

        {step === 'interests' ? (
          <View style={styles.block}>
            <KineticText text="What are you into?" style={styles.title} align="left" />
            <InterestList value={interests} onChange={setInterests} />
          </View>
        ) : null}

        {step === 'about' ? (
          <View style={styles.block}>
            <KineticText text="Anything else?" style={styles.title} align="left" />
            <Field
              label="Bio (optional)"
              value={bio}
              onChangeText={setBio}
              maxLength={MAX_BIO}
              multiline
              placeholder="A line or two"
            />
            <Text style={styles.label}>A prompt (optional)</Text>
            <View style={styles.wrap}>
              {PROMPT_QUESTIONS.map(q => (
                <Choice key={q} label={q} on={promptQ === q} onPress={() => setPromptQ(q)} />
              ))}
            </View>
            <Field
              value={promptA}
              onChangeText={setPromptA}
              maxLength={120}
              placeholder="Your answer"
            />
            <Glass style={styles.row}>
              <View style={styles.flex}>
                <Text style={styles.body}>Demo mode</Text>
                <Text style={styles.hint}>
                  Fill the room with simulated people looking for a date, to
                  try Plus One alone. Turn it off in Me.
                </Text>
              </View>
              <Switch value={demo} onValueChange={setDemo} accessibilityLabel="Demo mode" />
            </Glass>
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + S.md }]}>
        {i > 0 ? (
          <IconButton icon={ArrowLeft} onPress={() => setI(i - 1)} accessibilityLabel="Back" />
        ) : (
          <View />
        )}
        <Dots count={STEPS.length} at={i} />
        <Pill
          label={i === 0 ? 'Begin' : i === STEPS.length - 1 ? 'Done' : 'Next'}
          icon={ArrowRight}
          strong
          onPress={ok[step] ? next : undefined}
          style={!ok[step] && styles.disabled}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

function Rule({
  icon: Icon,
  title,
  children,
}: {
  icon: typeof Heart;
  title: string;
  children: string;
}) {
  return (
    <View style={styles.rule}>
      <Glass radius={22} strong style={styles.ruleIcon}>
        <View style={styles.centerFill}>
          <Icon size={20} color={C.ink} strokeWidth={1.75} />
        </View>
      </Glass>
      <View style={styles.flex}>
        <Text style={styles.ruleTitle}>{title}</Text>
        <Text style={styles.hint}>{children}</Text>
      </View>
    </View>
  );
}

function Dots({ count, at }: { count: number; at: number }) {
  return (
    <View style={styles.dots}>
      {Array.from({ length: count }, (_, k) => (
        <View key={k} style={[styles.dot, k === at && styles.dotOn]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  flex: { flex: 1 },
  page: { paddingHorizontal: S.page, flexGrow: 1 },
  welcome: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: S.xl },
  badge: { paddingHorizontal: S.lg, paddingVertical: 8 },
  badgeText: { ...T.overline, color: C.ink },
  hero: { ...T.display, fontSize: 56, lineHeight: 60, color: C.ink, textAlign: 'center' },
  lede: { ...T.body, color: C.ink2, textAlign: 'center' },
  block: { gap: S.lg },
  title: { ...T.title, color: C.ink },
  label: { ...T.overline, color: C.ink3 },
  body: { ...T.body, color: C.ink },
  hint: { ...T.caption, color: C.ink3 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: S.md,
    padding: S.lg,
  },
  center: { alignItems: 'center' },
  centerFill: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  rule: { flexDirection: 'row', gap: S.md, alignItems: 'flex-start' },
  ruleIcon: { width: 44, height: 44 },
  ruleTitle: { ...T.heading, color: C.ink, marginBottom: 2 },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: S.page,
    paddingTop: S.md,
  },
  disabled: { opacity: 0.4 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.ink4 },
  dotOn: { width: 18, backgroundColor: C.ink },
});
