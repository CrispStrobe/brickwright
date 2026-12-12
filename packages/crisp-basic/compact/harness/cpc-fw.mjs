// cpc-fw.mjs -- run the firmware-hosted CrispBASIC Compact build (build.sh
// cpc-fw) on the floooh/chips CPC 6128 core (bw-chips Wasm) with a CPC
// firmware in the lower ROM: Open CPC firmware (CrispStrobe/open-cpc-firmware,
// BSD-3), never an Amstrad ROM. ROM 1 goes in upper slot 0, ROM 2 in slot 1,
// ROM 3 in slot 2.
//
// Input is typed on the emulated keyboard, so it goes through the firmware's
// keyboard scan and KM WAIT CHAR like a user's. Output is collected exactly
// with a breakpoint on hal_putc (every character the interpreter sends to
// TXT OUTPUT); the screen can also be read back, as text with the firmware
// font or as raw pixels (mode 0, 1 or 2) from RAM bank 3.
//
//   BW_CHIPS     directory with bw-chips.mjs (CrispStrobe/chips, bw-web, dist/web)
//   CPC_FIRMWARE the firmware ROM (open-cpc-firmware build/cpc-firmware.rom)
//   CPC_FONT     its font (open-cpc-firmware font/charset.bin), for screen text
//   CPC_EXT      its extension ROM for slot 7 (default: cpc-ext.rom beside CPC_FIRMWARE)
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

for (const v of ['BW_CHIPS', 'CPC_FIRMWARE']) {
  if (!process.env[v]) {
    console.error(`compact/harness/cpc-fw.mjs: set ${v} (BW_CHIPS = dir with bw-chips.mjs, CPC_FIRMWARE = firmware ROM)`);
    process.exit(2);
  }
}
const { default: createBwChips } = await import(pathToFileURL(path.resolve(process.env.BW_CHIPS, 'bw-chips.mjs')).href);
const M = await createBwChips();
const FIRMWARE = new Uint8Array(fs.readFileSync(process.env.CPC_FIRMWARE));
// Open CPC firmware's extension ROM for slot 7 (CPC_EXT, else cpc-ext.rom
// beside the firmware), which the build starts with KL ROM WALK
const EXT_PATH = process.env.CPC_EXT || path.join(path.dirname(process.env.CPC_FIRMWARE), 'cpc-ext.rom');
const EXT = fs.existsSync(EXT_PATH) ? new Uint8Array(fs.readFileSync(EXT_PATH)) : null;
const FONT = process.env.CPC_FONT ? new Uint8Array(fs.readFileSync(process.env.CPC_FONT)) : null;

const FRAME_US = 20000, STEP_US = 250;

export function isFwBuild(dir) {
  return fs.existsSync(path.join(dir, 'banks.json')) && fs.existsSync(path.join(dir, 'slot0.rom')) &&
    !fs.existsSync(path.join(dir, 'lower.rom'));
}

export function loadFwImage(dir) {
  const map = fs.readFileSync(path.join(dir, 'cbasic.map'), 'utf8');
  const sym = (n) => { const m = map.match(new RegExp('([0-9A-F]{8})\\s+' + n + '\\s')); if (!m) throw new Error(`${n} not in map`); return parseInt(m[1], 16); };
  const rom = (n) => new Uint8Array(fs.readFileSync(path.join(dir, n)));
  return { slot0: rom('slot0.rom'), slot1: rom('slot1.rom'), slot2: rom('slot2.rom'),
    putc: sym('_hal_putc'), waiting: sym('_hal_waiting'), mark: sym('_hal_mark') };
}

function toHeap(b) { const p = M._malloc(b.length || 1); M.HEAPU8.set(b, p); return p; }

