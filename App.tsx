import { useEffect } from 'react';
import { StatusBar, StyleSheet, Text, useWindowDimensions } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Canvas, Circle, Blur, Group } from '@shopify/react-native-skia';
import {
  Easing,
  useDerivedValue,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { createMMKV } from 'react-native-mmkv';

const storage = createMMKV();

// Scaffold smoke test: Skia drawing driven by a Reanimated value, plus MMKV.
// Replaced by the design system in milestone 2.
export default function App() {
  const { width, height } = useWindowDimensions();
  const t = useSharedValue(0);
  const launches = (storage.getNumber('launches') ?? 0) + 1;

  useEffect(() => {
    storage.set('launches', launches);
    t.value = withRepeat(
      withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.sin) }),
      -1,
      true,
    );
  }, [launches, t]);

  const cx = useDerivedValue(() => width * (0.25 + 0.5 * t.value));
  const cy = useDerivedValue(() => height * (0.6 - 0.3 * t.value));

  return (
    <GestureHandlerRootView style={styles.fill}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <Canvas style={StyleSheet.absoluteFill}>
          <Group>
            <Blur blur={60} />
            <Circle cx={cx} cy={cy} r={width * 0.5} color="#7B2CBF" />
            <Circle
              cx={width * 0.8}
              cy={height * 0.8}
              r={width * 0.35}
              color="#FF6B35"
            />
          </Group>
        </Canvas>
        <SafeAreaView style={styles.center}>
          <Text style={styles.title}>offbeat</Text>
          <Text style={styles.sub}>launch {launches}</Text>
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: '#0B0614' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { color: '#fff', fontSize: 56, fontWeight: '200' },
  sub: { color: 'rgba(255,255,255,0.6)', fontSize: 14, marginTop: 8 },
});
