// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import JSZip from 'jszip';
import {exportCrispBasicCircuit, readCrispBasicFirmwareResult} from '../overlay/scratch-gui/src/lib/crisplib-basic-firmware.js';

const overlay = new URL('../overlay/scratch-gui/', import.meta.url);
const fixture = new URL('native-examples/crisplib-pico-gpio-peripherals/', overlay);
const firmware = readFileSync(new URL('crispbasic.uf2', fixture));
const realSdk = JSON.parse(readFileSync(new URL('static/ack-circuit/basic-firmware.json', overlay), 'utf8'));
const source = '10 PRINT "Test"';
const profileId = 'pico-gpio-peripherals';
const circuit = () => ({parts: [{kind: 'pi_pico', id: 'board'}]});
const hash = data => createHash('sha256').update(data).digest('hex');
const canonical = data => JSON.stringify(data, (_key, value) => value && typeof value === 'object' &&
    !Array.isArray(value) ? Object.fromEntries(Object.keys(value).sort().map(key => [key, value[key]])) : value);
const baseURL = 'https://brickwright.test/';
const fetchSdk = sdk => async url => Response.json(url.pathname.startsWith('/examples/') ? circuit() : sdk);
const exportOptions = {source, profileId, baseURL};

test('the exported circuit and its hash both reflect the wiring at the time of export', async () => {
    const authoredCircuit = circuit();
    const before = canonical(authoredCircuit);
    const archive = await exportCrispBasicCircuit({...exportOptions, authoredCircuit, async fetchAsset (url) {
        authoredCircuit.parts[0].id = 'later edit';
        return fetchSdk(realSdk)(url);
    }});
    const zip = await JSZip.loadAsync(archive.bytes);
    const saved = JSON.parse(await zip.file('circuit.json').async('text'));
    const profile = JSON.parse(await zip.file('build-profile.json').async('text'));
    assert.equal(canonical(saved), before);
    assert.equal(profile.circuitHash, hash(before));
});

test('an authored circuit with the wrong board is rejected before fetching SDK files', async () => {
    let calls = 0;
    await assert.rejects(exportCrispBasicCircuit({...exportOptions, authoredCircuit: {parts: [{kind: 'arduino_uno'}]},
        async fetchAsset (url) { calls++; return fetchSdk(realSdk)(url); }}), /exactly one pi_pico/);
    assert.equal(calls, 0);
});

test('an already-aborted firmware export starts no requests', async () => {
    await assert.rejects(exportCrispBasicCircuit({...exportOptions, signal: AbortSignal.abort(),
        fetchAsset: () => assert.fail('obsolete firmware export requested an asset')}), {name: 'AbortError'});
});

test('a firmware export cancelled during asset loading does not return a ZIP', async () => {
    const controller = new AbortController();
    await assert.rejects(exportCrispBasicCircuit({...exportOptions, signal: controller.signal, async fetchAsset (url) {
        controller.abort();
        return fetchSdk(realSdk)(url);
    }}), {name: 'AbortError'});
});

test('SDK recipes without a build command are rejected before creating a ZIP', async () => {
    const platform = {...realSdk.platforms.rp2040};
    delete platform['tools/build-pico-circuit.sh'];
    const sdk = {...realSdk, platforms: {...realSdk.platforms, rp2040: platform}};
    await assert.rejects(exportCrispBasicCircuit({...exportOptions, fetchAsset: fetchSdk(sdk)}), /package is incomplete/);
});

test('a firmware package cannot collide with generated archive entries', async () => {
    const sdk = {...realSdk, common: {...realSdk.common, 'Program.bas': 'supplier listing'}};
    await assert.rejects(exportCrispBasicCircuit({...exportOptions, fetchAsset: fetchSdk(sdk)}),
        /invalid or conflicting files/);
});

test('a firmware package cannot include entries outside its relative archive paths', async () => {
    for (const name of ['../listing.bas', 'include/../listing.bas', 'include\\listing.bas', '/listing.bas']) {
        const sdk = {...realSdk, common: {...realSdk.common, [name]: 'unexpected entry'}};
        await assert.rejects(exportCrispBasicCircuit({...exportOptions, fetchAsset: fetchSdk(sdk)}),
            /invalid or conflicting files/);
    }
});

const resultOptions = activeCircuit => ({source, circuit: activeCircuit, loadSdk: async () => realSdk});
function resultFile(bytes, activeCircuit = circuit()) {
    return new Blob([JSON.stringify({schemaVersion: 1, profileId, board: 'pi_pico', format: 'uf2',
        sourceHash: hash(source), circuitHash: hash(canonical(activeCircuit)), sdkHash: hash(canonical(realSdk)),
        image: bytes.toString('base64'), imageHash: hash(bytes)})]);
}

test('firmware import verifies against the circuit captured when reading began', async () => {
    const active = circuit();
    const file = resultFile(firmware, active);
    const pending = readCrispBasicFirmwareResult({size: file.size, text () {
        active.parts[0].id = 'changed during file read';
        return file.text();
    }}, resultOptions(active));
    const result = await pending;
    assert.deepEqual(Buffer.from(result.bytes), firmware);
});

test('duplicate target addresses cannot overwrite earlier Pico UF2 blocks', async () => {
    const bytes = Buffer.from(firmware);
    bytes.writeUInt32LE(bytes.readUInt32LE(12), 512 + 12);
    await assert.rejects(readCrispBasicFirmwareResult(resultFile(bytes), resultOptions(circuit())), /overlapping flash/);
});

test('partially overlapping Pico UF2 ranges are also rejected', async () => {
    const bytes = Buffer.from(firmware);
    bytes.writeUInt32LE(bytes.readUInt32LE(12) + 128, 512 + 12);
    await assert.rejects(readCrispBasicFirmwareResult(resultFile(bytes), resultOptions(circuit())), /overlapping flash/);
});

test('the Pico result must supply a complete boot block and reset vector', async () => {
    for (const [offset, size] of [[16, 252], [512 + 16, 4]]) {
        const bytes = Buffer.from(firmware);
        bytes.writeUInt32LE(size, offset);
        await assert.rejects(readCrispBasicFirmwareResult(resultFile(bytes), resultOptions(circuit())),
            /full flash boot block or reset vector/);
    }
});

test('valid Pico firmware still accepts reordered flash blocks after the boot block', async () => {
    const reordered = Buffer.concat([firmware.subarray(0, 512), firmware.subarray(1024, 1536),
        firmware.subarray(512, 1024), firmware.subarray(1536)]);
    const result = await readCrispBasicFirmwareResult(resultFile(reordered), resultOptions(circuit()));
    assert.deepEqual(Buffer.from(result.bytes), reordered);
});

test('SDK files cannot block extraction of a required archive directory', async () => {
    const sdk = {...realSdk, common: {...realSdk.common, tools: 'not a directory'}};
    await assert.rejects(exportCrispBasicCircuit({...exportOptions, fetchAsset: fetchSdk(sdk)}),
        /invalid or conflicting files/);
});
