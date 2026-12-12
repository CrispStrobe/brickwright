/**
 * C-vs-referee differential: layer 4 of the corpus-and-oracles pyramid
 * (sb3-creator reference/corpus-and-oracles.md).
 *
 * For each program × device: parse → referee trace (the reference
 * interpreter on a virtual clock) → generateC → compile on the HOSTED
 * service → run the artifact under the device's pure-JS emulator
 * (avr8js / rp2040js via the vendored bw-board adapters) with a
 * recording board stub → normalize to the canonical trace → compare.
 *
 * The recorder is the normalization layer: physical pin levels become
 * ON/OFF intent via the program's own declarations (level XOR activeLow),
 * keyed by LOGICAL name; serial bytes become timestamped lines; stimulus
 * answers readAnalog/readPin so analog and button programs run the same
 * scripted world in both executors.
 *
 * Usage:
 *   node scripts/oracle-differential.mjs             # built-in programs, both devices
 *   node scripts/oracle-differential.mjs pico        # one device
 *   node scripts/oracle-differential.mjs explain 24-pwm-fade nano
 *       # BOTH traces for one pair, side by side, comparing nothing — use this
 *       # before believing anything the diff list implies about a shape
 *   node scripts/oracle-differential.mjs corpus 10 0 # N gallery pairs from offset,
 *       retargeted per device, sweep stimulus — the amplified corpus under
 *       the REAL emulators, sampled to respect the hosted compile budget
 *   COMPILER_URL=... overrides the service (default the public one).
 *
 * Exit code 0 only if every differential agrees.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { wrappedSample, bindsHardware } from './corpus-sample.mjs';
import { serialCadenceKnown } from './corpus-cadence.mjs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import SB3Creator from '../packages/scratch-gui/src/lib/sb3-creator.js';
import { interpretTrace, compareTraces } from '../packages/scratch-gui/src/lib/trace-oracle.js';
import { createAvr8jsAdapter } from '../packages/scratch-gui/node_modules/bw-board/src/avr8js-adapter.js';
import { createRp2040jsAdapter } from '../packages/scratch-gui/node_modules/bw-board/src/rp2040js-adapter.js';
import { parseIntelHex } from '../packages/scratch-gui/node_modules/bw-board/src/intel-hex.js';

const COMPILER = process.env.COMPILER_URL || 'https://stc-compiler.vercel.app';

const DEVICE = {
  nano: {
    header: 'DEVICE ARDUINO-NANO', target: 'atmega328p',
    adc: { bits: 10, vref: 5 }, serialMsPerByte: 1.05,
    pins: { led: 'D13', led2: 'D12', pot: 'A0', btn: 'D2' },
    makeAdapter: () => createAvr8jsAdapter({}),
    load: (adapter, out) => adapter.loadProgram(parseIntelHex(atob(out.base64))),
  },
  pico: {
    header: 'DEVICE PICO', target: 'rp2040',
    adc: { bits: 12, vref: 3.3 }, serialMsPerByte: 0,
    pins: { led: 'GP15', led2: 'GP14', pot: 'GP26', btn: 'GP3' },
    makeAdapter: () => createRp2040jsAdapter({}),
    load: (adapter, out) => {
      const bytes = Uint8Array.from(atob(out.base64), c => c.charCodeAt(0));
      const padded = bytes.length & 1 ? new Uint8Array([...bytes, 0]) : bytes;
      adapter.loadProgram(new Uint16Array(padded.buffer, padded.byteOffset, padded.length / 2));
    },
  },
};

/** Program templates; ${pins.x} fills per device. */
const PROGRAMS = {
  blink: (p) => `PIN led1 = ${p.led} OUTPUT

WHEN flag clicked:
  FOREVER:
    turn on led1
    wait 0.5 seconds
    turn off led1
    wait 0.5 seconds
`,
  'pot-print': (p) => `PIN pot1 = ${p.pot} ANALOG

WHEN flag clicked:
  FOREVER:
    print read pot1
    wait 1 seconds
`,
  'two-tasks': (p) => `PIN led1 = ${p.led} OUTPUT
PIN led2 = ${p.led2} OUTPUT

WHEN flag clicked:
  FOREVER:
    toggle led1
    wait 0.3 seconds

WHEN flag clicked:
  FOREVER:
    toggle led2
    wait 0.7 seconds
`,
  button: (p) => `PIN btn = ${p.btn} INPUT
PIN led1 = ${p.led} OUTPUT

WHEN flag clicked:
  FOREVER:
    IF read btn THEN:
      turn on led1
    ELSE:
      turn off led1
    wait 0.05 seconds
`,
};

