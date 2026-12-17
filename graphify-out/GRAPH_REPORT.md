# Graph Report - SproControl  (2026-12-18)

## Corpus Check
- 25 files · ~143,477 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 390 nodes · 753 edges · 21 communities (20 shown, 1 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 2 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3b5043ff`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- MainActivity.java
- MainActivity
- Tap
- .prefs
- pcm_protocol.py
- ApkProvider
- K2OneWidget.java
- docs/README.md
- BLE protocol reference (iKape K2)
- HappyGo PCM BLE Protocol
- SproControl
- LinkService.java
- mock-k2.js
- SproControl — Handover (2026-10-20)
- Building, testing and releasing
- Page ↔ Android bridge and stored state
- Troubleshooting and FAQ
- record-demo.js
- build.sh script

## God Nodes (most connected - your core abstractions)
1. `MainActivity` - 51 edges
2. `Tap` - 29 edges
3. `K2Widget` - 26 edges
4. `SproControl` - 17 edges
5. `K2OneWidget` - 14 edges
6. `BLE protocol reference (iKape K2)` - 11 edges
7. `HappyGo PCM BLE Protocol` - 10 edges
8. `ApkProvider` - 9 edges
9. `LinkService` - 9 edges
10. `frame()` - 7 edges

## Surprising Connections (you probably didn't know these)
- `K2OneWidget` --inherits--> `AppWidgetProvider`  [EXTRACTED]
  android/src/com/sprocontrol/k2/K2OneWidget.java →   _Bridges community 6 → community 3_
- `K2Widget` --references--> `Tap`  [EXTRACTED]
  android/src/com/sprocontrol/k2/K2Widget.java → android/src/com/sprocontrol/k2/K2Widget.java  _Bridges community 3 → community 2_
- `MainActivity` --references--> `Handler`  [EXTRACTED]
  android/src/com/sprocontrol/k2/MainActivity.java →   _Bridges community 1 → community 0_

## Import Cycles
- None detected.

## Communities (21 total, 1 thin omitted)

### Community 0 - "MainActivity.java"
Cohesion: 0.07
Nodes (25): Handler, applicationinfo, Bundle, bytearrayinputstream, fileoutputstream, hashmap, httpurlconnection, inputstream (+17 more)

### Community 1 - "MainActivity"
Cohesion: 0.08
Nodes (15): Activity, BluetoothAdapter, BluetoothDevice, BluetoothAdapter, BluetoothDevice, BluetoothGatt, BluetoothGattCallback, BluetoothGattCharacteristic (+7 more)

### Community 2 - "Tap"
Cohesion: 0.19
Nodes (8): BluetoothGatt, BluetoothGattCharacteristic, Override, SuppressWarnings, Tap, BluetoothGattCallback, BluetoothGattDescriptor, PendingResult

### Community 3 - ".prefs"
Cohesion: 0.15
Nodes (13): alarmmanager, AppWidgetManager, Context, Handler, Intent, JSONObject, RemoteViews, K2Widget (+5 more)

### Community 4 - "pcm_protocol.py"
Cohesion: 0.16
Nodes (20): datetime, c2f(), decode(), f2c(), frame(), handshake(), preset_temperature(), query() (+12 more)

### Community 5 - "ApkProvider"
Cohesion: 0.24
Nodes (9): ApkProvider, Override, ContentProvider, ContentValues, Cursor, file, filenotfoundexception, ParcelFileDescriptor (+1 more)

### Community 6 - "K2OneWidget.java"
Cohesion: 0.19
Nodes (13): AppWidgetManager, Context, Intent, JSONObject, Override, RemoteViews, K2OneWidget, arrays (+5 more)

### Community 8 - "docs/README.md"
Cohesion: 0.07
Nodes (29): Hosting it, Run it against a real K2, Try it without a machine, Using the browser version, 1. Find the machine, 2. Listen, 3. Change one thing at a time, 4. Unknown replies (+21 more)

### Community 9 - "BLE protocol reference (iKape K2)"
Cohesion: 0.09
Nodes (23): 10. Unknowns, 1. Transport, 2.1 Phone → machine, 2.2 Machine → phone, 2. Frames, 3. A session, step by step, 4.1 Building a brew, 4.2 Purge (rinse) is a brew with other settings (+15 more)

### Community 10 - "HappyGo PCM BLE Protocol"
Cohesion: 0.10
Nodes (21): 1. Source and method, 2. GATT layout, 3. Connection handshake, 4.1 App → device (`PcmBlePack.sendData`), 4.2 Device → app (`BleFrameDecoder`), 4.3 Reply payloads, 4. Frame format, 5.1 Opcode table (PCM) (+13 more)

### Community 11 - "SproControl"
Cohesion: 0.10
Nodes (21): Architecture, Browser, Build and install, Challenges and how they were solved, Code map, Documentation, How a widget tap runs, How an app session runs (+13 more)

### Community 12 - "LinkService.java"
Cohesion: 0.18
Nodes (12): Context, Handler, Intent, Override, LinkService, IBinder, looper, notification (+4 more)

### Community 13 - "mock-k2.js"
Cohesion: 0.28
Nodes (3): onWrite(), writeValueWithoutResponse(), writeValueWithResponse()

### Community 14 - "SproControl — Handover (2026-10-20)"
Cohesion: 0.25
Nodes (7): 1. Where everything is, 2. Owner rules (never break), 3. Build, test, install, release, 4. How it behaves (state on 2026-10-20, v1.0.5), 5. Gotchas learned the hard way, 6. Where the last session stopped, SproControl — Handover (2026-10-20)

### Community 15 - "Building, testing and releasing"
Cohesion: 0.29
Nodes (7): Build, Building, testing and releasing, Record the demo media, Release, Requirements, Test, The release key

### Community 16 - "Page ↔ Android bridge and stored state"
Cohesion: 0.29
Nodes (7): Android `SharedPreferences` file `k2` (shared by app and widgets), Browser / WebView `localStorage`, Page ↔ Android bridge and stored state, Stored state, `window.AndroidBle`: page → Java, `window.__k2`: test hook, `window.k2Native`: Java → page

### Community 17 - "Troubleshooting and FAQ"
Cohesion: 0.29
Nodes (7): Browser version, Building, Connecting, FAQ, Settings, Troubleshooting and FAQ, Widgets

### Community 18 - "record-demo.js"
Cohesion: 0.50
Nodes (3): { chromium }, fs, path

## Knowledge Gaps
- **101 isolated node(s):** `build.sh script`, `{ chromium }`, `path`, `fs`, `1. Where everything is` (+96 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `MainActivity` connect `MainActivity` to `MainActivity.java`, `.prefs`, `LinkService.java`?**
  _High betweenness centrality (0.088) - this node is a cross-community bridge._
- **Why does `BLE protocol reference (iKape K2)` connect `BLE protocol reference (iKape K2)` to `docs/README.md`?**
  _High betweenness centrality (0.033) - this node is a cross-community bridge._
- **Why does `SproControl` connect `SproControl` to `docs/README.md`?**
  _High betweenness centrality (0.031) - this node is a cross-community bridge._
- **What connects `build.sh script`, `{ chromium }`, `path` to the rest of the system?**
  _101 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `MainActivity.java` be split into smaller, more focused modules?**
  _Cohesion score 0.07407407407407407 - nodes in this community are weakly interconnected._
- **Should `MainActivity` be split into smaller, more focused modules?**
  _Cohesion score 0.07993966817496229 - nodes in this community are weakly interconnected._
- **Should `.prefs` be split into smaller, more focused modules?**
  _Cohesion score 0.14793741109530584 - nodes in this community are weakly interconnected._