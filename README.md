<div align="center">

# SproControl

**An open, offline controller for the iKape K2 portable espresso machine.**

[Live demo (simulated machine)](https://sprocontrol.liewjiaen.com/k2.html?demo) · [Download the APK](https://github.com/nyx-ulrix/SproControl/releases/download/v1.0.7/SproControl-1.0.7.apk) · [All releases](https://github.com/nyx-ulrix/SproControl/releases) · [Browser guide](docs/guides/browser.md) · [Documentation](docs/README.md) · [How the protocol was recovered](docs/reverse-engineering.md)

![Android](https://img.shields.io/badge/Android-12%2B-3DDC84?logo=android&logoColor=white)
![Java](https://img.shields.io/badge/Java-no_Gradle-ED8B00?logo=openjdk&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-no_dependencies-F7DF1E?logo=javascript&logoColor=black)
![Bluetooth LE](https://img.shields.io/badge/Bluetooth_LE-GATT-0082FC?logo=bluetooth&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-blue)](LICENSE)

</div>

The K2 is controlled from its maker's phone app, and its Bluetooth protocol is not documented. SproControl is for K2 owners who want a small app that works offline and starts a brew from the home screen. It is an Android app with two widgets, the same interface as a browser page, and a Python library. All three use a protocol recovered from the official app and [checked byte for byte](PROTOCOL.md) against a real machine.

<p align="center">
  <img src="docs/media/web-demo.gif" width="260" alt="Browser version against the simulated machine: connect, set the temperature, Heat &amp; Extract, pre-soak countdown, stop">
</p>

> This project is not affiliated with the machine's maker. It drives a heater and a pump; use it at
> your own risk and keep the machine's own safety rules in mind.

## Features

- **Four meters on one gauge.** Drag along an arc to set temperature, flow, pre-soak or hold. Each change is read back from the machine and confirmed, or sent again.
- **Heat, Heat & Extract, Extract and Purge.** A running mode turns the row into one Stop button.
- **No brew on unconfirmed settings.** The brew buttons stay grey until the machine has read back all five values.
- **Live readout and brew timer.** Water temperature, battery, charging, faults, and a countdown for pre-soak and hold.
- **Presets and a temperature offset.** Calibrate against a thermometer. Everything is stored on the phone.
- **Two home-screen widgets.** One row of buttons, or a single button that steps through a cycle you choose. No need to open the app.
- **Connects by itself**, and lets go of the machine 30 seconds after you leave.
- **Offline.** The only network request is the update check, and only when you tap it.
- **Browser version.** The same page over Web Bluetooth, plus a simulated machine for trying it without hardware.

Every behaviour in full: [docs/features.md](docs/features.md).

## Screenshots

<p align="center">
  <img src="docs/img/app-main.jpg" width="19%" alt="Main screen, connected">
  <img src="docs/img/app-heating.jpg" width="19%" alt="Heating: the colour climbs with the water temperature">
  <img src="docs/img/app-brewing.jpg" width="19%" alt="Brewing: pre-soak and hold count down">
  <img src="docs/img/app-presets.jpg" width="19%" alt="Presets">
  <img src="docs/img/app-settings.jpg" width="19%" alt="Settings: water temperature offset, purge, widget cycle">
</p>
<p align="center">
  <img src="docs/img/widget-unlinked.png" width="32%" alt="Row widget before it has reached the machine: dimmed, search only">
  <img src="docs/img/widget-linked.png" width="32%" alt="Row widget: Extract, Heat & Extract, Purge">
  <img src="docs/img/widget-brewing.png" width="32%" alt="Row widget while brewing: timer and Stop">
</p>
<p align="center">
  <img src="docs/img/widget-low.png" width="32%" alt="Row widget with the low-battery dot">
  <img src="docs/img/widget-warn.png" width="32%" alt="Row widget while the machine reports dry burning">
  <img src="docs/img/widget-searching.png" width="32%" alt="Row widget while a tap is reaching the machine">
</p>
<p align="center">
  <img src="docs/img/widget-one-states.png" width="100%" alt="One-cell widget, left to right: Connect (dimmed), Purge, Stop, Heat &amp; Brew with the brew state, the same with the low-battery dot, machine warning, searching">
</p>

A 40 s mock brew (heating, pre-soak, hold, extraction, done) recorded on an emulator with the
machine's own frames replayed: [docs/media/android-brew-demo.mp4](docs/media/android-brew-demo.mp4).
The browser version against the simulated machine: [docs/media/web-demo.mp4](docs/media/web-demo.mp4).

## Skills demonstrated

| Skill | Where to look |
|---|---|
| Reverse engineering a Bluetooth LE protocol | Dart disassembly, log capture and guess-and-check: [the full story](docs/reverse-engineering.md) and [`PROTOCOL.md`](PROTOCOL.md) |
| Android without a framework | GATT client, WebView bridge and lifecycle in [`MainActivity.java`](android/src/com/sprocontrol/k2/MainActivity.java) |
| Widgets and background limits | One Bluetooth session per tap in [`K2Widget.java`](android/src/com/sprocontrol/k2/K2Widget.java), held by [`LinkService.java`](android/src/com/sprocontrol/k2/LinkService.java) |
| Designing for unreliable hardware | Read-back, resends and deadlines: [Architecture](docs/architecture.md#how-a-widget-tap-runs) |
| Security review | Private page origin, validated input, signature-checked updates: [Security notes](docs/architecture.md#security-notes) |
| Vanilla JavaScript and SVG interface | [`k2.html`](k2.html), one file shared by the app and the browser |
| Testing with captured frames | [`tests/page_test.js`](tests/page_test.js), [`pcm_protocol.py`](pcm_protocol.py) and the simulated machine in [`demo/mock-k2.js`](demo/mock-k2.js) |

## System diagram

```mermaid
flowchart LR
  subgraph Phone["Android phone"]
    subgraph App["SproCtrl app"]
      UI["k2.html<br/>meters · presets · timers · settings<br/>served from an app-private origin"]
      MA["MainActivity<br/>BLE link · JS bridge · lifecycle · updater"]
      UI -- "AndroidBle.write(hex)" --> MA
      MA -- "k2Native.data(hex)" --> UI
    end
    subgraph Widgets["Home-screen widgets"]
      KW["K2Widget<br/>row: Extract · Heat & Extract · Purge"]
      KO["K2OneWidget<br/>one cell: a cycle of steps"]
      TAP["K2Widget.Tap<br/>one BLE session per tap<br/>held for ten minutes"]
      LS["LinkService<br/>foreground service that keeps<br/>the held link alive"]
      KW --> TAP
      KO --> TAP
      TAP --> LS
    end
    P[("SharedPreferences<br/>brew state · purge state · cycle<br/>address · linked · status")]
    MA --> P
    TAP --> P
  end
  K2["iKape K2<br/>GATT service FFF0<br/>FFF2 write · FFF1 notify"]
  MA <-- "0x7F commands / 0x7E replies" --> K2
  TAP <-- "BLE" --> K2
  subgraph Laptop
    B["Chrome: k2.html<br/>Web Bluetooth"]
    PY["pcm_protocol.py<br/>encoder · decoder · bleak"]
  end
  B <-- "BLE" --> K2
  PY <-- "BLE" --> K2
```

## Data flow

1. The app connects, turns on notifications and sends a handshake that reads the machine's settings. It never changes them on connect.
2. The machine reports its state about once a second: temperature, battery, mode and faults.
3. Dragging a meter sends one write, then a read. The change counts only when the two match.
4. A brew button sends the start command if every check passes.
5. A widget tap opens its own Bluetooth session, does its one job, waits for the acknowledgement and keeps the link for ten minutes.

Session, brew-gate, widget and cycle diagrams: [docs/architecture.md](docs/architecture.md).

### The protocol in one table

Frames are `7F LEN_HI LEN_LO CHK CMD DATA…` from the phone and `7E …` from the machine, with
`LEN` the whole frame length and `CHK` the byte sum of everything else. Details, reply layouts and
worked examples: [PROTOCOL.md](PROTOCOL.md).

| Opcode | Meaning | Data |
|---|---|---|
| `0x00` | state | reply: battery, charge flags, temperature °C, state, error |
| `0x02` | start / stop | `[mode 0 heat · 1 heat+extract · 2 extract, 1/0]` |
| `0x04` | clock | `[weekday, month, day, year−2020, h, m, s]` |
| `0x15` / `0x16` | preset temperature | **°F** on the K2 (`100..204` = 38..96 °C) |
| `0x17` / `0x18` | brew parameters | `[flow, pre-soak, hold, extraction]` with ranges in the reply |
| `0x06` `0x08` `0x24` | cups, device info, schedule | query |

There is no authentication on the link. That is the machine's design, not something an app can
add: anyone in range who knows these frames can control it. Bonding gives link encryption only.

## Engineering trade-offs

| Choice | Benefit | Cost |
|---|---|---|
| [One HTML page for the app and the browser](docs/decisions.md#1-one-page-for-the-app-and-the-browser) | The protocol code is written and tested once | Android needs a Java bridge, since a WebView has no Web Bluetooth |
| [Read back every setting](docs/decisions.md#2-read-back-every-setting) | Dropped writes are caught before a brew | A short wait after each change |
| [Widgets keep only two states](docs/decisions.md#3-widgets-keep-two-states) | A purge cannot leave a brew on the wrong settings | Changes made on the machine itself are not picked up by the widgets |
| [Hold the widget link for ten minutes](docs/decisions.md#4-hold-the-widget-link-for-ten-minutes) | The next tap is sent in about 10 ms, not 4–5 s | A visible notification, and no other phone can connect meanwhile |
| [Build with the SDK tools, no Gradle](docs/decisions.md#5-build-without-gradle) | A short script and no build dependencies | No Android Studio project; steps are maintained by hand |
| [Manual updates from GitHub](docs/decisions.md#6-manual-updates-checked-by-signature) | The app stays offline by default | Users have to check for updates themselves |

## Tech stack

| Part | Built with |
|---|---|
| Interface | HTML, CSS, JavaScript and SVG in one file, Nunito font |
| Android app | Java, Android SDK 35 build tools, `minSdk 31`, no libraries |
| Browser version | Web Bluetooth |
| Laptop library | Python 3.11+, [`bleak`](https://github.com/hbldh/bleak) for sending |
| Demo and media | Simulated machine in JavaScript, Playwright |

## Prerequisites

| To | You need |
|---|---|
| Use the app | Android 12 or newer with Bluetooth LE, and an iKape K2 |
| Use the browser version | Chrome or Edge (not Firefox, Safari or iOS), over `localhost` or HTTPS |
| Build the APK | Android SDK build-tools 35.0.0 and platform 35, JDK 11 or newer, `adb` |
| Run the tests | Python 3.11 or newer, and Chrome |

Full table, including what each part was tested on: [Platforms](docs/architecture.md#platforms-and-what-runs-where).

## Quickstart

**Try it without a machine**

```bash
git clone https://github.com/nyx-ulrix/SproControl
cd SproControl
python -m http.server 8765
```

Open <http://localhost:8765/k2.html?demo>.

**Use it with a K2.** Install the [APK](https://github.com/nyx-ulrix/SproControl/releases), close the official app, switch the machine on and open SproCtrl. It finds the machine by itself. [Getting started](docs/guides/getting-started.md) walks through the first brew.

**Build it**

```powershell
powershell -File android/build.ps1            # release: not debuggable, release key
powershell -File android/build.ps1 -Debug     # debuggable, debug key
powershell -File android/build.ps1 -Install   # ...and push to the connected phone
```

On Linux or macOS use `android/build.sh`. The first release build on Windows creates a signing key in `~/.android/`; back it up, because updates must be signed with the same key.

## Configuration

There are no environment variables. Presets, offset, purge, the widget cycle and the low-battery threshold are set on the app's Settings page. Stored keys are listed in the [bridge reference](docs/reference/js-bridge.md).

## Testing

```bash
python pcm_protocol.py            # encoder and decoder, prints "ok"
python -m http.server 8765        # then open http://localhost:8765/tests/page_test.html
```

The page test runs 43 checks against frames captured from a real machine: decoding, checksum rejection, bridge validation, °F conversion, read-back and resend, purge and timers. Headless use is in [Build, test and release](docs/guides/build-and-release.md#test).

## Deployment

The app is published through GitHub Releases, which its update check reads: the tag, the `.apk` file and the `sha256` line in the notes. Steps: [Release](docs/guides/build-and-release.md#release). The browser version is static; [`deploy/deployer.json`](deploy/deployer.json) describes it for a static host.

## Project structure

| Path | What |
|---|---|
| `k2.html` | The whole UI (also the browser version) |
| `android/` | Manifest, `MainActivity`, `K2Widget` (row widget), `K2OneWidget` (one-button widget), `ApkProvider` (update installs), resources, `build.ps1` |
| `fonts/` | Nunito (SIL OFL 1.1) |
| `pcm_protocol.py` | Frame encoder, reply decoder, `bleak` sender |
| `PROTOCOL.md` | The recovered protocol, with live verification notes |
| `tests/` | Browser self-check for the page; `record-demo.js` (Playwright) for the demo media |
| `docs/` | Guides, reference (protocol, bridge, Python), troubleshooting; `docs/img/` Android screenshots, `docs/media/` demo videos and browser screenshots |
| `demo/mock-k2.js` | Simulated K2 behind a fake Web Bluetooth (`k2.html?demo`) |
| `deploy/deployer.json` | Static-hosting manifest for the browser version |
| `index.html` | Redirects to the demo |

## Documentation

| Document | Contents |
|---|---|
| [Getting started](docs/guides/getting-started.md) | Install, connect and make a first brew |
| [Features in detail](docs/features.md) | Every behaviour and its rules |
| [Widgets](docs/guides/widgets.md) · [Browser version](docs/guides/browser.md) | Using them |
| [Architecture](docs/architecture.md) | Parts, session flows, timing, security, platforms |
| [How the protocol was recovered](docs/reverse-engineering.md) | The steps, dead ends and fixes |
| [BLE protocol](docs/reference/ble-protocol.md) · [`PROTOCOL.md`](PROTOCOL.md) | Every frame; the original spec with provenance |
| [JS bridge](docs/reference/js-bridge.md) · [`pcm_protocol.py`](docs/reference/python.md) | Interfaces and stored state |
| [Decisions](docs/decisions.md) | What was chosen, why and what it costs |
| [Build, test and release](docs/guides/build-and-release.md) · [Exploring the protocol](docs/guides/exploring-the-protocol.md) | For developers |
| [Troubleshooting](docs/troubleshooting.md) | Problems and FAQ |

## Code map

[`graphify-out/`](graphify-out/) holds a knowledge graph of the code, built with
[graphify](https://github.com/safishamsi/graphify): every class, function and call extracted from the
Java, JavaScript and Python, plus the docs' structure (390 nodes, 753 edges, 21 communities). [`GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md)
is the plain-language summary (hubs, communities, surprising links); [`graph.html`](graphify-out/graph.html) is
the interactive view, a single file that opens in any browser
([preview](https://raw.githack.com/nyx-ulrix/SproControl/master/graphify-out/graph.html)); `graph.json` is the
graph itself for tooling.

## Limitations

Cup history, device-info and schedule replies are not decoded; the flow-speed setting is stored by
the machine but its effect on the pump was not confirmed; the K2 is the only model tested. More in [Known limits](docs/architecture.md#known-limits).

## Licence

MIT, see [LICENSE](LICENSE). Nunito is licensed under the [SIL Open Font License 1.1](fonts/OFL.txt).
