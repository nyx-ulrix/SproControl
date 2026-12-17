// A simulated iKape K2 behind a fake navigator.bluetooth, so k2.html's real Web Bluetooth path runs
// without the machine. Loaded by k2.html?demo (or injected by tests/record-demo.js). Speaks the frames in PROTOCOL.md; heating runs ~4x faster than real.
(() => {
  const m = { presetF: 203, flow: 2, soak: 7, hold: 7, ext: 250, batt: 82, temp: 41, state: 0, err: 0, mode: -1, t0: 0 };
  let notify = null;
  const frame = (cmd, data = []) => { const d = [0x7e, 0, data.length + 5, 0, cmd, ...data]; d[3] = d.reduce((a, b) => a + b, 0) & 255; return new Uint8Array(d); };
  const push = (cmd, data) => setTimeout(() => notify && notify(frame(cmd, data)), 25);
  const status = () => push(0x00, [1, m.batt, 0x02, Math.round(m.temp), m.state, m.err]);
  const presetC = () => Math.round((m.presetF - 32) / 1.8);
  function onWrite(b) {
    const cmd = b[4], d = Array.from(b.slice(5));
    switch (cmd) {
      case 0x04: push(0x04, []); break;
      case 0x15: push(0x15, [100, 204, m.presetF]); break;
      case 0x16: { const c = Math.round((d[0] - 32) / 1.8); m.presetF = Math.floor(c * 1.8 + 32); push(0x16, []); break; }
      case 0x17: push(0x17, [m.flow, m.soak, 0, 10, m.hold, 0, 10, m.ext, 30, 250]); break;
      case 0x18: [m.flow, m.soak, m.hold] = d; if (d.length > 3) m.ext = d[3]; push(0x18, []); break;
      case 0x02: if (d[1]) { m.mode = d[0]; m.t0 = Date.now(); m.state = [5, 1, 3][d[0]]; } else { m.mode = -1; m.state = 0; } push(0x02, d); break;
      case 0x00: status(); break;
      default: push(cmd, [0]);
    }
  }
  setInterval(() => {
    const target = presetC();
    if (m.mode === 0 || m.mode === 1) m.temp = Math.min(target, m.temp + 4);
    else m.temp = Math.max(24, m.temp - 0.3);
    const run = (Date.now() - m.t0) / 1000;
    if (m.mode === 1 && run > 40) { m.mode = -1; m.state = 2; setTimeout(() => { if (m.mode < 0) m.state = 0; }, 3000); }
    if (m.mode === 2 && run > 25) { m.mode = -1; m.state = 4; setTimeout(() => { if (m.mode < 0) m.state = 0; }, 3000); }
    if (notify) status();
  }, 1000);
  const ch = (props) => ({ properties: props, listeners: [],
    addEventListener(t, f) { this.listeners.push(f); },
    async startNotifications() { notify = v => this.listeners.forEach(f => f({ target: { value: new DataView(v.buffer) } })); },
    async writeValueWithoutResponse(v) { onWrite(new Uint8Array(v.buffer || v)); },
    async writeValueWithResponse(v) { onWrite(new Uint8Array(v.buffer || v)); } });
  const rx = ch({ notify: true }), tx = ch({ writeWithoutResponse: true });
  const dev = { name: 'K2 demo (simulated)', listeners: [], addEventListener() {},
    gatt: { connected: false, async connect() { this.connected = true; return { async getPrimaryService() {
      return { async getCharacteristic(u) { return (u === 0xfff1 || /fff1/i.test(String(u))) ? rx : tx; } }; } }; }, disconnect() { this.connected = false; notify = null; } } };
  if (!navigator.bluetooth || !navigator.bluetooth.__mock) Object.defineProperty(navigator, 'bluetooth', { configurable: true, value: { __mock: true, async requestDevice() { await new Promise(r => setTimeout(r, 700)); return dev; } } });
})();
