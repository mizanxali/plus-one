// Form pieces in glass: text fields, choice chips, the photo picker and the
// interest list. Shared by onboarding and Edit profile.

import { useState } from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { Camera, Check, Plus, X } from 'lucide-react-native';
import { Glass, Squish } from './glass';
import { PhotoCard } from './graphics/PhotoCard';
import { MAX_INTEREST, MAX_INTERESTS } from './model';
import { BLUR, C, R, S, T } from './theme';

export function Field({
  label,
  hint,
  style,
  ...input
}: TextInputProps & { label?: string; hint?: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.field, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Glass radius={R.field} blur={BLUR.pill}>
        <TextInput
          placeholderTextColor={C.ink4}
          selectionColor={C.ember}
          keyboardAppearance="dark"
          {...input}
          style={[styles.input, input.multiline && styles.multiline]}
        />
      </Glass>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

/** One selectable chip. */
export function Choice({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  return (
    <Squish onPress={onPress} accessibilityLabel={label}>
      <Glass radius={R.pill} blur={BLUR.pill} strong={on} style={on && styles.choiceOn}>
        <View style={styles.choiceRow}>
          {on ? <Check size={15} color={C.ink} strokeWidth={2.2} /> : null}
          <Text style={[styles.choiceText, !on && styles.dim]}>{label}</Text>
        </View>
      </Glass>
    </Squish>
  );
}

/** Up to 3 things you're into, typed freely. */
export function InterestList({
  value,
  onChange,
}: {
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const a = draft.trim().slice(0, MAX_INTEREST);
    if (!a || value.length >= MAX_INTERESTS) return;
    if (value.some(v => v.toLowerCase() === a.toLowerCase())) return setDraft('');
    onChange([...value, a]);
    setDraft('');
  };
  return (
    <View style={styles.field}>
      <View style={styles.wrap}>
        {value.map(a => (
          <Squish
            key={a}
            onPress={() => onChange(value.filter(v => v !== a))}
            accessibilityLabel={`Remove ${a}`}
          >
            <Glass radius={R.pill} blur={BLUR.pill} strong>
              <View style={styles.choiceRow}>
                <Text style={styles.choiceText}>{a}</Text>
                <X size={14} color={C.ink2} />
              </View>
            </Glass>
          </Squish>
        ))}
      </View>
      {value.length < MAX_INTERESTS ? (
        <View style={styles.addRow}>
          <Field
            style={styles.flex}
            value={draft}
            onChangeText={setDraft}
            placeholder={value.length ? 'Another one' : 'e.g. Bouldering, natural wine, Studio Ghibli'}
            returnKeyType="done"
            onSubmitEditing={add}
            maxLength={MAX_INTEREST}
            autoCorrect={false}
          />
          <Squish onPress={add} accessibilityLabel="Add">
            <Glass radius={24} blur={BLUR.pill} strong style={styles.addBtn}>
              <View style={styles.center}>
                <Plus size={20} color={C.ink} />
              </View>
            </Glass>
          </Squish>
        </View>
      ) : null}
      <Text style={styles.hint}>
        {value.length}/{MAX_INTERESTS}. Tap one to remove it.
      </Text>
    </View>
  );
}

// Profile photos cross Bluetooth at about 5 KB a second per hop, so they're
// small: at most 320 x 480 at JPEG quality 0.5, which is typically 15-30 KB.
const MAX_PHOTO_B64 = 60_000; // must match sanitizeProfile's limit

export async function pickPhoto(): Promise<string | undefined> {
  const res = await launchImageLibrary({
    mediaType: 'photo',
    maxWidth: 320,
    maxHeight: 480,
    quality: 0.5,
    includeBase64: true,
    selectionLimit: 1,
  });
  if (res.didCancel) return undefined;
  if (res.errorCode) {
    Alert.alert('Couldn’t open your photos', res.errorMessage ?? res.errorCode);
    return undefined;
  }
  const b64 = res.assets?.[0]?.base64;
  if (b64 && b64.length > MAX_PHOTO_B64) {
    Alert.alert('That photo is too detailed', 'Try a different one.');
    return undefined;
  }
  return b64;
}

export function PhotoPicker({
  value,
  onChange,
  name,
  width,
}: {
  value?: string;
  onChange: (b64: string) => void;
  name: string;
  width: number;
}) {
  const height = width * 1.32;
  const choose = async () => {
    const b64 = await pickPhoto();
    if (b64) onChange(b64);
  };
  return (
    <Pressable onPress={choose} accessibilityRole="button" accessibilityLabel="Choose a photo">
      {value ? (
        <PhotoCard
          photo={{ b64: value }}
          width={width}
          height={height}
          name={name || 'You'}
          meta="Tap to change"
          live
        />
      ) : (
        <Glass radius={R.card} style={{ width, height }}>
          <View style={styles.center}>
            <Camera size={36} color={C.ink2} strokeWidth={1.4} />
            <Text style={styles.pickText}>Choose a photo</Text>
            <Text style={styles.hint}>One photo. Everyone nearby can see it.</Text>
          </View>
        </Glass>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  field: { gap: S.sm },
  flex: { flex: 1 },
  label: { ...T.overline, color: C.ink3 },
  hint: { ...T.caption, color: C.ink3 },
  input: {
    ...T.body,
    color: C.ink,
    paddingHorizontal: S.lg,
    paddingVertical: 14,
    minHeight: 52,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top', paddingTop: 14 },
  choiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: S.lg,
    paddingVertical: 11,
  },
  choiceOn: { borderColor: 'rgba(255,255,255,0.4)' },
  choiceText: { ...T.label, color: C.ink },
  dim: { color: C.ink2 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: S.sm },
  addRow: { flexDirection: 'row', gap: S.sm, alignItems: 'center' },
  addBtn: { width: 48, height: 48 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: S.sm },
  pickText: { ...T.heading, color: C.ink },
});
