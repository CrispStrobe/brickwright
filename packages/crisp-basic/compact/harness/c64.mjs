// c64.mjs -- run the C64 build of CrispBASIC Compact (compact/build/c64/cbasic.prg)
// inside the floooh/chips Commodore 64 core (bw-chips Wasm), on an open ROM set:
// Pascual's BASIC + KERNAL (MIT) and Brickwright's character ROM.
//
//   BW_CHIPS  directory holding bw-chips.mjs (+ bw-chips.wasm)
//   C64_ROMS  directory holding kernal.bin, basic.bin, chargen.bin
//             (or kernal_c64.bin / basic_c64.bin as in Pascual's bin/)
//
// The machine boots to Pascual's BASIC, the PRG is quickloaded at $0801 and
// started with RUN (its BASIC stub SYSes into Compact). Input is typed through
// the KERNAL keyboard buffer ($0277, count at $C6), so it goes through the
// real screen editor and CHRIN; output is captured from the HAL's ring in the
// cassette buffer (hal/c64/hal_c64.c) and can be cross-checked on screen RAM.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

for (const v of ['BW_CHIPS', 'C64_ROMS']) {
  if (!process.env[v]) {
    console.error(`compact/harness/c64.mjs: set ${v} (BW_CHIPS = dir with bw-chips.mjs, C64_ROMS = dir with kernal.bin, basic.bin, chargen.bin)`);
    process.exit(2);
  }
}
const { default: createBwChips } = await import(pathToFileURL(path.resolve(process.env.BW_CHIPS, 'bw-chips.mjs')).href);
const M = await createBwChips();

export const CPU_HZ = 985248;                       // PAL
const SLICE_US = 20000;
const SLICE_TICKS = Math.floor(CPU_HZ * SLICE_US / 1e6);   // what bw_exec runs per slice
const CAP = 0x033C, CAP_RING = 0x0340, CAP_MAGIC = 0xC6;
const KEYBUF = 0x0277, KEYCNT = 0xC6;

function rom(names) {
  for (const n of names) {
    const p = path.join(process.env.C64_ROMS, n);
    if (fs.existsSync(p)) return new Uint8Array(fs.readFileSync(p));
  }
  throw new Error(`C64_ROMS: none of ${names.join(', ')} found`);
}
const ROMS = {
  kernal: rom(['kernal.bin', 'kernal_c64.bin']),
  basic: rom(['basic.bin', 'basic_c64.bin']),
  chars: rom(['chargen.bin', 'chars.bin']),
};

export function loadImage(dir) {
  const prg = new Uint8Array(fs.readFileSync(path.join(dir, 'cbasic.prg')));
  const lbl = fs.readFileSync(path.join(dir, 'cbasic.lbl'), 'utf8');
  const sym = (n) => { const m = lbl.match(new RegExp('^al ([0-9A-F]+) \\.' + n + '$', 'm')); return m ? parseInt(m[1], 16) : -1; };
  return { prg, mark: sym('_hal_mark'), waiting: sym('_hal_waiting'), sym };
}

// the HAL's hal_waiting flag (builds without it: always)
const canType = (img, h) => img.waiting < 0 || M._bw_mem_read(h, img.waiting) === 1;

// waiting for input: the CPU in the KERNAL ROM (CHRIN), or Compact waiting
// for a key with the bitmap still shown (hal_waiting set, outside the ROM)
const inChrin = (img, h) => M._bw_cpu_reg(h, 0) >= 0xE000 || (img.waiting >= 0 && M._bw_mem_read(h, img.waiting) === 1);

function toHeap(b) { const p = M._malloc(b.length || 1); M.HEAPU8.set(b, p); return p; }

// ASCII -> the PETSCII the C64 keyboard would put in the buffer (lower/upper set)
export function petscii(ch) {
  if (ch === 10) return 13;
  if (ch >= 0x61 && ch <= 0x7A) return ch - 0x20;
  if (ch >= 0x41 && ch <= 0x5A) return ch + 0x80;
  return ch;
}

// screen RAM ($0400, 40x25 screen codes) as text, for the lower/upper set
export function screenText(h) {
  const rows = [];
  for (let r = 0; r < 25; r++) {
    let s = '';
    for (let c = 0; c < 40; c++) {
      const v = M._bw_mem_read(h, 0x0400 + r * 40 + c) & 0x7F;   // ignore reverse
      if (v >= 1 && v <= 26) s += String.fromCharCode(0x60 + v);
      else if (v >= 0x41 && v <= 0x5A) s += String.fromCharCode(v);
      else if (v === 0) s += '@';
      else if (v < 0x20 || v >= 0x40) s += v === 0x20 ? ' ' : '.';
      else s += String.fromCharCode(v);
    }
    rows.push(s.replace(/ +$/, ''));
  }
  return rows;
}

