# Page ↔ Android bridge and stored state

`k2.html` is the whole UI in both builds. In a browser it talks to the machine through Web
Bluetooth; in the APK it runs in a WebView and talks through a Java bridge. The protocol code
(frames, decoder, read-back) is the same in both: only the transport differs.

```mermaid
flowchart LR
  subgraph Page["k2.html"]
    W["write(frame)"]
    F["feed(bytes)"]
  end
  subgraph Browser
    WB["navigator.bluetooth<br/>FFF2 writeValueWithoutResponse<br/>FFF1 characteristicvaluechanged"]
  end
  subgraph APK
    AB["window.AndroidBle (Java → JS)"]
    KN["window.k2Native (JS ← Java)"]
  end
  W -- browser --> WB
  WB -- notify --> F
  W -- "AndroidBle.write(hex)" --> AB
  KN -- "k2Native.data(hex)" --> F
```

The page picks the transport by checking `window.AndroidBle` (added by
`WebView.addJavascriptInterface` before the page loads).

## `window.AndroidBle`: page → Java

Defined in [`MainActivity.java`](../../android/src/com/sprocontrol/k2/MainActivity.java). Every
argument is validated on the Java side; anything malformed is ignored, never thrown back.

| Method | Argument | What Java does |
|---|---|---|
| `connect()` | – | Connect to the bonded K2, else the remembered address, else scan (asking for location only now). Ends in `k2Native.ready(name)` or `k2Native.fail(msg)` |
| `disconnect()` | – | Drop the link; widgets go back to Search / Connect |
| `write(hex)` | one complete frame, e.g. `"7f 00 05 84 00"` (spaces ignored) | Hex, even length, ≤ max frame size, else ignored. Written to `FFF2` without response. The page spaces writes 40 ms apart |
| `setName(n)` | nickname, 1–24 chars | Stored as `name`; widget title |
| `setProfile(json)` | `{n, t, f, s, h, e}` or `""` | Last-used profile (name, °C, flow, soak, hold, extraction); each field range-checked |
| `setBrewState(json)` | `{t, f, s, h, e}` | The five values the app last set **and saw read back**. Widgets brew with exactly these |
| `setPurge(json)` | `{e: 1–250, f: 0–9 or null}` | Purge seconds and flow (`null` = the brew's own flow) |
| `setRestore(json)` | `{f, s, h, e, t?}` or `""` | Settings a purge replaced, kept until something puts them back |
| `pendingRestore()` | – → JSON string | Read by the page on connect after an interrupted purge |
| `setOneWidget(json)` | `{order: [...], secs: [...]}` | One-cell widget cycle: 1–8 steps from `purge`, `brew`, `extract`, `heat`, `stop`; per-Purge seconds |
| `getOneWidget()` | – → JSON string | The stored cycle |
| `setLowBatt(n)` | 5–90 | Battery % from which both widgets show the red dot |
| `setOffset(o)` | −10…10 | Water temperature offset (shown = machine + offset); widgets apply it too |
| `version()` | – → `"1.0.7"` | Installed version name |
| `checkUpdate()` | – | One HTTPS request to this repo's `releases/latest`; answers with `k2Native.update(json)` |
| `installUpdate(url, sha)` | asset URL, SHA-256 | Download (GitHub hosts only, size-capped), check the hash and the signing certificate, then hand to the installer |

## `window.k2Native`: Java → page

Defined at the end of `k2.html`; Java calls it with `evaluateJavascript`.

| Callback | When |
|---|---|
| `ready(name)` | Link up, notifications on, 300 ms waited. The page starts its handshake (`0x04`, `0x15`, `0x17`, …). `name` arrives JSON-quoted, never as code |
| `data(hex)` | Every notification from `FFF1`, as hex. Non-hex input is dropped |
| `gone()` | Link lost |
| `fail(msg)` | Connect failed; shown in the name bar (first 60 chars) |
| `widget(cmd)` | A widget was tapped while the app holds the link: the page runs the command itself |
| `update(json)` | Update check and install progress: `{version, newer, url, sha}`, or `{none}`, `{error}`, `{progress: %}`, `{installing}` |
| `auto()` | The app came to the front: search again if not connected |

## `window.__k2`: test hook

`{frame, feed, onFrame, apply}`, used by `tests/page_test.js` to build frames, feed captured
notifications and apply presets. It is not reachable from the machine (the machine only ever
sends bytes, which go through the checksum-checked decoder).

## Stored state

### Browser / WebView `localStorage`

| Key | Holds |
|---|---|
| `k2-presets` | Saved presets `[{n, t, f, s, h, e}]` |
| `k2-last` | Name of the last-used preset |
| `k2-state` | Last values the machine reported, shown greyed out before connecting |
| `k2-temp` | Last setpoint |
| `k2-name` | Nickname override for the device |
| `k2-offset` | Water temperature offset |
| `k2-purge` | Purge seconds and flow |
| `k2-purge-restore` | Settings a running purge replaced |
| `k2-lowbatt` | Low-battery threshold |
| `k2-seeded` | The Default preset was created once |

### Android `SharedPreferences` file `k2` (shared by app and widgets)

| Key | Holds |
|---|---|
| `brew`, `purge` | The widgets' two states (see above) |
| `profile`, `name`, `offset`, `lowBatt` | From the page, for display |
| `one`, `oneIdx`, `lastTap` | One-cell cycle, current step, last tap time |
| `restore` | Settings a purge replaced |
| `mac`, `macType` | Remembered address and its type (public / random) |
| `linked`, `status`, `statusAt`, `state`, `batt`, `err` | Last link state and status frame |
| `appHold` | The app holds the link until this time; widgets wait or ask it to let go |
| `tapBusy`, `doneMs`, `doneUntil`, `brewWall` | Widget tap bookkeeping and the final brew time |
