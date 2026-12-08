# Plus One

A dating app for wherever you are right now: a coffee shop, a restaurant, the cinema, a park, a gig. Plus One shows you who's around you and looking for a date, phone to phone over Bluetooth, with no signal needed. You like people privately; when it's mutual it's a match, which opens a chat and, if you both want, a hot/cold finder to find each other in the room.

There are no accounts, no servers and no internet use at all. Everything lives on the phones, so if it's going well, swap numbers before one of you leaves.

## Features

- **Who's up for a date:** everyone nearby looking for a date on Plus One, as a swipe deck or a two-column grid. Each card shows a photo, name, age and up to three things they're into. Distance is fuzzy on purpose: close, nearby or further away. There's no map and no position.
- **Two-way filter:** you only see people you'd date who'd also want to date someone like you.
- **Private likes:** a like reaches the other phone but shows nothing. When they like you too, both phones get the "it's a match" moment. Passes never leave your phone.
- **Chat:** end-to-end encrypted, with sent, delivered and read ticks. A message to a match who wandered off goes out when they're back in range.
- **Swap numbers:** share a card with your phone number, Instagram or anything else, chosen each time. Nothing is shared by default.
- **Finder with consent:** a match can turn on "Help them find me" for 30 minutes. You then get a hot/cold screen that follows their Bluetooth signal, with haptics that speed up as you get closer. Further away, it says how many phones apart you are.
- **Crossed paths:** everyone looking for a date you've been near, how often and when you last saw them, including while your phone was in your pocket. A second look at the one you walked past.
- **Hide me:** take your card off the air at any time. Matches can still message you.
- **Low power:** the moving background stops under 20% battery, or by hand.
- **Demo mode:** simulated people looking for a date, who like you back and reply, to try it alone.

## How it works

```
 phone ──── Bluetooth mesh (@offline-protocol/mesh-sdk) ──── phone ──── phone
   │
   ├── public card     service "plusone.v1": name, age, gender, who you want
   │                   to see, interests, photo hash. Signed, not encrypted.
   ├── full profile    "profile" service request: photo, bio, two prompts
   └── direct messages end-to-end encrypted (MLS): like · unmatch · chat ·
                       contact · read · find_grant · find_revoke
```

- **Profiles** live on the phone (MMKV). Each phone advertises a small public card and answers profile requests; photos are fetched nearest first and cached by hash.
- **Identity** is the mesh SDK's `off1…` address. It never changes, so a match from last week's coffee shop is still a match when you're near each other again.
- **Messages** all go out as plain `text` with the kind inside the encrypted body, so a phone relaying them can't tell a like from a chat. The SDK holds a message for an absent phone and retries for up to 7 days.
- **Distance** comes from Bluetooth signal strength on a direct link, and from the hop count through other phones.

### What it can't promise

- **Likes are private by app, not by maths.** Their phone holds your like and only the app keeps it hidden. Hosted dating apps work the same way, with the server in that role.
- **The finder's consent is enforced by the app, not the radio.** A modified app could read Bluetooth signal strength without asking.
- **Your card is public** to anyone nearby running the SDK. Onboarding says so.

## Stack

React Native 0.88 (TypeScript, bare, new architecture), `@offline-protocol/mesh-sdk`, Skia (SkSL shaders for the moving backdrop and the photo treatment), Reanimated 4, Gesture Handler, React Navigation, MMKV, native blur on iOS.

## Running it

Needs Node ≥ 22.11, Xcode with CocoaPods, and Android Studio. Bluetooth discovery needs **real phones**: simulators can't see each other, but the app runs on them in demo mode.

```sh
npm install
cd ios && bundle exec pod install && cd ..
npm start
npm run ios       # or: npm run android
```

Start the Android emulator with `-gpu host`; the software GPU is far too slow for Skia.

### Demo mode

On by default at the end of onboarding, or under **Me → Demo mode**. Sixteen simulated people looking for a date show up beside any real phones nearby; some of them like you back and answer messages. **Me → Reset demo matches and chats** starts them over.

Long-press the **Me** title for the design kit: every component on one screen.

## Tests

```sh
npm test              # card encoding, two-way filter, like/match state machine, envelopes
npm run typecheck
npm run lint
npx --no-install mesh-sdk-doctor
```

The real-phone checklist is in [FIELD_TEST.md](./FIELD_TEST.md).

## Project layout

```
App.tsx              navigator, frame clock, backdrop, match moment
src/
  boot.ts            starts the mesh, demo mode, crossed paths
  mesh.ts            the SDK: card service, profile requests, messages, battery
  net.ts             transport seam (mesh or demo underneath)
  model.ts           profile, card encoding, filter, distance (pure, tested)
  matching.ts        likes, matches, grants, paths (pure, tested)
  wire.ts            encrypted envelopes (pure, tested)
  me.ts peers.ts     my profile and settings; who's nearby, photo queue
  likes.ts chat.ts   likes and matches; chat, ticks, contact cards
  finder.ts paths.ts finder grants; crossed paths
  demo.ts            simulated people
  theme.ts           design tokens
  glass.tsx kinetic.tsx ui.tsx   glass, kinetic type, shared components
  graphics/          Skia: backdrop, photo card, deck, grid
  screens/           Onboarding, Nearby, Person, MatchMoment, Matches, Chat,
                     Finder, Paths, Me, EditProfile, Contacts, Kit
assets/demo/         Unsplash demo photos (credited in THIRD_PARTY_NOTICES.md)
```

## Licence

[MIT-0](./LICENSE). `@offline-protocol/mesh-sdk`, the Urbanist font, the demo photos and the other material listed in [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md) keep their own licences.
