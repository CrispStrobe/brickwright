// SPDX-License-Identifier: BSD-3-Clause
// WASI_SDK_PATH=/path/to/wasi-sdk BW_ELECTRON_MATRIX=1 node --test \
//   --test-name-pattern 'wasm32-wasi starter-piano' test/basic-electron-compiled-matrix.test.mjs
// Omit --test-name-pattern for all 152 builds. Use one compiler request
// at a time, as in the editor. The source worker needs no build service.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';

async function play (session, input) {
    try {
        let index = 0, reply = {};
        for (let stops = 0; stops < 1000; ++stops) {
            const frame = await session.resume('continue', reply);
            if (frame.reason === 'end') {
                assert.equal(index, input.length, 'Program ended before reading all sample keys');
                assert.ok(frame.instructions > 0 && frame.electron.pixels.length > 0);
                return {instructions: frame.instructions, bytes: [...frame.memory.slice(0x72, 0x74)]};
            }
            if (frame.reason === 'slice') {
                reply = {};
                continue;
            }
            assert.equal(frame.reason, 'input', frame.message);
            if (frame.event.mode === 'wait') reply = {elapsedCs: frame.event.remainingCs};
            else {
                assert.ok(index < input.length, 'Unexpected extra keyboard wait');
                reply = {input: input[index++], elapsedCs: 1};
            }
        }
        assert.fail('Starter exceeded 1,000 live stops');
    } finally {
        session.stop();
    }
}

if (process.env.BW_ELECTRON_MATRIX === '1') {
    const [{default: workshops}, {buildCrispBasicWasm}, {createCrispBasicWasmServer},
        {createAssemblySession}, {createCompiledElectronSession}] = await Promise.all([
        import('../overlay/scratch-gui/src/lib/code-example-electron.js'),
        import('../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js'),
        import('../services/crispbasic-wasm/server.mjs'),
        import('../packages/crisp-basic/src/assembler/session.mjs'),
        import('../packages/crisp-basic/src/assembler/compiled-session.mjs')
    ]);
    assert.equal(workshops.length, 76);
    assert.equal(new Set(workshops.map(row => row.id)).size, 76);
    const server = createCrispBasicWasmServer();
    test.before(async () => {
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
    });
    test.after(() => server.close());
    const build = (source, target, {signal}) => buildCrispBasicWasm(source, target, {
        signal, assembler: 'nmos6502', endpointURL: `http://127.0.0.1:${server.address().port}/compile`
    });

    for (const workshop of workshops) {
        const source = workshop.source + '\n'; // Same final newline as the Code gallery.
        const input = workshop.assemblyInput;
        let expected;
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            test(target + ' ' + workshop.id, {timeout: 60000}, async () => {
                expected ??= await play(await createAssemblySession(source, {machine: 'electron', live: true}), input);
                const result = await play(createCompiledElectronSession(source, {target, build}), input);
                assert.deepEqual(result, expected);
            });
        }
    }
} else {
    test.skip('Set BW_ELECTRON_MATRIX=1 to compile all Electron Starter listings on both targets', () => {});
}
