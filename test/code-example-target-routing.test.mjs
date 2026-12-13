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
    assert.equal(library.codeExampleForSelection(example, 'stage', 'microbit', 'micropython'), example);
    assert.equal(library.codeExampleForSelection(example, 'microbit', null, 'micropython').language, 'micropython');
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
