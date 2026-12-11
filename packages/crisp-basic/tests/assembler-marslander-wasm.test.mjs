// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';
import {createCompiledElectronSession} from '../src/assembler/compiled-session.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';

for (const [target, lang] of [['wasm32-wasi', 'en'], ['wasm32-brickwright', 'de']]) {
    test(target + ' · inspect MARSLANDER before CALL, edit gravity in flight and replay both landings', async t => {
        const {source} = expandedWorkshops.find(w => w.id === 'marslander' && w.lang === lang);
        const dir = await mkdtemp(join(tmpdir(), 'cb-flight-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        const output = join(dir, 'flight.wasm'), sourcePath = join(dir, 'flight.c');
        await writeFile(sourcePath, compileSource(source, {target, assembler: 'nmos6502', debug: true}).c);
        await buildCompiledC({target, output, sourcePath});
        const bytes = await readFile(output);
        const open = (listing = source) => {
            const session = createCompiledElectronSession(listing, {target, debug: true, build: original => {
                assert.equal(original, source);
                return {target, bytes};
            }});
            t.after(() => session.stop());
            return session;
        };
        const play = async (session, input, options = {}) => {
            let frame = await session.resume('continue', {input, ...options});
            for (let i = 0; i < 50 && frame.reason === 'slice'; i++) frame = await session.resume('continue', options);
            return frame;
        };
        const game = open();
        assert.equal((await play(game)).reason, 'input');
        const coast = await play(game, 'F1');
        assert.equal(coast.reason, 'input');
        assert.deepEqual([...coast.memory.slice(0x74, 0x7b)], [16, 5, 0, 0, 5, 2, 0]);
        assert.match(String.fromCharCode(...coast.screen.cells), /m\/s +51\.84 +51\.84/);
        assert.equal(coast.instructions, 211);
        const burn = await play(game, '2');
        assert.equal(burn.reason, 'input');
        assert.deepEqual([...burn.memory.slice(0x74, 0x7b)], [104, 4, 0, 0, 0, 1, 1]);
        assert.match(String.fromCharCode(...burn.screen.cells), /m\/s +45\.12 +45\.12/);
        assert.equal(burn.instructions - coast.instructions, 298);
        const line = label => source.split('\n').indexOf(label) + 1;
        const before = await play(game, 'RN', {lines: [line('CALL flight%')]});
        assert.equal(before.reason, 'breakpoint');
        assert.equal(before.variables['labDown%'], '1212');
        assert.equal(before.variables['cpuDown%'], '1200');
        const first = await game.resume('step');
        assert.equal(first.lastStep.text, 'STA $7A');
        const edited = source.replace('ADC #12', 'ADC #6');
        const patched = await game.resume('patch', {source: edited});
        assert.equal(patched.reason, 'patch');
        assert.deepEqual(patched.event, first.event);
        assert.equal(patched.event.step.source.line, line('STA &7A'));
        const saved = await game.resume('checkpoint');
        game.stop();
        const restored = open(edited);
        const replay = await restored.resume('restore', saved);
        assert.equal(replay.reason, 'restored');
        assert.deepEqual(replay.event, first.event);
        const write = await play(restored, '', {watches: [0x74]});
        assert.equal(write.reason, 'write');
        assert.equal(write.memory[0x74], 1206 & 255);
        const after = await play(restored, '', {lines: [line('IF labDiff%=0 THEN')]});
        assert.equal(after.reason, 'breakpoint');
        assert.equal(after.variables['cpuDown%'], '1206');
        assert.equal(after.variables['labDown%'], '1212');
        const shown = await play(restored);
        assert.equal(shown.reason, 'input');
        assert.ok(String.fromCharCode(...shown.screen.cells).includes(
            lang === 'de' ? 'Erster Unterschied in Takt 1' : 'First difference at tick 1'));
        assert.equal((await play(restored, 'Q')).reason, 'end');
    });
}