/** Scripted world per program; volts for pots, level for buttons. */
const STIMULUS = {
  'pot-print': [{ tMs: 0, pin: 'pot1', volts: 1.65 }],
  button: [
    { tMs: 0, pin: 'btn', level: 0 },
    { tMs: 400, pin: 'btn', level: 1 },
    { tMs: 1200, pin: 'btn', level: 0 },
  ],
};

const HORIZON_MS = 2500;
// Both sides run to HORIZON_MS, but the comparison stops COMPARE_TAIL_MS short.
// A real MCU pays per loop pass (up to ~21.5 ms/s, D-CORPUS1), so an event the
// referee places just before the horizon can land just after it on the device;
// counting it would turn a WHEN difference into a false WHAT (count) failure.
const COMPARE_TAIL_MS = 150;
const compareWindow = (trace) => {
  const end = HORIZON_MS - COMPARE_TAIL_MS;
  const within = (list) => (list || []).filter((e) => e.tMs <= end);
  return { ...trace, events: within(trace.events), serial: within(trace.serial),
    tones: within(trace.tones), devices: within(trace.devices) };
};
// The device's events are matched per pin against the referee's windowed ones:
// the device may run late (WHEN, reported as skew), so its n-th edge on a pin
// can fall after the window while the referee's n-th does not. Keep the
// device's first n edges per pin (all of them if it has fewer — a real miss).
const compareActual = (ref, actual) => {
  const windowed = compareWindow(actual);
  const want = new Map();
  for (const e of ref.events || []) want.set(e.pin, (want.get(e.pin) || 0) + 1);
  // Count level CHANGES on both sides: a repeated level is no new edge.
  const changes = (list) => {
    const last = new Map();
    return list.filter((e) => {
      if (last.has(e.pin) && last.get(e.pin) === e.level) return false;
      last.set(e.pin, e.level);
      return true;
    });
  };
  want.clear();
  for (const e of changes(ref.events || [])) want.set(e.pin, (want.get(e.pin) || 0) + 1);
  // The device also reports a pin's reset level at t=0, which the referee does
  // not; such leading t=0 edges do not consume the referee's count.
  const atZero = (list) => {
    const zero = new Map();
    for (const e of list) if (e.tMs === 0) zero.set(e.pin, (zero.get(e.pin) || 0) + 1);
    return zero;
  };
  const actualChanges = changes(actual.events || []);
  const refZero = atZero(changes(ref.events || [])), actZero = atZero(actualChanges);
  const seen = new Map();
  const events = actualChanges.filter((e) => {
    const n = (seen.get(e.pin) || 0) + 1;
    seen.set(e.pin, n);
    if (!want.has(e.pin)) return e.tMs <= HORIZON_MS - COMPARE_TAIL_MS;
    const extra = Math.max(0, (actZero.get(e.pin) || 0) - (refZero.get(e.pin) || 0));
    return n <= want.get(e.pin) + extra;
  });
  if (process.env.BW_CORPUS_DEBUG) { const f = (l) => l.filter((e) => e.pin === 'leds.clock' && e.tMs > 2150).map((e) => e.tMs + ':' + e.level).join(' '); console.log('REF', f(ref.events || []), '\nACT', f(actual.events || [])); }
  return { ...windowed, events };
};

async function compile(code, target) {
  const res = await fetch(`${COMPILER}/compile`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, language: 'c', target, format: target === 'rp2040' ? 'bin' : 'ihx' }),
  });
  const out = await res.json();
  if (!out.success) throw new Error(`compile failed: ${(out.error || '').slice(0, 200)}`);
  return out;
}

