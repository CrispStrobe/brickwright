// SPDX-License-Identifier: BSD-3-Clause
// Writes fixtures/hello.bbc.bin (copied into each run as hello.bbc; a tracked
// .bbc would join the text-source corpus gate): a small tokenized BBCSDL program (token bytes
// from the pinned bbmain.c table) and prints its detokenized text.
//   node validation/ide-e2e-20261204/make-hello.mjs validation/ide-e2e-20261204/fixtures/hello.bbc.bin
import {writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {decodeInterpreterSource} from '../../src/detokenize.mjs';
const T = {OSCLI: 0xFF, REM: 0xF4, PRINT: 0xF1, GCOL: 0xE6, CIRCLE: 0x01, FILL: 0x03, OPENOUT: 0xAE, CLOSE: 0xD9, WAIT: 0x0B, QUIT: 0x06};

export function makeHello(remarkSuffix = '') {
  const lines = [
    [10, [T.REM, ' hello: a tokenized program for the IDE e2e runs' + remarkSuffix]],
    [20, [T.PRINT, ' "Hello from CHAIN"']],
    [30, [T.GCOL, ' 1:', T.CIRCLE, ' ', T.FILL, ' 640,512,150']],
    [40, ['F%=', T.OPENOUT, '(@dir$+"chained.txt"):', T.PRINT, '#F%,"chained "+@dir$:', T.CLOSE, '#F%']],
    [45, [T.OSCLI, ' "SCREENSAVE """+@dir$+"chained.bmp"""']],
    [50, [T.WAIT, ' 300']],
    [60, [T.QUIT, ' 7']]];
  const out = [];
  for (const [n, parts] of lines) {
    const body = Buffer.concat(parts.map(p => typeof p === 'number' ? Buffer.from([p]) : Buffer.from(p, 'latin1')));
    out.push(Buffer.from([body.length + 4, n & 255, n >> 8]), body, Buffer.from([13]));
  }
  out.push(Buffer.from([0, 0xff, 0xff]));
  return Buffer.concat(out);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const bytes = makeHello();
  writeFileSync(process.argv[2], bytes);
  console.log(decodeInterpreterSource(bytes));
}