// Boot Pascual's BASIC, quickload the PRG and RUN it. Returns the handle with
// Compact running (it has printed its banner) and the number of slices used.
function boot(img, { timing }) {
  const pk = toHeap(ROMS.kernal), pb = toHeap(ROMS.basic), pc = toHeap(ROMS.chars);
  const h = M._bw_create(2, pk, ROMS.kernal.length, pb, ROMS.basic.length, pc, ROMS.chars.length, 0);
  M._free(pk); M._free(pb); M._free(pc);
  if (!h) throw new Error('bw_create failed: ' + M.UTF8ToString(M._bw_last_error()));
  // boot until BASIC's READY. prompt is on screen
  let slice = 0;
  for (;; slice++) {
    M._bw_exec(h, SLICE_US);
    if (slice > 25 && screenText(h).some(l => /^ready\.?$/i.test(l))) break;
    if (slice > 500) throw new Error('C64 did not reach READY:\n' + screenText(h).join('\n'));
  }
  const pp = toHeap(img.prg);
  const ok = M._bw_quickload(h, pp, img.prg.length, 0);
  M._free(pp);
  if (!ok) throw new Error('bw_quickload failed');
  for (let i = 0; i < 4; i++) M._bw_mem_write(h, CAP + i, 0);
  M._bw_mem_write(h, CAP, CAP_MAGIC);
  if (timing && img.mark >= 0) M._bw_set_breakpoint(h, img.mark);
  M._bw_c64_basic_run(h);
  return { h, slice };
}

// One emulation pass. I/O (keyboard buffer, capture ring) is serviced only at
// slice boundaries, so a pass is deterministic and can be replayed exactly.
// `fine`: slice indices to run tick by tick, to find the exact tick of a stop.
function pass(img, text, { timing, fine, maxSeconds, keepScreen, stopKey = [], sample }) {
  const { h } = boot(img, { timing });
  const input = Buffer.from(text.replace(/\r?\n/g, '\n'), 'latin1');
  let inPos = 0; const out = []; const stops = [];
  let idle = 0;
  const maxSlices = maxSeconds * 1e6 / SLICE_US;
  let screen = null;
  // stopKey: seconds (after RUN of the PRG) at which RUN/STOP is held down
  // for 0.1 s
  const presses = stopKey.map(t => Math.round(t * 1e6 / SLICE_US));
  for (let slice = 0; ; slice++) {
    for (const p of presses) {
      if (slice === p) M._bw_key_down(h, 0x03);
      if (slice === p + 5) M._bw_key_up(h, 0x03);
    }
    // keyboard: refill the 10-byte buffer when the KERNAL has emptied it and
    // Compact is reading a line (not typed ahead into a running program)
    if (M._bw_mem_read(h, KEYCNT) === 0 && inPos < input.length && canType(img, h)) {
      let n = 0;
      while (n < 10 && inPos < input.length) {
        const c = petscii(input[inPos++]);
        M._bw_mem_write(h, KEYBUF + n++, c);
        if (c === 13) break;                 // one line at a time
      }
      M._bw_mem_write(h, KEYCNT, n);
    }
    if (fine && fine.has(slice)) {
      let off = 0;
      for (let k = 0; k < SLICE_TICKS; k++) {
        M._bw_exec(h, 2); off++;             // 2 us = exactly 1 tick at 985248 Hz
        if (M._bw_stopped(h)) { stops.push({ slice, offset: off }); break; }
      }
    } else if (sample) {                       // profiler: PC every 50 us
      for (let k = 0; k < SLICE_US / 50; k++) { M._bw_exec(h, 50); sample(M._bw_cpu_reg(h, 0)); }
    } else {
      M._bw_exec(h, SLICE_US);
      if (M._bw_stopped(h)) stops.push({ slice, offset: -1 });
    }
    // drain the capture ring
    const head = M._bw_mem_read(h, CAP + 1);
    let tail = M._bw_mem_read(h, CAP + 2);
    const got = tail !== head;
    while (tail !== head) { out.push(M._bw_mem_read(h, CAP_RING + tail)); tail = (tail + 1) & 127; }
    M._bw_mem_write(h, CAP + 2, tail);
    // done when all input is consumed and Compact has been waiting in the
    // KERNAL's CHRIN for a while: nothing printed, the CPU in the KERNAL ROM
    // at 8 slice ends in a row (a running program spends only its 60 Hz
    // interrupts there)
    const waiting = inPos >= input.length && M._bw_mem_read(h, KEYCNT) === 0 &&
      !presses.some(p => slice <= p + 10) && inChrin(img, h);
    idle = (!got && waiting) ? idle + 1 : 0;
    if (idle > 8) break;
    if (slice > maxSlices) { out.push(...Buffer.from('\n<<TIMEOUT>>\n')); break; }
  }
  if (keepScreen) screen = screenText(h);
  M._bw_destroy(h);
  return { out: Buffer.from(out).toString('latin1').replace(/\r/g, ''), stops, screen };
}

