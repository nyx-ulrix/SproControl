# Features in detail

What the app, the widgets and the browser version do, and the rules behind each behaviour. For a short
list see the [README](../README.md#features); for step-by-step use see
[Getting started](guides/getting-started.md) and [Widgets](guides/widgets.md).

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
  release notes (when the notes carry one) and against the installed app's signing certificate before Android's installer is
  asked to install it. Nothing is checked automatically.
- **Browser version.** `k2.html` is the same UI; opened in Chrome it talks to the machine through
  Web Bluetooth (phone or laptop), no install needed.
