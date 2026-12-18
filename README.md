# SproControl

An open, offline controller for the **iKape K2** portable espresso machine: an Android app with a
home-screen widget, the same UI as a browser page over Web Bluetooth, and a small Python library.
The machine's Bluetooth protocol was recovered by reverse-engineering the official app and then
verified byte-for-byte against the real machine; the full write-up is in [PROTOCOL.md](PROTOCOL.md).

> **Skills demonstrated:** Bluetooth LE protocol reverse engineering (Flutter/Dart AOT disassembly with
> blutter, `adb logcat` capture, guess-and-check against hardware) · Android in plain Java without Gradle
> (GATT client, WebView JS bridge, App Widgets, foreground service, signed self-updater) · Web Bluetooth ·
> vanilla JS/SVG UI · Python (`bleak`) · test-driven protocol work with captured frames.
> **Languages:** Java, JavaScript, HTML/CSS, Python, PowerShell/Bash.

**Download:** [SproControl 1.0.7 APK](https://github.com/nyx-ulrix/SproControl/releases/download/v1.0.7/SproControl-1.0.7.apk) ([all releases](https://github.com/nyx-ulrix/SproControl/releases)) ·
**Try it in a browser:** open `k2.html?demo` (a simulated machine, no hardware needed; see
[docs/guides/browser.md](docs/guides/browser.md)) · **Docs:** [docs/](docs/README.md)

<p align="center">
  <img src="docs/media/web-demo.gif" width="260" alt="Browser version against the simulated machine: connect, set the temperature, Heat &amp; Extract, pre-soak countdown, stop">
</p>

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

> This project is not affiliated with the machine's maker. It drives a heater and a pump; use it at
> your own risk and keep the machine's own safety rules in mind.

## What it does

- **Four meters, one gauge.** Temperature, flow speed, pre-soak and hold are concentric arcs with
  their name and value curved along them; drag along an arc to set it. Extraction time is a straight
  bar underneath. Every change is sent once, on release, then read back from the machine and
  confirmed in the title bar (`Temp 92°C saved`), or retried if the machine dropped the write.
- **Heat, Heat & Extract, Extract, Purge.** Purge runs the pump alone with no pre-soak or hold, for
  the seconds (1–250; the K2 stores any value although it reports a 30 s minimum) and flow chosen in Settings (30 s and the brew's own flow by default); the temperature is
  never touched. The settings it replaced are kept on the phone and put back when it ends or is stopped,
  or, if it was interrupted, on the next connect or widget tap; if the machine already holds the purge
  settings nothing is swapped. Any running mode turns the row into one Stop button. Connecting never
  changes what the machine holds: the app adopts the machine's settings and names them if a preset
  matches.
- **Live readout.** Water temperature, battery and charging state from the machine's status frames
  (about one per second). While heating, the preset part of the arc turns grey and the colour climbs
  with the water temperature, with bubbles rising from it.
- **Brew timer and phases.** The pre-soak and hold arcs count down during a brew; the phase sits under the
  readout and a large elapsed timer in its own row under the meters; the final time stays there (as
  "Last run") until the next start: a purge, an extraction or a heat.
- **Presets.** Name and save the current settings; the last-used preset is re-applied on connect and
  its name sits under the temperature and in the widget. A **Default** preset with the machine's
  default (92 °C, flow high, pre-soak 7 s, hold 7 s, 250 s) is there from the first run. Presets, the device
  nickname and the offset live only on the phone.
- **Water temperature offset.** Calibrate against a thermometer: every temperature shown is
  shifted, and the setpoint sent to the machine is corrected the other way.
- **Presets you did not save are kept too.** Brewing with settings that match no preset keeps them as the
  last-used profile under the name `7 • 7 • 92°C` (pre-soak • hold • temperature), so the widgets show
  and brew with exactly what you last used.
- **Two home-screen widgets.** The row widget: dimmed with a Search button until it has reached the
  machine, then Extract / Heat & Extract / Purge, and a running timer with Stop while brewing. The
  one-cell widget: a square with a single button that steps through a cycle you compose in Settings from
  Purge, Heat & Brew, Extract, Heat and Stop (default purge → stop → brew → stop → purge → stop); its only text is
  the brew state a brew step will send. Both widgets show a small red dot at their top right, and the
  app's battery readout flashes red, from the charge set in Settings (30 % by default) down. A widget tap always wins: if the app holds the link, the app drops it
  and closes, and the tap runs on the widget's own link. Connect shows until a status frame has arrived and Stop takes over
  while the machine runs; whenever the link is lost the widgets go back to Search / Connect, and the cycle goes back to its first step; after its last step it starts over 30 s later with the link dropped. Each tap is
  one Bluetooth session: connect, send, wait for the machine's state to confirm the command (a spinner
  meanwhile; the cycle only moves on once it has). The link then stays open for ten minutes after the last tap, or only 30 s once the cycle's last step has run,
  held by a small foreground service, so the next tap sends within about 10 ms instead of reconnecting; a tap
  on a cold link sends about 1 s after the touch. The widgets never scan, so they never need location; while
  the app itself holds the link, the app lets go and closes so the tap can run. Ten quiet minutes drop the
  link and the service, and nothing polls in the background.
- **No brew on unconfirmed settings.** In the app a brew starts only once the machine has read back all
  five settings it was sent (temperature, flow, pre-soak, hold, extraction); a rejected or unanswered
  set, or a machine error, greys the brew buttons.
- **The widgets keep two states and nothing else.** The *brew state* is the five values the app last set
  on the machine and saw read back; only the app changes it (choose a preset, or drag a meter), and the
  one-cell button shows it as `pre-soak • hold • temperature`. The *purge state* is the flow and seconds
  from Settings with no pre-soak or hold. A widget purge sends the purge state and starts; a widget brew
  sends the brew state, waits for the machine to read all five values back, and only then starts, so a
  purge can never leave a brew on the wrong settings. A widget command has half a second to be
  acknowledged; after that nothing more is sent and the button stays put.
- **Connects by itself.** Opening the app, or coming back to it, starts the search for the machine; the
  name bar still reconnects on a tap.
- **Offline by design.** The app never touches the network on its own. The link is held while the
  app is on screen and for 30 s after you leave it, then dropped and the page is paused. Before
  connecting, the whole UI is shown greyed out with the values the machine last reported.
- **Updates on request.** Settings has a check button: one HTTPS request to this repository's GitHub
  Releases, and, if you accept, the APK download. The download is checked against the SHA-256 in the
  release notes and against the installed app's signing certificate before Android's installer is
  asked to install it. Nothing is checked automatically.
- **Browser version.** `k2.html` is the same UI; opened in Chrome it talks to the machine through
  Web Bluetooth (phone or laptop), no install needed.

## Architecture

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

The page is one HTML file with no dependencies. On Android it runs in a WebView that serves it (and
its bundled font) from assets under a private `https://app.sprocontrol.local/` origin; every other
request is denied. The page never sees Bluetooth directly: it hands complete frames to Java as hex
and gets notification bytes back the same way, so the protocol code is identical in the APK and in
the browser. The widgets never touch the page: they keep their own BLE session in `K2Widget.Tap`
and share state with the app only through preferences.

## How an app session runs

```mermaid
flowchart TD
  A["App opens or returns to the front<br/>(or the name is tapped)"] --> B{"Bonded K2?"}
  B -- yes --> C["connectGatt"]
  B -- no --> M{"Address<br/>remembered?"}
  M -- yes --> D0["Connect to it directly"] --> C
  M -- no --> S["Scan (asks for location only now)"] --> C
  D0 -- no answer --> S
  C --> D["Discover FFF0, enable FFF1 notifications"]
  D --> E["Wait 300 ms"]
  E --> F["Handshake, 40 ms apart:<br/>SET_TIME 0x04 · GET_TEMP 0x15 · GET_PARAM 0x17<br/>GET_APPT 0x24 · GET_INFO 0x08 · GET_CUPS 0x06 · GET_STATE 0x00"]
  F --> G["Status frames ~1/s:<br/>battery · charge · temperature · state · error"]
  G --> H{"User action"}
  H -- "arc / bar released, preset chosen" --> I["SET 0x16 or 0x18, then GET"]
  I --> J{"Read-back matches?"}
  J -- yes --> K["'saved' · brew state pushed to the widgets"]
  J -- "no, < 4 tries" --> I
  J -- no --> L["'not accepted' · brew buttons greyed"]
  H -- "brew button" --> M2["SET_WORK_STATE 0x02 [mode, 1]"]
  M2 --> G
  G -- "pump running" --> N["Timer runs, pre-soak / hold count down"]
  G -- "complete" --> O["'Brew done', final time kept until the next start"]
  F -- "a GET went unanswered" --> R["Ask again, up to 4×"] --> F
  H -- "leave the app" --> Q["30 s later: disconnect, pause page"]
```

## When a brew button is allowed

```mermaid
flowchart TD
  T["Heat / Heat & Brew / Extract tapped"] --> A{"Handshake done?<br/>0x15 and 0x17 answered"}
  A -- no --> X1["'Waiting for the machine'"]
  A -- yes --> B{"Machine error<br/>in the status frame?"}
  B -- yes --> X2["The error, nothing sent"]
  B -- no --> C{"A set still being<br/>read back?"}
  C -- yes --> X3["'Checking settings'"]
  C -- no --> D{"Last set rejected<br/>or unanswered?"}
  D -- yes --> X4["'Not accepted · set it again'"]
  D -- no --> E{"Shown temperature and the four<br/>work params equal the machine's<br/>last read-back?"}
  E -- no --> X5["'Not on the machine · set it again'"]
  E -- yes --> F["SET_WORK_STATE 0x02 [mode, 1]"]
  F --> G["Stop shown · timers wait for the pump"]
```

Purge is never gated: it sends the purge state (flow and seconds from Settings, no pre-soak or
hold), starts, and puts the brew settings back when it ends or is stopped.

## How a widget tap runs

```mermaid
flowchart TD
  T["Widget tapped"] --> H{"App holds<br/>the link?"}
  H -- yes --> R["App drops it and closes"] --> T2["Tap runs again 0.7 s later"]
  H -- no --> L{"Link still held from<br/>a tap in the last ten minutes?"}
  L -- "yes, busy" --> Q["Queued behind the running tap"]
  L -- "yes, idle" --> D["Decide from the newest status frame<br/>(7 ms)"]
  L -- no --> C["Connect to the bonded K2<br/>or the remembered address<br/>(never a scan, never pairing)"]
  C --> N["Enable FFF1 notifications"]
  N --> K["SET_TIME 0x04"]
  K --> W{"Acknowledged?"}
  W -- "no, 1.3 s" --> K
  W -- yes --> D
  D --> S{"Step"}
  S -- "Connect" --> S1["Read 0x17 and wait for a status frame,<br/>then show the first step"]
  S -- "Purge" --> S2["SET 0x18 purge state · START 0x02"]
  S -- "Heat & Brew / Extract / Heat" --> S3["SET 0x16 + 0x18 brew state<br/>READ 0x15 + 0x17 · all five match?<br/>then START 0x02"]
  S -- "Stop, or anything while running" --> S4["STOP 0x02"]
  S2 --> A{"0x02 acknowledged<br/>within 500 ms?"}
  S3 --> A
  S4 --> A
  A -- yes --> OK["Next button shown · cycle advances<br/>(70–230 ms after the tap)"]
  A -- no --> NO["'No response' · nothing more sent<br/>button stays put"]
  OK --> HOLD["Link held: ten minutes after the last tap,<br/>30 s once the cycle's last step ran"]
  HOLD -- "time up" --> DROP["Link dropped · Connect shown<br/>cycle back to step one"]
```

## The one-button cycle

```mermaid
stateDiagram-v2
  [*] --> Connect: no link, or no status frame for 9 s
  Connect --> Step: a tap reached the machine
  state Step {
    [*] --> Purge
    Purge --> Stop1: acknowledged
    Stop1 --> HeatBrew: acknowledged, or the machine stopped itself
    HeatBrew --> Stop2: acknowledged
    Stop2 --> Purge2: acknowledged, or the machine stopped itself
    Purge2 --> Stop3: acknowledged
    Stop3 --> [*]: cycle complete
  }
  Step --> Step: tap within ten minutes
  Step --> Connect: ten quiet minutes, or 30 s after the last step
  note right of Step
    The order, each Purge's seconds and the brew
    state come from Settings. Stop replaces any step
    while the machine runs. A low battery adds a red
    dot, a machine fault replaces the icon with a warning.
  end note
```

## The protocol in one table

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

## How the protocol was recovered

1. **The official app.** HappyGo (`com.timeyaa.flutter_coffeecup2`, Flutter). Java decompilers only
   show the Flutter embedding; the logic is AOT-compiled Dart in `libapp.so`. `strings` on that
   library gave class names (`PcmBlePack`, `BleFrameDecoder`, `PcmDevice`), enum names and the
   `0000xxxx-0000-1000-8000-00805F9B34FB` UUID base, but no opcodes: integer literals are compiled
   into the AOT snapshot, not the string pool.
2. **Sniffing, and why it failed.** The phone (OPPO, Android 14, not rooted) exposes no HCI snoop
   log: `bluetooth_hci_log` is unset, `/data/misc/bluetooth/logs` is unreadable, `adb bugreport`
   ships without a btsnoop on this ROM, and Wireshark's `androiddump` was not installed. The one
   thing available, the btsnooz summary inside `dumpsys bluetooth_manager`, was decoded with a small
   custom parser (version byte, 64-bit timestamp, zlib body, per-record lengths and deltas): it held
   only two ATT operations and no payloads. The machine's USB port is charge-only.
3. **GATT by hand.** nRF Connect, driven over `adb` (`input tap`, `screencap`) so the steps were
   repeatable, found service `FFF0` with `FFF1` (notify) and `FFF2` (write without response), the
   bonded name `Hi-t-1292G0_B526` and the fact that the machine pushes an 11-byte status frame on its
   own once notifications are on. Comparing frames across states gave the checksum rule. The official
   app's aggressive auto-reconnect kept stealing the link, so it was disabled with
   `pm disable-user` for the duration.
4. **Reading the Dart.** [blutter](https://github.com/worawit/blutter), built in a throwaway
   `ubuntu:24.04` container because there was no native toolchain on the laptop, turned `libapp.so`
   into annotated ARM64 assembly plus an object pool. From there: the frame builder and checksum
   (`PcmBlePack.sendData`/`check`), every opcode (from the `BleCommand` objects in the pool; list
   constants are Smi-tagged, i.e. value × 2), the
   connect sequence with its 300 ms and 40 ms delays (stored as microseconds), the enum tables for
   states and errors, and the fact that the only AES in the app decrypts firmware downloads, not
   Bluetooth traffic. That became `PROTOCOL.md` and `pcm_protocol.py`, whose self-check caught that
   the first hand-computed checksums were wrong, not the code.
5. **Guess and check against the machine.** Each guessed field was settled by changing one thing at
   a time and watching the bytes: a setting moved in the official app while its logcat frames were
   compared, then candidate frames written to the machine from the laptop (`pcm_protocol.py` over
   bleak) and read back until the spec held byte for byte. That is how the temperature setpoint
   turned out to be °F, and how the purge length turned out to accept any value from 0 to 255 even
   though the machine reports a 30–250 s range.
6. **Validation with a Bluetooth logger.** Two loggers, both `adb logcat`:
   - HappyGo logs its own traffic (`send data:` / `Receiving data:`), which showed the predicted
     handshake frames byte-for-byte and in the predicted order.
   - This app logs every frame it sends and receives under the `K2` tag. Those logs, captured during
     real sessions, exposed everything the binary could not: the preset temperature is kept in **°F**
     (the first setpoints sent in °C were silently ignored as below the 100 °F minimum), the machine
     stores whole °C and reads back `floor(°C × 1.8 + 32)`, long replies arrive in fragments with their
     own headers, and writes sent in quick succession are sometimes dropped without an echo. The
     app's read-back check with resend exists because of that log.
7. **Android got in the way.** The OPPO ROM drops scan results for apps that declare Bluetooth
   scanning as "never for location", so the app connects to the bonded device directly and only asks
   for location when it has to scan. The WebView has no Web Bluetooth, hence the Java bridge. A page
   loaded from `file://` cannot load its own font (cross-origin), hence the private origin. `aapt2`
   on Windows writes asset paths with backslashes, hence assets are added with `jar`.

### Challenges and how they were solved

| Challenge | Resolution |
|---|---|
| Flutter app: no Java to decompile | `strings` for names, blutter for the Dart AOT code |
| No HCI snoop on an unrooted OPPO | Decoded the `dumpsys` btsnooz buffer (no payloads), then nRF Connect driven over adb |
| HappyGo stole the Bluetooth link | `pm disable-user` while capturing, re-enabled after |
| Opcodes invisible in strings | Smi-tagged constants in the assembly, enum names from the object pool |
| Setpoints ignored by the machine | Logged traffic showed °F; convert and compare read-backs in °C |
| Writes occasionally dropped | Read back every set and resend up to three times |
| "Not found" on the first scan | ColorOS location deny list; bonded-device shortcut, just-in-time location |
| Location prompt on every connect (unbonded phone) | The machine's address is remembered after the first link; later connects, app and widgets, go to it directly without a scan |
| Widget could not reach an unbonded K2 by address | The K2 may advertise a random address, which a plain address lookup cannot connect to: the address type is kept with the address (the app never pairs with the machine) |
| Widget waited for a status frame that never came | The K2 only starts its once-a-second status push after it has been given the clock (HappyGo's first command): the widget now sends the clock 300 ms after notify-on, then asks for the state each second; the first status frame arrives about 3 s after connecting |
| Widget writes silently lost | The phone's stack answers 201 (busy) to a write queued right behind another; the widget checks the result and resends after 60 ms |
| Widget commands ignored right after connecting | The K2 drops writes for about 400 ms after notifications are enabled (HappyGo waits 300 ms): the first command waits 350 ms, and a read-back that differs or never comes resends the settings, twice at most |
| Each tap took 4–5 s | Every tap opened a fresh link and waited for the K2's status push, which only starts a few seconds after the clock is sent. Now the link is held for ten sliding minutes (a foreground service keeps the process alive) and a cold tap acts on the last saved state when it is under two minutes old |
| Widget taps fought the app for the single link | App publishes a short "hold" flag the widget respects |
| App kept the link alive in the background | 30 s grace after leaving, then disconnect and pause the page |
| Bundled font not loading in the APK | Private `https://` origin via `shouldInterceptRequest`; assets packaged with `jar` |

## Security notes

The code was reviewed on the assumption that nothing is trusted: not the machine, not stored data,
not the page.

- The WebView answers requests from assets or denies them; the only network use is the update check
  the user starts, limited to `https` on GitHub hosts (redirects included), with a size cap, a
  checksum check and a signing-certificate check before the installer runs.
- Everything that crosses a boundary is validated: frames (length, checksum, ranges), bridge
  arguments (hex, lengths, JSON fields), stored presets and remembered values.
- Device names reach the page JSON-quoted, never as code; preset names are rendered as text.
- Release builds are not debuggable and are signed with a dedicated key; backups are disabled.
- The widget's receiver is not exported and its intents are explicit and immutable.
- No background polling. The one service is the widgets' held link (a visible foreground service that ends after ten quiet minutes), plus one inexact alarm to clear the final brew time.

## Platforms and what runs where

| Where | What | Needs |
|---|---|---|
| **The machine** | iKape K2 portable espresso maker (advertises as `HI-T-…`, service `FFF0`) | Nothing installed; it speaks the PcmBlePack protocol in `PROTOCOL.md`. Any K2 works, not one unit. |
| **Android phone** | The app (`SproCtrl`), both home-screen widgets, the link service | Android 12 or newer (`minSdk 31`, built against API 34), Bluetooth LE. Permissions: Bluetooth connect and scan, location (asked only when a scan is unavoidable), foreground service (the widgets' held link), install packages (the updater). Tested on an OPPO on ColorOS 14 and on the Pixel 7a emulator (Android 16, no Bluetooth there). No Google services, no network except the update check you trigger. |
| **Build machine** | `android/build.ps1` | Windows PowerShell 5.1, Android SDK build-tools 35.0.0 and platform 35 (`aapt2`, `d8`, `zipalign`, `apksigner`), a JDK 11+ (`javac`, `jar`, `keytool`), `adb`. No Gradle, no Android Studio needed. Other platforms: the script is 60 lines of tool calls, easy to port. |
| **Browser** | `k2.html` as a web app over Web Bluetooth | Chrome or Edge on Windows, macOS, Linux, ChromeOS or Android, served over `http://localhost` or HTTPS. Not Firefox, not Safari, not iOS (no Web Bluetooth). Settings and the widgets are Android-only. |
| **Laptop tools** | `pcm_protocol.py` | Python 3.11+; `bleak` and a Bluetooth adapter only for `send()` and the live probes. |
| **Tests** | `tests/page_test.html`, `pcm_protocol.py` self-check | Any Chromium browser (headless works: `chrome --headless=new --virtual-time-budget=60000 --dump-dom …`), `python -m http.server`. |
| **Distribution** | GitHub Releases | The in-app update check reads `releases/latest` of this repository: the tag, the `.apk` asset and the `sha256` line in the notes. |
| **Reverse engineering** | one-off, not needed to use or build the app | nRF Connect (Android) driven over `adb`, `adb logcat`, blutter in an `ubuntu:24.04` container to read the vendor app's Dart snapshot, `bleak` on the laptop for the guess-and-check probes. |

## Build and install

Requirements: Android SDK build-tools 35, platform 35, a JDK (Android Studio's works) and `adb`.
No Gradle.

```powershell
powershell -File android/build.ps1            # release: not debuggable, release key
powershell -File android/build.ps1 -Debug     # debuggable, debug key
powershell -File android/build.ps1 -Install   # ...and push to the connected phone
```

The first release build creates `~/.android/sprocontrol-release.jks` and its password file next to
it; back both up, updates must be signed with the same key. Pair the machine once (in the app, or
with any BLE tool), then tap the name to connect.

### Publishing a release

Tag the commit (`v1.0.0`), attach `android/out/k2.apk` (renamed, e.g. `SproControl-1.0.0.apk`) and
put the `sha256 …` line that `build.ps1` prints into the release notes; the app's update check reads
the tag, the `.apk` asset and that checksum.

### Browser

Serve the repository (`python -m http.server 8765`) and open `k2.html` in Chrome; on a phone, forward
the port with `adb reverse tcp:8765 tcp:8765`.

### Tests

- `python pcm_protocol.py` runs the encoder/decoder self-check, including frames captured from the
  machine.
- `tests/page_test.html` runs the page's protocol layer in a browser against captured frames: decoding,
  checksum rejection, bridge validation, °F conversion, read-back and resend, purge, timers.

## Layout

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

| | |
|---|---|
| Tutorials | [Getting started](docs/guides/getting-started.md) · [Exploring the protocol from a laptop](docs/guides/exploring-the-protocol.md) |
| How-to | [Browser version and demo](docs/guides/browser.md) · [Widgets](docs/guides/widgets.md) · [Build, test, release](docs/guides/build-and-release.md) |
| Reference | [BLE protocol](docs/reference/ble-protocol.md) · [JS bridge and stored state](docs/reference/js-bridge.md) · [`pcm_protocol.py`](docs/reference/python.md) · [PROTOCOL.md](PROTOCOL.md) |
| Help | [Troubleshooting and FAQ](docs/troubleshooting.md) |

## Code map

[`graphify-out/`](graphify-out/) holds a knowledge graph of the code, built with
[graphify](https://github.com/safishamsi/graphify): every class, function and call extracted from the
Java, JavaScript and Python, plus the docs' structure (390 nodes, 753 edges, 21 communities). [`GRAPH_REPORT.md`](graphify-out/GRAPH_REPORT.md)
is the plain-language summary (hubs, communities, surprising links); [`graph.html`](graphify-out/graph.html) is
the interactive view, a single file that opens in any browser
([preview](https://raw.githack.com/nyx-ulrix/SproControl/master/graphify-out/graph.html)); `graph.json` is the
graph itself for tooling.

## Not covered

Cup history, device-info and schedule replies are not decoded; the flow-speed setting is stored by
the machine but its effect on the pump was not confirmed; the K2 is the only model tested.

## License

MIT, see [LICENSE](LICENSE). Nunito is licensed under the SIL Open Font License 1.1.
