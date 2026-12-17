# Home-screen widgets

Both widgets work without opening the app. Each tap is one Bluetooth session that the widget runs
itself.

## The two states

The widgets keep exactly two sets of settings, and both come from the app:

| State | Set by | Used by |
|---|---|---|
| **Brew state**: temperature, flow, pre-soak, hold, extraction | The app, after the machine has read back all five values. Choosing a preset or dragging a meter updates it | Extract, Heat & Extract, Heat |
| **Purge state**: flow and seconds, no pre-soak, no hold | Settings → Purge | Purge |

Before a brew, the widget sends the brew state, waits until the machine reads back all five
values, and only then starts. A purge can never leave the next brew on the wrong settings.

## Row widget

- **Dimmed, with Search**: the widget hasn't reached the machine yet. Tap to connect.
- **Extract · Heat & Extract · Purge**: linked. The title shows the preset name.
- **Timer and Stop**: a run is going.
- **Red dot**: the battery is at or under the Settings threshold (30 % by default).
- **Warning triangle**: the machine reports a fault (dry burning, battery overheating, heater short).

## One-cell widget

A single button that steps through a cycle. Build the cycle in the app under Settings → **One-button
widget**, from Purge, Heat & Brew, Extract, Heat and Stop. Each Purge step can have its own seconds.

- The cycle moves on only when the machine acknowledges the command.
- Stop replaces any step while the machine is running.
- The cycle goes back to its first step whenever the link drops. The link also drops 30 s after the
  cycle's last step.
- The only text on the button is the brew state a brew step will send, as `pre-soak • hold • temp`.

## Timing

| Situation | Time from tap to the machine acting |
|---|---|
| Link already held (a tap in the last ten minutes) | ~10 ms to send, 70–230 ms to the acknowledgement |
| Cold link | About 1 s to send; the first status frame takes ~3 s |

After a tap, a small foreground service (*SproCtrl is linked*) holds the link for ten minutes, or
for 30 s once the cycle's last step has run. Ten quiet minutes drop the link and the service.
Nothing polls in the background.

## When the app is open

The machine accepts one phone at a time. If the app holds the link when you tap a widget, the app
drops the link and closes, and the tap runs on the widget's own link about 0.7 s later.
