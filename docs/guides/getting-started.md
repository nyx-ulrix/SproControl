# Getting started: your first brew

This walks through the Android app from install to a finished shot. Before you start you need an
iKape K2 that is charged, a phone on Android 12 or newer with Bluetooth on, and the vendor app
(HappyGo) closed. The machine accepts only one phone at a time.

## 1. Install

1. On the phone, open the [latest release](https://github.com/nyx-ulrix/SproControl/releases/latest)
   and download `SproControl-x.y.z.apk`.
2. Open it. Android asks you to allow installs from your browser or file manager once, then installs **SproCtrl**.
3. (Optional) Check the download: the release notes carry a `sha256 …` line. On a computer,
   `Get-FileHash SproControl-x.y.z.apk -Algorithm SHA256` should print the same value.

## 2. Connect

1. Turn the K2 on and open SproCtrl. It starts searching straight away.
2. If the phone has never seen the machine, Android asks for **Nearby devices**, and once for
   **location**. Android needs location for the first Bluetooth scan. After the first link the app
   remembers the machine's address, so it doesn't scan or ask again.
3. The name bar turns green with the machine's name, and the greyed-out meters come alive with the
   machine's own settings. Connecting never changes anything on the machine.

Tap the name to give the machine a nickname.

## 3. Set up the shot

The four arcs are temperature, flow, pre-soak and hold. The bar below is extraction time.

- Drag along an arc or the bar. The value is sent when you let go, read back from the machine, and
  confirmed in the title bar (`Temp 93°C saved`).
- If the machine drops the write, the app resends it. After a few failures it shows *Not accepted*,
  and the brew buttons stay grey until a set goes through.
- Save the settings with the preset menu (top left): type a name and tap the bookmark.

## 4. Brew

| Button | What the machine does |
|---|---|
| Heat (drop) | Heats the water to the setpoint, then stops |
| Heat & Extract (cup with drop) | Heats, then pre-soak, hold, then extraction |
| Purge (shower) | Runs the pump with no heat, pre-soak or hold. Settings sets the seconds |
| Extract (cup) | Pre-soak, hold, extraction with no heating |

While a run is going, the row turns into one **Stop** button. The pre-soak and hold arcs count
down, and the timer under the meters counts up. When the run ends, the final time stays on screen
as *Last run* until your next start.

## 5. Add a widget

Long-press the home screen, then **Widgets** → **SproCtrl**:

- **Row widget**: Extract, Heat & Extract and Purge, plus a timer and Stop while brewing.
- **One-cell widget**: one button that steps through a cycle you build in Settings. The default is
  purge → stop → brew → stop → purge → stop.

Widgets brew with the last settings the app confirmed on the machine, so set things up in the app
once and then brew from the home screen. See [Widgets](widgets.md) for the details.

## 6. Calibrate (optional)

If a thermometer in the cup disagrees with the readout, open Settings → **Water temp offset** and
drag until they match. Every temperature shown shifts by the offset, and the setpoint sent to the
machine is corrected the other way.
