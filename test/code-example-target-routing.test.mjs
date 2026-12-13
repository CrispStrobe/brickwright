// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import * as library from '../overlay/scratch-gui/src/lib/code-example-library.js';

test('a refused hardware retarget does not turn a board source into a host source', () => {
    const example = {machine: 'pico', language: 'python', source: 'import machine', transformRefused: {Pico: 'Unsupported'}};
    assert.deepEqual(library.codeExampleMachines(example), []);
    assert.equal(library.matchesCodeExampleScope(example, {machine: 'stage'}), false);
});

test('an explicit refusal takes priority over a declared stage alias', () => {
    const example = {machine: 'scratch-stage', transformRefused: {Stage: 'Unsupported'}};
    assert.equal(library.matchesCodeExampleScope(example, {machine: 'in-app'}), false);
});

test('a catalog recipe using machine as its authored target requires an alternate bench', () => {
    const example = {machine: 'pico', devices: ['arduino-uno'], files: {program: 'demo.bw'}};
    assert.deepEqual(library.codeExampleMachines(example), ['pico']);
});

test('the device field is preferred over the order of alternate devices', () => {
    const example = {device: 'pico', devices: ['arduino-uno', 'pico']};
    assert.equal(library.resolveCodeExampleTarget(example, null, null), 'pico');
});

test('Python editor aliases follow the selected interpreter, including the host', () => {
    const example = {language: 'python', machines: ['stage', 'microbit'], source: 'print(42)'};
    assert.equal(library.codeExampleForSelection(example, 'stage', 'microbit', 'micropython').example, example);
    assert.equal(library.codeExampleForSelection(example, 'microbit', null, 'micropython').example.language, 'micropython');
});

test('the library retains an ASM recipe with an unduplicated destination', () => {
    const example = {language: 'asm', machines: ['i8086', 'i80386']};
    const hasStarter = (_, machine) => machine === 'i8086';
    assert.equal(library.codeExampleDuplicatesAsmStarter(example, null, hasStarter), false);
    assert.equal(library.codeExampleDuplicatesAsmStarter(example, 'i8086', hasStarter), true);
    assert.equal(library.codeExampleDuplicatesAsmStarter(example, 'i80386', hasStarter), false);
});

test('catalog grouping keeps separate source editions even when they share an ID', () => {
    const example = {id: 'listing', language: 'basic', sourceLocale: 'en', resource: {edition: 'one', asset: 'demo.bas'}};
    const other = {...example, resource: {...example.resource, edition: 'two'}};
    const translated = {...example, sourceLocale: 'de'};
    assert.deepEqual(library.groupCodeExamples([example, other, translated, {...example}], () => 'Demo')[0].variants,
        [example, other, translated]);
});

for (const [language, alternative, current] of [
    ['python', 'micropython', null],
    ['python', 'micropython', 'stage'],
    ['micropython', 'python', 'stage']
]) {
    test(`an explicit ${alternative} filter routes a dual-target example from ${current || 'no machine'} to its shared interpreter`, () => {
        const example = {language, machines: ['stage', 'microbit'], source: 'print(42)'};
        assert.equal(library.matchesCodeExampleScope(example, {language: alternative}), true);
        assert.deepEqual(library.codeExampleForSelection(example, null, current, alternative, true),
            {example: {...example, language: alternative}, machine: 'microbit'});
        assert.deepEqual(library.codeExampleForSelection(example, null, current, alternative),
            {example, machine: null});
    });
}

test('All machines hides recipes whose only declared destination refused the retarget', () => {
    const example = {machine: 'pico', language: 'python', source: 'import machine', transformRefused: {Pico: 'Unsupported'}};
    assert.equal(library.matchesCodeExampleScope(example, {}), false);
    assert.equal(library.matchesCodeExampleScope({...example, machines: ['microbit']}, {}), true);
    assert.equal(library.matchesCodeExampleScope({origin: 'cad', language: 'pseudocode'}, {}), true);
});

test('legacy x86 machine aliases share the canonical target in filtering and routing', () => {
    const example = {authored: '8088', machines: ['i8086', '8086'], files: {program: 'demo.bw'}};
    assert.deepEqual(library.codeExampleMachines(example), ['i8086']);
    assert.equal(library.matchesCodeExampleScope(example, {machine: 'i8086'}), true);
    assert.equal(library.resolveCodeExampleTarget(example, '8086', 'z80'), 'i8086');
});
