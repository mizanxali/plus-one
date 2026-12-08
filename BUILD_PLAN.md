# Plus One build plan

A proximity dating app, fully offline: find a date among the people physically
around you, in a coffee shop, a restaurant, the cinema, a park or at a gig. Plus One
shows you who's nearby and looking for a date over Bluetooth, phone to phone, with no accounts
and no signal needed. You like people privately; when it's mutual you match,
chat, and (if you both agree) use a hot/cold finder to find each other in the
room. No servers, no internet, ever. If a date is going well, you swap numbers
before you leave.

**Copy:** Plus One is explicitly for finding a date. Say so in the app and the
docs ("looking for a date", "who you'd date"), never generic "meet people".

Built on `@offline-protocol/mesh-sdk` like Radius, WeCare and the other demos.

## Product decisions (agreed)

| Area | Decision |
|---|---|
| Matching | Mutual like. Likes are private; nobody learns about one unless it's mutual. |
| Photos | One small photo per profile (about 15–30 KB), visible to everyone nearby. |
| Internet | None. Fully offline; matches swap contact details before one of them leaves. |
| Scope | Anywhere people are near each other, not just festivals and concerts (rebranded 2026-12-08). Nothing in the app is music-specific. |
| Location | Fuzzy distance for everyone. After a match, the finder only works once the other person turns on "help them find me". |

## What the SDK gives us, and its limits

The SDK review (version 0.34.0) found these facts, which shape the design:

- **No app data in the Bluetooth advertisement.** A peer is only identified once
  a Bluetooth link forms, and each phone keeps at most 4 links (rebalanced every
  15 s, favouring strong signal). Profiles have to travel over the mesh.
- **Service discovery spreads up to 10 hops** and returns a signed (not
  encrypted) capabilities card with a hop count. `sendServiceRequest` /
  `respondToServiceRequest` carry bodies up to 64 KiB. Radius already uses this
  for its card and profile fetch.
- **Signal strength (`peer_rssi`) is only available for direct Bluetooth links.**
  People further away come with a hop count and nothing else.
- **Direct messages are end-to-end encrypted (MLS) and fail closed.** The sender
  keeps and retries messages for up to 7 days. The SDK does not store received
  messages; the app must.
- **`content_type` and `appLabel` travel in plaintext.** Phones relaying a
  message can see them, so message kinds (like, match, chat) must go inside the
  encrypted body under one generic content type.
- **Bluetooth is slow.** The SDK measured 1 MiB in about 198 s (about 5 KB/s),
  so a 25 KB photo takes about 5 s on one hop, and longer through several hops or
  a busy room.
- **iOS in the background still scans and discovers peers, but Android phones
  can't discover a backgrounded iPhone.** Existing links stay up. Android needs
  the SDK's foreground service with its notification.
- **Identity is one `off1…` address per install**, stable across restarts. An
  Android reinstall gives a new identity.

## Architecture

```
            ┌──────────────── phone ────────────────┐
  Bluetooth │ mesh.ts   OfflineProtocol + MeshServices│
  mesh ◄───►│ peers.ts  card discovery, RSSI, fetch   │
            │ likes.ts  like / match state machine    │
            │ chat.ts   encrypted DMs, MMKV history   │
            │ finder.ts consent grants + hot/cold     │
            │ paths.ts  "crossed paths" log           │
            │ MMKV      profile, peers, likes, chats  │
            └─────────────────────────────────────────┘
```

No servers at all. Only the Bluetooth (and, optionally, Wi-Fi Direct) transports
are enabled; the internet, Nostr and Reticulum transports stay off.

### Stack

Same base as Radius:

- Bare React Native 0.88, TypeScript strict, Prettier.
- `@offline-protocol/mesh-sdk` ^0.34 from npm.
- `useSyncExternalStore` module stores, no state library.
- `react-native-mmkv` for storage.
- React Navigation 7 (native stack plus bottom tabs).
- Reanimated 4, `lucide-react-native`, haptics.
- `node --test` for pure logic.

Added for the design (see Design):

- `@shopify/react-native-skia` for the gradient mesh, blur, photo shaders and
  kinetic type.
- `react-native-gesture-handler` for the card deck physics.

### Reused from Radius

| Radius | Plus One |
|---|---|
| `src/mesh.ts` | Same setup: per-install profile, BLE with `advertiseNodeHash`. Bump to 0.34 and use `appLabel`. |
| `src/peers.ts` | Peer store, RSSI EMA, 90 s staleness, request/response, profile prefetch. Add a photo fetch queue. |
| `src/profile.ts` | Card ↔ capabilities encoding, with Plus One's fields. |
| `src/screens/Finder.tsx` | Hot/cold finder, gated behind consent. |
| `src/theme.ts`, `src/ui.tsx` | The token/kit file split only. The look is new (see Design). |
| `src/demo.ts` | Fake peers. They also feed the design prototype, before any Bluetooth work. |

