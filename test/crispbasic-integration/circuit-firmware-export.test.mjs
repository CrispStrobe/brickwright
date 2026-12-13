// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import JSZip from 'jszip';
import {codeEditorMethod} from '../helpers/code-document-editor.mjs';
import {readPseudocodeImporterSource} from '../../scripts/lib/pseudocode-importer-source.mjs';
import {crispBasicFirmwareProfiles, crispBasicFirmwareProfilesForCircuit, exportCrispBasicCircuit,
    readCrispBasicFirmwareResult} from
    '../../overlay/scratch-gui/src/lib/crisplib-basic-firmware.js';

const overlay = new URL('../../overlay/scratch-gui/', import.meta.url);

test('each CrispLib firmware export preserves BASIC and includes its matching board and build inputs', async () => {
    const source = '10 REM User edit\n20 PRINT FNCircuitMotorCoast(1)\n';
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
        if (profile.id === 'pico-lcd20') {
            await assert.rejects(readCrispBasicFirmwareResult(withImage(image.subarray(0, -512)), options),
                /missing, duplicated, or incomplete blocks/);
        }
    }
});


test('the export chooser offers board-matched recipes and keeps reference-only exports available', () => {
    const options = parts => crispBasicFirmwareProfilesForCircuit({parts}).map(profile => profile.id);
    assert.deepEqual(options([{kind: 'arduino_uno'}]), ['avr-uno-l293d', 'avr-uno-gpio-peripherals']);
    assert.deepEqual(options([{kind: 'arduino_nano'}]), ['avr-nano-l293d', 'avr-nano-gpio-peripherals']);
    assert.deepEqual(options([{kind: 'microbit_breakout'}]),
        ['microbit-v2-gpio-peripherals', 'microbit-v2-keypad']);
    assert.deepEqual(options([{kind: 'pi_pico'}]), ['pico-l293d', 'pico-lcd20', 'pico-gpio-peripherals']);
    for (const board of ['stm32f030', 'stm32g030']) {
        assert.deepEqual(options([{kind: 'mcu', params: {device: board}}]),
            ['l293d', 'lcd20', 'oled-text', 'sh1106-text', 'tcs34725', 'gpio-peripherals', 'keypad']
                .map(scenario => `${board}-${scenario}`));
    }
    assert.deepEqual(options([{kind: 'arduino_uno'}, {kind: 'arduino_uno'}]), []);
    assert.deepEqual(options([{kind: 'resistor'}]), []);
    assert.equal(crispBasicFirmwareProfilesForCircuit(undefined), crispBasicFirmwareProfiles);
});

test('the rebuilt firmware picker and pending read belong to the originating project', async () => {
    const source = readPseudocodeImporterSource();
    const methods = ['openCrispBasicFirmwarePicker () {', 'async loadCrispBasicFirmwareResult (event) {',
        'cancelLibraryBuild () {', 'finishLibraryBuild (build, isCurrent) {']
        .map(signature => codeEditorMethod(source, signature)).join('\n');
    let readCount = 0;
    let completeRead;
    const Editor = new Function('readCrispBasicFirmwareResult', 'pickLocale', `return class { ${methods} }`)(
        () => {
            readCount++;
            return new Promise(resolve => { completeRead = resolve; });
        }, () => 'en'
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
});
