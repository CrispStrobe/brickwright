// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ackArtifactExportRoutes, ackInAppRoutes, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {PDP11_DEVICE, PDP11_IMAGE_BYTES, PDP11_IMAGE_SHA256, PDP11_PROGRAM_MAX_BYTES,
    readPdp11Disk, stagePdp11Program} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack.js';
import {createCompiler} from '../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs';
import {runV7} from '../overlay/scratch-gui/static/pdp11/v7.mjs';

const directory = new URL('../overlay/scratch-gui/static/pdp11/', import.meta.url);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const languages = ['c', 'pascal', 'modula2'];

test('PDP-11 assets and notices match the pinned Open SIMH manifest', async () => {
    const manifest = JSON.parse(await readFile(new URL('manifest.json', directory), 'utf8'));
    assert.equal(manifest.source, '8eb3e20b4ce734842f2d7f4f189f4cc1c33f1528');
    assert.equal(Object.keys(manifest.files).length, 13);
    for (const [file, {bytes, sha256: expected}] of Object.entries(manifest.files)) {
        const contents = await readFile(new URL(file, directory));
        assert.equal(contents.length, bytes, file);
        assert.equal(sha256(contents), expected, file);
    }
});

test('V7 is an explicit machine route for C, Pascal, and Modula-2 with a BASIC download', () => {
    for (const lang of languages) {
        const route = ackRouteFor(lang, PDP11_DEVICE, 'pdpv7');
        assert.equal(route.format, 'out');
        assert.equal(route.requiresMachine, true);
        assert.ok(codeLanguageRoutes(lang, PDP11_DEVICE).some(candidate => candidate.id === 'ack:pdpv7'));
        assert.ok(!ackInAppRoutes(lang).some(candidate => candidate.platform === 'pdpv7'));
        assert.ok(ackArtifactExportRoutes(lang).some(candidate => candidate.platform === 'pdpv7'));
        assert.equal(examples.filter(example => example.language === lang && example.machine === PDP11_DEVICE).length, 1);
    }
    assert.equal(ackRouteFor('ack-basic', PDP11_DEVICE, 'pdpv7'), null);
    assert.ok(ackArtifactExportRoutes('ack-basic').some(route => route.platform === 'pdpv7'));
});

test('V7 loader rejects incorrect media and staging rejects executable overflow', async () => {
    await assert.rejects(readPdp11Disk(new Blob([new Uint8Array(32)])), /10 MiB/);
    await assert.rejects(readPdp11Disk(new Blob([new Uint8Array(PDP11_IMAGE_BYTES)])), /differs/);
    assert.throws(() => stagePdp11Program(new Uint8Array(), new Uint8Array(PDP11_PROGRAM_MAX_BYTES + 1)), /exceeds/);
});

const diskPath = process.env.BW_PDP11_V7_DISK;
for (const lang of languages) {
    test(`ACK ${lang} Code example boots on the original UNIX V7 RL02 image at -O0 and -O1`,
        {skip: !diskPath && 'Set BW_PDP11_V7_DISK to the original unix_v7_rl.dsk'}, async () => {
            const disk = await readPdp11Disk(new Blob([await readFile(diskPath)]));
            const {source} = examples.find(example => example.language === lang && example.machine === PDP11_DEVICE);
            for (const optimize of [0, 1]) {
                const artifact = await compileAck(source, ackRouteFor(lang, PDP11_DEVICE, 'pdpv7'), {
                    loadCompiler: async () => ({createCompiler}), optimize
                });
                assert.ok(artifact.length > 10 * 512, 'Fixture must use indirect data blocks');
                assert.deepEqual(await runV7(stagePdp11Program(disk, artifact), 'bwrun'), {
                    stdout: 'UNIX V7 42\n', exitCode: 0
                });
            }
            assert.equal(sha256(disk), PDP11_IMAGE_SHA256);
        });
}
