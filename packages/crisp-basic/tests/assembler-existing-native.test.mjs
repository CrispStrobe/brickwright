// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';

// Cross-checked with NASM and GNU as. Compare memory in fetch order, including
// the immediate bits, the backward branch and the return instruction.
function loopBytes(n) {
    switch (target.name) {
    case 'linux-x64':
        return [0xb9, n, 0, 0, 0, 0x31, 0xc0, 0x83, 0xc0, 7, 0xff, 0xc9, 0x75, 0xf9, 0xc3];
    case 'linux-arm64':
        return [(n << 5 & 255) | 1, n >> 3, 0x80, 0x52, 0, 0, 0x80, 0x52,
            0, 0x1c, 0, 0x11, 0x21, 4, 0, 0x71, 0xc1, 0xff, 0xff, 0x54, 0xc0, 3, 0x5f, 0xd6];
    case 'linux-armv7':
        return [n, 0x10, 0xa0, 0xe3, 0, 0, 0xa0, 0xe3,
            7, 0, 0x80, 0xe2, 1, 0x10, 0x51, 0xe2, 0xfc, 0xff, 0xff, 0x1a, 0x1e, 0xff, 0x2f, 0xe1];
    default:
        throw new Error('Missing assembler vector for ' + target.name);
    }
}

// Only execute an explicitly matched Linux listing. The macOS SDL suite
// uses a separate mapping and executable-page transition on Apple Silicon.
if (target.platform === 'linux') {
    for (const [n, result] of [[6, 42], [9, 63]]) {
        test(`${target.name} native two-pass assembly and USR with n%=${n}`, async t => {
            const file = new URL(`../examples/assembler/native/${target.name}.bas`, import.meta.url);
            const source = (await readFile(file, 'utf8')).replace('n%=6', 'n%=' + n);
            const session = createNativeSession(nativeOptions());
            t.after(() => session.dispose());
            const actual = await session.run(source, {timeoutMs: 10_000});
            assert.equal(actual.status, 'completed', JSON.stringify(actual.error));
            assert.equal(actual.text.trim(), String(result));

            const bytes = loopBytes(n);
            const buffer = target.elfClass === 1 ? 'code%' : 'code%%';
            const probe = source.replace(/END\s*$/, `FOR i%=0 TO ${bytes.length - 1}\nPRINT ${buffer}?i%\nNEXT\nEND`);
            const observed = await session.run(probe, {timeoutMs: 10_000});
            assert.equal(observed.status, 'completed', JSON.stringify(observed.error));
            assert.deepEqual(observed.text.trim().split(/\s+/), [result, ...bytes].map(String));
        });
    }
}
