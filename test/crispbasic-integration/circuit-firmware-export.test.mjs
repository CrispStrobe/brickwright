// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import JSZip from 'jszip';
import {BoardImpl} from 'bw-board/board.js';
import {getDevice} from 'bw-board/devices.js';
import {inferNetlist, checkWiring} from 'bw-board/infer-netlist.js';
import {registerAllDevices} from 'bw-board/register-all.js';
import {setEngine} from 'bw-circuit-ui/engine.js';
import {Circuit} from 'bw-circuit-ui/model/circuit.js';
import {codeEditorMethod} from '../helpers/code-document-editor.mjs';
import {readPseudocodeImporterSource} from '../../scripts/lib/pseudocode-importer-source.mjs';
import {crispBasicFirmwareProfiles, crispBasicFirmwareProfilesForCircuit, exportCrispBasicCircuit,
    crispBasicZ80MachineConfig, readCrispBasicFirmwareResult} from
    '../../overlay/scratch-gui/src/lib/crisplib-basic-firmware.js';

const overlay = new URL('../../overlay/scratch-gui/', import.meta.url);

test('each CrispLib firmware export preserves BASIC and includes its matching board and build inputs', async () => {
    const source = '10 REM User edit\n20 PRINT FNCircuitMotorCoast(1)\n';
    const shiftRegisterProfiles = crispBasicFirmwareProfiles
        .filter(profile => profile.id.endsWith('-shift-registers')).map(profile => profile.id);
    assert.deepEqual(new Set(shiftRegisterProfiles), new Set([
        'avr-uno', 'avr-nano', 'pico', 'pico2', 'microbit-v2',
        'stm32f030', 'stm32g030', 'stc89', 'via', 'z80'
    ].map(board => `${board}-shift-registers`)));
    for (const profile of crispBasicFirmwareProfiles) {
        const fixture = new URL(`native-examples/${profile.fixture}`, overlay);
        const fetchAsset = async url => new Response(await readFile(url.pathname.startsWith('/examples/') ?
            fixture : new URL(url.pathname.slice(1), overlay)));
        const result = await exportCrispBasicCircuit({source, profileId: profile.id,
            baseURL: 'https://brickwright.test/', fetchAsset});
        const zip = await JSZip.loadAsync(result.bytes, {checkCRC32: true});
        const get = name => zip.file(name)?.async('string');
        assert.equal(result.name, `crispbasic-${profile.id}.zip`);
        assert.equal(await get('program.bas'), source);
        assert.deepEqual(JSON.parse(await get('reference-circuit.json')), JSON.parse(await readFile(fixture, 'utf8')));
        assert.ok(await get('LICENSE'));
        const command = await get('build.sh');
        const builder = command.match(/sh (tools\/build-[^ ]+\.sh) /)?.[1];
        assert.ok(builder && await get(builder), `${profile.id} build script`);
        if (profile.builder === 'w65c22-i2c' && ['spi-sensors', 'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306'].includes(profile.args[1])) {
            assert.ok(await get('c/ports/w65c22/spi-transfer.S'), `${profile.id} SPI transfer assembly`);
        }
        assert.ok(await get('c/core/circuit_api.c'));
        assert.ok(await get('include/crisp/circuit_api.h'));
        const bindings = JSON.parse(await get('bindings/circuit/basic-native.json'));
        assert.equal(bindings.functions.FNCircuitMotorCoast, 'i');
        assert.match(await get('README.md'), new RegExp(`build/crispbasic\\.${profile.extension}`));
        assert.equal(Object.keys(zip.files).filter(name => name.startsWith('tools/build-')).length, 1);
    }
});

test('missing assets and unknown profiles fail before returning an archive', async () => {
    const options = {source: 'PRINT 1', profileId: 'pico-lcd20', baseURL: 'https://brickwright.test/',
        fetchAsset: async () => new Response(null, {status: 404})};
    await assert.rejects(exportCrispBasicCircuit(options), /could not load static\/ack-circuit\/basic-firmware\.json \(404\)/);
    await assert.rejects(exportCrispBasicCircuit({...options, profileId: '../../wrong'}), /Choose a firmware profile/);
});

