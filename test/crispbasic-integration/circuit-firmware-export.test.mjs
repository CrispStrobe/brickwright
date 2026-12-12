// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import JSZip from 'jszip';
import {crispBasicFirmwareProfiles, exportCrispBasicCircuit, readCrispBasicFirmwareResult} from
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
    }
});