function runUnderEmulator(dev, creator, out, stimulus) {
  // Sorted by time, like the referee sorts its own copy: the lookup below
  // breaks at the first future entry, and an unsorted per-pin-grouped list
  // hides every later pin behind the first pin's future entries — the
  // comparator's potB read 0 V and the OR-gate's btnB never released.
  stimulus = [...stimulus].sort((a, b) => a.tMs - b.tMs);
  const adapter = dev.makeAdapter();
  dev.load(adapter, out);

  // Declarations: physical `where` → { logical name, activeLow }.
  const decl = new Map();
  for (const p of creator.project.stc.pins || []) {
    decl.set(String(p.where).toLowerCase(), { name: String(p.name).toLowerCase(), activeLow: !!p.activeLow });
  }
  // PART terminals are pins too, and this recorder could not see them. A
  // `PART leds = 74HC595 data P1.0 clock P1.1 latch P1.2` puts nothing in
  // `stc.pins` — it becomes `stc.parts[]` with a `{where}` per terminal — so
  // `setPin` found no declaration and recorded NOTHING. 08-led-chaser-595 has
  // no plain PIN at all, so its actual trace was empty on every device while
  // the referee reported 50 events on `leds.data` and `leds.latch`, and the
  // differential read that as the emitter emitting nothing.
  //
  // The referee names them `<part>.<terminal>`, so this must too, or the two
  // sides describe the same wire under different names and never compare.
  const PART_META = new Set(['name', 'type', 'claims', 'activeLow', 'kind']);
  for (const part of creator.project.stc.parts || []) {
    for (const [terminal, spec] of Object.entries(part)) {
      if (PART_META.has(terminal) || !spec || typeof spec !== 'object') continue;
      if (typeof spec.where !== 'string') continue;
      decl.set(spec.where.toLowerCase(), {
        name: `${String(part.name).toLowerCase()}.${terminal.toLowerCase()}`,
        activeLow: !!part.activeLow,
      });
    }
  }
  const stimFor = (where) => {
    const d = decl.get(String(where).toLowerCase());
    if (!d) return null;
    let hit = null;
    const nowMs = Number(adapter.timeNs() / 1000000n);
    for (const s of stimulus) {
      if (s.tMs > nowMs) break;
      if (String(s.pin).toLowerCase() === d.name) hit = s;
    }
    return hit;
  };

  // `devicesRecorded: false` is the honest flag, and it exists because an
  // EMPTY LIST cannot say which of two things happened. This recorder captures
  // pin edges and serial bytes; it does not synthesize device-model events
  // (a 74HC595 `shift_out` value, a servo angle, a motor speed) — that would
  // mean reimplementing the device models the referee runs. `compareTraces`
  // reads `actual.devices ?? []`, so "not recorded" and "recorded, none
  // occurred" arrive as the same empty array, and the referee's 25 shift_out
  // events on 08-led-chaser-595 were being reported as
  // `device count: referee 25 vs actual 0` — a disagreement about a dimension
  // nobody measured.
  const trace = { events: [], serial: [], pwm: [], vars: {}, devices: [], devicesRecorded: false,
    horizon: HORIZON_MS };
  const lastIntent = new Map();
  const serialBytes = [];
  if (adapter.onSerial) adapter.onSerial((b) => serialBytes.push({ tMs: Number(adapter.timeNs() / 1000000n), b }));

  adapter.attachBoard({
    setPin: (where, mode, high) => {
      const d = decl.get(String(where).toLowerCase());
      if (!d || mode !== 'pushpull') return;
      const intent = (high !== d.activeLow) ? 1 : 0;
      if (lastIntent.get(d.name) === intent) return;
      lastIntent.set(d.name, intent);
      trace.events.push({ tMs: Number(adapter.timeNs() / 1000000n), pin: d.name, level: intent });
    },
    advanceTo: () => {},
    readPin: (where) => {
      const s = stimFor(where);
      return s && s.level ? 1 : 0;
    },
    readAnalog: (where) => {
      const s = stimFor(where);
      return s && s.volts !== undefined ? s.volts : 0;
    },
  });

  // Advance in slices so time-dependent stimulus lands mid-run.
  for (let t = 0; t < HORIZON_MS; t += 50) adapter.advanceNs(50_000_000);

  let buf = '', t0 = null;
  for (const { tMs, b } of serialBytes) {
    const ch = String.fromCharCode(b);
    if (ch === '\n') { trace.serial.push({ tMs: t0 ?? tMs, line: buf }); buf = ''; t0 = null; }
    else if (ch !== '\r') { if (t0 === null) t0 = tMs; buf += ch; }
  }
  return trace;
}

// ---- corpus mode: the amplified gallery under the real emulators -------
const RETARGET_DEVICE = { nano: 'arduino-nano', pico: 'pico' };

