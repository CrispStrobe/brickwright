#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {circuitGalleryExample, resolveExampleBench} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {crispLibExampleGallery, resolveCrispLibGalleryChoice} from '../overlay/scratch-gui/src/lib/crisplib-example-gallery.js';
import {microbitWiredReplayFactory} from './lib/crisplib-microbit-wired-replay.mjs';
import {stm32WiredReplayFactory} from './lib/crisplib-stm32-wired-replay.mjs';

const native = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const read = (file, encoding) => readFile(new URL(file, native), encoding);
const catalog = JSON.parse(await read('index.json', 'utf8'));
const entries = catalog.map(circuitGalleryExample).filter(Boolean);
const card = crispLibExampleGallery(entries, crispLibCircuitExamples()).find(({id}) => id === 'crisplib-max7219-chain');
assert.equal(card?.variants.length, 5);
const complete = /^BUS(?:[ -]OK| +0 *)\r?\n/m;
const near = {digits: [0, 0, 0, 0, 0, 0, 0, 2], intensity: 4, shutdown: false};
const far = {digits: [65, 0, 0, 0, 0, 0, 0, 1], intensity: 2, shutdown: false};
const off = {digits: Array(8).fill(0), intensity: 0, shutdown: true};

const boards = [
    ['microbit', 'microbit-v2', 'nrf52833', 'hex'],
    ['stm32f030', 'stm32', 'stm32f030', 'bin'],
    ['stm32g030', 'stm32g030', 'stm32g030', 'bin']
];
for (const [device, family, chip, extension] of boards) {
    for (const variant of card.variants) {
        const sourceLanguage = variant.codeExample.language;
        const language = sourceLanguage === 'basic' ? 'crispbasic' : sourceLanguage;
        const id = 'crisplib-' + family + '-max7219-chain-' + language;
        const selected = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
        assert.equal(selected.example?.id, id, selected.error);
        assert.equal(selected.example.firmwareChip, chip);
        assert.ok(selected.example.files.rom.endsWith('/' + language + '.' + extension));
        const bench = resolveExampleBench(selected.example, device);
        assert.ok(bench.path, bench.error);
        const fixture = JSON.parse(await read(bench.path, 'utf8'));
        const disconnected = {...fixture, wires: fixture.wires.filter(({id}) => id !== 'matrix-dout-far-din')};
        assert.equal(disconnected.wires.length, fixture.wires.length - 1);
        const image = await read(selected.example.files.rom);
        const replay = device === 'microbit' ? await microbitWiredReplayFactory(image) : stm32WiredReplayFactory(device, image);
        for (const [label, wired, expectedFar] of [['connected', fixture, far], ['open DOUT', disconnected, off]]) {
            const {board, output} = await replay(wired, {complete, deadlineMs: 750, wiredPins: ['PA2', 'PA3', 'PA5']});
            assert.match(output, complete);
            const panels = ['matrix', 'far'].map(id => {
                const {digits, intensity, shutdown} = board.getDeviceState(id);
                return {digits: [...digits], intensity, shutdown};
            });
            assert.deepEqual(panels, [near, expectedFar], id + ' ' + label);
            console.log(device, language, label, 'passed');
        }
    }
}
