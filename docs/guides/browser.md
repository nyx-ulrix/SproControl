# Using the browser version

`k2.html` is the same UI as the app. In Chrome or Edge it talks to the machine through
[Web Bluetooth](https://developer.mozilla.org/docs/Web/API/Web_Bluetooth_API), with nothing to
install.

| Works | Doesn't |
|---|---|
| Chrome / Edge on Windows, macOS, Linux, ChromeOS, Android | Firefox, Safari, anything on iOS (no Web Bluetooth) |
| Pages served over `https://` or `http://localhost` | `file://`, plain `http://` on another host (not a secure context) |

The browser version has no widgets, no Android-only settings (one-cell cycle, updates), and doesn't
keep the link when the tab is closed.

## Try it without a machine

Open **`k2.html?demo`**. The page loads [`demo/mock-k2.js`](../../demo/mock-k2.js), a simulated K2
behind a fake `navigator.bluetooth`, and connects to it. Everything after that is the real code
path: the handshake, status frames, read-back of every set, and the timers. The simulated water
heats about four times faster than the real machine, and a Heat & Extract ends after about 40 s.

The `index.html` at the repository root redirects here, so a static deploy of the repo opens on the demo.

## Run it against a real K2

```powershell
python -m http.server 8765
```

1. Open `http://localhost:8765/k2.html` in Chrome.
2. Tap the name bar. Chrome shows its device picker, filtered to the K2's service and name prefixes.
3. Choose the machine. The page connects, waits 300 ms and runs the handshake.

On a phone, serve the page from the laptop and forward the port:

```powershell
adb reverse tcp:8765 tcp:8765
```

Then open `http://localhost:8765/k2.html` in Chrome on the phone.

## Hosting it

The page is one file, plus `fonts/` and `demo/`. Any static host works if it serves over HTTPS.
`deploy/deployer.json` describes it for the deployer (`type: static`, health `/k2.html`).
