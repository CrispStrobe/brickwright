// node compact/bench/run-bench.mjs [compact/build/cpc] [--json]   (needs BW_CHIPS)
import { loadImage, runBasic, CPU_HZ } from '../harness/cpc.mjs';
import { programs, published } from './programs.mjs';
const arg = process.argv[2];
const dir = arg && !arg.startsWith('--') ? arg : new URL('../build/cpc', import.meta.url).pathname;
const img = loadImage(dir);
const res = {};
for (const [name, src] of Object.entries(programs)) {
  const r = runBasic(img, src + '\nRUN\n');
  if (!r.intervals.length || /error|range|TIMEOUT/i.test(r.out)) throw new Error(name + ': ' + r.out);
  res[name] = r.intervals[0];
}
if (process.argv.includes('--json')) console.log(JSON.stringify(res));
else for (const [k, t] of Object.entries(res)) {
  const pub = published.CPC[k];
  console.log(k.padEnd(24), String(t).padStart(10), 'ticks', (t / CPU_HZ).toFixed(2).padStart(7), 's', pub ? `  Locomotive ${pub}s  x${(t / CPU_HZ / pub).toFixed(1)}` : '');
}
