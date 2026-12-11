// SPDX-License-Identifier: MIT
/**
 * ROM-free Electron display, keyboard, tone and interrupt registers for
 * the bounded NMOS 6502 guest. See docs/ELECTRON.md for the timing model.
 */
const RAM_END = 0x8000;
const FIELD = 40000; // nominal 2 MHz ticks per 50 Hz field
const RTC = 8, DISPLAY = 4;

// Video uses groups of eight consecutive bytes running DOWN the screen.
// Modes 3 and 6 leave two scan lines blank after each group of eight.
const layouts = [
  [0x3000, 80, 8], [0x3000, 80, 4], [0x3000, 80, 2], [0x4000, 80, 8],
  [0x5800, 40, 8], [0x5800, 40, 4], [0x6000, 40, 8]
].map(([base, bytes, span], mode) => {
  const pitch = mode === 3 || mode === 6 ? 10 : 8;
  return {mode, base, span, pitch, stride: bytes * 8, width: bytes * span,
    height: pitch === 10 ? 250 : 256, colours: 1 << (8 / span)};
});

function layout(mode) {
  if (!Number.isInteger(mode) || !layouts[mode]) throw new RangeError('Expected Electron mode 0 to 6');
  return layouts[mode];
}

// Map the visible pixel area only. Non-displayed padding in the text modes
// has no inverse mapping. Scrolling wraps at $8000 to the mode's RAM base.
function wrap(address, base) {
  return address < RAM_END ? address : base + address - RAM_END;
}
export function electronAddress(frame, x, y) {
  const {base, span, pitch, stride, width, height} = layout(frame.mode);
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || y < 0 ||
      x >= width || y >= height || y % pitch >= 8) return null;
  return wrap(frame.start + Math.floor(y / pitch) * stride + Math.floor(x / span) * 8 + y % pitch, base);
}
export function electronSpan(frame, address) {
  const {base, span, pitch, stride, height} = layout(frame.mode);
  if (!Number.isInteger(address) || address < base || address >= RAM_END) return null;
  const d = address - frame.start + (address < frame.start ? RAM_END - base : 0);
  const x = Math.floor((d % stride) / 8) * span, y = Math.floor(d / stride) * pitch + (d & 7);
  return y >= height ? null : {x, y, width: span};
}

// Interleaved planes, most significant bit of each colour first. Cache the
// packed logical colours, independently of the live ULA palette.
function unpack(byte, span, offset) {
  let n = 0;
  for (let bit = 7 - offset; bit >= 0; bit -= span) n = (n << 1) | ((byte >> bit) & 1);
  return n;
}
function pack(n, span, offset) {
  let bits = 0;
  for (let bit = span - 1 - offset; bit < 8; bit += span, n >>>= 1) bits |= (n & 1) << bit;
  return bits;
}
const pixelsBySpan = {};
for (const span of [2, 4, 8]) {
  pixelsBySpan[span] = Uint8Array.from({length: 256 * span}, (_, i) => unpack(Math.floor(i / span), span, i % span));
}

// Each ULA register pair selects four of the mode 2 palette entries.
// The two- and four-colour layouts only use the first pair.
const slots = {
  2: [0, 2],
  4: [0, 1, 2, 3],
  16: [0, 12, 1, 13, 4, 8, 5, 9, 2, 14, 3, 15, 6, 10, 7, 11]
};

// Address lines A0...A13, each row ordered by data lines D0...D3.
// A zero means there is no switch at that position.
const matrix = [
  [-122, -106, 0, -99], [-26, -42, -74, -90], [-24, -58, -73, 0],
  [-40, -56, -88, -105], [-39, -55, -87, -104], [-22, -38, -71, -103],
  [-37, -54, -70, -102], [-53, -69, -85, -86], [-20, -36, -84, -101],
  [-19, -52, -68, -100], [-18, -35, -51, -83], [-50, -34, -82, -67],
  [-49, -17, -66, -98], [-113, -65, -2, -1]
];
const keyCodes = new Set(matrix.flat().filter(Boolean));

