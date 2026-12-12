import { loadImage, runBasic } from './cpc.mjs';
const img = loadImage(process.argv[2]);
const progs = {
  empty: '10 FOR I=1 TO 1000:NEXT',
  assign: '10 FOR I=1 TO 1000:X=I:NEXT',
  add: '10 FOR I=1 TO 1000:X=I+I:NEXT',
  mul: '10 FOR I=1 TO 1000:X=I*I:NEXT',
  div: '10 FOR I=1 TO 1000:X=I/3:NEXT',
  const2: '10 FOR I=1 TO 1000:X=2:NEXT',
  bench_a: '10 FOR I=1 TO 1000:X=X+I*2:NEXT',
};
const base = {};
for (const [k, p] of Object.entries(progs)) {
  const r = runBasic(img, p + '\nRUN\n');
  console.log(k.padEnd(8), (r.intervals[0] / 1000).toFixed(0).padStart(7), 'ticks/iter');
}
