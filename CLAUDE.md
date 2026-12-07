# Offbeat

React Native app for offline dating at festivals and concerts. Phones find each
other over Bluetooth with `@offline-protocol/mesh-sdk`; there are no accounts,
no servers and no internet use at all. You like people privately; a mutual like
is a match, which opens chat and (with consent) a hot/cold finder.

`BUILD_PLAN.md` holds the product decisions, architecture, design direction and
milestones. Read it before starting a milestone, and keep it current when a
decision changes.

## Commands

```sh
npm install
npm start                   # Metro
npm run ios / npm run android
npm test                    # node --test src/*.test.ts (pure modules only)
npm run typecheck && npm run lint
cd ios && bundle exec pod install   # after native dependency changes
```

## Layout

- `App.tsx`: root. Drives the shared frame clock, draws the `Backdrop`, and
  (for now) shows the design kit.
- `src/theme.ts`: tokens (`C` colours, `MESH` palette, `F` faces, `T` type,
  `R` radii, `S` spacing, `BLUR`, `M` motion).
- `src/clock.ts`: `frameClock`, the one shared animation clock. Stops in calm
  mode. `src/motion.ts`: calm mode (Reduce Motion or low power), `useBeat`.
- `src/graphics/`: Skia. `shaders.ts` (mesh background, photo treatment),
  `Backdrop.tsx`, `PhotoCard.tsx`, `LowResCanvas.tsx`.
- `src/glass.tsx` (Glass, Pill, Chip, Counter, IconButton, Squish),
  `src/kinetic.tsx` (KineticText, RollingNumber, Pulse, Rise), `src/ui.tsx`
  (Screen, Avatar, AvatarStack, PersonPill), `src/haptics.ts`.
- `src/screens/Kit.tsx`: every component on one screen, for tuning.
- `assets/demo/`: Unsplash demo photos at app size (`raw/` has the originals
  and `credits.json`). `scripts/demo-photos.sh` regenerates them and
  `src/demoPhotos.ts`.
- `design/reference.png`: the visual reference (glass over gradients, kinetic
  photo cards). Offbeat is a dark-only take on it.

## Gotchas

- **Xcode 27:** the Podfile `post_install` raises pod deployment targets; keep it.
- **Worklets:** `react-native-worklets/plugin` must stay the last Babel plugin.
  Clear Metro's cache (`npm start -- --reset-cache`) after changing it.
- **Glass on Android has no native blur.** Android's blur captures the views
  behind it by drawing them into a bitmap, and Skia's GPU surfaces (the backdrop
  and every photo) come out black, so the glass turns grey. `Glass` uses native
  blur on iOS only and a tinted fill (`C.glassTint`) on Android.
- **Soft Skia content renders at one pixel per point** through `LowResCanvas`
  (about a ninth of the pixels on a 3x screen). Draw in `width * LOW_RES`
  space, and multiply pixel-quantised shader maths (grain) by `CANVAS_DENSITY`.
- **One clock.** Read `frameClock`; never call Skia's `useClock` (each one is
  its own frame callback). Static Skia content that only moves (the wordmark)
  goes in its own canvas moved by a view transform, so it never redraws.
- **Worklets don't capture identifiers used only in default parameters.** Put
  defaults inside the body (see `beatPulse`).
- **Fonts:** pick the face with `fontFamily` (`F.light`, ...) and never set
  `fontWeight`, or Android substitutes a system font. The static Urbanist files
  were cut from the variable font, with PostScript names matching the file
  names so one name works on both platforms.
- **Emulator:** start it with `-gpu host`. The default SwiftShader software
  GPU takes seconds per frame and makes the app look broken.
- **Metro** sometimes misses new files; restart it with `--reset-cache`.
- **Android 17 debug builds** ask for "nearby devices" on first launch. That's
  React Native's `ACCESS_LOCAL_NETWORK` (to reach Metro), only in debug builds.
- **Real phones only** for anything Bluetooth; simulators don't test the mesh.

## Conventions

- **Code:** TypeScript strict, Prettier, functional components,
  `useSyncExternalStore` stores instead of a state library.
- **UI:** dark only. Glass components over the moving backdrop; use tokens from
  `src/theme.ts`, not raw values. All animation runs on the UI thread
  (Reanimated, Skia). Ambient motion must stop in calm mode (`useCalm`).
- **Privacy:** message kinds travel inside the encrypted body under one
  `content_type`, never as distinct plaintext types.
- **Copy:** never guess pronouns or gender from names.
- **Git:** commit after each step; commit messages are all lowercase, with no
  AI attribution.

## Status

- **Milestone:** 1 (scaffold) done. Next is 2, the design system.
- **Licence:** MIT-0. Third-party material is listed in `THIRD_PARTY_NOTICES.md`.
