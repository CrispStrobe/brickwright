// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {mountCompiledWasiDisplay} from '../overlay/scratch-gui/src/lib/compiled-wasi-display.js';
import {codeLanguageRoutes, compiledWasmDisplayFor} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

test('the matrix lists Wasm as an application file on Scratch Stage', () => {
    for (const [language, id, profile, mode] of [
        ['basic', 'crispbasic-wasm-file', 'crispbasic-sdl', 'graphics'],
        ['cowgol', 'cowgol-wasi-file', undefined, 'console']
    ]) {
        assert.equal(compiledWasmDisplayFor(language, null, profile), mode);
        assert.equal(codeLanguageRoutes(language, null).find(route => route.id === id)?.kind, 'artifact');
        assert.equal(compiledWasmDisplayFor(language, 'pico', profile), null);
        assert.equal(codeLanguageRoutes(language, 'pico').some(route => route.id === id), false);
    }
});

test('compiled graphics retain the original VDU bytes in Controller', async () => {
    let closed = false, disposed = false, finish;
    const finished = new Promise(resolve => { finish = resolve; });
    const updates = [];
    const session = mountCompiledWasiDisplay(new Uint8Array(), {
        vdu: true,
        onFinish: finish,
        mount: initial => {
            assert.deepEqual(initial, {vdu: true, console: false, output: ''});
            return {update: event => updates.push(event), close: () => { closed = true; }};
        },
        load: async () => ({
            createCompiledWasmSession: () => ({
                run: async (_program, {onStdout, onStderr}) => {
                    onStdout(Uint8Array.of(19, 0, 0x80));
                    onStderr(new TextEncoder().encode('diagnostic'));
                    return {exitCode: 0};
                },
                dispose: async () => { disposed = true; }
            })
        })
    });
    assert.equal(await finished, 'diagnostic');
    assert.deepEqual(Array.from(updates[0].output, char => char.charCodeAt(0)), [19, 0, 128]);
    assert.equal(disposed, true);
    assert.equal(closed, false);
    session.dispose();
    assert.equal(closed, true);
});

test('Stop during the lazy Worker load revokes the Controller run', async () => {
    const notices = [];
    let closed = 0, provideRuntime;
    const runtime = new Promise(resolve => { provideRuntime = resolve; });
    const session = mountCompiledWasiDisplay(new Uint8Array(), {
        vdu: false,
        onFinish: message => notices.push(message),
        mount: initial => {
            assert.deepEqual(initial, {vdu: false, console: true, output: ''});
            return {update: assert.fail, close: () => { closed++; }};
        },
        load: () => runtime
    });
    session.stop();
    provideRuntime({createCompiledWasmSession: () => assert.fail('obsolete worker')});
    await new Promise(resolve => setImmediate(resolve));
    session.dispose();
    assert.deepEqual(notices, ['Wasm application stopped.']);
    assert.equal(closed, 1);
});
