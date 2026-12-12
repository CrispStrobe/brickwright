// cpc.mjs -- run a CrispBASIC Compact Z80 image inside the floooh/chips CPC 6128 core
// (bw-chips Wasm). Synthetic lower ROM = first 16 KiB of our image; the full
// image is also placed in RAM because the startup code switches both ROMs off
// (images > 16 KiB). Upper ROM: 16 KiB of zeros. No AMSDOS. No real ROM bytes.
// Banked builds (slot0.rom present): lower ROM = common code, upper slots 0 and 1
// = ROM 1 (hot core) and ROM 2 (cold code), via bw_cpc_set_upper_rom.
import fs from 'node:fs';
import path from 'node:path';
// BW_CHIPS: directory holding bw-chips.mjs (+ bw-chips.wasm), the bw-chips
// Wasm build of the floooh/chips emulators. Not vendored in this repository.
import { pathToFileURL } from 'node:url';
if (!process.env.BW_CHIPS) {
  console.error('compact/harness/cpc.mjs: set BW_CHIPS to the directory containing bw-chips.mjs');
  process.exit(2);
}
const CHIPS = pathToFileURL(path.resolve(process.env.BW_CHIPS, 'bw-chips.mjs')).href;
const { default: createBwChips } = await import(CHIPS);
const M = await createBwChips();

const CTL = 0xBD00, RIN = 0xBE00, ROUT = 0xBF00;
export const CPU_HZ = 4000000;

export function symbols(dir) {
  const map = fs.readFileSync(path.join(dir, 'cbasic.map'), 'utf8');
  const out = [];
  for (const m of map.matchAll(/^\s+([0-9A-F]{8})\s+(\S+)\s+(\S+)\s*$/gm)) out.push([parseInt(m[1], 16), m[2], m[3]]);
  return out.sort((a, b) => a[0] - b[0]);
}
export function flatProfile(dir, profile) {
  const syms = symbols(dir).filter(s => s[0] < 0x8000);
  const agg = {}; let total = 0;
  for (const [pcs, n] of Object.entries(profile)) {
    const pc = +pcs; let name = '?';
    for (const s of syms) { if (s[0] <= pc) name = s[1] + ' (' + s[2] + ')'; else break; }
    agg[name] = (agg[name] || 0) + n; total += n;
  }
  return Object.entries(agg).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(100 * v / total).toFixed(1)]);
}
export function loadImage(dir) {
  const map = fs.readFileSync(path.join(dir, 'cbasic.map'), 'utf8');
  const sym = (n) => { const m = map.match(new RegExp('([0-9A-F]{8})\\s+' + n + '\\s')); return m ? parseInt(m[1], 16) : -1; };
  if (fs.existsSync(path.join(dir, 'slot0.rom'))) {          // banked build
    const rom = (n) => new Uint8Array(fs.readFileSync(path.join(dir, n)));
    return { banked: true, lower: rom('lower.rom'), slot0: rom('slot0.rom'), slot1: rom('slot1.rom'), mark: sym('_hal_mark'), sym };
  }
  const full = fs.readFileSync(path.join(dir, 'cbasic.full'));
  const codeEnd = Math.max(...[...map.matchAll(/^_(?:CODE|HOME|GSINIT|GSFINAL|INITIALIZER)\s+([0-9A-F]{8})\s+([0-9A-F]{8})/gm)].map(m => parseInt(m[1], 16) + parseInt(m[2], 16)));
  return { bytes: full.subarray(0, codeEnd), codeEnd, mark: sym('_hal_mark'), sym };
}

function toHeap(b) { const p = M._malloc(b.length || 1); M.HEAPU8.set(b, p); return p; }

