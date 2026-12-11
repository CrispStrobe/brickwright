import fs from 'node:fs';
import { loadImage, runBasic, flatProfile } from './cpc.mjs';
const dir = process.argv[2];
const img = loadImage(dir);
const prof = {};
const r = runBasic(img, fs.readFileSync(process.argv[3], 'latin1'), { profile: prof });
process.stdout.write(r.out);
console.log('intervals', r.intervals);
for (const [k, v] of flatProfile(dir, prof).slice(0, 25)) console.log(String(v).padStart(6), k);
