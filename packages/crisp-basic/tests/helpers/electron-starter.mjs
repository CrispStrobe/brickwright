// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createNativeSession} from '../../index.mjs';
import {nativeOptions, runner} from '../native-test-target.mjs';

export const suiteRoot = new URL('../../examples/electron-starter/', import.meta.url);

export async function definitions(name) {
    assert.match(name, /^[a-z]+$/);
    const source = await readFile(new URL(`${name}.bas`, suiteRoot), 'utf8');
    const start = source.search(/^DEF PROCmain\b/m);
    assert.notEqual(start, -1, `${name}: missing main procedure`);
    return source.slice(start);
}

// Test the distributed BASIC procedures, never a duplicate JavaScript model.
export async function runBasic(t, name, body, {emulatedTimeoutMs = 10000, de = false} = {}) {
    const session = createNativeSession(nativeOptions());
    t.after(() => session.dispose());
    // The procedure harness replaces the listing header, including the initial language.
    const result = await session.run(`lang%=${de ? 1 : 0}\n${body}\nEND\n${await definitions(name)}`, {
        filename: `electron-starter-${name}-test.bas`, timeoutMs: runner ? emulatedTimeoutMs : 10000
    });
    assert.equal(result.status, 'completed', `${name}: ${JSON.stringify(result.error)}`);
    return result;
}
