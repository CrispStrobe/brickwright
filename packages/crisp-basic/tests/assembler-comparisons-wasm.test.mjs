// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';
import {comparisons} from '../examples/assembler/lab/comparisons.mjs';
import {createCompiledElectronSession} from '../src/assembler/compiled-session.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';

const cases = {
    dodgems: {
        first: 'STA &7A', edit: 'EOR #&02', read: 'cpuCell%', start: 82, reference: 101, answer: 63,
        samples: [['C1', 1, 85], ['2', 2, 85], ['3', 0, 164], ['P', 0, 164]]
    },
    biorhythms: {
        first: 'LDX &76', edit: 'ADC #136', read: 'waveCpu%', start: 0, reference: 128, answer: 136,
        samples: [['\nF1P', 93], ['2P', 113], ['3P', 133]]
    },
    terrain: {
        first: 'STA &8B', edit: 'ADC #&08', read: 'chipVx%', start: 575, reference: 544, answer: 552,
        samples: [['FT1', 3], ['2', 1], ['3', 3]]
    }
};

for (const [target, lang] of [['wasm32-wasi', 'en'], ['wasm32-brickwright', 'de']]) {
    for (const [id, spec] of Object.entries(cases)) {
        test(target + ' · ' + id + ' · compare, edit, restore and stop on the guest store', async t => {
            const {source} = expandedWorkshops.find(w => w.id === (id === 'terrain' ? 'marslander' : id) && w.lang === lang);
            const tour = comparisons[id];
            const dir = await mkdtemp(join(tmpdir(), 'cb-' + id + '-'));
            t.after(() => rm(dir, {recursive: true, force: true}));
            const output = join(dir, 'test.wasm'), sourcePath = join(dir, 'test.c');
            await writeFile(sourcePath, compileSource(source, {target, assembler: 'nmos6502', debug: true}).c);
            await buildCompiledC({target, output, sourcePath});
            const bytes = await readFile(output);
            function open(listing = source) {
                const session = createCompiledElectronSession(listing, {target, debug: true, build: original => {
                    assert.equal(original, source);
                    return {target, bytes};
                }});
                t.after(() => session.stop());
                return session;
            }
            async function play(session, input = '', options = {}) {
                let frame = await session.resume('continue', {input, ...options});
                for (let i = 0; i < 100 && frame.reason === 'slice'; i++) frame = await session.resume('continue', options);
                return frame;
            }
            const check = (state, name, value) => assert.equal(state.variables[name], String(value), name);
            const ordinary = open();
            assert.equal((await play(ordinary)).reason, 'input');
            for (const [keys, value, cell] of spec.samples) {
                const result = await play(ordinary, keys);
                assert.equal(result.reason, 'input');
                // Input stops expose the display and guest RAM. BASIC variables
                // are captured separately at the two statement breakpoints.
                const display = String.fromCharCode(...result.screen.cells);
                if (id === 'biorhythms') {
                    assert.ok(display.includes(value + '/' + value), display);
                    assert.match(display, /Max +1 px/);
                } else {
                    assert.equal(result.memory[id === 'terrain' ? 0x8a : 0x78], value, display);
                    if (cell !== undefined) assert.equal(result.memory[0x74], cell);
                    assert.match(display, /Both paths agree|Beide Wege stimmen/);
                }
            }
            ordinary.stop();
            const line = text => {
                const n = source.split('\n').indexOf(text) + 1;
                assert.ok(n, text);
                return n;
            };
            const game = open();
            const before = await play(game, tour.input, {lines: [line(tour.call)]});
            assert.equal(before.reason, 'breakpoint', before.message);
            check(before, tour.basic, spec.reference);
            check(before, spec.read, spec.start);
            const step = await game.resume('step');
            assert.equal(step.lastStep.text, spec.first.replace('&', '$'));
            const edited = source.replace('\n' + tour.edit + '\n', '\n' + spec.edit + '\n');
            assert.notEqual(edited, source);
            const patch = await game.resume('patch', {source: edited});
            assert.equal(patch.reason, 'patch', patch.message);
            assert.deepEqual(patch.event, step.event);
            const record = await game.resume('checkpoint');
            game.stop();
            const restored = open(edited);
            const replay = await restored.resume('restore', record);
            assert.equal(replay.reason, 'restored');
            assert.deepEqual(replay.event, step.event);
            const write = await play(restored, '', {watches: [tour.address]});
            assert.equal(write.reason, 'write');
            assert.equal(write.memory[tour.address], spec.answer & 255);
            const after = await play(restored, '', {lines: [line(tour.result)]});
            assert.equal(after.reason, 'breakpoint');
            check(after, tour.basic, spec.reference);
            check(after, spec.read, spec.answer);
            assert.equal((await play(restored, 'Q')).reason, 'end');
        });
    }
}
