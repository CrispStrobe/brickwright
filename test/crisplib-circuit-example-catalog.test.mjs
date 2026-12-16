import {requestExampleHandoff} from '../overlay/scratch-gui/src/lib/example-bench.js';
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {codeExampleStage, crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {codeExampleSurfaces, groupCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {circuitGalleryExample, resolveExampleBench} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {parseIntelHex} from 'bw-board/intel-hex.js';
import {validate8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {circuitExamplesWithArtwork} from '../overlay/scratch-gui/src/lib/gallery-artwork.js';
import {crispLibExampleGallery, resolveCrispLibGalleryChoice} from '../overlay/scratch-gui/src/lib/crisplib-example-gallery.js';
import {scopeAfter} from './helpers/js-scope.mjs';
import {crispLibNativeInventory} from '../scripts/lib/crisplib-native-inventory.mjs';

import {crispBasicBenchSource} from '../overlay/scratch-gui/src/lib/code-example-crisplib-bench.js';
import {withCrispBasicCircuitLibraries} from '../overlay/scratch-gui/src/lib/crisplib-basic-library.js';

test('native inventory tracks shared firmware, per-board wiring, and byte changes', async t => {
    const dir = await mkdtemp(join(tmpdir(), 'crisplib-native-inventory-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await mkdir(join(dir, 'blink'));
    const rom = 'blink/ack-basic.hex';
    const uno = 'blink/uno.json';
    const nano = 'blink/nano.json';
    const row = {
        id: 'crisplib-avr-blink-ack-basic', authored: 'arduino-uno', firmwareChip: 'atmega328p',
        devices: ['arduino-uno', 'arduino-nano'], benches: {'arduino-uno': uno, 'arduino-nano': nano},
        files: {rom, circuit: uno}, restartCircuitOnStart: true
    };
    await Promise.all([
        writeFile(join(dir, 'index.json'), JSON.stringify([row])),
        writeFile(join(dir, rom), 'firmware A'),
        writeFile(join(dir, uno), '{"parts":[]}'),
        writeFile(join(dir, nano), '{"parts":[{}]}')
    ]);

    const first = await crispLibNativeInventory(dir);
    assert.deepEqual(Object.keys(first.images), [rom]);
    assert.equal(first.images[rom].consumer, 'ACK EM BASIC');
    assert.deepEqual(first.images[rom].routes.map(({board, circuit, restartCircuitOnStart}) =>
        [board, circuit, restartCircuitOnStart]), [['arduino-uno', uno, true], ['arduino-nano', nano, true]]);
    assert.notEqual(first.circuits[uno].sha256, first.circuits[nano].sha256);
    const builds = {
        avr: {
            sdk: {repository: 'https://github.com/CrispStrobe/CrispLib', revision: '1'.repeat(40)},
            compiler: {repository: 'https://github.com/CrispStrobe/ack', revision: '2'.repeat(40)},
            images: {[rom]: first.images[rom].sha256}
        }
    };
    const recorded = await crispLibNativeInventory(dir, builds);
    assert.equal(recorded.images[rom].build, 'avr');
    assert.deepEqual(recorded.builds.avr.compiler, builds.avr.compiler);
    assert.equal(recorded.builds.avr.images, undefined);

    await writeFile(join(dir, rom), 'firmware B');
    const changed = await crispLibNativeInventory(dir);
    assert.equal(first.images[rom].bytes, changed.images[rom].bytes);
    assert.notEqual(first.images[rom].sha256, changed.images[rom].sha256);
    assert.deepEqual(first.circuits, changed.circuits);
    await assert.rejects(crispLibNativeInventory(dir, builds), /Stale native firmware build record/);

    await writeFile(join(dir, 'index.json'), JSON.stringify([{...row, files: {...row.files, rom: '../outside.hex'}}]));
    await assert.rejects(crispLibNativeInventory(dir), /Invalid Circuit gallery asset path/);
});

test('named CrispBASIC display and servo Stop examples keep the last output visible', () => {
    for (const bench of ['ssd1306', 'servo']) {
        const source = crispBasicBenchSource(bench, false, true);
        assert.match(source, /REM USE CRISPLIB/);
        assert.match(source, /INPUT "Press Enter to finish, or click Stop"/);
        assert.doesNotMatch(source, /(?:FOR|NEXT) repeatCount%/);
        assert.match(withCrispBasicCircuitLibraries(source), /DEF FN/);
    }
});

test('CrispLib Circuit checks are discoverable as editable Code examples', async () => {
    const rows = codeExampleStage.filter(example => example.crispLibCircuit);
    assert.equal(rows.length, 191);
    assert.equal(new Set(rows.map(example => example.id)).size, rows.length);
    assert.equal(groupCodeExamples(rows, example => example.title.en).length, 39);
    for (const row of rows) {
        assert.equal(row.machine, 'arduino-uno');
        assert.ok(codeExampleSurfaces(row).includes('circuit'));
        assert.ok(row.source.trim());
        assert.ok(row.title.en.includes('CrispLib'));
        const path = new URL(`../overlay/scratch-gui/static/code-examples/${row.circuitPath}`, import.meta.url);
        const fixture = JSON.parse(await readFile(path, 'utf8'));
        assert.ok(fixture.parts.some(part => part.kind === 'arduino_uno'));
        const wireIds = fixture.wires.map(wire => wire.id).filter(Boolean);
        assert.equal(new Set(wireIds).size, wireIds.length, row.circuitPath);
        if (row.id.endsWith('-bus-held')) {
            assert.ok(!fixture.parts.some(part => part.id === 'sclR' || part.id === 'sdaR'));
        }
    }
});

test('new CrispLib peripherals include five editable programs and matching schematic artwork', async () => {
    const path = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', path), 'utf8'));
    const cards = new Map(crispLibCircuitExamples().map(card => [card.id, card]));
    for (const device of ['74hc595', '74hc165', 'seven-segment', 'keypad-4x4', 'tmp36']) {
        const card = cards.get('crisplib-' + device);
        assert.equal(card.variants.length, 5);
        assert.equal(artwork.circuits[card.id].source, card.artworkSource);
        assert.match((await readFile(new URL(artwork.circuits[card.id].artwork, path), 'utf8')), /<svg/);
        for (const board of ['arduino-uno', 'arduino-nano', 'pico', 'stm32f030', 'stc89c52rc'])
            assert.ok(card.targets.includes(board), board);
        assert.ok(!card.targets.includes('z80'));
        if (device === 'keypad-4x4') {
            assert.ok(!card.targets.includes('microbit'));
            assert.ok(card.variants.every(({codeExample}) => codeExample.crispLibCircuitRepeat));
        } else assert.ok(card.targets.includes('microbit'));
    }
});

test('the Circuit gallery serves five native ROMs and artwork for each wired W65C22 bench', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    for (const prefix of ['crisplib-via-i2c-peripherals', 'crisplib-via-sensor-snapshots', 'crisplib-via-spi-sensors', 'crisplib-via-l293d',
        'crisplib-via-gpio-peripherals', 'crisplib-via-keypad', 'crisplib-via-lcd20',
        'crisplib-via-74hc595', 'crisplib-via-74hc165', 'crisplib-via-seven-segment', 'crisplib-via-tmp36',
        'crisplib-via-oled-text', 'crisplib-via-sh1106-text', 'crisplib-via-servo', 'crisplib-via-bmp280',
        ...['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02', 'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306'].map(part => `crisplib-via-${part}`)]) {
        const languages = new Set(['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']);
        const rows = index.filter(row => row.id.startsWith(`${prefix}-`) &&
            row.files?.rom?.startsWith(`${prefix}/`));
        assert.equal(rows.length, languages.size);
        for (const row of rows) {
            const language = row.id.slice(prefix.length + 1);
            assert.ok(languages.delete(language));
            const {targets, files, machinePreset} = circuitGalleryExample(row);
            assert.deepEqual(targets, ['eater6502']);
            if (language === 'ack-basic' || language === 'pascal') {
                assert.equal(machinePreset, 'ack-eater65c02', row.id);
            }
            assert.equal(files.circuit, `${prefix}/circuit.json`);
            assert.equal(files.rom, `${prefix}/${language}.bin`);
            assert.equal((await readFile(new URL(files.rom, root))).length, 32768);
            assert.equal(artwork.circuits[row.id].source, files.circuit);
            await readFile(new URL(artwork.circuits[row.id].artwork, artworkRoot));
        }
    }
});

test('the ATmega328P lessons offer the Uno and Nano circuits for the same HEX image', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    const prefixes = ['crisplib-avr-l293d', 'crisplib-avr-spi-sensors',
        'crisplib-avr-i2c-peripherals', 'crisplib-avr-sensor-snapshots', 'crisplib-avr-gpio-peripherals',
        ...['lcd20', 'oled-text', 'sh1106-text', 'bmp280', 'servo', '74hc595', '74hc165',
            'seven-segment', 'tmp36', 'keypad'].map(name => `crisplib-avr-${name}`)];
    for (const prefix of prefixes) {
        const rows = index.filter(row => row.files.rom?.startsWith(`${prefix}/`));
        const languages = new Set(['crispbasic', 'logo', 'cowgol', 'ack-basic', 'ack-pascal']);
        assert.equal(rows.length, languages.size);
        for (const row of rows) {
            const language = row.id.slice(prefix.length + 1);
            assert.ok(languages.delete(language));
            const example = circuitGalleryExample(row);
            assert.deepEqual(example.targets, ['arduino-uno', 'arduino-nano']);
            assert.equal(example.files.rom, `${prefix}/${language}.hex`);
            assert.ok(parseIntelHex(await readFile(new URL(example.files.rom, root), 'utf8'))[0] !== 0);
            for (const profile of ['uno', 'nano']) {
                const bench = resolveExampleBench(example, `arduino-${profile}`, example.authored);
                assert.equal(bench.path, `${prefix}/${profile}.json`);
                const data = JSON.parse(await readFile(new URL(bench.path, root), 'utf8'));
                assert.equal(data.parts.find(part => part.id === 'avr').kind, `arduino_${profile}`);
            }
            assert.equal(artwork.circuits[row.id].source, example.files.circuit);
            await readFile(new URL(artwork.circuits[row.id].artwork, artworkRoot));

            const incompatible = {...row, devices: [...row.devices, 'arduino-mega'],
                benches: {...row.benches, 'arduino-mega': 'mega.json'}};
            assert.deepEqual(circuitGalleryExample(incompatible).targets, example.targets);
        }
    }
});

test('the STC89 gallery packages five native images and artwork for each wired bench', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    for (const part of ['i2c-peripherals', 'sensor-snapshots', 'spi-sensors', 'button-led', 'l293d', 'shift-registers', 'gpio-peripherals', 'tmp36', 'keypad', '74hc595', '74hc165',
        'seven-segment',
        'pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780', 'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306']) {
        const prefix = `crisplib-stc89-${part}`;
        const entries = index.filter(row => row.id.startsWith(`${prefix}-`) &&
            row.files?.rom?.startsWith(`${prefix}/`));
        const languages = new Set(['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']);
        assert.equal(entries.length, languages.size);
        for (const row of entries) {
            const language = row.id.slice(prefix.length + 1);
            assert.ok(languages.delete(language));
            const {targets, files} = circuitGalleryExample(row);
            assert.deepEqual(targets, ['stc89c52rc']);
            assert.equal(files.circuit, `${prefix}/circuit.json`);
            assert.equal(files.rom, `${prefix}/${language}.ihx`);
            const image = parseIntelHex(await readFile(new URL(files.rom, root), 'utf8'), 8192);
            assert.ok(image[0] !== 0, `Missing reset instruction in ${files.rom}`);
            assert.equal(artwork.circuits[row.id].source, files.circuit);
            await readFile(new URL(artwork.circuits[row.id].artwork, artworkRoot));
        }
    }
});

test('the micro:bit V2 gallery packages five native images on each wired breakout', async () => {
    const {labwiredFirmwareImage} = await import('../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js');
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    for (const part of ['button-led', 'l293d', 'sensor-snapshots', 'i2c-peripherals', 'spi-sensors', 'keypad', 'gpio-peripherals',
        '74hc595', '74hc165', 'seven-segment', 'tmp36', 'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop']) {
        const prefix = `crisplib-microbit-v2-${part}`;
        const entries = index.filter(row => row.files?.circuit === `${prefix}/circuit.json`);
        const languages = new Set(['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']);
        assert.equal(entries.length, languages.size);
        for (const row of entries) {
            assert.ok(languages.delete(row.id.slice(prefix.length + 1)));
            assert.equal(row.firmwareChip, 'nrf52833');
            const example = circuitGalleryExample(row);
            assert.deepEqual(example.targets, ['microbit']);
            assert.equal(example.files.circuit, `${prefix}/circuit.json`);
            const circuit = JSON.parse(await readFile(new URL(example.files.circuit, root), 'utf8'));
            assert.equal(circuit.parts.find(item => item.id === 'mcu').kind, 'microbit_breakout');
            const text = await readFile(new URL(example.files.rom, root), 'utf8');
            const {image, address} = labwiredFirmwareImage({text}, 'microbit_v2');
            const vector = new DataView(image.buffer, image.byteOffset, image.byteLength);
            assert.equal(address, 0);
            assert.equal(vector.getUint32(0, true), 0x20020000);
            const reset = vector.getUint32(4, true);
            assert.ok((reset & 1) && reset < image.length);
            assert.equal(artwork.circuits[row.id].source, example.files.circuit);
            await readFile(new URL(artwork.circuits[row.id].artwork, artworkRoot));
        }
    }
});

test('the Circuit gallery packages five Z80 COM images and artwork for each wired bench', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    for (const prefix of ['crisplib-z80-spi-sensors', 'crisplib-z80-l293d', 'crisplib-z80-sensor-snapshots', 'crisplib-z80-i2c-peripherals',
        'crisplib-z80-gpio-peripherals', 'crisplib-z80-keypad', 'crisplib-z80-servo', 'crisplib-z80-bmp280',
        'crisplib-z80-74hc595', 'crisplib-z80-74hc165', 'crisplib-z80-seven-segment', 'crisplib-z80-tmp36',
        ...['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02', 'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306'].map(part => `crisplib-z80-${part}`)]) {
        const rows = index.filter(row => row.id.startsWith(`${prefix}-`) &&
            row.files?.rom?.startsWith(`${prefix}/`));
        const languages = new Set(['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']);
        assert.equal(rows.length, languages.size);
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
    }
});

test('the Circuit gallery packages each native MCU bench with five flash images and schematics', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    const profiles = [
        ['crisplib-pico-l293d', 'pico', 2 * 1024 * 1024],
        ['crisplib-pico-lcd20', 'pico', 2 * 1024 * 1024],
        ['crisplib-pico-gpio-peripherals', 'pico', 2 * 1024 * 1024],
        ...['i2c-peripherals', 'spi-sensors', 'sensor-snapshots'].map(part =>
            [`crisplib-pico-${part}`, 'pico', 2 * 1024 * 1024]),
        ['crisplib-stm32-spi-sensors', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-gpio-peripherals', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-keypad', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-gpio-motor', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-l293d', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-i2c-peripherals', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-sensor-snapshots', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-tcs34725', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-lcd20', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-oled-text', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32-sh1106-text', 'stm32f030', 16 * 1024, 0x20001000],
        ['crisplib-stm32g030-spi-sensors', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-gpio-peripherals', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-keypad', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-gpio-motor', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-l293d', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-i2c-peripherals', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-sensor-snapshots', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-tcs34725', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-lcd20', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-oled-text', 'stm32g030', 32 * 1024, 0x20002000],
        ['crisplib-stm32g030-sh1106-text', 'stm32g030', 32 * 1024, 0x20002000],
        ...['max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
            '74hc595', '74hc165', 'seven-segment', 'tmp36'].flatMap(part => [
            [`crisplib-stm32-${part}`, 'stm32f030', 16 * 1024, 0x20001000],
            [`crisplib-stm32g030-${part}`, 'stm32g030', 32 * 1024, 0x20002000]
        ])
    ];
    for (const [prefix, device, flashBytes, stackTop] of profiles) {
        const rows = index.filter(row => row.files?.rom?.startsWith(`${prefix}/`));
        const languages = new Set(['ack-basic', 'crispbasic', 'logo', 'cowgol', 'pascal']);
        assert.equal(rows.length, languages.size);
        for (const row of rows) {
            const language = row.id.slice(prefix.length + 1);
            assert.ok(languages.delete(language));
            const {targets, files} = circuitGalleryExample(row);
            assert.deepEqual(targets, [device]);
            assert.equal(files.circuit, `${prefix}/circuit.json`);
            const pico = device === 'pico';
            assert.equal(files.rom, `${prefix}/${language}.${pico ? 'uf2' : 'bin'}`);
            const rom = await readFile(new URL(files.rom, root));
            if (pico) {
                const {base, image} = parseUF2(rom);
                assert.equal(base, FLASH_BASE);
                assert.ok(image.length > 256 && image.length <= flashBytes);
            } else {
                assert.ok(rom.length >= 8 && rom.length <= flashBytes);
                assert.equal(rom.readUInt32LE(0), stackTop);
                const resetVector = rom.readUInt32LE(4);
                assert.equal(resetVector % 2, 1);
                assert.ok(resetVector >= 0x08000000 && resetVector < 0x08000000 + rom.length);
            }
            assert.equal(artwork.circuits[row.id].source, files.circuit);
            await readFile(new URL(artwork.circuits[row.id].artwork, artworkRoot));
        }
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

test('CrispLib chip and language choices preserve each qualified native circuit and firmware pair', async () => {
    const root = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const index = JSON.parse(await readFile(new URL('index.json', root), 'utf8'));
    const native = index.filter(row => row.id.startsWith('crisplib-')).map(circuitGalleryExample);
    const cards = crispLibExampleGallery(native, crispLibCircuitExamples());
    const allIds = cards.map(card => card.id);
    assert.equal(new Set(allIds).size, allIds.length);
    assert.ok(native.every(row => !allIds.includes(row.id)), 'The generic cards replace every native board/language row');
    const visited = new Map();
    for (const card of cards.filter(item => item.variants.some(variant => variant.nativeByDevice))) {
        assert.equal(card.variants.length, 5);
        for (const device of card.targets) {
            assert.ok(!card.transformRefused[device]);
            for (const variant of card.variants) {
                const expected = variant.nativeByDevice[device];
                const choice = resolveCrispLibGalleryChoice(card, {device, variant: variant.id, bench: 'wrong.json'});
                assert.ok(variant.availableDevices.includes(device), `${card.id} / ${device} / ${variant.label}`);
                assert.equal(choice.error, undefined);
                if (!expected) {
                    assert.equal(choice.example, card);
                    assert.ok(variant.codeExample.machines.includes(device), `${card.id} / ${device}`);
                    continue;
                }
                assert.equal(choice.example, expected);
                assert.equal(choice.options.bench, undefined);
                assert.equal(choice.options.device, device);
                const bench = resolveExampleBench(choice.example, device, choice.example.authored);
                assert.ok(bench.path, `${card.id} / ${device}`);
                const fixture = JSON.parse(await readFile(new URL(bench.path, root), 'utf8'));
                assert.ok(fixture.parts.length);
                assert.ok((await readFile(new URL(choice.example.files.rom, root))).length);
                if (!visited.has(expected.id)) visited.set(expected.id, new Set());
                visited.get(expected.id).add(device);
            }
        }
        assert.ok(resolveCrispLibGalleryChoice(card, {device: 'unsupported'}).error);
        assert.ok(resolveCrispLibGalleryChoice(card, {variant: 'unsupported'}).error);
    }
    for (const example of native) assert.deepEqual(visited.get(example.id), new Set(example.targets), example.id);

    const cardsById = new Map(cards.map(card => [card.id, card]));
    const displayBoards = ['arduino-uno', 'arduino-nano', 'microbit', 'pico', 'pico2', 'stm32f030', 'stm32g030', 'stc89c52rc'];
    for (const family of ['lcd20', 'oled-text', 'sh1106-text', 'bmp280', 'servo']) {
        const card = cardsById.get(`crisplib-${family}`);
        for (const variant of card.variants) {
            assert.ok(variant.nativeByDevice.pico2.files.rom.endsWith('.elf'));
            assert.equal(variant.nativeByDevice.pico2.firmwareChip, 'rp2350');
        }
        for (const chip of displayBoards) {
            assert.ok(card.variants.every(variant => variant.nativeByDevice[chip]), `${card.id} / ${chip}`);
        }
    }
    for (const part of ['lcd20', 'oled-text', 'sh1106-text', 'servo', 'bmp280']) {
        for (const variant of cardsById.get(`crisplib-${part}`).variants) {
            assert.ok(variant.nativeByDevice.stc89c52rc.files.rom.endsWith('.ihx'));
            assert.ok(variant.nativeByDevice.z80.files.rom.endsWith('.com'));
            assert.ok(variant.nativeByDevice.eater6502.files.rom.endsWith('.bin'));
            assert.equal(variant.nativeByDevice.eater6502.machinePreset,
                ['ACK EM BASIC', 'ACK Pascal'].includes(variant.label) ? 'ack-eater65c02' : undefined);
        }
    }
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const artwork = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    const shiftRegisters = cardsById.get('crisplib-shift-registers');
    assert.deepEqual(new Set(shiftRegisters.targets), new Set([
        'arduino-uno', 'arduino-nano', 'pico', 'pico2', 'microbit', 'stm32f030', 'stm32g030',
        'stc89c52rc', 'eater6502', 'z80'
    ]));
    assert.equal(shiftRegisters.variants.length, 5);
    for (const variant of shiftRegisters.variants) {
        for (const device of shiftRegisters.targets) {
            const route = resolveCrispLibGalleryChoice(shiftRegisters, {device, variant: variant.id});
            assert.match(route.example.files.rom, /-shift-registers\/(ack-(basic|pascal)|crispbasic|cowgol|logo|pascal)\./);
            assert.match(route.example.files.circuit, /-shift-registers\/(circuit|uno|nano)\.json$/);
            const schematic = artwork.circuits[route.example.id];
            assert.equal(schematic.source, route.example.files.circuit);
            assert.match(await readFile(new URL(schematic.artwork, artworkRoot), 'utf8'), /<svg/);
        }
    }
    const {labwiredFirmwareImage} = await import('../overlay/scratch-gui/src/lib/bw-debug/labwired-firmware.js');
    for (const part of ['pcf8574', 'ds3231', 'mcp3008', 'bh1750', 'as5600', 'ssd1306', 'bmp280', 'servo']) {
        const card = cardsById.get(`crisplib-${part}-stop`);
        assert.equal(card.variants.length, 5);
        for (const variant of card.variants) {
            assert.deepEqual(Object.keys(variant.nativeByDevice).sort(), [
                'arduino-nano', 'arduino-uno', 'eater6502', 'microbit', 'pico', 'pico2', 'stc89c52rc', 'stm32f030', 'stm32g030', 'z80'
            ]);
            for (const [device, bench] of [['arduino-uno', 'uno'], ['arduino-nano', 'nano']]) {
                const route = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
                assert.equal(route.example.benches[device], `crisplib-avr-${part}/${bench}.json`);
                assert.match(route.example.files.rom, new RegExp(`^crisplib-avr-${part}-stop/.*\\.hex$`));
                assert.equal(route.example.restartCircuitOnStart, true);
            }
            for (const [device, prefix, extension] of [
                ['pico', 'pico', 'uf2'], ['pico2', 'pico2', 'elf'],
                ['stm32f030', 'stm32', 'bin'], ['stm32g030', 'stm32g030', 'bin'],
                ['microbit', 'microbit-v2', 'hex'], ['stc89c52rc', 'stc89', 'ihx'],
                ['eater6502', 'via', 'bin'], ['z80', 'z80', 'com']
            ]) {
                const route = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
                const {path} = resolveExampleBench(route.example, device, route.example.authored);
                assert.equal(path, `crisplib-${prefix}-${part}/circuit.json`);
                assert.ok(route.example.files.rom.startsWith(`crisplib-${prefix}-${part}-stop/`));
                assert.ok(route.example.files.rom.endsWith(`.${extension}`));
                const firmwareChip = {pico2: 'rp2350', microbit: 'nrf52833'}[device];
                assert.equal(route.example.firmwareChip, firmwareChip);
                assert.equal(route.example.restartCircuitOnStart, true);
                assert.equal(artwork.circuits[route.example.id].source, path);
                const image = await readFile(new URL(route.example.files.rom, root));
                if (device === 'microbit') {
                    const {image: flash, address} = labwiredFirmwareImage({bytes: image}, 'microbit_v2');
                    const vectors = new DataView(flash.buffer, flash.byteOffset, flash.byteLength);
                    assert.equal(address, 0);
                    assert.equal(vectors.getUint32(0, true), 0x20020000);
                    const resetVector = vectors.getUint32(4, true);
                    assert.ok((resetVector & 1) && resetVector < flash.length);
                }
                if (device === 'stc89c52rc') {
                    const text = image.toString('utf8');
                    validate8051Hex(text, 8192);
                    const bytes = parseIntelHex(text, 8192);
                    assert.ok(bytes[0] !== 0, `Missing reset instruction in ${route.example.files.rom}`);
                }
                if (device === 'eater6502') {
                    const ack = ['ACK EM BASIC', 'ACK Pascal'].includes(variant.label);
                    assert.equal(route.example.machinePreset, ack ? 'ack-eater65c02' : undefined);
                    assert.equal(image.length, 32768);
                    assert.ok(image.readUInt16LE(0x7ffc) >= 0x8000);
                }
                if (device === 'z80') {
                    assert.ok(image.length > 8 && image.length <= 0xfeff);
                }
                if (device === 'stm32f030' || device === 'stm32g030') {
                    const f030 = device === 'stm32f030';
                    assert.ok(image.length >= 8 && image.length <= (f030 ? 16384 : 32768));
                    assert.equal(image.readUInt32LE(0), f030 ? 0x20001000 : 0x20002000);
                    const resetVector = image.readUInt32LE(4);
                    assert.ok((resetVector & 1) && resetVector >= 0x08000000 &&
                        resetVector < 0x08000000 + image.length);
                }
            }
            const hosted = resolveCrispLibGalleryChoice(card, {device: 'arduino-mega', variant: variant.id});
            assert.equal(hosted.example, card);
            assert.ok(variant.codeExample.crispLibCircuitRepeat);
        }
    }
    const recovery = cardsById.get('crisplib-i2c-recovery');
    const expander = cardsById.get('crisplib-pcf8574');
    assert.equal(recovery.variants.length, 5);
    for (const variant of recovery.variants) {
        const driver = expander.variants.find(row => row.label === variant.label);
        const devices = Object.keys(variant.nativeByDevice);
        assert.deepEqual(new Set(devices), new Set(shiftRegisters.targets));
        for (const device of devices) {
            const route = resolveCrispLibGalleryChoice(recovery, {device, variant: variant.id});
            const native = driver.nativeByDevice[device];
            assert.equal(route.example.files.rom, native.files.rom);
            assert.equal(route.example.machinePreset, native.machinePreset);
            const {path} = resolveExampleBench(route.example, device, route.example.authored);
            assert.equal(path, resolveExampleBench(native, device, native.authored).path.replace('-pcf8574/', '-i2c-recovery/'));
            const fixture = JSON.parse(await readFile(new URL(path, root), 'utf8'));
            assert.deepEqual(fixture.parts.filter(part => part.id.startsWith('hold-')).map(part => part.declName),
                ['Hold SCL', 'Hold SDA']);
        }
    }
    const gpioMotor = cardsById.get('crisplib-gpio-motor');
    assert.deepEqual(new Set(gpioMotor.targets), new Set([
        'arduino-uno', 'arduino-nano', 'pico', 'pico2', 'microbit', 'stm32f030', 'stm32g030',
        'stc89c52rc', 'eater6502', 'z80'
    ]));
    for (const [device, board, filename] of [
        ['arduino-uno', 'avr', 'uno.json'], ['arduino-nano', 'avr', 'nano.json'],
        ['eater6502', 'via', 'circuit.json'], ['microbit', 'microbit-v2', 'circuit.json'],
        ['stc89c52rc', 'stc89', 'circuit.json'], ['z80', 'z80', 'circuit.json']
    ]) {
        for (const variant of gpioMotor.variants) {
            const route = resolveCrispLibGalleryChoice(gpioMotor, {device, variant: variant.id});
            const expected = `crisplib-${board}-gpio-motor/${filename}`;
            assert.equal(resolveExampleBench(route.example, device, route.example.authored).path, expected);
            assert.equal(route.example.machinePreset, board === 'via' &&
                ['ACK EM BASIC', 'ACK Pascal'].includes(variant.label) ? 'ack-eater65c02' : undefined);
            const schematic = artwork.circuits[route.example.id];
            assert.equal(schematic.source, route.example.files.circuit);
            assert.match(await readFile(new URL(schematic.artwork, artworkRoot), 'utf8'), /<svg/);
        }
    }
    const combinedGpio = cardsById.get('crisplib-gpio-peripherals');
    for (const variant of combinedGpio.variants) {
        const route = resolveCrispLibGalleryChoice(combinedGpio, {device: 'stc89c52rc', variant: variant.id});
        assert.equal(route.example.files.circuit, 'crisplib-stc89-gpio-peripherals/circuit.json');
        assert.ok(route.example.files.rom.endsWith('.ihx'));
    }
    for (const family of ['gpio-motor', 'gpio-peripherals', 'motor']) {
        const card = cardsById.get(`crisplib-${family}`);
        for (const variant of card.variants) {
            assert.equal(variant.nativeByDevice.pico2.firmwareChip, 'rp2350');
            assert.ok(variant.nativeByDevice.pico2.files.rom.endsWith('.elf'));
            assert.ok(variant.nativeByDevice.pico.files.rom.endsWith('.uf2'));
        }
    }
    const continuousButton = cardsById.get('crisplib-button-led');
    const continuousBenches = {
        'arduino-uno': 'crisplib-avr-gpio/uno.json',
        'arduino-nano': 'crisplib-avr-gpio/nano.json',
        pico: 'crisplib-pico-gpio/circuit.json',
        pico2: 'crisplib-pico2-gpio/circuit.json',
        stm32f030: 'crisplib-stm32-gpio/circuit.json',
        stm32g030: 'crisplib-stm32g030-gpio/circuit.json',
        eater6502: 'crisplib-via-gpio/circuit.json',
        z80: 'crisplib-z80-gpio/circuit.json',
        microbit: 'crisplib-microbit-v2-button-led/circuit.json',
        stc89c52rc: 'crisplib-stc89-button-led/circuit.json'
    };
    assert.deepEqual(new Set(continuousButton.targets), new Set(Object.keys(continuousBenches)));
    for (const variant of continuousButton.variants) {
        for (const [device, fixture] of Object.entries(continuousBenches)) {
            const route = resolveCrispLibGalleryChoice(continuousButton, {device, variant: variant.id});
            assert.equal(resolveExampleBench(route.example, device, route.example.authored).path, fixture);
            assert.match(route.example.files.rom, /-button-led\//);
        }
    }
    for (const family of ['gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop']) {
        const card = cardsById.get('crisplib-' + family);
        assert.equal(card.variants.length, 5);
        for (const variant of card.variants) {
            const stc89 = resolveCrispLibGalleryChoice(card, {device: 'stc89c52rc', variant: variant.id});
            assert.equal(stc89.example, variant.nativeByDevice.stc89c52rc);
            assert.equal(stc89.example.files.circuit, `crisplib-stc89-${family}/circuit.json`);
            assert.ok(stc89.example.files.rom.endsWith('.ihx'));
            const z80 = resolveCrispLibGalleryChoice(card, {device: 'z80', variant: variant.id});
            assert.equal(z80.example, variant.nativeByDevice.z80);
            assert.equal(z80.example.files.circuit, `crisplib-z80-${family}/circuit.json`);
            assert.ok(z80.example.files.rom.endsWith('.com'));
            const via = resolveCrispLibGalleryChoice(card, {device: 'eater6502', variant: variant.id});
            assert.equal(via.example, variant.nativeByDevice.eater6502);
            assert.equal(via.example.files.circuit, `crisplib-via-${family}/circuit.json`);
            assert.ok(via.example.files.rom.endsWith('.bin'));
            assert.equal(via.example.machinePreset,
                ['ACK EM BASIC', 'ACK Pascal'].includes(variant.label) ? 'ack-eater65c02' : undefined);
            const microbit = resolveCrispLibGalleryChoice(card, {device: 'microbit', variant: variant.id});
            assert.equal(microbit.example, variant.nativeByDevice.microbit);
            assert.equal(microbit.example.files.circuit, `crisplib-microbit-v2-${family}/circuit.json`);
            assert.ok(microbit.example.files.rom.endsWith('.hex'));
            for (const [board, bench] of [['arduino-uno', 'uno'], ['arduino-nano', 'nano']]) {
                const route = resolveCrispLibGalleryChoice(card, {device: board, variant: variant.id});
                assert.equal(route.example, variant.nativeByDevice[board]);
                assert.equal(route.example.benches[board], `crisplib-avr-${family}/${bench}.json`);
                assert.ok(route.example.files.rom.endsWith('.hex'));
            }
            for (const board of ['pico', 'pico2', 'stm32f030', 'stm32g030']) {
                const prefix = board === 'stm32f030' ? 'stm32' : board;
                const route = resolveCrispLibGalleryChoice(card, {device: board, variant: variant.id});
                assert.equal(route.example, variant.nativeByDevice[board]);
                assert.equal(route.example.files.circuit, `crisplib-${prefix}-${family}/circuit.json`);
                assert.ok(route.example.files.rom.endsWith(board === 'pico' ? '.uf2' : board === 'pico2' ? '.elf' : '.bin'));
            }
        }
    }
    const dedicatedDevices = ['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02',
        'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
        'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
        '74hc595', '74hc165', 'seven-segment', 'tmp36', 'keypad-4x4'];
    const workbenchFamilies = ['i2c-peripherals', 'spi-sensors', 'sensor-snapshots'];
    for (const family of [...workbenchFamilies, ...dedicatedDevices]) {
        const card = cardsById.get(`crisplib-${family}`);
        const workbench = workbenchFamilies.includes(family);
        if (workbench) assert.deepEqual(new Set(card.targets), new Set(shiftRegisters.targets));
        for (const variant of card.variants) {
            assert.equal(variant.nativeByDevice.pico2.firmwareChip, 'rp2350');
            assert.ok(variant.nativeByDevice.pico2.files.rom.endsWith('.elf'));
            if (workbench) {
                for (const device of card.targets) assert.ok(variant.nativeByDevice[device], `${family} / ${device} / ${variant.label}`);
                const stc89 = resolveCrispLibGalleryChoice(card, {device: 'stc89c52rc', variant: variant.id});
                assert.equal(stc89.example.files.circuit, `crisplib-stc89-${family}/circuit.json`);
                assert.ok(stc89.example.files.rom.endsWith('.ihx'));
                const pico = resolveCrispLibGalleryChoice(card, {device: 'pico', variant: variant.id});
                assert.equal(pico.example.firmwareChip, 'rp2040');
                assert.equal(pico.example.files.circuit, `crisplib-pico-${family}/circuit.json`);
                assert.ok(pico.example.files.rom.endsWith('.uf2'));
                const route = resolveCrispLibGalleryChoice(card, {device: 'eater6502', variant: variant.id});
                assert.equal(route.example.files.circuit, `crisplib-via-${family}/circuit.json`);
                assert.equal(route.example.machinePreset,
                    ['ACK EM BASIC', 'ACK Pascal'].includes(variant.label) ? 'ack-eater65c02' : undefined);
            }
            if (dedicatedDevices.includes(family))
                assert.ok(variant.nativeByDevice.pico.files.rom.endsWith('.uf2'));
            if (['74hc595', '74hc165', 'seven-segment', 'tmp36', 'keypad-4x4'].includes(family)) {
                const device = family === 'keypad-4x4' ? 'keypad' : family;
                for (const chip of ['pico', 'pico2'])
                    assert.equal(variant.nativeByDevice[chip].files.circuit, `crisplib-${chip}-${device}/circuit.json`);
            }
        }
    }
    for (const family of ['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02',
        'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
        'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
        '74hc595', '74hc165', 'seven-segment', 'tmp36', 'keypad-4x4']) {
        const nativeFamily = family === 'keypad-4x4' ? 'keypad' : family;
        const card = cardsById.get('crisplib-' + family);
        assert.equal(card.variants.length, 5);
        for (const variant of card.variants) {
            for (const board of ['uno', 'nano']) {
                const device = 'arduino-' + board;
                const route = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
                const native = variant.nativeByDevice[device];
                assert.equal(route.example, native);
                assert.equal(route.options.device, device);
                assert.equal(native.firmwareChip, 'atmega328p');
                assert.ok(native.files.rom.endsWith('.hex'));
                assert.equal(native.benches[device], 'crisplib-avr-' + nativeFamily + '/' + board + '.json');
            }
        }
    }
    for (const family of ['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02',
        'ina219', 'mpu6050', 'veml7700', 'sgp30',
        'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
        '74hc595', '74hc165', 'seven-segment', 'tmp36']) {
        const card = cardsById.get('crisplib-' + family);
        assert.equal(card.variants.length, 5);
        for (const variant of card.variants) {
            for (const [device, prefix] of [['stm32f030', 'stm32'], ['stm32g030', 'stm32g030']]) {
                const route = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
                assert.equal(route.example, variant.nativeByDevice[device]);
                assert.equal(route.options.device, device);
                assert.equal(route.example.files.circuit, 'crisplib-' + prefix + '-' + family + '/circuit.json');
                assert.ok(route.example.files.rom.endsWith('.bin'));
            }
            if (['74hc595', '74hc165', 'seven-segment', 'tmp36'].includes(family)) {
                const route = resolveCrispLibGalleryChoice(card, {device: 'microbit', variant: variant.id});
                assert.equal(route.example, variant.nativeByDevice.microbit);
                assert.equal(route.example.files.circuit, 'crisplib-microbit-v2-' + family + '/circuit.json');
                assert.ok(route.example.files.rom.endsWith('.hex'));
            }
        }
    }
    for (const family of ['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02',
        'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
        'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306']) {
        const card = cardsById.get('crisplib-' + family);
        assert.equal(card.variants.length, 5);
        for (const variant of card.variants) {
            const device = 'microbit';
            const route = resolveCrispLibGalleryChoice(card, {device, variant: variant.id});
            assert.equal(route.example, variant.nativeByDevice[device]);
            assert.equal(route.options.device, device);
            assert.equal(route.example.firmwareChip, 'nrf52833');
            assert.equal(route.example.files.circuit, 'crisplib-microbit-v2-' + family + '/circuit.json');
            assert.ok(route.example.files.rom.endsWith('.hex'));
        }
    }
    for (const family of ['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02',
        'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
        'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306']) {
        const card = cardsById.get('crisplib-' + family);
        assert.equal(card.variants.length, 5);
        for (const variant of card.variants) {
            const route = resolveCrispLibGalleryChoice(card, {device: 'z80', variant: variant.id});
            assert.equal(route.example, variant.nativeByDevice.z80);
            assert.equal(route.options.device, 'z80');
            assert.equal(route.example.files.circuit, 'crisplib-z80-' + family + '/circuit.json');
            assert.ok(route.example.files.rom.endsWith('.com'));
        }
    }
    for (const family of ['pcf8574', 'hd44780', 'ds3231', 'mcp4725', 'at24c02',
        'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
        'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306']) {
        const card = cardsById.get('crisplib-' + family);
        assert.equal(card.variants.length, 5);
        for (const variant of card.variants) {
            const route = resolveCrispLibGalleryChoice(card, {device: 'eater6502', variant: variant.id});
            assert.equal(route.example, variant.nativeByDevice.eater6502);
            assert.equal(route.options.device, 'eater6502');
            assert.equal(route.example.files.circuit, 'crisplib-via-' + family + '/circuit.json');
            assert.ok(route.example.files.rom.endsWith('.bin'));
            assert.equal(route.example.machinePreset,
                ['ACK EM BASIC', 'ACK Pascal'].includes(variant.label) ? 'ack-eater65c02' : undefined);
        }
    }
    const motor = cardsById.get('crisplib-motor');
    for (const chip of ['arduino-uno', 'arduino-nano', 'pico', 'microbit', 'stm32f030', 'stm32g030', 'stc89c52rc', 'z80', 'eater6502'])
        assert.ok(motor.targets.includes(chip), chip);
    const viaPascal = cardsById.get('crisplib-gpio-peripherals').variants
        .find(variant => variant.label === 'ACK Pascal').nativeByDevice.eater6502;
    assert.equal(viaPascal.machinePreset, 'ack-eater65c02');
    const color = cardsById.get('crisplib-tcs34725');
    const ack = color.variants.find(variant => variant.label === 'ACK EM BASIC');
    assert.equal(ack.nativeByDevice.stc89c52rc.authored, 'stc89c52rc');
    assert.equal(ack.nativeByDevice.stm32g030.authored, 'stm32g030');
    const picoColor = resolveCrispLibGalleryChoice(color, {device: 'pico', variant: ack.id});
    assert.equal(picoColor.example.files.circuit, 'crisplib-pico-tcs34725/circuit.json');
    assert.equal(picoColor.example.files.rom, 'crisplib-pico-tcs34725/ack-basic.uf2');
    assert.equal(resolveCrispLibGalleryChoice(color).options.device, color.authored);
    assert.ok(resolveCrispLibGalleryChoice(color, {device: 'esp32'}).error);
});

test('every crispLib Circuit card can use its packaged schematic', async () => {
    const artworkRoot = new URL('../overlay/scratch-gui/static/thumbnails/gallery-artwork/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL('manifest.json', artworkRoot), 'utf8'));
    const records = Object.fromEntries(Object.entries(manifest.circuits).map(([id, item]) =>
        [id, [item.source, item.artwork]]));
    const examples = crispLibCircuitExamples();
    const cards = circuitExamplesWithArtwork(examples, records);
    assert.equal(cards.length, examples.length);
    for (const card of cards) {
        assert.ok(card.artworkUrl, card.id);
        assert.match(await readFile(new URL(card.artworkUrl.split('/').at(-1), artworkRoot), 'utf8'), /<svg/);
    }
});
