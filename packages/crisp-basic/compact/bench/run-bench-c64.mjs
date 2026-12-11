// node compact/bench/run-bench-c64.mjs [compact/build/c64] [--json] [--only NAME,...]
// C64 timings of the benchmark programs (needs BW_CHIPS and C64_ROMS, see
// harness/c64.mjs). Times are PAL CPU ticks between the hal_mark() calls that
// bracket RUN, including KERNAL interrupts and VIC-II DMA, as on a real C64.
import { loadImage, runBasic, CPU_HZ } from '../harness/c64.mjs';
import { programs, published } from './programs.mjs';
const arg = process.argv[2];
const dir = arg && !arg.startsWith('--') ? arg : new URL('../build/c64', import.meta.url).pathname;
const oi = process.argv.indexOf('--only');
const only = oi > 0 ? process.argv[oi + 1].split(',') : null;
const img = loadImage(dir);
const res = {};
for (const [name, src] of Object.entries(programs)) {
  if (only && !only.includes(name)) continue;
  const r = runBasic(img, src + '\nRUN\n');
  if (!r.intervals.length || /error|range|TIMEOUT/i.test(r.out)) throw new Error(name + ': ' + r.out);
  res[name] = r.intervals[0];
}
if (process.argv.includes('--json')) console.log(JSON.stringify(res));
else for (const [k, t] of Object.entries(res)) {
  const pub = published.C64[k];
  console.log(k.padEnd(24), String(t).padStart(10), 'ticks', (t / CPU_HZ).toFixed(2).padStart(7), 's', pub ? `  CBM BASIC V2 ${pub}s  x${(t / CPU_HZ / pub).toFixed(2)}` : '');
}
