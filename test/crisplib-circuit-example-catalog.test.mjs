// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {codeExampleStage} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {codeExampleSurfaces, groupCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {circuitGalleryExample} from '../overlay/scratch-gui/src/lib/example-bench.js';

test('CrispLib Circuit checks are discoverable as editable Code examples', async () => {
    const rows = codeExampleStage.filter(example => example.crispLibCircuit);
    assert.equal(rows.length, 151);
    assert.equal(new Set(rows.map(example => example.id)).size, rows.length);
    assert.equal(groupCodeExamples(rows, example => example.title.en).length, 31);
    for (const row of rows) {
        assert.equal(row.machine, 'arduino-uno');
        assert.ok(codeExampleSurfaces(row).includes('circuit'));
        assert.ok(row.source.trim());
        assert.ok(row.title.en.includes('CrispLib'));
        const path = new URL(`../overlay/scratch-gui/static/code-examples/${row.circuitPath}`, import.meta.url);
        const fixture = JSON.parse(await readFile(path, 'utf8'));
        assert.ok(fixture.parts.some(part => part.kind === 'arduino_uno'));
        if (row.id.endsWith('-bus-held')) {
            assert.ok(!fixture.parts.some(part => part.id === 'sclR' || part.id === 'sdaR'));
        }
    }
});

test('the Circuit gallery serves all five native W65C22 SPI and I²C ROMs', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const prefix = 'crisplib-via-spi-sensors';
    const languages = new Set(['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']);
    const rows = index.filter(row => row.id.startsWith(`${prefix}-`));
    assert.equal(rows.length, languages.size);
    for (const row of rows) {
        const language = row.id.slice(prefix.length + 1);
        assert.ok(languages.delete(language));
        const example = circuitGalleryExample(row);
        assert.deepEqual(example.targets, ['eater6502']);
        assert.equal(example.files.circuit, `${prefix}/circuit.json`);
        assert.equal(example.files.rom, `${prefix}/${language}.bin`);
        const rom = await readFile(new URL(example.files.rom, root));
        assert.equal(rom.length, 32768);
    }
});
