// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import examples from '../overlay/scratch-gui/src/lib/code-example-arcade-pseudocode.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {runProgram} from './helpers/bw-vm.mjs';

test('all four Arcade machine selections run twelve distinct screen examples', async () => {
    for (const [machine, lessons] of Map.groupBy(examples, example => example.machine)) {
        assert.equal(lessons.length, 12, machine);
        const frames = new Set();
        for (const example of lessons) {
            assert.ok(examplesForCode.includes(example), example.id);
            assert.ok(matchesCodeExampleScope(example, {language: 'pseudocode', machine}), example.id);
            assert.ok(!matchesCodeExampleScope(example, {language: 'pseudocode', machine: 'stage'}), example.id);
            const run = await runProgram(example.source, {frames: 60, storage: true});
            try {
                assert.equal(run.creator.project.stc?.device, machine, example.id);
                assert.deepEqual(run.creator.warnings, [], example.id);
                assert.deepEqual(run.errors, [], example.id);
                const frame = run.vm.runtime.bwArcadeDeviceState?.sceneFrame?.pixels;
                assert.equal(frame?.length, 160 * 120, example.id);
                assert.ok(new Set(frame).size >= 2, example.id);
                frames.add(createHash('sha256').update(Buffer.from(frame)).digest('hex'));
            } finally {
                run.vm.quit();
            }
        }
        assert.equal(frames.size, 12, machine);
    }
});
