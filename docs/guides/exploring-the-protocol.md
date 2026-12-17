# Exploring the protocol from a laptop

This tutorial is for anyone who wants to probe a part of the K2 that isn't decoded yet (see
[ble-protocol.md §10](../reference/ble-protocol.md#10-unknowns)), or check a claim in the reference.
It is the same guess-and-check loop that settled the °F setpoint and the purge range.

You need a laptop with Bluetooth LE, Python 3.11+, `pip install bleak` and a K2. Close the phone
app first, because the machine accepts only one central.

## 1. Find the machine

```python
import asyncio
from bleak import BleakScanner

for d in asyncio.run(BleakScanner.discover(5)):
    if d.name and d.name.upper().startswith(("HI-T", "PCM")):
        print(d.address, d.name)
```

## 2. Listen

`send()` connects, runs the vendor app's handshake and prints every reply, decoded where the
decoder knows the opcode:

```python
import asyncio
from pcm_protocol import *

asyncio.run(send("80:F4:16:6D:B5:26"))
# tx 7f 00 0c .. 04 ...
# rx 7e 00 08 96 15 64 cc cb {'cmd': 21, ..., 'preset_c': 95}
```

Keep the session open longer to watch the once-a-second status frames. Copy `send()` and add an
`await asyncio.sleep(30)` at the end.

## 3. Change one thing at a time

The rule that made the reverse engineering work: change one value, then read it back.

```python
asyncio.run(send(ADDR, preset_temperature(90), query(GET_TEMP_SETTING)))   # expect preset 194 °F
asyncio.run(send(ADDR, work_params(2, 7, 7, 255), query(GET_WORK_PARAM)))  # does 255 s stick?
```

When a reply doesn't match, check the quirks in [§7](../reference/ble-protocol.md#7-quirks-every-client-must-handle):
°F against °C, writes sent too soon after notify-on, or writes sent while the pump runs.

## 4. Unknown replies

`decode()` returns the raw `data` for opcodes it doesn't know. Long replies come in fragments:
`fragment` is `1` for the first, `2` for a middle one, `3` for the last. Join the data of a fragment
run before guessing at fields.

## 5. Write it down

When something is settled, add a test vector to the `__main__` block in `pcm_protocol.py` and a
row in [ble-protocol.md](../reference/ble-protocol.md). If the page should use it, add a check to
`tests/page_test.js` and teach `demo/mock-k2.js` to answer it.
