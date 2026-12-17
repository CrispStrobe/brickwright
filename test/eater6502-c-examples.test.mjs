// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {extract6502Machine} from 'bw-board/m6502-extract.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope, galleryExamplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';

for (const machine of ['eater6502', 'w65c02']) test(`${machine} exposes twelve distinct cc65 examples on its C run profile`, () => {
    const language = 'c';
    const runProfile = 'bw-run-direct-c';
    // The Eater board also offers the packaged ACK compiler and hosted LLVM-MOS.
    const routes = codeLanguageRoutes(language, machine, {remoteToolchains: true});
    assert.deepEqual(routes.map(route => route.id),
        machine === 'eater6502' ? ['direct-c', 'ack:eater65c02', 'llvm-mos'] : ['direct-c']);
    const examples = galleryExamplesForCode.filter(example => matchesCodeExampleScope(example, {machine, language, runProfile}));
    assert.equal(examples.length, 12);
    for (const key of ['id', 'source']) assert.equal(new Set(examples.map(example => example[key])).size, 12);
    for (const locale of ['en', 'de']) {
        assert.equal(new Set(examples.map(example => example.title[locale])).size, 12);
        assert.ok(examples.every(example => example.title[locale].trim().length > 0));
    }
    for (const example of examples) {
        assert.equal(example.runProfile, runProfile);
        assert.deepEqual(example.routes, ['direct-c']);
        assert.equal(example.circuitId, 'eater6502-blink');
        assert.equal(matchesCodeExampleScope(example, {machine: 'z80', language, runProfile}), false);
        assert.equal(matchesCodeExampleScope(example, {machine, language: 'asm', runProfile}), false);
    }
});

test('the C examples use the existing eight-LED bench with its VIA at $6000', () => {
    const filename = new URL('../overlay/scratch-gui/examples/eater6502-blink/circuit.json', import.meta.url);
    const circuit = JSON.parse(readFileSync(filename, 'utf8'));
    const layout = extract6502Machine(circuit);
    assert.ok(layout.ok, layout.reasons.join('; '));
    assert.deepEqual(layout.chips.map(({kind, at}) => [kind, at]), [['via', 0x6000]]);
    assert.ok(layout.regions.some(region => region.kind === 'rom' && region.start === 0x8000 && region.end === 0xffff));
    assert.equal(circuit.parts.filter(part => /^led[0-7]$/.test(part.id) && part.kind === 'led').length, 8);
});
