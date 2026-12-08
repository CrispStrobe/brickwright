import {requestExampleHandoff} from '../overlay/scratch-gui/src/lib/example-bench.js';
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {codeExampleStage, crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {codeExampleSurfaces, groupCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {circuitGalleryExample} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {circuitExamplesWithArtwork} from '../overlay/scratch-gui/src/lib/gallery-artwork.js';
import {scopeAfter} from './helpers/js-scope.mjs';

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

test('the Circuit gallery packages the five Z80 COM images and their shared schematic', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const prefix = 'crisplib-z80-spi-sensors';
    const rows = index.filter(row => row.id.startsWith(`${prefix}-`));
    const languages = new Set(['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']);
    assert.equal(rows.length, languages.size);
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    for (const row of rows) {
        const language = row.id.slice(prefix.length + 1);
        assert.ok(languages.delete(language));
        const {targets, files} = circuitGalleryExample(row);
        assert.deepEqual(targets, ['z80']);
        assert.equal(files.circuit, `${prefix}/circuit.json`);
        assert.equal(files.rom, `${prefix}/${language}.com`);
        assert.ok((await readFile(new URL(files.rom, root))).length > 0);
        assert.equal(artwork.circuits[row.id].source, files.circuit);
        await readFile(new URL(artwork.circuits[row.id].artwork, artworkRoot));
    }
});

test('the Circuit gallery chip selector keeps the language and falls back to the authored variant', async () => {
    const gallery = crispLibCircuitExamples();
    const example = gallery.find(row => row.id === 'crisplib-pwm-stop');
    assert.ok(example.targets.includes('arduino-nano') && example.targets.includes('pico'));
    assert.equal(example.transformRefused.z80, 'Z80 uses a separate native port fixture');
    const source = await readFile(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx',
        import.meta.url), 'utf8');
    const load = new Function('window', 'CustomEvent', 'requestExampleHandoff',
        `return async function(ex, opts) ${scopeAfter(source, 'async loadExample (ex, opts)')}`);
    const requests = [];
    const host = {setState: () => {}};
    const open = load({dispatchEvent: event => {
        requests.push(event.detail);
        event.preventDefault();
        event.detail.onResult({ok: true});
        return false;
    }}, CustomEvent, requestExampleHandoff).bind(host);
    assert.deepEqual(await open(example), {ok: true});
    assert.equal(requests[0].example, example.variants[0].codeExample);
    const logo = example.variants.find(row => row.label === 'CrispLogo');
    assert.deepEqual(await open(example, {device: 'pico', variant: logo.id}), {ok: true});
    assert.equal(requests[1].device, 'pico');
    assert.equal(requests[1].example, logo.codeExample);
});

test('every crispLib Circuit card can use its packaged schematic', async () => {
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    const records = Object.fromEntries(Object.entries(manifest.circuits).map(([id, item]) =>
        [id, [item.source, item.artwork]]));
    const cards = circuitExamplesWithArtwork(crispLibCircuitExamples(), records);
    assert.equal(cards.length, 31);
    for (const card of cards) {
        assert.ok(card.artworkUrl, card.id);
        assert.match(await readFile(new URL(card.artworkUrl.split('/').at(-1), artworkRoot), 'utf8'), /<svg/);
    }
});