// Runs `text` (lines separated by \n) through the interpreter. With timing,
// returns `intervals`: CPU ticks (985248 Hz PAL, including the KERNAL's 60 Hz
// interrupt and VIC-II bad lines, as on a real C64) between successive pairs
// of hal_mark() calls (RUN start / RUN end).
export function runBasic(img, text, { maxSeconds = 1800, timing = true, screen = false, stopKey, sample } = {}) {
  const r1 = pass(img, text, { timing, maxSeconds, keepScreen: screen, stopKey, sample });
  if (!timing || !r1.stops.length) return { out: r1.out, intervals: [], screen: r1.screen };
  const r2 = pass(img, text, { timing, fine: new Set(r1.stops.map(s => s.slice)), maxSeconds });
  if (r2.out !== r1.out || r2.stops.length !== r1.stops.length) throw new Error('replay diverged');
  const intervals = [];
  for (let i = 0; i + 1 < r2.stops.length; i += 2) {
    const a = r2.stops[i], b = r2.stops[i + 1];
    // a stop ends its slice (in both passes), so mark a is at the end of
    // slice a; then full slices, then b.offset ticks into slice b
    if (a.slice === b.slice) throw new Error('marks in one slice');
    intervals.push((b.slice - a.slice - 1) * SLICE_TICKS + b.offset);
  }
  return { out: r1.out, intervals, screen: r1.screen };
}

// An interactive machine for keyword tests (tests/c64-keywords.mjs): Compact
// running at its Ready prompt. Time advances only in run()/untilWaiting();
// typed text goes through the KERNAL keyboard buffer one line at a time, as
// in pass(). Also exposes RAM (under ROM and I/O), colour RAM, the rendered
// frame and the audio samples.
export function machine(img) {
  const { h } = boot(img, { timing: false });
  const out = [];
  let input = [], slices = 0;
  const m = {
    h, M, out,
    slice() {
      if (M._bw_mem_read(h, KEYCNT) === 0 && input.length && canType(img, h)) {
        let n = 0;
        while (n < 10 && input.length) {
          const c = input.shift();
          M._bw_mem_write(h, KEYBUF + n++, c);
          if (c === 13) break;
        }
        M._bw_mem_write(h, KEYCNT, n);
      }
      M._bw_exec(h, SLICE_US); slices++;
      const head = M._bw_mem_read(h, CAP + 1);
      let tail = M._bw_mem_read(h, CAP + 2);
      const got = tail !== head;
      while (tail !== head) { out.push(M._bw_mem_read(h, CAP_RING + tail)); tail = (tail + 1) & 127; }
      M._bw_mem_write(h, CAP + 2, tail);
      return got;
    },
    run(n) { for (let i = 0; i < n; i++) m.slice(); },
    slices: () => slices,
    // nothing left to type and Compact idle in CHRIN (as in pass())
    untilWaiting(max = 3000) {
      let idle = 0;
      for (let i = 0; i < max; i++) {
        const got = m.slice();
        const w = !input.length && M._bw_mem_read(h, KEYCNT) === 0 && inChrin(img, h);
        idle = (!got && w) ? idle + 1 : 0;
        if (idle > 8) return true;
      }
      return false;
    },
    type(text) { for (const b of Buffer.from(text, 'latin1')) input.push(petscii(b)); },
    // put one key straight into the keyboard buffer (as if typed now)
    key(ch) { const n = M._bw_mem_read(h, KEYCNT); M._bw_mem_write(h, KEYBUF + n, petscii(ch.charCodeAt(0))); M._bw_mem_write(h, KEYCNT, n + 1); },
    text: () => Buffer.from(out).toString('latin1').replace(/\r/g, ''),
    cmd(line) { const s = out.length; m.type(line + '\n'); m.untilWaiting(); return Buffer.from(out.slice(s)).toString('latin1').replace(/\r/g, ''); },
    ram: (a) => M.HEAPU8[M._bw_ram_ptr(h) + a],      // RAM, also under ROM and I/O
    mem: (a) => M._bw_mem_read(h, a),                 // CPU view (colour RAM at $D800)
    screen: () => screenText(h),
    // rendered colour at (x, y) of the visible area as a C64 colour index
    colourAt(x, y) {
      const p = M._bw_rgba(h), w = M._bw_screen_width(h);
      const o = p + (y * w + x) * 4;
      const rgba = (M.HEAPU8[o] | M.HEAPU8[o + 1] << 8 | M.HEAPU8[o + 2] << 16 | M.HEAPU8[o + 3] << 24) >>> 0;
      const pal = M._bw_palette_ptr(h) >> 2;
      for (let i = 0; i < 16; i++) if (M.HEAPU32[pal + i] >>> 0 === rgba) return i;
      return -1;
    },
    width: () => M._bw_screen_width(h), height: () => M._bw_screen_height(h),
    // peak-to-peak of the audio samples since the last call
    audioLevel() {
      const n = M._bw_audio_count(h), p = M._bw_audio_ptr(h) >> 2;
      let lo = Infinity, hi = -Infinity;
      for (let i = 0; i < n; i++) { const v = M.HEAPF32[p + i]; if (v < lo) lo = v; if (v > hi) hi = v; }
      M._bw_audio_clear(h);
      return n ? hi - lo : 0;
    },
    destroy() { M._bw_destroy(h); },
  };
  return m;
}