### Public card (service `plusone.v1`, signed, not encrypted)

Small, so it spreads quickly. Anyone nearby running the SDK can read it, which
the onboarding copy will say plainly.

| Key | Field |
|---|---|
| `v` | card version |
| `n` | first name |
| `a` | age |
| `g` | gender: woman, man or non-binary |
| `gl` | optional words the person uses for themselves |
| `s` | show me (who they want to see) |
| `i` | interests: up to 3 things they're into, free text |
| `ph` | photo hash, to decide whether to refetch |
| `t` | updated at |

The full profile (bio, two short prompts, the photo as base64 JPEG) comes back
from a `profile` service request, under the 64 KiB limit. Photos are 320 px
JPEG at about 20 KB, cached in MMKV by hash.

**Photo fetching:** one queue, nearest first (direct links by RSSI, then by
hop count). Cards show the name and an initial-letter tile while the photo
loads.

**Filtering is two-way:** you only see people who match what you're interested
in *and* who are interested in someone like you.

### Likes and matches

All messages go out as the SDK's plain `text` content type (the outer type is
plaintext, so it says nothing) with the kind inside the MLS-encrypted body:
`like`, `unmatch`, `chat`, `contact`, `read`, `find_grant`, `find_revoke`.
Anything that arrives unencrypted is dropped.

1. You like B. Your app saves the like and sends `like` to B. If B is out of
   range, the SDK retries for up to 7 days.
2. B's app saves the incoming like and shows nothing.
3. If B has already liked you, or likes you later, both apps see a like in
   each direction and marks a match on its own; no extra message is needed.
4. Unmatch closes it on both sides for good: no more likes, chat or finder
   grants are accepted from that person, and they leave the feed.

**Limitation:** this is honest-client privacy. B's phone holds your like, and a
modified app could show it. That is the same trust model as hosted dating apps,
where the server knows. Hiding it cryptographically (private set intersection)
is out of scope for this demo.

Like rate limit: 1 per person, and passes are local only.

### Chat

- `sendMessage` to the match's `off1…` address, persisted in MMKV per match.
- Deduplicate on `message_id`.
- Delivery ticks from `message_sent` / `message_delivered` / `message_failed`,
  plus read receipts. The SDK id → message map is persisted, because a match
  who is away can get the message hours later. No typing indicator: over a
  multi-hop mesh it would arrive after the message.
- Chat only opens for matches. Any `chat` from someone who isn't a match is
  dropped.

### Finder with consent

- In a match, each person has a "help them find me" switch. It sends a
  `find_grant` with an expiry (30 minutes by default). Turning it off sends
  `find_revoke`.
- Your finder for B only works while you hold a live grant from B.
- **Direct link (RSSI available):** Radius's hot/cold screen, with the
  "Geiger" haptics and warmer/colder trend.
- **Hops only:** "They're about N phones away. Walk around and
  check again."
- **This is enforced by the app, not the radio.** Nothing stops a modified app
  from reading signal strength. The README will say so.

### Fuzzy distance in the feed

| Signal | Label |
|---|---|
| ≥ -60 dBm | Close |
| -60 to -80 dBm | Nearby |
| Weaker, or hops > 0 | Further away |

There is no radar and no position in the feed.

### Crossed paths

A local log of people you've been near, with a count and a "last seen"
timestamp. This turns the background limitation into a feature: someone you
walked past while your phone was in your pocket shows up later.

### Swapping contacts

Plus One has no internet channel, so leaving with a way to reach each other
is up to the two people. To make that easy:

- A "share my contacts" button in chat sends a contact card (phone, Instagram,
  whatever you filled in under Me) as a normal encrypted chat message. You
  choose what to include each time; nothing is shared by default.
- Matches and chat history stay on the phone after you part. If you're ever near
  each other again with Plus One open, the thread picks up: addresses are stable
  and the SDK keeps retrying unsent messages for up to 7 days.

### Safety

- 18+ confirmation at onboarding.
- Unmatch from chat, which also blocks everything further from that person.
- Visibility switch: "Hide me". This unregisters the service so your card
  stops spreading.
- Notes and passes never leave the phone.
- Never guess pronouns or gender in copy.

## Design

A dark take on the reference (`design/reference.png`): frosted glass over moving colour, with kinetic
graphics everywhere. Nothing carries over from Radius's black-and-hairline look.
Dark only: it reads well in a dim bar or cinema and in daylight alike, and keeps one look.

### Visual language

| Element | Treatment |
|---|---|
| Background | A slowly drifting gradient mesh in Skia: deep violet, indigo and plum, with ember-orange and teal blobs, plus fine film grain. |
| Glass | Frosted panels and pills: heavy blur, a white fill at about 8–12%, a 1 px light edge on top and a soft inner highlight. Used for pills, counters, the tab bar, chips, headers and sheets. |
| Photo cards | Large radius (28–32), full-bleed photo. Name and details sit bottom-left in thin light type. Tags are glass pills on the photo. |
| Type | A thin, wide geometric sans like the reference (an OFL font such as Urbanist or Outfit), in light and regular weights. Display sizes for names and headlines. |
| Wordmark | A giant outlined "plus one" behind the content, drifting slowly. |
| Counters | Glass pills with an icon and a number (nearby, likes, matches), plus stacked avatars like the reference. |

