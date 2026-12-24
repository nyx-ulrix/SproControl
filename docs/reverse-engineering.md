# How the protocol was recovered

The K2 has no published Bluetooth documentation. This is how its protocol was worked out, including the
approaches that failed. The result is [`PROTOCOL.md`](../PROTOCOL.md) (the spec with provenance) and the
[protocol reference](reference/ble-protocol.md).

```mermaid
flowchart TD
  A["strings on libapp.so<br/>class and enum names"] --> B{"Capture the<br/>Bluetooth traffic?"}
  B -- "no snoop log on this phone" --> C["nRF Connect over adb<br/>service, characteristics, status frame"]
  C --> D["blutter on the Dart code<br/>opcodes, checksum, delays"]
  D --> E["pcm_protocol.py<br/>and first spec"]
  E --> F["Guess and check<br/>against the machine"]
  G["logcat from both apps<br/>real frames"] --> F
  F -- "mismatch" --> E
  F -- "matches byte for byte" --> H["PROTOCOL.md"]
```

## Steps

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
   bonded name `HI-T-…` and the fact that the machine pushes an 11-byte status frame on its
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
   Bluetooth traffic. That became [`PROTOCOL.md`](../PROTOCOL.md) and `pcm_protocol.py`, whose self-check caught that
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

## Challenges and how they were solved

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
| Widget commands ignored right after connecting | The K2 drops writes for about 400 ms after notifications are enabled (HappyGo waits 300 ms): the clock is sent at 300 ms and again at 1.3 s if it is not acknowledged, and a read-back that differs or never comes resends the settings once |
| Each tap took 4–5 s | Every tap opened a fresh link and waited for the K2's status push, which only starts a few seconds after the clock is sent. Now the link is held for ten sliding minutes (a foreground service keeps the process alive) and a cold tap acts on the last saved state when it is under two minutes old |
| Widget taps fought the app for the single link | App publishes a short "hold" flag the widget respects |
| App kept the link alive in the background | 30 s grace after leaving, then disconnect and pause the page |
| Bundled font not loading in the APK | Private `https://` origin via `shouldInterceptRequest`; assets packaged with `jar` |