test('all rebuilt firmware profiles match their source and exact authored circuit', async t => {
    const source = '10 PRINT "EDITED"\n';
    const sdk = JSON.parse(await readFile(new URL('static/ack-circuit/basic-firmware.json', overlay), 'utf8'));
    const work = await mkdtemp(path.join(tmpdir(), 'crisplib-result-test-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    await mkdir(path.join(work, 'build'));
    for (const profile of crispBasicFirmwareProfiles) {
        const fixture = new URL(`native-examples/${profile.fixture}`, overlay);
        const circuit = JSON.parse(await readFile(fixture, 'utf8'));
        assert.ok(crispBasicFirmwareProfilesForCircuit(circuit).includes(profile), profile.id);
        const archive = await exportCrispBasicCircuit({source, profileId: profile.id, authoredCircuit: circuit,
            baseURL: 'https://brickwright.test/', fetchAsset: async url =>
                new Response(url.pathname.startsWith('/examples/') ? JSON.stringify(circuit) : JSON.stringify(sdk))});
        const zip = await JSZip.loadAsync(archive.bytes, {checkCRC32: true});
        assert.deepEqual(JSON.parse(await zip.file('circuit.json').async('text')), circuit);
        const extension = profile.extension === 'rom' ? 'bin' : profile.extension;
        const image = await readFile(new URL(`crispbasic.${extension}`, fixture));
        for (const name of ['program.bas', 'build-profile.json', 'pack-result.mjs']) {
            await writeFile(path.join(work, name), await zip.file(name).async('nodebuffer'));
        }
        await writeFile(path.join(work, 'build', `crispbasic.${profile.extension}`), image);
        const packed = spawnSync(process.execPath, ['pack-result.mjs'], {cwd: work, encoding: 'utf8'});
        assert.equal(packed.status, 0, packed.stderr);
        const result = JSON.parse(await readFile(path.join(work, 'build/crispbasic-result.json'), 'utf8'));
        const file = value => new Blob([JSON.stringify(value)], {type: 'application/json'});
        const options = {source, circuit, loadSdk: async () => sdk};
        const loaded = await readCrispBasicFirmwareResult(file(result), options);
        assert.equal(loaded.profile.id, profile.id);
        assert.deepEqual(loaded.bytes ? Buffer.from(loaded.bytes) : Buffer.from(loaded.text), image);
        await assert.rejects(readCrispBasicFirmwareResult(file(result), {...options, source: source + '20 END'}),
            /source changed/);
        await assert.rejects(readCrispBasicFirmwareResult(file(result), {...options, circuit: {...circuit, vcc: 1}}),
            /circuit changed/);
        await assert.rejects(readCrispBasicFirmwareResult(file({...result, imageHash: 'invalid'}), options), /checksum/);
        const withImage = bytes => file({...result, image: bytes.toString('base64'),
            imageHash: createHash('sha256').update(bytes).digest('hex')});
        if (profile.id === 'avr-uno-l293d') {
            await assert.rejects(readCrispBasicFirmwareResult(file({...result, board: 'arduino-nano'}), options),
                /matching CrispLib firmware project/);
            await assert.rejects(readCrispBasicFirmwareResult(file(result), {...options,
                loadSdk: async () => ({...sdk, schemaVersion: 2})}), /different installed CrispLib provider/);
            await assert.rejects(readCrispBasicFirmwareResult(new Blob(['{']), options), /valid JSON/);
            await assert.rejects(readCrispBasicFirmwareResult(file({...result, image: '?'}), options), /image encoding/);
            await assert.rejects(readCrispBasicFirmwareResult(withImage(Buffer.from(':00000001FF\n')), options),
                /Intel HEX firmware with flash data/);
        }
        if (profile.id === 'microbit-v2-keypad') {
            const avrImage = await readFile(new URL('native-examples/crisplib-avr-l293d/crispbasic.hex', overlay));
            await assert.rejects(readCrispBasicFirmwareResult(withImage(avrImage), options),
                /micro:bit V2 vector table or flash range/);
        }
        if (profile.id === 'stc89-keypad') {
            const outOfFlash = Buffer.from(':0120000000DF\n:00000001FF\n');
            await assert.rejects(readCrispBasicFirmwareResult(withImage(outOfFlash), options), /8192-byte program address/);
        }
        if (profile.id === 'z80-keypad') {
            await assert.rejects(readCrispBasicFirmwareResult(withImage(Buffer.alloc(0xff01)), options),
                /exceeds the CP\/M memory range/);
        }
        if (profile.id === 'pico2-gpio-motor') {
            assert.ok(zip.file('bindings/basic/circuit-arguments.h'));
        }
        if (profile.id === 'pico2-lcd20') {
            assert.match(await zip.file('build.sh').async('text'), /lcd20 build pico2/);
            const wrong = await readFile(new URL('native-examples/crisplib-pico-lcd20/crispbasic.uf2', overlay));
            await assert.rejects(readCrispBasicFirmwareResult(withImage(wrong), options), /Expected an RP2350 ARM ELF/);
            const malformed = Buffer.from(image);
            malformed.writeUInt32LE(0xffffffff, 28);
            await assert.rejects(readCrispBasicFirmwareResult(withImage(malformed), options), /Expected an RP2350 ARM ELF/);
        }
        if (profile.id === 'pico-lcd20') {
            await assert.rejects(readCrispBasicFirmwareResult(withImage(image.subarray(0, -512)), options),
                /missing, duplicated, or incomplete blocks/);
        }
    }
});


test('the export chooser offers board-matched recipes and keeps reference-only exports available', () => {
    const options = parts => crispBasicFirmwareProfilesForCircuit({parts}).map(profile => profile.id);
    const displaySensorServo = ['lcd20', 'oled-text', 'sh1106-text', 'bmp280', 'servo'];
    for (const board of ['uno', 'nano']) {
        assert.deepEqual(options([{kind: `arduino_${board}`}]),
            ['l293d', 'gpio-motor', 'gpio-peripherals', ...displaySensorServo, 'pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780',
                'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
                'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
                '74hc595', '74hc165', 'seven-segment', 'tmp36', 'keypad', 'shift-registers', 'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop', 'button-led']
                .map(scenario => `avr-${board}-${scenario}`));
    }
    assert.deepEqual(options([{kind: 'microbit_breakout'}]),
        ['gpio-motor', 'gpio-peripherals', 'keypad', ...displaySensorServo, 'pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780',
            'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
                '74hc595', '74hc165', 'seven-segment', 'tmp36', 'shift-registers',
            'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop']
            .map(scenario => `microbit-v2-${scenario}`));
    assert.deepEqual(options([{kind: 'pi_pico'}]),
        ['l293d', 'gpio-motor', 'lcd20', 'gpio-peripherals', 'oled-text', 'sh1106-text', 'bmp280', 'servo',
            'i2c-peripherals', 'spi-sensors', 'sensor-snapshots', 'pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780',
            'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
            '74hc595', '74hc165', 'seven-segment', 'tmp36', 'keypad', 'shift-registers',
            'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop', 'button-led'].map(scenario => `pico-${scenario}`));
    assert.deepEqual(options([{kind: 'pi_pico', params: {variant: 'pico2'}}]),
        [...displaySensorServo, 'gpio-motor', 'gpio-peripherals', 'l293d',
            'i2c-peripherals', 'spi-sensors', 'sensor-snapshots', 'pcf8574', 'mcp4725',
            'at24c02', 'ds3231', 'hd44780',
            'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
            '74hc595', '74hc165', 'seven-segment', 'tmp36', 'keypad', 'shift-registers',
            'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop', 'button-led'].map(scenario => 'pico2-' + scenario));
    for (const board of ['stm32f030', 'stm32g030']) {
        assert.deepEqual(options([{kind: 'mcu', params: {device: board}}]),
            ['l293d', 'lcd20', 'oled-text', 'sh1106-text', 'tcs34725', 'gpio-peripherals', 'keypad', 'bmp280', 'servo',
                'pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780',
                'ina219', 'mpu6050', 'veml7700', 'sgp30',
                'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306',
                '74hc595', '74hc165', 'seven-segment', 'tmp36', 'shift-registers',
                'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop', 'button-led']
                .map(scenario => `${board}-${scenario}`));
    }
    assert.deepEqual(options([{kind: 'mcu', params: {device: 'stc89c52rc'}}]),
        ['button-led', 'l293d', 'gpio-motor', 'shift-registers', 'gpio-peripherals', 'i2c-peripherals', 'spi-sensors', 'sensor-snapshots', 'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop', '74hc595', '74hc165', 'seven-segment', 'tmp36', 'keypad', 'pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780',
            'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306', 'bmp280', 'servo', 'lcd20', 'oled-text', 'sh1106-text']
            .map(scenario => `stc89-${scenario}`));
    assert.deepEqual(options([{kind: 'z80'}]),
        ['gpio-motor', 'gpio-peripherals', 'keypad', 'servo', 'bmp280', 'lcd20', 'oled-text', 'sh1106-text',
            'pcf8574', 'mcp4725', 'at24c02', 'ds3231', 'hd44780',
            'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306', '74hc595', '74hc165', 'seven-segment', 'tmp36', 'shift-registers', 'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop', 'button-led', 'l293d'].map(scenario => `z80-${scenario}`));
    assert.deepEqual(options([{kind: 'w65c02'}]),
        ['gpio-motor', 'servo', 'gpio-peripherals', 'keypad', '74hc595', '74hc165', 'seven-segment', 'tmp36', 'shift-registers',
            'gpio-input', 'gpio-output', 'gpio', 'pwm', 'pwm-stop', 'button-led',
            'i2c-peripherals', 'sensor-snapshots', 'spi-sensors',
            'bmp280', 'lcd20', 'oled-text', 'sh1106-text', 'pcf8574', 'mcp4725',
            'at24c02', 'ds3231', 'hd44780', 'tcs34725', 'ina219', 'mpu6050', 'veml7700', 'sgp30',
            'max7219', 'mcp3008', 'bh1750', 'as5600', 'ssd1306', 'l293d'].map(scenario => `via-${scenario}`));
    assert.deepEqual(options([{kind: 'arduino_uno'}, {kind: 'arduino_uno'}]), []);
    assert.deepEqual(options([{kind: 'resistor'}]), []);
    assert.equal(crispBasicFirmwareProfilesForCircuit(undefined), crispBasicFirmwareProfiles);
});

test('Z80 firmware import uses the wired CrispLib I/O map and the complete CP/M RAM range', async () => {
    registerAllDevices();
    setEngine({BoardImpl, inferNetlist, checkWiring, getDevice});
    for (const id of ['z80-gpio-peripherals', 'z80-keypad', 'z80-servo', 'z80-bmp280', 'z80-lcd20', 'z80-oled-text', 'z80-sh1106-text',
        'z80-74hc595', 'z80-74hc165', 'z80-seven-segment', 'z80-tmp36', 'z80-l293d']) {
        const profile = crispBasicFirmwareProfiles.find(item => item.id === id);
        const fixture = JSON.parse(await readFile(new URL(`native-examples/${profile.fixture}`, overlay)));
        const map = await crispBasicZ80MachineConfig(profile, Circuit.fromJSON(fixture));
        assert.ok(map, id);
        assert.equal(map.clockHz, 7372800);
        assert.ok(map.ports.some(port => port.kind === 'latch' && port.at === 0x40));
        assert.equal(map.ports.some(port => port.kind === 'buffer' && port.at === 0x41), id !== 'z80-l293d');
        const incomplete = {...fixture,
            parts: fixture.parts.filter(part => part.id !== 'ramHigh'),
            wires: fixture.wires.filter(({from, to}) => from.part !== 'ramHigh' && to.part !== 'ramHigh')
        };
        assert.ok(incomplete.parts.length < fixture.parts.length);
        assert.equal(await crispBasicZ80MachineConfig(profile, Circuit.fromJSON(incomplete)), null);
        if (id === 'z80-l293d') {
            const keypad = crispBasicFirmwareProfiles.find(item => item.id === 'z80-keypad');
            assert.equal(await crispBasicZ80MachineConfig(keypad, Circuit.fromJSON(fixture)), null);
        }
    }
});

test('the rebuilt firmware picker and pending read belong to the originating project', async () => {
    const source = readPseudocodeImporterSource();
    const methods = ['openCrispBasicFirmwarePicker () {', 'async loadCrispBasicFirmwareResult (event) {',
        'cancelLibraryBuild () {', 'finishLibraryBuild (build, isCurrent) {']
        .map(signature => codeEditorMethod(source, signature)).join('\n');
    let readCount = 0;
    let completeRead;
    const host = new EventTarget();
    const z80Map = {ports: [{kind: 'latch', at: 0x40}, {kind: 'buffer', at: 0x41}]};
    let mappedCircuit;
    const Editor = new Function('readCrispBasicFirmwareResult', 'pickLocale', 'crispBasicZ80MachineConfig',
        'window', `return class { ${methods} }`)(
        () => {
            readCount++;
            return new Promise(resolve => { completeRead = resolve; });
        }, () => 'en', async (_, model) => {
            mappedCircuit = model;
            return z80Map;
        }, host
    );
    let stage = {};
    let pickCount = 0;
    const board = {};
    const circuitModel = {toJSON: () => ({parts: []})};
    const editor = Object.assign(new Editor(), {
        _codeRunRoute: {},
        props: {vm: {runtime: {circuitBoard: board, circuitModel, getTargetForStage: () => stage}}},
        state: {lang: 'basic', busy: false},
        crisplibFirmwareInput: {click () { pickCount++; }},
        activeCode: () => '10 PRINT "Test"',
        setState (patch) { this.state = {...this.state, ...patch}; },
        deliverAssembly () { assert.fail('A retired import must preserve the attached firmware'); }
    });
    const selection = () => ({target: {files: [new Blob(['{}'])], value: 'crispbasic-result.json'}});

    editor.openCrispBasicFirmwarePicker();
    assert.equal(pickCount, 1);
    stage = {};
    await editor.loadCrispBasicFirmwareResult(selection());
    assert.equal(readCount, 0);
    assert.equal(editor.state.busy, false);

    editor.openCrispBasicFirmwarePicker();
    const pending = editor.loadCrispBasicFirmwareResult(selection());
    assert.equal(readCount, 1);
    assert.equal(editor.state.busy, true);
    editor.cancelLibraryBuild();
    completeRead({profile: {group: 'atmega328p', extension: 'hex'}, device: 'arduino-uno', text: ''});
    await pending;
    assert.equal(editor.state.busy, false);
    assert.equal(editor._libraryBuild, null);

    let delivered;
    let selectedProfile;
    editor.deliverAssembly = detail => { delivered = detail; };
    editor.rememberCrispLibFirmwareProfile = id => { selectedProfile = id; };
    editor.openCrispBasicFirmwarePicker();
    const loaded = editor.loadCrispBasicFirmwareResult(selection());
    const profile = crispBasicFirmwareProfiles.find(item => item.id === 'microbit-v2-keypad');
    const text = ':00000001FF\\n';
    completeRead({profile, device: 'microbit', text});
    await loaded;
    assert.equal(delivered.kind, 'labwired');
    assert.equal(delivered.labwiredChip, '');
    assert.equal(delivered.startPaused, true);
    assert.equal(delivered.firmware.wiredBoard, board);
    assert.equal(delivered.firmware.wiredCircuitCurrent(), true);
    assert.equal(new TextDecoder().decode(delivered.firmware.bytes), text);
    assert.equal(selectedProfile, profile.id);

    editor.openCrispBasicFirmwarePicker();
    const stcLoaded = editor.loadCrispBasicFirmwareResult(selection());
    const stcProfile = crispBasicFirmwareProfiles.find(item => item.id === 'stc89-keypad');
    completeRead({profile: stcProfile, device: 'stc89c52rc', text});
    await stcLoaded;
    assert.equal(delivered.kind, 'emulator');
    assert.equal(delivered.target, 'stc89c52rc');
    assert.equal(delivered.startPaused, true);
    assert.equal(delivered.firmware.wiredBoard, board);
    assert.equal(delivered.firmware.wiredCircuitCurrent(), true);
    assert.equal(delivered.firmware.fCpu, 22118400);
    assert.equal(delivered.firmware.text, text);
    assert.equal(selectedProfile, stcProfile.id);

    let media;
    host.addEventListener('bw-machine-media-load', event => { media = event.detail; });
    editor.openCrispBasicFirmwarePicker();
    const z80Loaded = editor.loadCrispBasicFirmwareResult(selection());
    const z80Profile = crispBasicFirmwareProfiles.find(item => item.id === 'z80-keypad');
    const bytes = Uint8Array.of(0xc9);
    completeRead({profile: z80Profile, device: 'z80', bytes});
    await z80Loaded;
    assert.equal(mappedCircuit, circuitModel);
    assert.equal(media.kind, 'z80');
    assert.equal(media.slotId, 'com');
    assert.equal(media.machineConfigZ80, z80Map);
    assert.equal(media.wiredZ80Board, board);
    assert.equal(media.wiredCircuitCurrent(), true);
    assert.equal(media.startPaused, true);
    assert.equal(media.bytes, bytes);
    assert.equal(selectedProfile, z80Profile.id);
});