export function createElectron({memory = new Uint8Array(65536), mode = 0, keys = []} = {}) {
  if (!(memory instanceof Uint8Array) || memory.length !== 65536 ||
      (typeof SharedArrayBuffer !== 'undefined' && memory.buffer instanceof SharedArrayBuffer))
    throw new TypeError('Expected a private 65536-byte Electron address space');
  let video = layout(mode), start = video.base, control = mode << 3, page = 10;
  let cycles = 0, pending = 0, enable = 0, divisor = 0, tonePhase = 0, edges = 0;
  const events = [];
  const registers = new Uint8Array(8);
  let held;
  const columns = new Uint8Array(14);
  function setKeys(values) {
    if (!Array.isArray(values) || values.length > 256 || !Array.from(values).every(k => keyCodes.has(k)))
      throw new RangeError('Expected an array of negative Electron INKEY codes');
    held = new Set(values);
    for (let i = 0; i < 14; i++) {
      columns[i] = 0;
      for (let j = 0; j < 4; j++) if (held.has(matrix[i][j])) columns[i] |= 1 << j;
    }
  }
  function keyboard(address) {
    let value = 0;
    for (let i = 0; i < 14; i++) if (!(address & (1 << i))) value |= columns[i];
    return value;
  }

  // Negative-logic B, G and R bits. The two green bits for slots 0 and 1
  // are in the odd register, and the other two are in the even one.
  function paletteChannels(logical, update) {
    const slot = slots[video.colours][logical & (video.colours - 1)];
    const pair = (slot >>> 2) * 2, n = slot & 3;
    return update(pair + 1, n, 1) | update(pair + (n < 2 ? 1 : 0), n < 2 ? n + 4 : n, 2) |
      update(pair, n + 4, 4);
  }
  function palette() {
    return Uint8Array.from({length: video.colours}, (_, logical) =>
      paletteChannels(logical, (i, bit, rgb) => registers[i] & (1 << bit) ? 0 : rgb));
  }
  function setColour(logical, physical) {
    paletteChannels(logical, (i, bit, rgb) => {
      if (physical & rgb) registers[i] &= ~(1 << bit);
      else registers[i] |= 1 << bit;
      return 0;
    });
  }
  function resetPalette() {
    registers.fill(255);
    const defaults = video.colours === 2 ? [0, 7] : video.colours === 4 ? [0, 1, 3, 7] : null;
    for (let c = 0; c < video.colours; c++) setColour(c, defaults ? defaults[c] : c);
  }
  function clear(logical = 0) {
    let byte = 0;
    for (let i = 0; i < video.span; i++) byte |= pack(logical, video.span, i);
    memory.fill(byte, video.base, RAM_END);
  }
  function setMode(n) {
    video = layout(n);
    control = (control & ~0x38) | (n << 3);
    start = video.base;
    resetPalette();
    clear();
  }
  function plot(x, y, logical) {
    const address = electronAddress(machine, x, y);
    if (address === null) return false;
    const {span} = video, i = x % span;
    memory[address] = (memory[address] & ~pack(255, span, i)) | pack(logical, span, i);
    return true;
  }
  function point(x, y) {
    const address = electronAddress(machine, x, y);
    return address === null ? -1 : unpack(memory[address], video.span, x % video.span);
  }
  function render(colours) {
    const {width, height, base, pitch, span, stride} = video;
    const pixels = new Uint8Array(width * height), lut = pixelsBySpan[span];
    for (let y = 0; y < height; y++) {
      const line = y % pitch;
      if (line >= 8) continue;
      const first = machine.start + Math.floor(y / pitch) * stride + line;
      let i = y * width;
      for (let col = 0; col < stride; col += 8) {
        const idx = memory[wrap(first + col, base)] * span;
        for (let j = 0; j < span; j++) pixels[i++] = colours[lut[idx + j]];
      }
    }
    return pixels;
  }

  function advance(n) {
    if (!Number.isSafeInteger(n) || n < 0 || !Number.isSafeInteger(cycles + n))
      throw new RangeError('Expected a non-negative cycle count within the safe integer range');
    // Advance in constant space and time even for long OS waits. Events
    // latch until explicitly cleared, regardless of IRQ mask.
    const phase = cycles % FIELD;
    const hit = at => (at > phase ? at : at + FIELD) <= phase + n;
    if (hit(100 * 128)) pending |= RTC;
    if (hit(video.height * 128)) pending |= DISPLAY;
    if (audible()) {
      // Each expiry toggles the speaker. Two edges make one full wave.
      const half = 32 * (divisor + 1);
      tonePhase += n;
      edges += Math.floor(tonePhase / half);
      tonePhase %= half;
    }
    cycles += n;
  }
  const irq = () => Boolean(pending & enable);
  const status = () => pending | Number(irq());
  const audible = () => (control & 6) === 2 && divisor >= 2;
  const sound = () => ({enabled: audible(), hz: divisor < 2 ? 0 : 31250 / (divisor + 1), divisor});
  function recordSound() {
    if (events.length === 256) events.shift();
    events.push({cycles, ...sound()});
  }
  function read(address) {
    if (address < RAM_END) return memory[address];
    if (address < 0xc000 && (page === 8 || page === 9)) return keyboard(address);
    if ((address & 0xff0f) === 0xfe00) return status();
    // No OS ROM. Connect the hardware vector directly to the IRQ1V pointer.
    if (address === 0xfffe || address === 0xffff) return memory[0x204 + (address & 1)];
    return 255;
  }
  function write(address, value) {
    value &= 255;
    if (address < RAM_END) { memory[address] = value; return; }
    if ((address & 0xff00) !== 0xfe00) return;
    const r = address & 15;
    if (r === 0) enable = value & (DISPLAY | RTC);
    else if (r === 2) start = (start & 0x7e00) | ((value & 0xe0) << 1);
    else if (r === 3) start = (start & 0x1c0) | ((value & 63) << 9);
    else if (r === 5) {
      pending &= ~((value & 0x30) >> 2);
      if ((value & 8) || (page & 12) !== 8) page = value & 15;
    } else if (r === 6) {
      tonePhase = 0;
      if (divisor !== value) { divisor = value; recordSound(); }
    } else if (r === 7) {
      video = layout((value >> 3) & 7);
      const wasEnabled = audible();
      control = value;
      if (audible() !== wasEnabled) { tonePhase = 0; recordSound(); }
    } else if (r >= 8) registers[r - 8] = value;
    else return;
    // Keep the last write for memory inspectors. CPU reads always use read().
    memory[address] = value;
  }
  function snapshot() {
    const {mode, base, width, height, colours} = video, map = palette();
    return {mode, base, start: machine.start, width, height, colours, palette: map, pixels: render(map),
      cycles, frame: Math.floor(cycles / FIELD), irq: irq(), status: status(), enable, control, page,
      keys: [...held], sound: {...sound(), edges, level: edges & 1, events: events.map(e => ({...e}))}};
  }
  const machine = {
    memory, read, write, advance, setMode, clear, setColour, resetPalette, plot, point, snapshot,
    setKeys, keyDown: code => held.has(code),
    get mode() { return video.mode; },
    get base() { return video.base; },
    get start() { return Math.max(start, video.base); },
    get width() { return video.width; },
    get height() { return video.height; },
    get colours() { return video.colours; },
    get cycles() { return cycles; },
    get irq() { return irq(); }
  };
  setKeys(keys);
  resetPalette();
  return machine;
}