### Photo treatment

Profile photos are about 320 px and 20 KB so they cross Bluetooth quickly.
Blown up to a full card, they'd look soft. A Skia shader runs on every photo:
a light motion streak, chromatic edges, grain and a colour grade toward the
palette. That makes the low resolution look deliberate and matches the
reference's motion-blurred photography. The profile view uses a lighter
version.

### Kinetic graphics

| Where | Motion |
|---|---|
| Feed (deck) | A tilted, stacked card deck like the reference's left screen. Cards follow your finger with physics and rotate with drag speed, and the cards behind peek at the edges. Fling right to like, left to pass. |
| Feed (grid) | Offset staggered columns like the right screen, scrolling at different speeds for parallax. |
| Beat pulse | The name's motif. Accents (the like button, the nearby counter, the gradient blobs) pulse subtly on the off-beat at a fixed tempo. It doesn't use the mic. |
| Arrivals | New people fly in as cards, and counters roll like an odometer. |
| Match | The two photos collide, a glass ripple spreads, and "it's a match" staggers in letter by letter. |
| Finder | The screen heats from cool teal to ember orange and pulses faster as you get closer, with Radius's Geiger haptics. |
| Headlines | Letters stagger in. The wordmark drifts. |

### Performance and battery

- All animation runs on the UI thread (Reanimated 4 and Skia).
- **Glass (decided in the prototype):** native blur on iOS. On Android, tinted
  glass with no blur. Android's blur can't see Skia's GPU surfaces, so it came
  out grey.
- **Soft Skia content renders at one pixel per point** and is scaled up by the
  GPU: about a ninth of the pixels on a 3x screen, with no visible difference.
- **One shared frame clock** for every ambient animation. It stops entirely in
  calm mode.
- Target: 60 fps on a mid-range Android, measured during the prototype.
- Respect the system Reduce Motion setting.
- **On low battery** (under 20%, from the same reading passed to
  `setBatteryState`), the background mesh freezes and blur drops to a flat
  translucent fill.
- Background animation pauses whenever the screen isn't focused.

## Milestones

Design comes first: a clickable prototype on fake profiles, tuned on real
phones, before any Bluetooth work.

1. **Scaffold.**
   - RN 0.88 app, Skia, Reanimated, Gesture Handler, navigation, MMKV.
   - `CLAUDE.md`, MIT-0 `LICENSE`, `THIRD_PARTY_NOTICES.md` (covering the SDK's
     AGPL-3.0/commercial licence and the font's OFL).
2. **Design system.**
   - Tokens for colour, type, radii, blur and motion.
   - The gradient mesh background.
   - Glass primitives: panel, pill, chip, tab bar, sheet.
   - The photo card with its shader treatment, kinetic type and the wordmark.
   - A hidden screen that shows every component.
3. **Clickable prototype on fake profiles.**
   - Screens: onboarding, the feed (deck and grid), a profile, the match
     moment, chat, the finder and Me.
   - Tune the motion on a real iPhone and Android phone.
   - Performance pass, and settle Skia vs native blur.
4. **Mesh layer.**
   - SDK 0.34, permissions on both platforms checked with `mesh-sdk-doctor`.
   - Port `peers.ts`. Card encoding with tests.
5. **Profile and onboarding, wired.** Photo picker, resize to about 20 KB,
   publish the card.
6. **Nearby feed, wired.** Card discovery, two-way filter, fuzzy distance and
   the photo fetch queue.
7. **Likes and matches.** State machine (with `node --test` coverage) and
   unmatch.
8. **Chat and contact cards.**
   - Persistence, delivery states, read receipts and typing.
   - "Share my contacts".
9. **Finder.** Consent grants and expiry, hot/cold for direct links, the
   hops-only fallback.
10. **Background and battery.**
    - Android foreground service, iOS background modes.
    - `setBatteryState` and the low-power design mode.
    - Crossed paths.
11. **Field test.**
    - 3+ real phones, mixed iOS and Android, airplane mode with Bluetooth on.
    - Measure photo load times, how far discovery reaches, frame rate and
      battery drain over an hour.
12. **Ship.** README in the Radius structure, then optionally a Remotion
    launch video and store builds.

## Settled

- Fully offline; no relay.
- Named Plus One (was Offbeat until 2026-12-08).
- "Into" is free text, up to 3 interests (was "here for: artists" before the rebrand).
- iOS and Android from day one.
- No deadline: milestones run in order, and quality wins over speed.
- Dark only. Design first, as a prototype on fake profiles.
