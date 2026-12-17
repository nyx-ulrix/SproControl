# Troubleshooting and FAQ

## Connecting

**"Not found", or it keeps searching.**
- The K2 accepts one phone. Close HappyGo, or force-stop it, and close SproControl on any other phone.
- Turn the machine off and on, so it advertises again.
- Some ROMs (ColorOS among them) drop scan results for apps that don't hold location. The first
  connect asks for location for that reason. If you denied it, allow it in the app's permissions,
  or pair the machine once in Android's Bluetooth settings, so the app can connect without scanning.

**It asks for location.** Only when a scan can't be avoided: no bonded K2, and no remembered
address. After the first link the address is remembered and the prompt doesn't come back.

**It connects, but the meters stay grey.** The handshake replies haven't come in yet. The page asks
again up to four times. If it stays grey, tap the name to reconnect.

## Settings

**"Not accepted · set it again".** The machine didn't read back what was sent, even after the
resends. Writes are sometimes dropped while the pump runs or right after connecting. Wait for the
machine to be idle and drag the value again.

**I set 92 °C and it shows 92, but the machine says 197 °F.** That's expected. The K2 stores
whole °C and reports them in °F, rounded down. See
[the protocol reference](reference/ble-protocol.md#71-the-setpoint-is-f-stored-as-whole-c).

**The brew buttons are grey.** A brew only starts on settings the machine has confirmed. The
buttons stay grey while a set is being read back, after a rejected set, or while the machine
reports an error. The title bar says which.

## Widgets

**The widget only shows Search / Connect.** It hasn't reached the machine since the link last
dropped. Tap it. Widgets never scan, so the app must have linked to the machine once before, to
remember its address.

**"No response".** The machine didn't acknowledge within 500 ms. Nothing more was sent, and the
button stays where it was. Tap again.

**A widget tap closed the app.** That's by design. The machine takes one link at a time, and the
widget tap wins.

**A notification says "SproCtrl is linked".** That's the foreground service holding the widget's
link, so the next tap is instant. It goes away after ten quiet minutes.

## Browser version

**"No Web Bluetooth here".** Use Chrome or Edge. Firefox, Safari and every iOS browser lack Web
Bluetooth.

**"Bluetooth blocked here".** The page isn't in a secure context. Serve it over `https://` or
`http://localhost`, not `file://` or a LAN IP.

**I just want to see it.** Open `k2.html?demo`.

## Building

**`aapt2 link failed` / missing `android.jar`.** Install build-tools 35.0.0 and platform 35 with
the SDK Manager, or set `ANDROID_HOME`.

**`javac` not found.** `build.ps1` points `JAVA_HOME` at Android Studio's JBR. Change that line
if your JDK is elsewhere.

**`INSTALL_FAILED_UPDATE_INCOMPATIBLE`.** The installed app is signed with another key (debug
against release). Uninstall it first.

**The font doesn't load in the APK.** Assets must be added with `jar`, not `aapt2 -A`, on Windows.
The build script already does this. Keep it that way if you change the script.

## FAQ

**Is it safe?** It drives a heater and a pump, and the machine has no authentication on its
Bluetooth link. The app never brews on unconfirmed settings, and it shows machine faults. Keep the
machine's own safety rules in mind.

**Does it need the internet?** No. The only network request is the update check, and it runs only
when you tap it in Settings.

**Will it work with other HappyGo / PCM machines?** The vendor app shares this protocol across
its PCM machines, and the page reads each machine's reported ranges. Only the K2 has been tested.

**Is this affiliated with iKape?** No.
