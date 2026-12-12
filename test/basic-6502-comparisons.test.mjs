// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {lesson, lessons, run} from './helpers/electron-starter.mjs';
import {prepareStarter, starterFile, validStarterFile} from '../overlay/scratch-gui/src/lib/basic-electron-starter-state.js';
import {createAssemblySession} from '../packages/crisp-basic/src/assembler/session.mjs';

// The pre-comparison gallery as delivered in #2666, including the final LF.
const previous = {
    'marslander-en': 'e0e2e262feb2aa29ef4ffbd12fca2b1ef9f22846987be639966a719fc6db5313',
    'marslander-de': 'e6da8461b1c1551c85effe37238e2e14c6c5b7129ae429b3bff7ce349a7f88c5',
    'dodgems-en': '74527ef8696a6472b6124d31069d4ca52ccefb057ba41eee6a7e92e3c7dd0963',
    'dodgems-de': '2073b99cebee207abb74ded1d72f278737bc2397b40932beba51800eb662d589',
    'biorhythms-en': '2b633a885912f98091c5c14df09116b39d7bf46e6c481d16afd9ec0d83b9f5af',
    'biorhythms-de': '38747091643f507b31868ea32601b48be65383a2f47a0979e044b827c5ba4c03'
};

test('the six superseded listings remain eligible for explicit checkpoint restore only', async t => {
    assert.equal(lessons.filter(row => row.previousSource).length, 6);
    for (const [name, digest] of Object.entries(previous)) {
        const {id, previousSource: original, source} = lesson(name + '-expanded');
        assert.equal(createHash('sha256').update(original).digest('hex'), digest);
        assert.notEqual(original, source);
        assert.equal(prepareStarter(lessons, original).id, undefined);
        const resume = text => prepareStarter(lessons, text, {id});
        assert.equal(resume(original).id, id);
        assert.throws(() => resume(original + 'REM extra\n'), /does not match/);
        assert.throws(() => resume(original.replace('STA &72', 'STA &73')), /does not match/);
        assert.throws(() => resume(lesson(name.replace(/-(en|de)$/, name.endsWith('-en') ? '-de' : '-en') +
            '-expanded').previousSource), /does not match/);
        const key = name.split('-')[0];
        const [input, from, to] = {
            dodgems: ['W', 'EOR #0', 'EOR #2'],
            marslander: ['FN', 'ADC #12', 'ADC #6'],
            biorhythms: ['\n', 'ADC #18', 'ADC #19']
        }[key];
        const edited = original.replace(from, to);
        assert.notEqual(edited, original);
        const old = prepareStarter([{id, source: original}], original);
        const open = data => createAssemblySession(data.source, {machine: 'electron', live: true, starterData: data.starterData});
        const before = await open(old);
        t.after(() => before.stop());
        const watches = [key === 'marslander' ? 0x7a : 0x72];
        let frame = await before.resume('continue', {input, watches});
        while (frame.reason === 'slice') frame = await before.resume('continue', {watches});
        assert.equal(frame.reason, 'write', name);
        const patch = await before.resume('patch', {source: old.adapt(edited)});
        assert.equal(patch.reason, 'patch', patch.message);
        const saved = await before.resume('checkpoint');
        before.stop();
        const after = await open(resume(edited));
        t.after(() => after.stop());
        const restored = await after.resume('restore', saved);
        assert.equal(restored.reason, 'restored', name);
        assert.deepEqual(restored.event, patch.event);
        assert.deepEqual(restored.memory, patch.memory);
        after.stop();
    }
});

test('paired experiments leave the ordinary project records intact in both languages', () => {
    for (const lang of ['en', 'de']) {
        for (const [id, keys, call, value] of [
            ['dodgems', 'C2PQ', 'cpuHit%', 2],
            ['biorhythms', '\nF3PQ', 'wavePoint%', 133],
            ['marslander', 'FT2Q', 'chipState%', 1]
        ]) {
            const name = id + '-' + lang + '-expanded';
            const ordinary = id === 'biorhythms' ? '\nQ' : 'Q';
            const seed = run(name, ordinary).state;
            // Compare against a second ordinary launch. MARSLANDER increments
            // its run counter on entry even when the player exits immediately.
            const control = run(name, ordinary, {state: seed}).state;
            const {stop, state} = run(name, keys, {state: seed});
            assert.equal(stop.variables[call], value);
            assert.deepEqual(state[id], control[id]);
            assert.ok(validStarterFile(starterFile(state, 131071)));
        }
    }
});
