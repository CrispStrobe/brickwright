// SPDX-License-Identifier: BSD-3-Clause
// Every physical line of the locked IDE sources that contains a SYS
// statement, SYS() query or renderer handle, compiled alone on the native
// SDL route. A line can still refuse for a construct other than SYS; the
// diagnostic says which. Output: sys-lines.json next to this script.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {decodeInterpreterSource} from '../../../src/detokenize.mjs';
import {compileSource, CompileError} from '../../../src/compiler/index.mjs';
import {SourceError} from '../../../src/source.mjs';

const here = dirname(fileURLToPath(import.meta.url)), root = resolve(here, '../../..');
const lock = JSON.parse(readFileSync(join(root, 'ide/upstream.lock.json'), 'utf8'));
const checkout = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
const rows = [];
for (const file of lock.bbcSDL.files) {
    const bytes = execFileSync('git', ['-C', checkout, 'show', `${lock.bbcSDL.commit}:${file.path}`], {maxBuffer: 8 << 20});
    const lines = decodeInterpreterSource(bytes, {filename: file.path}).split('\n');
    lines.forEach((text, index) => {
        if (!/(^|[^A-Za-z"])SYS\b|@(hwnd|memhdc|hpal|hwo)%/.test(text.replace(/"[^"]*"/g, '""')) || /^\s*(REM|\\)/.test(text)) return;
        let outcome;
        try {
            compileSource(text + '\n', {filename: 'line.bas', allowNativeGraphics: true});
            outcome = {status: 'emitted-c'};
        } catch (error) {
            if (!(error instanceof CompileError) && !(error instanceof SourceError)) throw error;
            outcome = {status: 'refused', code: error.code, column: error.column, message: error.message.replace(/^line\.bas:\d+:\d+: /, '')};
        }
        rows.push({file: file.path, line: index + 1, text, ...outcome});
    });
}
const summary = {};
for (const row of rows) {
    const key = row.status === 'emitted-c' ? 'emitted-c' : row.code;
    summary[key] = (summary[key] ?? 0) + 1;
}
writeFileSync(join(here, 'sys-lines.json'), JSON.stringify({schemaVersion: 1, upstream: lock.bbcSDL.commit,
    scope: 'Each line compiled alone with allowNativeGraphics on native/native-bbcsdl', summary, rows}, null, 1) + '\n');
console.log(JSON.stringify(summary));
for (const row of rows.filter(r => r.code === 'unsupported-sys-call')) console.log(`${row.file}:${row.line}: ${row.message}`);