// One emulation pass. Slices are SLICE_US long; I/O is serviced only at slice
// boundaries, so the run is deterministic and can be replayed exactly.
// `fine` = set of slice indices to execute in 1 us steps (to locate the exact
// tick of a breakpoint stop: cpc_exec() always reports the full slice length).
// Returns { out, stops: [{slice, offset}] }.
const SLICE_US = 20000, SLICE_TICKS = SLICE_US * 4;
function pass(img, text, { timing, fine, profile, maxSeconds }) {
  let h;
  if (img.banked) {
    // lower ROM = common code (copied to RAM by crt0_banked.s); upper slots 0/1 = ROM 1/2
    const p0 = toHeap(img.lower), p1 = toHeap(img.slot0), p2 = toHeap(img.slot1);
    h = M._bw_create(1, p0, 16384, p1, 16384, 0, 0, 0);
    if (h) { M._bw_cpc_set_upper_rom(h, 0, p1, 16384); M._bw_cpc_set_upper_rom(h, 1, p2, 16384); }
    M._free(p0); M._free(p1); M._free(p2);
    if (!h) throw new Error('bw_create failed');
  } else {
    const rom0 = new Uint8Array(16384); rom0.set(img.bytes.subarray(0, 16384));
    const rom1 = new Uint8Array(16384);
    const p0 = toHeap(rom0), p1 = toHeap(rom1);
    h = M._bw_create(1, p0, 16384, p1, 16384, 0, 0, 0);
    M._free(p0); M._free(p1);
    if (!h) throw new Error('bw_create failed');
    const ip = toHeap(img.bytes);
    M._bw_mem_write_range(h, 0, ip, img.bytes.length);
    M._free(ip);
  }
  for (let i = 0; i < 8; i++) M._bw_mem_write(h, CTL + i, 0);
  if (timing && img.mark >= 0) M._bw_set_breakpoint(h, img.mark);
  const input = Buffer.from(text.replace(/\r?\n/g, '\n'), 'latin1');
  let inPos = 0; const out = []; const stops = [];
  let inTimed = false;
  const maxSlices = maxSeconds * 1e6 / SLICE_US;
  for (let slice = 0; ; slice++) {
    let head = M._bw_mem_read(h, CTL), tail = M._bw_mem_read(h, CTL + 1);
    while (inPos < input.length && ((head + 1) & 255) !== tail) {
      M._bw_mem_write(h, RIN + head, input[inPos++]); head = (head + 1) & 255;
    }
    M._bw_mem_write(h, CTL, head);
    if (fine && fine.has(slice)) {
      let off = 0;
      for (let k = 0; k < SLICE_US; k++) {
        off += M._bw_exec(h, 1);
        if (M._bw_stopped(h)) { stops.push({ slice, offset: off }); break; }
      }
    } else if (profile && inTimed) {
      for (let k = 0; k < SLICE_US / 25; k++) {
        M._bw_exec(h, 25);
        if (M._bw_stopped(h)) { stops.push({ slice, offset: -1 }); inTimed = false; break; }
        const pc = M._bw_cpu_reg(h, 0); profile[pc] = (profile[pc] || 0) + 1;
      }
    } else {
      M._bw_exec(h, SLICE_US);
      if (M._bw_stopped(h)) stops.push({ slice, offset: -1 });
    }
    inTimed = (stops.length & 1) === 1;
    let oh = M._bw_mem_read(h, CTL + 2), ot = M._bw_mem_read(h, CTL + 3);
    while (ot !== oh) { out.push(M._bw_mem_read(h, ROUT + ot)); ot = (ot + 1) & 255; }
    M._bw_mem_write(h, CTL + 3, ot);
    const state = M._bw_mem_read(h, CTL + 4);
    head = M._bw_mem_read(h, CTL); tail = M._bw_mem_read(h, CTL + 1);
    if (state === 2) break;
    if (state === 1 && inPos >= input.length && head === tail) break;
    if (slice > maxSlices) { out.push(...Buffer.from('\n<<TIMEOUT>>\n')); break; }
  }
  M._bw_destroy(h);
  return { out: Buffer.from(out).toString('latin1').replace(/\r/g, ''), stops };
}

// Runs `text` (lines separated by \n) through the interpreter. With timing,
// returns `intervals`: exact CPU ticks (4 MHz, incl. CPC wait states, +-4)
// between successive pairs of hal_mark() calls (RUN start / RUN end).
export function runBasic(img, text, { maxSeconds = 900, timing = true, profile = null } = {}) {
  const r1 = pass(img, text, { timing, profile, maxSeconds });
  if (!timing || profile || !r1.stops.length) return { out: r1.out, intervals: [] };
  const r2 = pass(img, text, { timing, fine: new Set(r1.stops.map(s => s.slice)), maxSeconds });
  if (r2.out !== r1.out || r2.stops.length !== r1.stops.length) throw new Error('replay diverged');
  const abs = r2.stops.map(s => s.slice * SLICE_TICKS + s.offset);
  // slices that ended early at a stop contribute only `offset` ticks
  const intervals = [];
  for (let i = 0; i + 1 < abs.length; i += 2) {
    const a = r2.stops[i], b = r2.stops[i + 1];
    if (a.slice === b.slice) throw new Error('marks in one slice');
    // from mark a to end-of-slice a is 0 (slice ends at the stop); then full
    // slices a.slice+1 .. b.slice-1, then b.offset
    intervals.push((b.slice - a.slice - 1) * SLICE_TICKS + b.offset);
  }
  return { out: r1.out, intervals };
}
