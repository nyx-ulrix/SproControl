# Architecture

How the parts fit together, what happens during a session, and the rules that decide when a command is
sent. Byte-level detail is in the [BLE protocol reference](reference/ble-protocol.md).

- [Parts](#parts)
- [How an app session runs](#how-an-app-session-runs)
- [When a brew button is allowed](#when-a-brew-button-is-allowed)
- [How a widget tap runs](#how-a-widget-tap-runs)
- [The one-button cycle](#the-one-button-cycle)
- [Timing and limits](#timing-and-limits)
- [Security notes](#security-notes)
- [Platforms and what runs where](#platforms-and-what-runs-where)
- [Known limits](#known-limits)

## Parts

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

| Source | Responsibility |
|---|---|
| [`k2.html`](../k2.html) | Meters, presets, timers, settings, frame building and parsing |
| [`MainActivity.java`](../android/src/com/sprocontrol/k2/MainActivity.java) | GATT link, JavaScript bridge, lifecycle, updater |
| [`K2Widget.java`](../android/src/com/sprocontrol/k2/K2Widget.java) | Row widget and `Tap`, the Bluetooth session behind every widget tap |
| [`K2OneWidget.java`](../android/src/com/sprocontrol/k2/K2OneWidget.java) | One-cell widget and its cycle |
| [`LinkService.java`](../android/src/com/sprocontrol/k2/LinkService.java) | Foreground service that keeps a held link alive |
| [`ApkProvider.java`](../android/src/com/sprocontrol/k2/ApkProvider.java) | Hands a downloaded update to Android's installer |
| [`pcm_protocol.py`](../pcm_protocol.py) | Encoder, decoder and sender for a laptop |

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

## Timing and limits

Values read from the source.

| What | Value |
|---|---|
| Largest frame accepted | 64 bytes |
| Scan gives up | 10 s |
| Connect gives up | 15 s; 8 s for a remembered address, then a scan |
| App drops the link after leaving the screen | 30 s |
| Widget link held after the last tap | 10 minutes; 30 s after the cycle's last step |
| Widget counts as linked | Status frame within the last 9 s |
| Widget clock frame | Sent 300 ms after notifications are on, again at 1.3 s; carries on at 2.3 s without a reply |
| Widget command deadline | 500 ms plus 80 ms per frame |
| Widget settings read-back | 1.5 s, then one resend |
| Update download | At most 20 MB, GitHub hosts only |

## Security notes

The code was reviewed on the assumption that nothing is trusted: not the machine, not stored data,
not the page.

- The WebView answers requests from assets or denies them; the only network use is the update check
  the user starts, limited to `https` on GitHub hosts (redirects included), with a size cap and
  a signing-certificate check before the installer runs. The SHA-256 is checked too when the release notes
  carry one; without it, the certificate is the only check.
- Everything that crosses a boundary is validated: frames (length, checksum, ranges), bridge
  arguments (hex, lengths, JSON fields), stored presets and remembered values.
- Device names reach the page JSON-quoted, never as code; preset names are rendered as text.
- Release builds are not debuggable and are signed with a dedicated key; backups are disabled.
- The widget's receiver is not exported and its intents are explicit and immutable.
- No background polling. The one service is the widgets' held link (a visible foreground service that ends after ten quiet minutes), plus one inexact alarm to clear the final brew time.

## Platforms and what runs where

| Where | What | Needs |
|---|---|---|
| **The machine** | iKape K2 portable espresso maker (advertises as `HI-T-…`, service `FFF0`) | Nothing installed; it speaks the PcmBlePack protocol in [`PROTOCOL.md`](../PROTOCOL.md). Any K2 works, not one unit. |
| **Android phone** | The app (`SproCtrl`), both home-screen widgets, the link service | Android 12 or newer (`minSdk 31`, built against API 34), Bluetooth LE. Permissions: Bluetooth connect and scan, location (asked only when a scan is unavoidable), foreground service (the widgets' held link), install packages (the updater). Tested on an OPPO on ColorOS 14 and on the Pixel 7a emulator (Android 16, no Bluetooth there). No Google services, no network except the update check you trigger. |
| **Build machine** | `android/build.ps1` | Windows PowerShell 5.1, Android SDK build-tools 35.0.0 and platform 35 (`aapt2`, `d8`, `zipalign`, `apksigner`), a JDK 11+ (`javac`, `jar`, `keytool`), `adb`. No Gradle, no Android Studio needed. Other platforms: the script is 60 lines of tool calls, easy to port. |
| **Browser** | `k2.html` as a web app over Web Bluetooth | Chrome or Edge on Windows, macOS, Linux, ChromeOS or Android, served over `http://localhost` or HTTPS. Not Firefox, not Safari, not iOS (no Web Bluetooth). Settings and the widgets are Android-only. |
| **Laptop tools** | `pcm_protocol.py` | Python 3.11+; `bleak` and a Bluetooth adapter only for `send()` and the live probes. |
| **Tests** | `tests/page_test.html`, `pcm_protocol.py` self-check | Any Chromium browser (headless works: `chrome --headless=new --virtual-time-budget=60000 --dump-dom …`), `python -m http.server`. |
| **Distribution** | GitHub Releases | The in-app update check reads `releases/latest` of this repository: the tag, the `.apk` asset and the `sha256` line in the notes. |
| **Reverse engineering** | one-off, not needed to use or build the app | nRF Connect (Android) driven over `adb`, `adb logcat`, blutter in an `ubuntu:24.04` container to read the vendor app's Dart snapshot, `bleak` on the laptop for the guess-and-check probes. |

The Linux and macOS build script is `android/build.sh`; see [Build, test and release](guides/build-and-release.md).

## Known limits

Cup history, device-info and schedule replies are not decoded; the flow-speed setting is stored by
the machine but its effect on the pump was not confirmed; the K2 is the only model tested. The timer rules
for Heat & Extract depend on reading the pump's start from the water temperature, because no confirmed
pump bit was found in the status frame. Automated tests cover the protocol layer only, not the Android
code or the widgets.
