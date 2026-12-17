#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {avrWiredReplayFactory} from './lib/crisplib-avr-wired-replay.mjs';
import {circuitGalleryExample, resolveExampleBench} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {crispLibExampleGallery, resolveCrispLibGalleryChoice} from '../overlay/scratch-gui/src/lib/crisplib-example-gallery.js';

const native = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
const read = path => readFile(new URL(path, native), 'utf8');
const entries = JSON.parse(await read('index.json')).map(circuitGalleryExample).filter(Boolean);
const gallery = crispLibExampleGallery(entries, []);
const card = gallery.find(({id}) => id === 'crisplib-max7219-chain');
assert.ok(card);
const expectedReports = [0, -1, -1, 0, 2, -1, 2, -1, -1, -1, -1, -1, -1, ...Array(10).fill(0), 2];
const complete = new RegExp(`^(?:[ 	]*-?\\d+[ 	]*\\r?\\n){${expectedReports.length}}`);

for (const device of ['arduino-uno', 'arduino-nano']) {
    for (const variant of ['ack-basic', 'cowgol', 'crispbasic', 'logo', 'pascal']) {
        const selected = resolveCrispLibGalleryChoice(card, {device, variant: variant === 'crispbasic' ? 'basic' : variant});
        assert.ok(selected.example, selected.error);
        assert.equal(selected.example.id, `crisplib-avr-max7219-chain-${variant}`);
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
            const context = `${device} ${variant} ${label}`;
            const {board, output} = await replay(fixture, {
                complete, deadlineMs: 750,
                wiredPins: ['D10', 'D11', 'D13'], observe: () => () => {}
            });
            assert.deepEqual(output.trim().split(/\s+/).map(Number), expectedReports, `${context} UART`);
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
