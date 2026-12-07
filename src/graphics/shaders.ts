// SkSL runtime effects. Compiled once at module load.

import { Skia } from '@shopify/react-native-skia';

function compile(name: string, sksl: string) {
  const effect = Skia.RuntimeEffect.Make(sksl);
  if (!effect) throw new Error(`shader ${name} failed to compile`);
  return effect;
}

/**
 * The background: a gradient mesh of soft gaussian blobs drifting on slow,
 * unrelated sine paths over the night colour, with film grain. One full-screen
 * pass, no blur filters, so it's cheap enough to run every frame.
 */
export const meshEffect = compile(
  'mesh',
  `
uniform float2 size;
uniform float time;   // seconds
uniform float pulse;  // 0-1, off-beat accent
uniform float density; // rendered pixels per canvas unit
uniform float3 base;
uniform float3 c0;    // violet
uniform float3 c1;    // plum
uniform float3 c2;    // indigo
uniform float3 c3;    // ember
uniform float3 c4;    // teal

float blob(float2 uv, float2 p, float r) {
  float2 d = uv - p;
  return exp(-dot(d, d) / (r * r));
}

float hash(float2 p) {
  return fract(sin(dot(p, float2(12.9898, 78.233))) * 43758.5453);
}

half4 main(float2 xy) {
  float2 uv = xy / size.y;          // units of screen height
  float ax = size.x / size.y;
  float t = time;

  float2 p0 = float2(ax * (0.20 + 0.18 * sin(t * 0.110)), 0.22 + 0.10 * cos(t * 0.090));
  float2 p1 = float2(ax * (0.85 + 0.12 * cos(t * 0.070)), 0.42 + 0.14 * sin(t * 0.083));
  float2 p2 = float2(ax * (0.35 + 0.20 * sin(t * 0.050 + 2.0)), 0.75 + 0.10 * cos(t * 0.061));
  float2 p3 = float2(ax * (0.80 + 0.14 * sin(t * 0.097 + 1.0)), 0.88 + 0.07 * cos(t * 0.120));
  float2 p4 = float2(ax * (0.10 + 0.10 * cos(t * 0.067 + 4.0)), 0.55 + 0.16 * sin(t * 0.074));

  float3 col = base;
  col = mix(col, c2, 0.85 * blob(uv, p2, 0.55));
  col = mix(col, c0, 0.80 * blob(uv, p0, 0.42 + 0.03 * pulse));
  col = mix(col, c1, 0.70 * blob(uv, p1, 0.36));
  col = mix(col, c4, 0.45 * blob(uv, p4, 0.28));
  col = mix(col, c3, (0.55 + 0.25 * pulse) * blob(uv, p3, 0.26 + 0.02 * pulse));

  // Darken the top and bottom so glass and text sit on calmer ground.
  float v = uv.y;
  col *= 0.72 + 0.28 * smoothstep(0.0, 0.25, v) * smoothstep(1.0, 0.7, v);

  // Grain, re-rolled ~12 times a second for a filmic flicker.
  float g = hash(floor(xy * density) + floor(t * 12.0));
  col += (g - 0.5) * 0.045;

  return half4(half3(col), 1.0);
}
`,
);

/**
 * The photo treatment. Profile photos are ~320 px so they cross Bluetooth
 * quickly; this makes the softness look deliberate: a motion streak that grows
 * away from the face, chromatic fringes, a violet/ember grade and grain.
 * `strength` 0 is the plain photo.
 */
export const photoEffect = compile(
  'photo',
  `
uniform shader image;
uniform float2 size;
uniform float strength;  // 0-1
uniform float seed;      // per photo, so streaks don't all match
uniform float time;      // seconds
uniform float density;   // rendered pixels per canvas unit

float hash(float2 p) {
  return fract(sin(dot(p, float2(12.9898, 78.233))) * 43758.5453);
}

half4 main(float2 xy) {
  float2 uv = xy / size;
  float angle = -0.35 + 0.5 * (seed - 0.5);
  float2 dir = float2(cos(angle), sin(angle)) * size.x * 0.06 * strength;

  // Streak: average samples along a line, weighted away from the face.
  float4 streak = float4(0.0);
  for (int i = 0; i < 9; i++) {
    float k = float(i) / 8.0 - 0.5;
    streak += image.eval(xy + dir * k);
  }
  streak /= 9.0;
  float4 sharp = image.eval(xy);
  float away = smoothstep(0.18, 0.62, distance(uv, float2(0.5, 0.4)));
  float4 c = mix(sharp, streak, clamp(away * 0.9 + 0.12, 0.0, 1.0) * strength);

  // Chromatic fringes, stronger toward the edges.
  float2 ca = (uv - 0.5) * size.x * 0.012 * strength;
  c.r = mix(c.r, image.eval(xy + ca).r, 0.7);
  c.b = mix(c.b, image.eval(xy - ca).b, 0.7);

  // Grade: violet into the shadows, ember into the highlights.
  float l = dot(c.rgb, float3(0.299, 0.587, 0.114));
  float3 graded = c.rgb;
  graded += float3(0.20, 0.06, 0.38) * (1.0 - l) * 0.22 * strength;
  graded += float3(1.00, 0.50, 0.26) * l * l * 0.14 * strength;
  graded = (graded - 0.5) * (1.0 + 0.10 * strength) + 0.5;

  // Grain.
  float g = hash(floor(xy * density) + floor(time * 12.0) + seed * 97.0);
  graded += (g - 0.5) * 0.07 * strength;

  return half4(half3(clamp(graded, 0.0, 1.0)), 1.0);
}
`,
);
