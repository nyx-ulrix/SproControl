# Decisions

Taken from the commit history, code comments and the notes in this repo. Dates are when the choice was
committed.

| # | Decision | Date |
|---|---|---|
| 1 | [One page for the app and the browser](#1-one-page-for-the-app-and-the-browser) | 14 Oct 2026 |
| 2 | [Read back every setting](#2-read-back-every-setting) | 14 Oct 2026 |
| 3 | [Widgets keep two states](#3-widgets-keep-two-states) | 14 Oct 2026 |
| 4 | [Hold the widget link for ten minutes](#4-hold-the-widget-link-for-ten-minutes) | 15 Oct 2026 |
| 5 | [Build without Gradle](#5-build-without-gradle) | 14 Oct 2026 |
| 6 | [Manual updates checked by signature](#6-manual-updates-checked-by-signature) | 14 Oct 2026 |
| 7 | [Never pair, never scan from a widget](#7-never-pair-never-scan-from-a-widget) | 14 Oct 2026 |

## 1. One page for the app and the browser

**Context.** The interface and protocol are needed on Android and on a laptop. Android's WebView has no Web
Bluetooth.

**Decision.** Put everything in `k2.html`. In a browser it uses Web Bluetooth; in the app it passes frames as
hex to a small Java bridge.

**Consequences.** The protocol code is identical in both and can be tested in a browser. The page is served
from a private `https://` origin, because a `file://` page could not load its own font. The bridge has to
check everything that crosses it.

## 2. Read back every setting

**Context.** Logs showed that writes sent in quick succession are sometimes dropped without any reply, and
that setpoints in °C were silently ignored.

**Decision.** After each set, read the value back and compare. Resend on a mismatch, up to four tries in the
app. Allow a brew only when all five values match.

**Consequences.** A brew never starts on settings the machine did not confirm. Buttons are briefly grey after
each change.

## 3. Widgets keep two states

**Context.** Earlier versions restored settings after a purge, and later brewed with whatever the machine held.
Either could leave a brew on purge settings.

**Decision.** Keep only the *brew state* (the last five values the app saw confirmed) and the *purge state*
(flow and seconds from Settings). Each command sends the state it needs.

**Consequences.** There is no restore step to be interrupted. Settings changed outside the app do not reach
the widgets until the app confirms a set.

## 4. Hold the widget link for ten minutes

**Context.** Each tap used to open a new link and took 4–5 seconds, because the machine starts reporting its
status only a few seconds after it is given the time. The hold was first one minute, then ten.

**Decision.** Keep the link for ten minutes after the last tap in a foreground service, or 30 seconds once the
cycle has finished.

**Consequences.** Follow-up taps are sent within about 10 ms. Android shows a notification while the link is
held. The machine accepts one phone at a time, so nothing else can connect during that time.

## 5. Build without Gradle

**Context.** The app has five Java files and no libraries.

**Decision.** Call `aapt2`, `javac`, `d8`, `zipalign` and `apksigner` from a script.

**Consequences.** The build needs only the SDK and a JDK. The Windows and Linux scripts have to be kept in
step, and quirks are handled by hand, such as adding assets with `jar` because `aapt2` writes backslash paths
on Windows.

## 6. Manual updates checked by signature

**Context.** The app is distributed outside an app store and is meant to stay offline.

**Decision.** Check GitHub Releases only when asked. Before installing, require the same package name and
signing certificate as the installed app, and the SHA-256 from the release notes when there is one.

**Consequences.** A tampered download is refused. Losing the signing key would end updates for existing
installs.

## 7. Never pair, never scan from a widget

**Context.** On the test phone, scanning needs the location permission, and asking on every connect was a
nuisance. The machine may use a random Bluetooth address.

**Decision.** Do not pair with the machine. Remember its address and address type after the first link and
connect directly. Only the app may scan.

**Consequences.** Widgets never need location. The app has to reach the machine once before a widget can.
