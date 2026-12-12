import fs from 'node:fs';
import { loadImage, runBasic } from './cpc.mjs';
const img = loadImage(process.argv[2]);
console.log('image bytes', img.bytes.length, 'mark', img.mark.toString(16));
const r = runBasic(img, fs.readFileSync(process.argv[3], 'latin1'));
process.stdout.write(r.out);
console.log('intervals', r.intervals);
