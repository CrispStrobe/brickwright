// SPDX-License-Identifier: BSD-3-Clause
// WASI_SDK_PATH=/path/to/wasi-sdk BW_ELECTRON_MATRIX=1 node --test \
//   --test-name-pattern 'wasm32-wasi starter-piano' test/basic-electron-compiled-matrix.test.mjs
// Omit --test-name-pattern for all 152 builds. Add BW_ELECTRON_DEBUG=1
// to break at USR and step back into BASIC in each Expanded listing.
// The loopback service runs one build at a time, as in the editor.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';

async function play (open, input, starter, replay = false, debug = false) {
    // Every Expanded workshop has an editable USR, sometimes in a procedure
    // or function. Use the physical editor line (also for colon statements).
    const mixed = replay && debug;
    const site = mixed && starter.source.split('\n').findIndex(line => line.includes('USR(extra%)')) + 1;
    if (mixed) assert.ok(site);
    let lines = mixed ? [site] : [];
    let session = await open();
    try {
        let index = 0, reply = {};
        for (let stops = 0; stops < 1000; ++stops) {
            const frame = await session.resume('continue', replay ? {...reply, lines, watches: [0x72]} : reply);
            if (frame.reason === 'breakpoint') {
                assert.deepEqual(lines, [frame.event.line]);
                assert.equal(frame.event.kind, 'basic');
                assert.ok(Number(frame.variables['extra%']) > 0);
                const array = Object.entries(frame.arrays).find(([, entry]) => entry.partial);
                if (array) {
                    const [name, {bounds}] = array;
                    const cell = await session.resume('inspect', {element: {name, indices: bounds}});
                    assert.equal(typeof cell.arrayCell.value, 'string', name);
                }
                lines = [];
                reply = {};
                continue;
            }
            if (frame.reason === 'write') {
                assert.ok(replay);
                assert.deepEqual(lines, [], 'Reached the 6502 before the BASIC breakpoint');
                assert.equal(frame.memory[0x72], frame.lastStep.before.a);
                const {checkpoint} = await session.resume('checkpoint');
                session.stop();
                session = await open();
                const restored = await session.resume('restore', {checkpoint});
                assert.deepEqual(restored, {...frame, reason: 'restored'});
                if (mixed) {
                    const cpu = await session.resume('step');
                    assert.equal(cpu.reason, 'cpu');
                    assert.equal(cpu.instructions, frame.instructions + 1);
                    const next = await session.resume('basic');
                    assert.equal(next.reason, 'basic');
                    assert.equal(next.lastStep.text, 'RTS');
                    assert.equal(next.event.kind, 'basic');
                }
                replay = false;
                reply = {};
                continue;
            }
            if (frame.reason === 'end') {
                assert.equal(index, input.length, 'Program ended before reading all sample keys');
                assert.ok(frame.instructions > 0 && frame.electron.pixels.length > 0);
                assert.ok(!replay, 'No watched write to &72');
                const state = starter.finish(frame);
                const choice = starter.id.includes('-intro-') && frame.variables['starter$'];
                return {instructions: frame.instructions, bytes: [...frame.memory.slice(0x72, 0x74)], state, choice};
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
    const [{lessons, run}, {prepareStarter, starterFile, validStarterFile},
        {buildCrispBasicWasm}, {createCrispBasicWasmServer},
        {createAssemblySession}, {createCompiledElectronSession}] = await Promise.all([
        import('./helpers/electron-starter.mjs'),
        import('../overlay/scratch-gui/src/lib/basic-electron-starter-state.js'),
        import('../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js'),
        import('../services/crispbasic-wasm/server.mjs'),
        import('../packages/crisp-basic/src/assembler/session.mjs'),
        import('../packages/crisp-basic/src/assembler/compiled-session.mjs')
    ]);
    assert.equal(lessons.length, 76);
    assert.equal(new Set(lessons.map(row => row.id)).size, 76);
    const server = createCrispBasicWasmServer();
    test.before(async () => {
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
    });
    test.after(() => server.close());
    const debug = process.env.BW_ELECTRON_DEBUG === '1';
    const build = (source, target, {signal, assembler, debug: requested}) => buildCrispBasicWasm(source, target, {
        signal, assembler, debug: requested, endpointURL: `http://127.0.0.1:${server.address().port}/compile`
    });
    const exchange = state => {
        const file = JSON.parse(JSON.stringify(starterFile(state, 0)));
        assert.ok(validStarterFile(file));
        assert.deepEqual(file.state, state);
        return file;
    };

    for (const {source, id, assemblyInput: input} of lessons) {
        const name = id.slice('basic-electron6502-'.length);
        const [, activity, language] = name.split('-');
        const expanded = name.endsWith('-expanded');
        const clean = prepareStarter(lessons, source, {compiled: true});
        assert.equal(Boolean(clean.starterData), expanded && !['clock', 'dodgems', 'intro'].includes(activity), name);
        const scenarios = [];
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            test(target + ' ' + name, {timeout: 60000}, async () => {
                // For each of the 16 record layouts, load an independent
                // other-language file before testing a reset on the same
                // module. CLOCK, DODGEMS and INTRO carry their own state.
                if (!scenarios.length) {
                    if (clean.starterData) {
                        const other = activity + (language === 'en' ? '-de-' : '-en-') + 'expanded';
                        const seed = exchange(run(other, input).state);
                        assert.ok(seed.state[activity]);
                        scenarios.push({seed});
                    }
                    scenarios.push({seed: {}});
                }
                let artifact;
                for (const trial of scenarios) {
                    const reference = prepareStarter(lessons, source, trial.seed);
                    trial.expected ??= await play(() => createAssemblySession(reference.source, {
                        machine: 'electron', live: true, starterData: reference.starterData
                    }), input, reference);
                    const starter = prepareStarter(lessons, source, {...trial.seed, compiled: true});
                    assert.equal(starter.id, id);
                    if (clean.starterData) assert.equal(starter.starterData[0], Number(Boolean(trial.seed.state)));
                    const open = () => createCompiledElectronSession(starter.source, {
                        target, debug, starterData: starter.starterData,
                        build: (listing, requested, options) => {
                            assert.equal(listing, clean.source);
                            assert.equal(requested, target);
                            assert.equal(Boolean(options.debug), debug);
                            return artifact ??= build(listing, requested, options);
                        }
                    });
                    const result = await play(open, input, starter, expanded, debug);
                    assert.deepEqual(result, trial.expected);
                    if (expanded) exchange(result.state);
                }
            });
        }
    }
} else {
    test.skip('Set BW_ELECTRON_MATRIX=1 to compile all Electron Starter listings on both targets', () => {});
}
