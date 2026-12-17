# `pcm_protocol.py` reference

A single-file encoder and decoder for the K2 protocol, plus a `send()` that drives a real machine
over [bleak](https://github.com/hbldh/bleak). The frame functions use only the standard library.

```powershell
python pcm_protocol.py          # self-check: frames from PROTOCOL.md and replies captured from a live K2
pip install bleak               # only for send()
```

## Constants

| Name | Value |
|---|---|
| `SERVICE_UUID`, `WRITE_UUID`, `NOTIFY_UUID` | `FFF0`, `FFF2`, `FFF1` in full 128-bit form |
| `GET_DEVICE_STATE` `SET_WORK_STATE` `SET_TIME` `GET_CUPS` `GET_DEVICE_INFO` | `0x00` `0x02` `0x04` `0x06` `0x08` |
| `GET_TEMP_SETTING` `SET_TEMP_SETTING` `GET_WORK_PARAM` `SET_WORK_PARAM` `RESET` `GET_APPOINTMENT` | `0x15` `0x16` `0x17` `0x18` `0x20` `0x24` |
| `HOT_WATER`, `HOT_EXTRACTION`, `EXTRACTION` | Work modes `0`, `1`, `2` |
| `STATES`, `ERRORS` | Index → name tables for status bytes `d[4]` and `d[5]` |

## Functions

| Function | Returns | Notes |
|---|---|---|
| `frame(cmd, data=b"")` | `bytes` | `7F LEN_HI LEN_LO CHK CMD DATA…` |
| `query(cmd)` | `bytes` | A frame with no data |
| `work_state(mode, start)` | `bytes` | `0x02 [mode, start]` |
| `preset_temperature(temp_c)` | `bytes` | `0x16` with the °C value converted to °F |
| `work_params(flow_speed, soak_s, standstill_s, extraction_s=None)` | `bytes` | `0x18`, 3 or 4 data bytes |
| `set_time(now)` | `bytes` | `0x04` from a `datetime` |
| `handshake(now)` | `list[bytes]` | The seven frames the vendor app sends after connecting |
| `c2f(c)`, `f2c(f)` | `int` | Rounded conversions |
| `decode(reply)` | `dict` | One `0x7E` frame → `{cmd, fragment, data, …}`; adds named fields for `0x00`, `0x15`, `0x17`. Raises `ValueError` on a bad header, length or checksum |
| `async send(address, *packets)` | – | Connect, enable notify, wait 300 ms, send the handshake then `packets` 40 ms apart, print every reply decoded |

`decode()` takes **one complete frame**. Notifications can carry two frames or half of one (see
[ble-protocol.md §2.2](ble-protocol.md#22-machine--phone)), so buffer and split them before calling
it when you read a live stream.

## Examples

```python
from pcm_protocol import *

preset_temperature(92).hex(" ")          # '7f 00 06 61 16 c6'   (sent as 198 °F)
work_params(2, 7, 7, 250).hex(" ")       # '7f 00 09 ...'
decode(bytes.fromhex("7E 00 0B 02 00 01 45 02 31 00 00"))
# {'cmd': 0, 'fragment': 0, 'data': b'...', 'battery': 69, 'charging': False, 'charged': False,
#  'temp_c': 49, 'state': 'standby', 'error': 'normal'}
```

Brewing from a laptop (close the phone app first: the K2 accepts one central):

```python
import asyncio
from pcm_protocol import *

asyncio.run(send("80:F4:16:6D:B5:26",
    preset_temperature(93),
    work_params(flow_speed=2, soak_s=5, standstill_s=5, extraction_s=40),
    query(GET_TEMP_SETTING), query(GET_WORK_PARAM),      # read back
    work_state(HOT_EXTRACTION, start=True)))
```

`send()` does not wait for the read-back before starting: for anything beyond a probe, compare the
replies first as described in [ble-protocol.md §7.2](ble-protocol.md#72-writes-are-dropped-without-notice).
