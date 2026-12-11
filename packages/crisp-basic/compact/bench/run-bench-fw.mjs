// node compact/bench/run-bench-fw.mjs [compact/build/cpc-fw] [--json] [--only NAME,...]
// Timings of the benchmark programs on the firmware-hosted build (cpc-fw),
// booted on a CPC firmware (needs BW_CHIPS and CPC_FIRMWARE, see
// harness/cpc-fw.mjs). The program is typed on the emulated keyboard; the
// time is the emulated time between the two hal_mark() calls that bracket
// RUN, found in 20 us steps (so +-20 us), including the firmware's
// interrupts (keyboard scan, sound, timers) as on a real CPC.
import { boot, loadFwImage } from '../harness/cpc-fw.mjs';
import { programs, published } from './programs.mjs';
const arg = process.argv[2];
const dir = arg && !arg.startsWith('--') ? arg : new URL('../build/cpc-fw', import.meta.url).pathname;
const oi = process.argv.indexOf('--only');
const only = oi > 0 ? process.argv[oi + 1].split(',') : null;
const img = loadFwImage(dir);
const STEP_US = 20, MAX_US = 300e6;

function bench(src) {
  const m = boot(img);
  try {
    if (!m.untilWaiting(500)) throw new Error('no Ready prompt');
    for (const line of src.split('\n')) { m.type(line + '\n'); if (!m.untilWaiting()) throw new Error('timeout typing'); }
    const s = m.out.length;
    m.type('RUN');
    const { M, h } = m;
    M._bw_set_breakpoint(h, img.mark);
    M._bw_key_down(h, 13);
    const marks = [];
    let t = 0, down = true;
    while (marks.length < 2 && t < MAX_US) {
      M._bw_exec(h, STEP_US); t += STEP_US;
      if (M._bw_stopped(h)) marks.push(t);
      if (down && t >= 60000) { M._bw_key_up(h, 13); down = false; }
    }
    if (marks.length < 2) throw new Error('no second hal_mark');
    if (down) M._bw_key_up(h, 13);
    // the output after the run (collected at hal_putc again): no error message
    M._bw_set_breakpoint(h, img.putc);
    m.untilWaiting();
    return { us: marks[1] - marks[0], tail: Buffer.from(m.out.slice(s)).toString('latin1') };
  } finally { m.destroy(); }
}

const res = {};
for (const [name, src] of Object.entries(programs)) {
  if (only && !only.includes(name)) continue;
  const r = bench(src);
  if (/error|range|Break/i.test(r.tail)) throw new Error(name + ': ' + r.tail);
  res[name] = r.us / 1e6;
}
if (process.argv.includes('--json')) console.log(JSON.stringify(res));
else for (const [k, s] of Object.entries(res)) {
  const pub = published.CPC[k];
  console.log(k.padEnd(24), s.toFixed(3).padStart(8), 's', pub ? `  Locomotive ${pub}s  x${(s / pub).toFixed(2)}` : '');
}
