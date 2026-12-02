// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import readCowgol, {generateCowgol} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-retro.js';
import {createCodeDocument, restoreCodeDocumentState, serializeCodeDocument} from
    '../overlay/scratch-gui/src/lib/code-source-document.js';
import {importGuiDependency} from './helpers/bw-integrated.mjs';

const expected = {
    'cowgol-message': ['Hello from Cowgol'],
    'cowgol-sum': ['42'],
    'cowgol-counter': ['8'],
    'cowgol-difference': ['18'],
    'cowgol-multiply': ['16'],
    'cowgol-negative': ['-15'],
    'cowgol-branch': ['below limit'],
    'cowgol-loop': ['3', '2', '1'],
    'cowgol-accumulate': ['15'],
    'cowgol-use-two-values': ['9', '6']
};

test('the checked Cowgol examples load as SB3 and execute on the actual Scratch VM', async () => {
    const {default: VM} = await importGuiDependency('scratch-vm/src/index.js');
    const lessons = examples.filter(example => Object.hasOwn(expected, example.id));
    assert.equal(lessons.length, Object.keys(expected).length);
    for (const lesson of lessons) {
        const conversion = readCowgol(lesson.source);
        assert.equal(conversion.ok, true, `${lesson.id}: ${conversion.reasons}`);
        const creator = new SB3Creator();
        creator.parse(conversion.pseudocode);
        assert.deepEqual(creator.warnings, [], lesson.id);
        const vm = new VM();
        const said = [];
        try {
            vm.runtime.currentStepTime = 1000 / 30;
            vm.runtime.on('SAY', (_target, type, message) => {
                if (type === 'say' && message !== '') said.push(String(message));
            });
            await vm.loadProject(Buffer.from(await (await creator.generateSB3()).arrayBuffer()));
            vm.greenFlag();
            for (let frame = 0; frame < 100 && vm.runtime.threads.length; frame++) vm.runtime._step();
            assert.deepEqual(said, expected[lesson.id], lesson.id);
        } finally {
            vm.quit();
        }
    }
});

test('checked conversion preserves source and rejects unsupported Cowgol before producing a program', () => {
    const source = 'include "unreviewed.coh";\nbw_print_number(42);\n';
    const refused = readCowgol(source);
    assert.equal(refused.ok, false);
    assert.equal(refused.pseudocode, '');
    const document = createCodeDocument({lang: 'cowgol', code: source, target: null});
    const reopened = JSON.parse(serializeCodeDocument(document));
    assert.equal(restoreCodeDocumentState(reopened).buffers.cowgol, source);

    const creator = new SB3Creator();
    creator.parse('WHEN flag clicked:\n  say "round trip"\n');
    const converted = generateCowgol(creator.project);
    assert.equal(converted.ok, true);
    assert.match(readCowgol(converted.cowgol).pseudocode, /say "round trip"/);
});

test('the checked in-app Cowgol examples compiles and prints on both CP/M profiles', async () => {
    const [{createCowgolWasmToolchain}, {compileCowgol}, {runCpmProgram}] = await Promise.all([
        import('../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js'),
        import('../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js'),
        import('../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js')
    ]);
    const bundledBase = new URL('../overlay/scratch-gui/src/lib/cowgol-wasm/dist/', import.meta.url).href;
    const local = createCowgolWasmToolchain({bundledBase});
    for (const example of examples.filter(item => Object.hasOwn(expected, item.id))) {
        for (const target of ['z80-cpm', 'i8080-cpm']) {
            const source = target === 'z80-cpm' ?
                example.source.replace('include "cowgol.coh";\n', '') : example.source;
            const {bytes, route} = await compileCowgol(source, target, {
                local, fetcher: () => assert.fail('expected the bundled Cowgol toolchain')
            });
            assert.equal(route, 'wasm');
            const result = await runCpmProgram({bytes, maxSteps: 8_000_000});
            assert.equal(result.terminated, true, example.id);
            assert.equal(result.exitCode, 0, example.id);
            assert.deepEqual(result.screen.trim().split(/\r?\n/), expected[example.id], `${example.id}/${target}`);
        }
    }
});
