// node harness/profile-all.mjs build/prof-variant  -- flat PC-sampling profile per benchmark
import { loadImage, runBasic, flatProfile } from './cpc.mjs';
import { programs } from '../bench/programs.mjs';
const dir = process.argv[2];
const img = loadImage(dir);
const pick = (process.argv[3] || 'a FOR+arith (1000),b string concat (1000),c SIN+SQR (100),d GOSUB (1000),BM7').split(',');
for (const name of pick) {
  const prof = {};
  runBasic(img, programs[name] + '\nRUN\n', { profile: prof });
  console.log(`\n#### ${name}\n`);
  for (const [k, v] of flatProfile(dir, prof).slice(0, 12)) console.log(`- ${v}% ${k}`);
}
