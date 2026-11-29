// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import readCowgol, {generateCowgol} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-retro.js';
import {createCodeDocument, restoreCodeDocumentState, serializeCodeDocument} from
    '../overlay/scratch-gui/src/lib/code-source-document.js';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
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
    const lessons = examples.filter(example => example.language === 'cowgol');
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

test('Run as Blocks checks the editor receipt before starting the current Cowgol draft', async () => {
    const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const method = codeEditorMethod(importer, 'async runCowgolAsBlocks () {');
    const editor = new (new Function(`return class { ${method} }`)())();
    editor.state = {lang: 'cowgol'};
    editor.activeCode = () => 'bw_print_number(42);';
    editor.codeDevice = () => null;
    editor.L = {cowgolNoNativeRunnerHint: 'Choose Scratch stage'};
    editor.setState = patch => Object.assign(editor.state, patch);
    let runs = 0;
    editor.props = {vm: {greenFlag() { runs++; }}};
    editor.compile = async options => {
        assert.deepEqual(options, {strict: true, scratchExample: true});
        return {isCurrent: () => true};
    };
    await editor.runCowgolAsBlocks();
    assert.equal(runs, 1);
    editor.compile = async () => ({isCurrent: () => false});
    await editor.runCowgolAsBlocks();
    editor.compile = async () => { throw new Error('refused'); };
    await editor.runCowgolAsBlocks();
    assert.equal(runs, 1);
    editor.codeDevice = () => 'z80';
    editor.compile = () => assert.fail('hardware selection must not compile or run a Scratch program');
    await editor.runCowgolAsBlocks();
    assert.equal(editor.state.status, 'Choose Scratch stage');
    assert.equal(runs, 1);
});
