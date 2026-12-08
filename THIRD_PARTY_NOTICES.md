# Third-party notices

The code in this repository is licensed under MIT-0 (see [LICENSE](./LICENSE)),
except for the material listed below, which keeps its own license. Dependencies
installed from npm, CocoaPods or Maven keep their own licenses and are not
covered by this repository's LICENSE.

## Offline Protocol SDK

`@offline-protocol/mesh-sdk` is not included in this repository; it is
installed from npm. It is dual-licensed: AGPL-3.0-only, or a commercial
license from Offline Protocol, Inc. See the installed package's `LICENSE` and
`LICENSE-COMMERCIAL.md`, and https://www.offlineprotocol.com/docs/operations/licensing.

## Fonts

`assets/fonts/` and `android/app/src/main/assets/fonts/` contain static
instances of [Urbanist](https://github.com/coreyhu/Urbanist) (Copyright 2021
The Urbanist Project Authors), generated from the variable font with fontTools
and renamed (`Urbanist-Light` etc.). Urbanist is licensed under the SIL Open
Font License 1.1; the text is in `assets/fonts/Urbanist-OFL.txt`.

## Demo photos

`assets/demo/` (and the 640 px originals in `assets/demo/raw/`) are photos from
[Unsplash](https://unsplash.com), used under the
[Unsplash License](https://unsplash.com/license). They are not covered by this
repository's LICENSE. The people in them are not Plus One users and the names
shown with them in demo mode are made up. `assets/demo/raw/credits.json` has the
same list.

| File | Photographer | Photo |
|---|---|---|
| `01.jpg` | [Chris Yang](https://unsplash.com/@chrisyangchrisfilm) | https://unsplash.com/photos/jtpvYZyAq04 |
| `02.jpg` | [Fernando @cferdophotography](https://unsplash.com/@cferdo) | https://unsplash.com/photos/kyjUvRNAgoE |
| `03.jpg` | [Yashar Molaee](https://unsplash.com/@yasharmag) | https://unsplash.com/photos/7YTPbYD9h3A |
| `04.jpg` | [Andrey Zvyagintsev](https://unsplash.com/@zvandrei) | https://unsplash.com/photos/uomgbDiRiuc |
| `05.jpg` | [Rishabh Patel](https://unsplash.com/@bapp04) | https://unsplash.com/photos/qevbvPDBoWU |
| `06.jpg` | [Alvaro Palacios](https://unsplash.com/@xapalacioscx) | https://unsplash.com/photos/Vlbc1ScnRng |
| `07.jpg` | [Gift Habeshaw](https://unsplash.com/@gift_habeshaw) | https://unsplash.com/photos/vodGqjHiQDk |
| `08.jpg` | [Alexa Portoraro](https://unsplash.com/@atlasalexa) | https://unsplash.com/photos/eGvYg031Hvs |
| `09.jpg` | [Mukul Kumar](https://unsplash.com/@eyesofmuk) | https://unsplash.com/photos/UywyHt5rU_I |
| `10.jpg` | [Ronny Sison](https://unsplash.com/@ronnysison) | https://unsplash.com/photos/xpFwVYw37WE |
| `11.jpg` | [Shalom Ejiofor](https://unsplash.com/@shalom_ej) | https://unsplash.com/photos/8kOf6OYyTWY |
| `12.jpg` | [Nadeem Choudhary](https://unsplash.com/@hyper_nawab) | https://unsplash.com/photos/eERoTlI_8Uk |
| `13.jpg` | [Angelina](https://unsplash.com/@bebachka) | https://unsplash.com/photos/BAit1qjkmHY |
| `14.jpg` | [Christian Buehner](https://unsplash.com/@christianbuehner) | https://unsplash.com/photos/Y1AWFRaaPTs |
| `15.jpg` | [Idowu Emmanuel](https://unsplash.com/@springimagix) | https://unsplash.com/photos/5NcBP8z2-hY |
| `16.jpg` | [Daniel Lincoln](https://unsplash.com/@danny_lincoln) | https://unsplash.com/photos/-P-qSemf-DY |

## React Native project files

The native iOS and Android project files (`ios`, `android`) are generated from
the React Native app template (MIT License, Copyright (c) Meta Platforms, Inc.
and affiliates). The Gradle wrapper scripts and `gradle-wrapper.jar` are part
of Gradle and are licensed under the Apache License 2.0. `debug.keystore` is
the standard, publicly known React Native debug signing key: use it for local
testing only, never for a release build.
