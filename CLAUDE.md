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

- `App.tsx`: root. Currently a scaffold smoke test (Skia + Reanimated + MMKV).
- `design/reference.png`: the visual reference (glass over gradients, kinetic
  photo cards). Offbeat is a dark-only take on it.

## Gotchas

- **Xcode 27:** the Podfile `post_install` raises pod deployment targets; keep it.
- **Worklets:** `react-native-worklets/plugin` must stay the last Babel plugin.
  Clear Metro's cache (`npm start -- --reset-cache`) after changing it.
- **Android 17 debug builds** ask for "nearby devices" on first launch. That's
  React Native's `ACCESS_LOCAL_NETWORK` (to reach Metro), only in debug builds.
- **Real phones only** for anything Bluetooth; simulators don't test the mesh.

## Conventions

- **Code:** TypeScript strict, Prettier, functional components,
  `useSyncExternalStore` stores instead of a state library.
- **UI:** dark only. Glass components over moving gradients; use tokens, not hex,
  once `src/theme.ts` exists. All animation runs on the UI thread (Reanimated,
  Skia).
- **Privacy:** message kinds travel inside the encrypted body under one
  `content_type`, never as distinct plaintext types.
- **Copy:** never guess pronouns or gender from names.
- **Git:** commit after each step; commit messages are all lowercase, with no
  AI attribution.

## Status

- **Milestone:** 1 (scaffold) done. Next is 2, the design system.
- **Licence:** MIT-0. Third-party material is listed in `THIRD_PARTY_NOTICES.md`.
