# SproControl documentation

| | |
|---|---|
| **Start here** | [Getting started: your first brew](guides/getting-started.md) |
| **Guides** | [Browser version and demo mode](guides/browser.md) · [Home-screen widgets](guides/widgets.md) · [Build, test and release](guides/build-and-release.md) · [Exploring the protocol from a laptop](guides/exploring-the-protocol.md) |
| **Design** | [Features in detail](features.md) · [Architecture](architecture.md) · [How the protocol was recovered](reverse-engineering.md) · [Decisions](decisions.md) |
| **Reference** | [BLE protocol](reference/ble-protocol.md) · [Page ↔ Android bridge and stored state](reference/js-bridge.md) · [`pcm_protocol.py`](reference/python.md) · [Recovered spec with provenance (PROTOCOL.md)](../PROTOCOL.md) |
| **Help** | [Troubleshooting and FAQ](troubleshooting.md) |
| **Media** | [`media/`](media/): browser demo (`web-demo.mp4`, `web-demo.gif`), Android brew demo (`android-brew-demo.mp4`), browser screenshots. Android screenshots are in [`img/`](img/) |

## Browser version, against the simulated machine

| Connected | Temperature saved | Presets | Heating | Brewing | Settings |
|---|---|---|---|---|---|
| ![Connected](media/web-connected.jpg) | ![Temperature saved](media/web-temp-saved.jpg) | ![Presets](media/web-presets.jpg) | ![Heating](media/web-heating.jpg) | ![Brewing](media/web-brewing.jpg) | ![Settings](media/web-settings.jpg) |

All of these were recorded with `tests/record-demo.js` against `demo/mock-k2.js`, because no real
machine was available. The Android screenshots in `img/` came from the real app, on a phone and on
an emulator.
