<p align="center">
  <img src="assets/icon.png" width="96" alt="Aurum logo" />
</p>

<h1 align="center">Aurum</h1>

<p align="center">
  Live Indian gold, silver and platinum rates for Android, with charts, price alerts and a home-screen widget.
</p>

<p align="center">
  <a href="https://aurumrates.vercel.app"><b>aurumrates.vercel.app</b></a>
</p>

<p align="center">
  <a href="https://github.com/thekirankumarv/aurum/releases/latest"><img src="https://img.shields.io/github/v/release/thekirankumarv/aurum?label=download&color=E5C07B" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/platform-Android-3DDC84" alt="Android" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-blue" alt="MIT License" /></a>
</p>

<p align="center">
  <img src="screenshots/preview.png" alt="Aurum screens: Markets, Gold detail, New alert, Alerts and Settings" />
</p>

## Features

### Live rates
- **Gold, silver and platinum** on one screen: 24K gold per gram, silver per kg and platinum per gram.
- **Live prices**: refreshed every 15 seconds while the app is open. Each change flashes green or red.
- **Today's change** against yesterday's market close, with a trend line for the day.
- **Status at a glance**: Live, Paused (no update for 30 minutes) or Offline. The last good price is always kept.

### Gold detail
- **All purities**: 24K, 22K, 18K and 14K.
- **GST toggle**: switch between prices with and without the 3% GST.
- **Charts**: 1 day, 1 month and 3 months. Drag a finger across the chart to see the price at any point.
- **IBJA reference**: today's IBJA morning or evening rate, the day's range, and the price per 10 g.

### Price alerts
- Get a notification when a price **falls below** or **rises above** your target.
- Set the target with one tap: 1%, 3%, 5% or 10% away from the current price.
- Compare against the GST-inclusive price if that's what you pay.
- Alerts are **checked every 15 minutes, even when the app is closed**.

### Home-screen widget
- Three layouts that switch as you resize the widget: 2×1, 4×1 and 4×2.
- 24K price, today's change and a trend line, with 22K, 18K and silver underneath.
- Follows your phone's light and dark theme. Tap to refresh or to open the app.

<p align="center">
  <img src="screenshots/widget-home.png" width="420" alt="Aurum home-screen widget" />
</p>

### Updates
- **Settings › Updates** checks this repository's releases for a new version, shows what's new, and downloads and installs the update in the app.
- **All releases** opens the release history on GitHub.
- The app also checks in the background (at most every 12 hours) and offers the update when one is out.

### Design
- Navy theme in dark mode, champagne in light mode, both following the system setting.
- Glass cards, a gold-accented design system, and Space Grotesk numerals.
- Smooth motion throughout: charts draw in, prices flash on change, controls slide, and every tap gives a light haptic tick.

## Screenshots

| Markets | Gold detail | New alert |
| :---: | :---: | :---: |
| <img src="screenshots/markets.png" width="240" alt="Markets" /> | <img src="screenshots/detail.png" width="240" alt="Gold detail" /> | <img src="screenshots/new-alert.png" width="240" alt="New alert" /> |

| Alerts | Settings | Light theme |
| :---: | :---: | :---: |
| <img src="screenshots/alerts.png" width="240" alt="Alerts" /> | <img src="screenshots/settings.png" width="240" alt="Settings" /> | <img src="screenshots/markets-light.png" width="240" alt="Markets in light theme" /> |

## Install

1. Download `Aurum-vX.Y.Z.apk` from the [latest release](https://github.com/thekirankumarv/aurum/releases/latest) or the [website](https://aurumrates.vercel.app).
2. Open it on your Android phone and allow installs from your browser or file manager if asked.
3. Add the widget from your home screen's widget picker (search "Aurum").

Requires Android 7.0 or newer. Later updates install from **Settings › Updates** in the app.

## How prices work

| | Source |
| --- | --- |
| World spot price (gold, silver, platinum) | [Swissquote](https://www.swissquote.com) public quotes |
| USD/INR | Yahoo Finance |
| Official Indian rate and history | [IBJA](https://ibjarates.com) (India Bullion and Jewellers Association) |
| Intraday moves and previous close | Yahoo Finance futures (GC=F, SI=F, PL=F) |

The live price is the world spot price × USD/INR, multiplied by a factor that brings it to the IBJA rate, which includes import duty and the local premium. The factor is taken again only when IBJA publishes a new rate. Between IBJA updates the price follows the world market, so it stays live without drifting from the official rate.

22K, 18K and 14K use IBJA's own ratios to 24K. Prices exclude 3% GST unless you turn GST on. None of these sources needs an API key. IBJA and Yahoo are not official APIs, so a failed fetch keeps the last good price and the app shows Offline.

Rates are indicative. Your jeweller's price will include making charges.

## Tech

- [Expo](https://expo.dev) SDK 58, React Native 0.88, TypeScript, Expo Router
- Reanimated 4 and Gesture Handler for motion and chart scrubbing; react-native-svg for charts and the logo
- Zustand for state, stored on the device; no account and no server
- `modules/aurum-native`: a local Expo module in Kotlin with the home-screen widget (RemoteViews), the 15-minute WorkManager refresh and the alert notifications

```
src/
  app/                 screens (Markets, Alerts, Settings, metal detail, new-alert sheet)
  components/          design system, chart, intro animation, update UI
  lib/                 pricing, data sources, alerts, updates (with tests)
modules/aurum-native/  Android widget, background refresh, notifications
```

## Development

```sh
npm install
npm run android     # build and run on a device or emulator
npm test            # pricing, alerts, chart and release logic
npm run typecheck
npm run lint
```

The Kotlin pricing in `modules/aurum-native` mirrors `src/lib/price.ts`. Change both together.

### Release build

```sh
npm run apk         # writes Aurum.apk
```

Release builds are signed with the key named in `~/.gradle/gradle.properties`:

```properties
AURUM_STORE_FILE=/path/to/aurum-release.keystore
AURUM_STORE_PASSWORD=...
AURUM_KEY_ALIAS=aurum
AURUM_KEY_PASSWORD=...
```

To publish an update, bump `version` in `app.json` and `package.json` (and `versionCode` in `app.json`). Then create a GitHub release tagged `vX.Y.Z` with an `.apk` asset. Put the release notes under a `## What's new` heading; the in-app updater shows them.

## License

[MIT](LICENSE) © Kiran Kumar V