// A booted machine. All time is emulated; nothing depends on the host's speed.
export function boot(img) {
  const pf = toHeap(FIRMWARE), pz = toHeap(new Uint8Array(16384));
  const h = M._bw_create(1, pf, FIRMWARE.length, pz, 16384, 0, 0, 44100);
  M._free(pf); M._free(pz);
  if (!h) throw new Error('bw_create failed: ' + M.UTF8ToString(M._bw_last_error()));
  const roms = [img.slot0, img.slot1, img.slot2].map(toHeap);
  const ok = roms.every((p, slot) => M._bw_cpc_set_upper_rom(h, slot, p, 16384));
  if (EXT) { const pe = toHeap(EXT); M._bw_cpc_set_upper_rom(h, 7, pe, 16384); M._free(pe); }
  roms.forEach(p => M._free(p));
  if (!ok) throw new Error('bw_cpc_set_upper_rom failed');
  M._bw_set_breakpoint(h, img.putc);
  const out = [];
  let frames = 0;

  // one 20 ms frame, run in 250 us steps; every stop at hal_putc records the
  // character in A. (cpc_exec reports a full step even when it stops early,
  // so a stop shortens the frame by less than one step.)
  let cas = null;   // mountFiles(): the cassette entries served from here
  function frame() {
    for (let i = 0; i < FRAME_US / STEP_US; i++) {
      M._bw_exec(h, STEP_US);
      if (M._bw_stopped(h)) out.push((M._bw_cpu_reg(h, 2) >> 8) & 255);
      if (cas && M._bw_mem_read(h, FH + 1) === 0xFE) casServe();
    }
    frames++;
  }

  // Files: the firmware's CAS IN/OUT entries keep them on the host through
  // its doorbell (Open CPC firmware src/cassette.s): a request block at
  // &B580 that this harness serves between steps, as Brickwright does.
  // `files` maps names to strings (ASCII files) or { type, addr, data }
  // (binary, kept with an AMSDOS header record); written files appear in it.
  const FH = 0xB580;
  function mountFiles(files = {}) { cas = { files, raw: new Map(), calls: [] }; return files; }
  const find = (n) => Object.keys(cas.files).find(k => k.toUpperCase().replace(/^!/, '') === n);
  function hostBytes(v, name) {
    if (typeof v === 'string') return Buffer.from(v, 'latin1');
    const d = Uint8Array.from(v.data), h = new Uint8Array(128);
    const [base, ext = ''] = name.split('.');
    Buffer.from(base.padEnd(8).slice(0, 8) + ext.padEnd(3).slice(0, 3), 'latin1').copy(h, 1);
    h[18] = v.type; h[19] = d.length & 255; h[20] = d.length >> 8; h[21] = v.addr & 255; h[22] = v.addr >> 8;
    h[23] = 0xFF; h[24] = d.length & 255; h[25] = d.length >> 8; h[26] = (v.entry || 0) & 255; h[27] = (v.entry || 0) >> 8;
    h[64] = d.length & 255; h[65] = d.length >> 8;
    const sum = h.slice(0, 67).reduce((a, b) => a + b, 0); h[67] = sum & 255; h[68] = sum >> 8;
    return Buffer.concat([Buffer.from(h), Buffer.from(d)]);
  }
  function fromHost(b) {
    if (b.length >= 128 && (b.slice(0, 67).reduce((a, x) => a + x, 0) & 0xFFFF) === (b[67] | b[68] << 8)) {
      const n = b[64] | b[65] << 8;
      return { type: b[18], addr: b[21] | b[22] << 8, entry: b[26] | b[27] << 8, data: Uint8Array.from(b.slice(128, 128 + n)) };
    }
    return Buffer.from(b).toString('latin1');
  }
  function casServe() {
    const rd = (a) => M._bw_mem_read(h, a), wr = (a, v) => M._bw_mem_write(h, a, v), w = (a) => rd(a) | rd(a + 1) << 8;
    const op = rd(FH), ptr = w(FH + 2), addr = w(FH + 4), len = w(FH + 6), off = w(FH + 10);
    let name = '';
    for (let i = 0; i < 64 && rd(ptr + i) !== 13; i++) name += String.fromCharCode(rd(ptr + i));
    name = name.trim().toUpperCase();
    cas.calls.push(op);
    const k = find(name), cur = k == null ? null : cas.raw.get(k) || hostBytes(cas.files[k], name);
    let status = 3, result = 0;
    if (op === 3) {
      const t = Object.keys(cas.files).sort().join('  ').slice(0, len - 1);
      [...t].forEach((c, i) => wr(addr + i, c.charCodeAt(0))); wr(addr + t.length, 13); status = 0;
    } else if (op === 4) {
      if (!cur) status = 1;
      else {
        const part = cur.subarray(Math.min(off, cur.length), Math.min(off + len, cur.length));
        part.forEach((b, i) => wr(addr + i, b)); result = part.length;
        wr(FH + 12, cur.length & 255); wr(FH + 13, (cur.length >> 8) & 255); status = 0;
      }
    } else if (op === 5) {
      const old = rd(FH + 14) & 1 || !cur ? Buffer.alloc(0) : cur;
      const out = Buffer.alloc(Math.max(old.length, off + len)); old.copy(out);
      for (let i = 0; i < len; i++) out[off + i] = rd(addr + i);
      cas.raw.set(k ?? name, out); cas.files[k ?? name] = fromHost(out); result = len; status = 0;
    }
    wr(FH + 8, result & 255); wr(FH + 9, result >> 8); wr(FH + 1, status);
  }
  const run = (n) => { for (let i = 0; i < n; i++) frame(); };
  const waiting = () => M._bw_mem_read(h, img.waiting) === 1;
  // run until the interpreter waits for a key (or maxFrames pass)
  function untilWaiting(maxFrames = 50 * 600) {
    for (let i = 0; i < maxFrames; i++) { if (waiting()) return true; frame(); }
    return waiting();
  }
  // chips key codes: ASCII; capitals and shifted symbols press Shift too.
  // One frame down is enough; the release needs two (chips holds a key at
  // least one 60 Hz frame), else a doubled letter is read once.
  function press(code, down = 1, up = 2) {
    M._bw_key_down(h, code); run(down);
    M._bw_key_up(h, code); run(up);
  }
  const KEY = { '\n': 13, '\x7f': 1 };
  function type(text) { for (const ch of text) press(KEY[ch] ?? ch.charCodeAt(0)); }

  const ram = () => M.HEAPU8.subarray(M._bw_ram_ptr(h), M._bw_ram_ptr(h) + 8 * 16384);
  // screen RAM (bank 3), read raw: the CPU sees the upper ROM at &C000
  const screenByte = (a) => ram()[3 * 16384 + (a - 0xC000)];
  // pixel x, y 0..199 from the bottom -> pen, in screen mode `mode` (x up to
  // 159, 319, 639), by the published layout: mode 2 pixel i = bit 7-i;
  // mode 1 pen bits 0,1 = bits 7-i, 3-i; mode 0 (i = 0 left, 1 right) pen
  // bits 0..3 = bits 7-i, 3-i, 5-i, 1-i
  function pixel(x, y, mode = 1) {
    const row = 199 - y;
    const base = 0xC000 + (row & 7) * 0x800 + (row >> 3) * 80;
    if (mode === 2) return (screenByte(base + (x >> 3)) >> (7 - (x & 7))) & 1;
    if (mode === 1) {
      const b = screenByte(base + (x >> 2)), i = x & 3;
      return ((b >> (7 - i)) & 1) | (((b >> (3 - i)) & 1) << 1);
    }
    const b = screenByte(base + (x >> 1)), i = x & 1;
    return ((b >> (7 - i)) & 1) | (((b >> (3 - i)) & 1) << 1) | (((b >> (5 - i)) & 1) << 2) | (((b >> (1 - i)) & 1) << 3);
  }
  // the 8x8 cell at text column col, row row (0-based) -> 8 rows of 8 pens
  // (a character cell is 8 pixels wide in every mode)
  const cellPens = (col, row, mode = 1) => Array.from({ length: 8 }, (_, l) =>
    Array.from({ length: 8 }, (_, i) => pixel(col * 8 + i, 199 - (row * 8 + l), mode)));
  // screen as text: a cell is the glyph whose set pixels are the cell's
  // pixels that differ from its first pixel's pen (any pen, any paper)
  let byRows = null;
  function cellChar(col, row, mode = 1) {
    if (!FONT) throw new Error('set CPC_FONT to read the screen as text');
    if (!byRows) {
      byRows = new Map();
      for (let c = 32; c < 127; c++) {
        const key = Array.from(FONT.slice(c * 8, c * 8 + 8)).join(',');
        if (!byRows.has(key)) byRows.set(key, String.fromCharCode(c));
      }
    }
    const pens = cellPens(col, row, mode);
    const count = new Array(16).fill(0);
    for (const p of pens.flat()) count[p]++;
    const paper = count.indexOf(Math.max(...count));   // the most common pen
    const key = pens.map(r => r.reduce((v, p, i) => v | (p !== paper ? 0x80 >> i : 0), 0)).join(',');
    return byRows.get(key) ?? '?';
  }
  const screenText = () => Array.from({ length: 25 }, (_, r) =>
    Array.from({ length: 40 }, (_, c) => cellChar(c, r)).join('').replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
  // the audio samples produced since the last call (the buffer holds about
  // 0.18 s)
  function audio() {
    const n = M._bw_audio_count(h), p = M._bw_audio_ptr(h) >> 2;
    const s = Float32Array.from(M.HEAPF32.subarray(p, p + n));
    M._bw_audio_clear(h);
    return s;
  }
  // standard deviation of the audio produced since the last call
  function audioLevel() {
    const n = M._bw_audio_count(h), p = M._bw_audio_ptr(h) >> 2;
    const s = M.HEAPF32.subarray(p, p + n);
    let mean = 0; for (const v of s) mean += v; mean /= Math.max(n, 1);
    let sq = 0; for (const v of s) sq += (v - mean) ** 2;
    M._bw_audio_clear(h);
    return Math.sqrt(sq / Math.max(n, 1));
  }
  // the RGBA colour of the visible screen at (x, y) (768x272 frame)
  function rgbaAt(x, y) {
    const p = M._bw_rgba(h), w = M._bw_screen_width(h);
    const o = p + (y * w + x) * 4;
    return [M.HEAPU8[o], M.HEAPU8[o + 1], M.HEAPU8[o + 2]];
  }
  const text = () => Buffer.from(out).toString('latin1');
  return { M, h, run, frame, untilWaiting, waiting, press, type, pixel, cellPens, cellChar, screenText,
    audio, audioLevel, rgbaAt, out, text, frames: () => frames, mountFiles, casCalls: () => cas && cas.calls,
    destroy: () => M._bw_destroy(h) };
}

// Types `text` line by line, each when the interpreter waits for input, and
// returns the output with the echo of lines typed at the start of a screen
// line (REPL commands and program lines) removed. INPUT answers, typed after
// a prompt, keep their echo, as they would on screen.
export function runBasic(img, text, { maxSeconds = 900 } = {}) {
  const m = boot(img);
  try {
    const budget = maxSeconds * 50;
    const lines = text.replace(/\r?\n$/, '').split(/\r?\n/);
    if (!m.untilWaiting(budget)) return m.text() + '\n<<TIMEOUT>>\n';
    const cut = [];
    for (const line of lines) {
      const start = m.out.length;
      const atLineStart = start === 0 || m.out[start - 1] === 10;
      m.type(line + '\n');
      if (!m.untilWaiting(budget)) { m.out.push(...Buffer.from('\n<<TIMEOUT>>\n')); break; }
      const echo = Buffer.from(line + '\r\n', 'latin1');
      const got = Buffer.from(m.out.slice(start, start + echo.length));
      if (atLineStart && got.equals(echo)) cut.push([start, echo.length]);
    }
    let out = m.out.slice();
    for (const [s, n] of cut.reverse()) out.splice(s, n);
    return Buffer.from(out).toString('latin1').replace(/\r/g, '');
  } finally { m.destroy(); }
}
