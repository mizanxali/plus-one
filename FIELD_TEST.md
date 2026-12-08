# Field test

Milestone 11. Simulators can't test Bluetooth, so this needs real phones: at
least three, mixed iOS and Android, ideally one older Android.

## Setup

- [ ] Release builds on every phone (debug builds stutter and talk to Metro).
- [ ] Airplane mode on, Bluetooth turned back on. No Wi‑Fi, no SIM data.
- [ ] Each phone onboarded with demo mode **off**, with different genders and
      "show me" choices so the two-way filter is exercised.
- [ ] Battery level noted on every phone.

## Discovery

- [ ] Two phones side by side: time from opening the app to seeing the other
      card. Expect seconds.
- [ ] Photo loads after the card. Time it for a direct link and for one hop.
- [ ] Three phones in a line, the ends out of each other's range: the far
      phone shows "further away" and its photo still arrives through the middle.
- [ ] Someone the filter excludes never shows up, in either direction.
- [ ] "Hide me": the card disappears from the others within a minute, and
      profile requests come back empty.
- [ ] Edit the profile: the others see the new name and photo.
- [ ] Walk away: the card goes from close to nearby to further away, then drops
      off. The person stays in crossed paths with a "last seen".

## Likes and matches

- [ ] A likes B: B sees nothing.
- [ ] B likes A: both get the match moment, at about the same time.
- [ ] A likes B while B is out of range; B comes back: the like arrives, and
      the match moment fires if B had liked A.
- [ ] Unmatch on A: B's chat closes, B can't send, and the finder stops on
      both sides.

## Chat and contacts

- [ ] Ticks go sending → sent → delivered → read.
- [ ] A message to a match out of range shows sent, then delivered once they
      come back. Kill and reopen the sender's app in between; the tick still
      updates.
- [ ] Share a contact card: phone and Instagram links open.
- [ ] A message sent while the mesh is off shows failed, and retry works.

## Finder

- [ ] No finder until the other person turns on "Help them find me".
- [ ] Direct link: hot/cold, haptics speed up as you get closer, warmer/colder
      label follows a walk toward and away.
- [ ] One hop away: "about 2 phones away" instead of hot/cold.
- [ ] Turning sharing off, or 30 minutes passing, closes the finder on the
      other phone.

## Background and battery

- [ ] Android: the "Mesh Active" notification shows; with the screen off for
      10 minutes the phone is still discovered and still gets messages.
      "Stop" in the notification stops the mesh.
- [ ] iOS: in the background for 10 minutes, the phone is still discovered by
      the Android phones (iOS-to-iOS background discovery is limited by iOS).
- [ ] Under 20% battery, or in the system's low power mode, the background
      stops moving. Charging brings it back unless low power was set by hand.
- [ ] One hour in the foreground: battery used on each phone.

## Performance

- [ ] Frame rate on the oldest Android while swiping the deck and scrolling
      the grid (developer options, "Profile HWUI rendering").
- [ ] No dropped frames on the match moment and the finder.

## Results

Write the numbers here: discovery time, photo load times by hop, range, frame
rate, battery per hour, and anything that broke.
