// The app-wide background: the drifting gradient mesh plus the giant outlined
// "plus one" wordmark. Rendered once behind the navigator.

import { StyleSheet, useWindowDimensions, View } from 'react-native';
import {
  Canvas,
  Fill,
  Shader,
  Text,
  useFont,
} from '@shopify/react-native-skia';
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated';
import { CANVAS_DENSITY, LOW_RES, LowResCanvas } from './LowResCanvas';
import { meshEffect } from './shaders';
import { frameClock } from '../clock';
import { beatPulse, useCalm } from '../motion';
import { FONT_FILES, MESH } from '../theme';

// Calm mode freezes the clock wherever it is; this offset picks a pleasant
// starting point in the mesh's loop.
const START_S = 37;

export function Backdrop({ wordmark = true }: { wordmark?: boolean }) {
  const { width, height } = useWindowDimensions();
  const calm = useCalm();

  // The mesh is soft, so it renders at one pixel per point (see LowResCanvas).
  const uniforms = useDerivedValue(() => {
    const ms = frameClock.value;
    return {
      size: [width * LOW_RES, height * LOW_RES],
      time: START_S + ms / 1000,
      pulse: calm ? 0 : beatPulse(ms) * 0.6,
      density: CANVAS_DENSITY,
      base: MESH.base,
      c0: MESH.violet,
      c1: MESH.plum,
      c2: MESH.indigo,
      c3: MESH.ember,
      c4: MESH.teal,
    };
  });

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LowResCanvas width={width} height={height}>
        <Fill>
          <Shader source={meshEffect} uniforms={uniforms} />
        </Fill>
      </LowResCanvas>
      {wordmark ? <Wordmark width={width} height={height} /> : null}
    </View>
  );
}

/**
 * The outlined wordmark is drawn once into its own full-resolution canvas and
 * moved with a view transform, so drifting it never redraws anything.
 */
function Wordmark({ width, height }: { width: number; height: number }) {
  const size = height * 0.34;
  const font = useFont(FONT_FILES.hairline, size);
  const textWidth = font ? font.measureText('plus one').width : 0;
  const canvasW = textWidth + 8;
  const canvasH = size * 1.05;

  const anim = useAnimatedStyle(() => {
    const travel = Math.max(0, textWidth - width) + width * 0.3;
    const p = (Math.sin(frameClock.value / 1000 / 18) + 1) / 2;
    return { transform: [{ translateX: -width * 0.15 - travel * p }] };
  });

  if (!font) return null;
  return (
    <Animated.View
      style={[
        styles.wordmark,
        { top: height * 0.98 - size * 0.8, width: canvasW, height: canvasH },
        anim,
      ]}
    >
      <Canvas style={{ width: canvasW, height: canvasH }}>
        <Text
          x={4}
          y={size * 0.8}
          text="plus one"
          font={font}
          color="rgba(255,255,255,0.10)"
          style="stroke"
          strokeWidth={1.5}
        />
      </Canvas>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wordmark: { position: 'absolute', left: 0 },
});
