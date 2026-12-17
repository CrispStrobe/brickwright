#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {avrWiredReplayFactory} from './lib/crisplib-avr-wired-replay.mjs';
import {circuitGalleryExample, resolveExampleBench} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {crispLibExampleGallery, resolveCrispLibGalleryChoice} from '../overlay/scratch-gui/src/lib/crisplib-example-gallery.js';

const native = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const read = path => readFile(new URL(path, native), 'utf8');
const entries = JSON.parse(await read('index.json')).map(circuitGalleryExample).filter(Boolean);
const gallery = crispLibExampleGallery(entries, crispLibCircuitExamples());
const card = gallery.find(({id}) => id === 'crisplib-max7219-chain');
assert.ok(card);
const complete = /\bBUS[ -]OK\b/;

const editableDevices = ['arduino-mega', 'pico', 'microbit', 'esp8266', 'stm32f030', 'stc89c52rc'];
assert.equal(card.variants.length, 5);
for (const variant of card.variants) {
    for (const device of editableDevices) {
        const selected = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
        assert.equal(selected.example, card, selected.error);
        assert.equal(selected.options.variant, variant.id);
        assert.match(variant.codeExample.source, /matrixpairrow/i);
    }
}
for (const device of ['arduino-uno', 'arduino-nano']) {
    for (const variant of card.variants) {
        const language = variant.codeExample.language === 'basic' ? 'crispbasic' : variant.codeExample.language;
        const selected = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
        assert.ok(selected.example, selected.error);
        assert.equal(selected.example.id, `crisplib-avr-max7219-chain-${language}`);
        const bench = resolveExampleBench(selected.example, device);
        assert.ok(bench.path, bench.error);
        const data = JSON.parse(await read(bench.path));
        assert.equal(data.parts.find(({id}) => id === 'avr').kind, device.replace('-', '_'));
        const replay = avrWiredReplayFactory(await read(selected.example.files.rom));
        const disconnected = {
            ...data,
            wires: data.wires.filter(({id}) => id !== 'matrix-dout-far-din')
        };
        assert.equal(disconnected.wires.length, data.wires.length - 1);
        for (const [label, fixture] of [['connected', data], ['open DOUT', disconnected]]) {
            const context = `${device} ${language} ${label}`;
            const {board, output} = await replay(fixture, {
                complete, deadlineMs: 750,
                wiredPins: ['D10', 'D11', 'D13'], observe: () => () => {}
            });
            assert.match(output, complete, `${context} UART`);
            const panels = ['matrix', 'far'].map(id => {
                const {digits, intensity, shutdown} = board.getDeviceState(id);
                return {digits, intensity, shutdown};
            });
            assert.deepEqual(panels, [
                {digits: [0, 0, 0, 0, 0, 0, 0, 2], intensity: 4, shutdown: false},
                label === 'connected'
                    ? {digits: [65, 0, 0, 0, 0, 0, 0, 1], intensity: 2, shutdown: false}
                    : {digits: Array(8).fill(0), intensity: 0, shutdown: true}
            ], context);
            console.log(`${context} passed`);
        }
    }
}
