// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {controlKim1Machine, createKim1Machine, stepKim1Machine} from 'bw-board/kim1-machine.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {buildCompactC} from '../packages/crisp-basic/src/compiler-compact-targets.mjs';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';

const profile = 'source:kim1';
const lessons = examplesForCode.filter(example => matchesCodeExampleScope(example, {
    machine: 'kim1', language: 'basic', basicProfile: profile
}));
const expected = {
    banner: 'KIM-1 BASIC READY', sum: 'TOTAL 15', countdown: '6\r\n4\r\n2\r\n0', hex: '2000',
    bits: '1\r\n0', bytes: '35\r\n69', range: 'NEGATIVE\r\n7', repeat: '64',
    minimum: '-2', table: '1\r\n2\r\n4\r\n8\r\n16', bar: '#####', capacity: 'PAGES 4\r\nLEFT 1'
};
const compile = lesson => prepareCompiledBasic({source: lesson.source, device: 'kim1', filename: lesson.id + '.bas',
    baseURL: 'https://unused.invalid/', loadCompiler: () => ({compileSource})});

test('KIM-1 offers the BASIC source exporter alongside the trainer and scopes twelve lessons to it', async () => {
    assert.deepEqual(codeLanguageRoutes('basic', 'kim1', {remoteToolchains: false}), [{
        id: profile, label: 'CrispBASIC · Expanded KIM-1 (C89 source)', kind: 'export', runnable: false, available: true
    }]);
    assert.ok(codeLanguageRoutes('kim1', 'kim1').some(route => route.available));
    assert.equal(lessons.length, 12);
    assert.equal(new Set(lessons.map(lesson => lesson.source)).size, 12);
    assert.deepEqual(new Set(lessons.map(lesson => lesson.id.slice('basic-kim1-'.length))), new Set(Object.keys(expected)));
    for (const lesson of lessons) {
        const result = await compile(lesson);
        assert.equal(result.target, 'kim1');
        assert.match(result.c, /^\/\* CrispBASIC C89 target: kim1 \*\//);
    }
});

const cl65 = process.env.CL65 || 'cl65';
test('all twelve exported BASIC listings execute in the expanded KIM-1 monitor', {
    skip: spawnSync(cl65, ['--version']).status !== 0 && 'cc65 toolchain unavailable'
}, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'bw-kim1-basic-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    for (const lesson of lessons) {
        const sourcePath = join(directory, lesson.id + '.c');
        const output = join(directory, lesson.id + '.hex');
        await writeFile(sourcePath, (await compile(lesson)).c);
        await buildCompactC({sourcePath, output, target: 'kim1', cc: cl65});
        const machine = createKim1Machine();
        const pump = (pattern, offset = 0) => {
            const deadline = machine.cpu.cycles + 8_000_000;
            while (machine.running && !machine.error && machine.cpu.cycles < deadline) {
                stepKim1Machine(machine);
                if (pattern.test(machine.ttyOutput.slice(offset))) return;
            }
            assert.fail(`${lesson.id}: ${machine.error || machine.ttyOutput}`);
        };
        controlKim1Machine(machine, 'useBrickwrightRom');
        controlKim1Machine(machine, 'setTty', {enabled: true, baud: 300});
        pump(/KIM>$/);
        assert.equal(controlKim1Machine(machine, 'loadProgram', await readFile(output, 'ascii')), true);
        const start = machine.ttyOutput.length;
        controlKim1Machine(machine, 'sendTty', '2000 G');
        pump(/\r\nKIM>$/, start);
        const name = lesson.id.slice('basic-kim1-'.length);
        assert.equal(machine.ttyOutput.slice(start), `2000 \r\n2000 D8G${expected[name]}\r\n\r\nKIM>`, lesson.id);
    }
});