function sweepStimulus(pins, adc) {
  // Same sweep the amplification harness uses (3%..85%, phase-staggered):
  // thresholds fire both ways, paired pots cross, buttons press mid-run.
  const stim = [];
  let ai = 0;
  for (const p of pins || []) {
    if (p.direction === 'analog') {
      const lo = adc.vref * 0.03, hi = adc.vref * 0.85;
      const off = ai * 250;
      stim.push({ tMs: 0, pin: p.name, volts: ai % 2 ? hi : lo });
      stim.push({ tMs: 900 + off, pin: p.name, volts: ai % 2 ? lo : hi });
      stim.push({ tMs: 1900 + off, pin: p.name, volts: ai % 2 ? hi : lo });
      ai++;
    }
    if (p.direction === 'input') {
      stim.push({ tMs: 0, pin: p.name, level: 0 });
      stim.push({ tMs: 700, pin: p.name, level: 1 });
      stim.push({ tMs: 1600, pin: p.name, level: 0 });
    }
  }
  return stim;
}

async function corpusMode(count, offset, ids = null) {
  // The vendored gallery can lag the source-of-truth (the computed
  // 'devices' lists landed in sb3-creator after lite's last example
  // vendoring); EXAMPLES_DIR points at a fresh checkout when needed.
  const root = process.env.EXAMPLES_DIR ||
    join(dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'scratch-gui', 'examples');
  const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'));
  const entries = (Array.isArray(index) ? index : index.examples || [])
    .filter((e) => e.files && e.files.program && Array.isArray(e.devices));
  const pairs = [];
  const hostOnly = new Set();
  for (const e of entries) {
    // `devices` is COMPUTED and claims chips for programs that bind nothing,
    // which the emitter compiles as HOST C — see bindsHardware() and D-CORPUS1.
    // Pairing those with a microcontroller measures the harness's own input.
    let src = '';
    try { src = readFileSync(join(root, e.files.program), 'utf8'); } catch { /* counted below */ }
    const isDevice = bindsHardware(src);
    for (const [devName, retargetId] of Object.entries(RETARGET_DEVICE)) {
      if (!e.devices.includes(retargetId)) continue;
      if (isDevice) pairs.push({ e, devName, retargetId });
      else hostOnly.add(e.id);
    }
  }
  // Never silently. A harness that drops work without saying so reports on a
  // corpus it did not walk.
  if (hostOnly.size) {
    console.log(`corpus: skipped ${hostOnly.size} host-only programs that CLAIM a device ` +
      `target but bind no PIN/PORT/PART/LEDCUBE/CHIP (D-CORPUS1, owner sb3-creator): ` +
      `${[...hostOnly].slice(0, 5).join(', ')}${hostOnly.size > 5 ? ', …' : ''}`);
  }
  // Explicit anchors (a deterministic regression set) bypass the rotation:
  // named ids run EVERY time, both devices, so a defect on them cannot hide by
  // simply not being sampled today. That is the one hole a rotating-sample gate
  // has — it cannot tell "fixed" from "not sampled", the same family as a moved
  // skip: the number looks fine because the question stopped being asked.
  let sample, start = 0, wrapped = false;
  if (ids && ids.length) {
    const want = new Set(ids);
    sample = pairs.filter((p) => want.has(p.e.id));
    const missing = ids.filter((id) => !pairs.some((p) => p.e.id === id));
    if (missing.length) {
      console.log(`cases: NO eligible pair for ${missing.join(', ')} — host-only, refused ` +
        `retarget, or unknown id; an anchor that vanishes is stated, not silent`);
    }
    console.log(`cases: running ${sample.length} anchored pair(s) of ${ids.length} id(s): ${ids.join(', ')}`);
  } else {
    // Wrapped, and never empty — see scripts/corpus-sample.mjs for why that is
    // its own module with its own gate.
    ({ sample, start, wrapped } = wrappedSample(pairs, count, offset));
    console.log(`corpus: ${pairs.length} eligible pairs, running ${sample.length} from offset ${start}` +
      (wrapped ? ` (wrapped from ${offset})` : ''));
  }
  let bad = false;
  for (const { e, devName, retargetId } of sample) {
    const label = `${e.id} -> ${devName}`;
    try {
      const src = readFileSync(join(root, e.files.program), 'utf8');
      const r = SB3Creator.retargetPseudocode(src, retargetId);
      if (!r.ok) { console.log(`${label}: SKIP retarget (${r.reasons[0]})`); continue; }
      const dev = DEVICE[devName];
      const creator = new SB3Creator();
      creator.parse(r.pseudocode);
      const stimulus = sweepStimulus(creator.project.stc.pins, dev.adc);
      const ref = interpretTrace(creator.project, { horizonMs: HORIZON_MS, stimulus, adc: dev.adc });
      if (ref.unsupported.length) { console.log(`${label}: SKIP referee (${[...new Set(ref.unsupported)][0]})`); continue; }
      if (ref.pwm.length) { console.log(`${label}: SKIP pwm (duty recording not built yet — stated, not silent)`); continue; }
      // The same for tones: the device recorder sees a TONE pin as raw edges and
      // produces no tone events, so a referee tone list can never agree.
      if ((ref.tones || []).length) { console.log(`${label}: SKIP tone (tone recording not built yet — stated, not silent)`); continue; }
      const c = creator.generateC(undefined, { debug: true });
      // The mirror of `SKIP referee`. Where the referee refuses a block it cannot
      // model, the EMITTER marks an operation it cannot lower for this target by
      // emitting a literal `0` with the source text left in a comment:
      //
      //     s0_stringOne = 0 /* Sensor value:  */;
      //     bw_print_num(0 /* stringOne join (read sensor) */);
      //
      // Strings and `join` do not exist on the device targets — the same idiom
      // D26 records for list operations. So `arduino-08-string-addition` prints
      // "0" on the device and "Sensor value: 31" in the referee, on BOTH nano and
      // pico, and no agreement is possible: the referee models Scratch semantics
      // correctly and the device cannot execute them. Comparing them measures a
      // documented limitation, not a defect — the same category error as pairing
      // a host program with a chip.
      //
      // Stated, never silent: the reason names the count and the first marker, so
      // a program that STARTS lowering to zeroes shows up here rather than
      // arriving later as an inexplicable value mismatch.
      const unlowered = c.match(/\b0 \/\* [^*]* \*\//g) || [];
      if (unlowered.length) {
        console.log(`${label}: SKIP emitter (${unlowered.length} operation(s) do not lower on ` +
          `${dev.target} — first: ${unlowered[0].slice(0, 48)})`);
        continue;
      }
      const out = await compile(c, dev.target);
      const actual = runUnderEmulator(dev, creator, out, stimulus);
      // Do not compare a dimension this recorder cannot produce. Stated, not
      // dropped: an unmeasured dimension reported as agreement is the same lie
      // as reporting it as failure.
      const unrecorded = !actual.devicesRecorded && (ref.devices || []).length > 0;
      const refCmp = unrecorded ? { ...ref, devices: [] } : ref;
      const cmp = compareTraces(compareWindow(refCmp), compareActual(compareWindow(refCmp), actual), { tolMs: 5, serialMsPerByte: dev.serialMsPerByte });
      // WHAT vs WHEN. A disagreement about what the program did — a level, a
      // serial line, an event count, a pwm duty — is an emitter defect and
      // fails. A disagreement only about WHEN is the referee-vs-device gap
      // measured on 2026-09-04 and neither side's bug: interpretTrace charges
      // nothing for walking the blocks, a real MCU pays per loop pass, and the
      // size tracks the program's inner loop rather than the chip (0 ms/s on
      // 01-blink, ~9.95 on three PWM/motor programs, 21.50 on
      // 20-shift-register-binary — see D-CORPUS1).
      //
      // Before this split the gate was all-or-nothing, so nine benign timing
      // divergences kept it switched off and it covered nothing at all. Skew is
      // REPORTED, with its numbers, so a change in it is visible to a reader
      // even though it does not fail the run.
      if (!cmp.findings) {
        // A vendored trace-oracle too old to classify. Fail closed: treat every
        // disagreement as semantic rather than let the gate quietly stop
        // failing because the vendor lagged.
        console.log(`${label}: ${cmp.ok ? 'AGREE' : 'DIFF'} (no classification — vendored oracle predates findings)` +
          (cmp.ok ? '' : '\n  ' + cmp.diffs.slice(0, 3).join('\n  ')));
        if (!cmp.ok) bad = true;
      } else {
        const cadence = serialCadenceKnown(e.id, cmp.findings, refCmp, actual);
        const semantic = cmp.findings.filter((f) => f.kind !== 'time'
          && !(cadence && /^serial /.test(f.text) && (f.kind === 'value' || f.kind === 'count')));
        const skew = cmp.findings.filter((f) => f.kind === 'time');
        const verdict = semantic.length ? 'DIFF' : (skew.length || cadence ? 'SKEW' : 'AGREE');
        if (unrecorded) {
          console.log(`  note: ${ref.devices.length} referee device-model events not compared ` +
            `(this recorder captures pin edges and serial, not device state)`);
        }
        console.log(`${label}: ${verdict} (${actual.events.length} ev, ${actual.serial.length} ser` +
          (skew.length ? `, ${skew.length} timing` : '') + (cadence ? ', serial cadence' : '') + ')' +
          (semantic.length ? '\n  ' + semantic.slice(0, 3).map((f) => f.text).join('\n  ') : '') +
          (cadence && !semantic.length ? `\n  serial values differ only by cadence on a passthrough ` +
            `(same readings, drifted lines) — WHEN not WHAT [known: ${e.id}]` : '') +
          (skew.length && !semantic.length && !cadence ? `\n  skew: ${skew[0].text}` : ''));
        if (semantic.length) bad = true;
      }
    } catch (err) {
      console.log(`${label}: ERROR ${String(err.message || err).slice(0, 140)}`);
      bad = true;
    }
  }
  return bad;
}

/**
 * Print BOTH traces for one gallery pair, side by side, and compare nothing.
 *
 * This exists because the comparator's diff list is not the measurement — it is
 * the comparator's opinion about the measurement. `compareTraces` reports the
 * first three disagreements PAST its tolerance, so an accumulating error is
 * only ever visible from the point where it crosses the threshold, and reads
 * exactly like a constant offset. That misfiled D-CORPUS1 twice: once as "a
 * constant +6 ms, not a drift" (it is a 1 % drift) and once as "two signatures
 * pointing in opposite directions" (there is one cause). Both corrections came
 * from looking at the two sides directly, which took one command and should not
 * have taken two wrong filings first.
 *
 *   node scripts/oracle-differential.mjs explain 24-pwm-fade nano
 */
async function explainMode(exId, devName) {
  const root = process.env.EXAMPLES_DIR ||
    join(dirname(fileURLToPath(import.meta.url)), '..', 'packages', 'scratch-gui', 'examples');
  const index = JSON.parse(readFileSync(join(root, 'index.json'), 'utf8'));
  const entries = (Array.isArray(index) ? index : index.examples || []);
  const e = entries.find((x) => x.id === exId);
  if (!e) throw new Error(`no such example: ${exId} (ids come from examples/index.json)`);
  const dev = DEVICE[devName];
  if (!dev) throw new Error(`no such device: ${devName} (one of ${Object.keys(DEVICE).join(', ')})`);
  const retargetId = RETARGET_DEVICE[devName];

  const src = readFileSync(join(root, e.files.program), 'utf8');
  if (!bindsHardware(src)) {
    console.log(`${exId} binds no PIN/PORT/PART/LEDCUBE/CHIP — it is a HOST program and is not paired with a chip (D-CORPUS1).`);
    return;
  }
  const r = SB3Creator.retargetPseudocode(src, retargetId);
  if (!r.ok) { console.log(`retarget refused: ${r.reasons[0]}`); return; }
  const creator = new SB3Creator();
  creator.parse(r.pseudocode);
  const stimulus = sweepStimulus(creator.project.stc.pins, dev.adc);
  const ref = interpretTrace(creator.project, { horizonMs: HORIZON_MS, stimulus, adc: dev.adc });
  const out = await compile(creator.generateC(undefined, { debug: true }), dev.target);
  const actual = runUnderEmulator(dev, creator, out, stimulus);

  console.log(`${exId} -> ${devName}: ref ${ref.events.length} events, actual ${actual.events.length}`);
  // Per pin, and with leading OFFs dropped, because that is what compareTraces
  // compares — printing the raw lists instead invites the reader to "find" a
  // one-event shift the comparator has already accounted for.
  const byPin = (evs) => {
    const m = new Map();
    for (const ev of evs) { if (!m.has(ev.pin)) m.set(ev.pin, []); m.get(ev.pin).push(ev); }
    for (const [, l] of m) while (l.length && l[0].level === 0) l.shift();
    return m;
  };
  const R = byPin(ref.events), A = byPin(actual.events);
  for (const pin of new Set([...R.keys(), ...A.keys()])) {
    const a = R.get(pin) || [], b = A.get(pin) || [];
    console.log(`  ${pin}: ref ${a.length}, actual ${b.length}`);
    // HEAD AND TAIL, not just the head. A flat cap of 12 hid the only thing
    // worth seeing on 02-dimmer -> pico, where the first twelve rows agree to
    // the millisecond and the traces diverge at the END — the same shape as
    // reading a comparator's first three diffs and inferring what the whole
    // disagreement looks like. A drift is visible from the head; a truncation
    // is only visible from the tail.
    const n = Math.min(a.length, b.length);
    const rows = n <= 24 ? [...Array(n).keys()]
      : [...Array(12).keys(), null, ...[...Array(12).keys()].map((k) => n - 12 + k)];
    for (const i of rows) {
      if (i === null) { console.log(`    …  ${n - 24} rows elided  …`); continue; }
      const d = b[i].tMs - a[i].tMs;
      console.log(`    [${String(i).padStart(3)}] ref ${String(a[i].tMs).padStart(6)}=${a[i].level}` +
        `  actual ${String(b[i].tMs).padStart(6)}=${b[i].level}  delta ${d >= 0 ? '+' : ''}${d}` +
        (a[i].level !== b[i].level ? '  <- LEVEL differs' : ''));
    }
    // And what the shorter list is missing, which no aligned row can show.
    const longer = a.length > b.length ? 'ref' : (b.length > a.length ? 'actual' : null);
    if (longer) {
      const extra = (a.length > b.length ? a : b).slice(n);
      console.log(`    ${longer} continues past the other with ${extra.length} more: ` +
        extra.slice(0, 4).map((e) => `${e.tMs}=${e.level}`).join(' ') + (extra.length > 4 ? ' …' : ''));
    }
  }
}

const only = process.argv[2];
if (only === 'explain') {
  await explainMode(process.argv[3], process.argv[4] ?? 'nano');
  process.exit(0);
}
if (only === 'corpus') {
  const bad = await corpusMode(Number(process.argv[3] ?? 10), Number(process.argv[4] ?? 0));
  process.exit(bad ? 1 : 0);
}
if (only === 'cases') {
  // Deterministic anchor set: the named example ids, both devices, every run.
  //   node scripts/oracle-differential.mjs cases arduino-sk-p14-serial-pot …
  const bad = await corpusMode(0, 0, process.argv.slice(3));
  process.exit(bad ? 1 : 0);
}
let failed = false;
for (const [devName, dev] of Object.entries(DEVICE)) {
  if (only && devName !== only) continue;
  for (const [progName, tpl] of Object.entries(PROGRAMS)) {
    const src = `${dev.header}\n${tpl(dev.pins)}`;
    const stimulus = STIMULUS[progName] || [];
    try {
      const creator = new SB3Creator();
      creator.parse(src);
      if (creator.warnings.length) throw new Error(`parse: ${creator.warnings[0]}`);
      const ref = interpretTrace(creator.project, { horizonMs: HORIZON_MS, stimulus, adc: dev.adc });
      if (ref.unsupported.length) throw new Error(`referee refuses: ${[...new Set(ref.unsupported)]}`);
      const c = creator.generateC(undefined, { debug: true });
      const out = await compile(c, dev.target);
      const actual = runUnderEmulator(dev, creator, out, stimulus);
      const r = compareTraces(compareWindow(ref), compareActual(compareWindow(ref), actual), { tolMs: 5, serialMsPerByte: dev.serialMsPerByte });
      console.log(`${devName}/${progName}: ${r.ok ? 'AGREE' : 'DIFF'}` +
        ` (${actual.events.length} events, ${actual.serial.length} serial)` +
        (r.ok ? '' : '\n  ' + r.diffs.slice(0, 4).join('\n  ')));
      if (!r.ok) failed = true;
    } catch (e) {
      console.log(`${devName}/${progName}: ERROR ${String(e.message || e).slice(0, 160)}`);
      failed = true;
    }
  }
}
process.exit(failed ? 1 : 0);
