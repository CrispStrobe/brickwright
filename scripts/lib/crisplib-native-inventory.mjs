// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join, posix} from 'node:path';
import {circuitGalleryExample, resolveExampleBench} from '../../overlay/scratch-gui/src/lib/example-bench.js';

const consumers = new Map([
    ['ack-basic', 'ACK EM BASIC'],
    ['ack-pascal', 'ACK Pascal'],
    ['pascal', 'ACK Pascal'],
    ['crispbasic', 'CrispBASIC'],
    ['logo', 'CrispLogo'],
    ['cowgol', 'Cowgol']
]);

export async function crispLibNativeInventory(directory, builds = {}) {
    const index = JSON.parse(await readFile(join(directory, 'index.json'), 'utf8'));
    const images = new Map();
    const circuits = new Map();
    const routes = new Set();

    async function addAsset(assets, path) {
        assert.ok(typeof path === 'string' && !path.includes('\\') && !posix.isAbsolute(path) &&
            !path.split('/').some(part => !part || part === '.' || part === '..'),
        `Invalid Circuit gallery asset path: ${path}`);
        if (!assets.has(path)) {
            const data = await readFile(join(directory, path));
            assert.ok(data.length, `Empty Circuit gallery asset: ${path}`);
            assets.set(path, {bytes: data.length, sha256: createHash('sha256').update(data).digest('hex')});
        }
        return assets.get(path);
    }

    for (const row of index) {
        if (!row.id.startsWith('crisplib-') || !row.files?.rom) continue;
        const example = circuitGalleryExample(row);
        assert.ok(example?.targets?.length, `No Circuit gallery targets for ${row.id}`);
        const image = await addAsset(images, example.files.rom);
        const consumer = consumers.get(posix.basename(example.files.rom, posix.extname(example.files.rom)));
        assert.ok(consumer, `Unknown CrispLib firmware consumer: ${example.files.rom}`);
        image.consumer = consumer;
        image.routes ??= [];
        for (const board of example.targets) {
            const {path, error} = resolveExampleBench(example, board);
            assert.ok(path, error || `No circuit for ${example.id} on ${board}`);
            const route = `${example.id}/${board}`;
            assert.ok(!routes.has(route), `Duplicate Circuit gallery route: ${route}`);
            routes.add(route);
            await addAsset(circuits, path);
            image.routes.push({example: example.id, board, circuit: path,
                ...(example.firmwareChip && {firmwareChip: example.firmwareChip}),
                ...(example.machinePreset && {machinePreset: example.machinePreset}),
                ...(example.restartCircuitOnStart && {restartCircuitOnStart: true})});
        }
    }

    for (const [id, build] of Object.entries(builds).sort()) {
        for (const source of [build.sdk, build.compiler]) {
            assert.match(source.repository, /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/);
            assert.match(source.revision, /^[0-9a-f]{40}$/);
        }
        assert.ok(Object.keys(build.images).length, `No firmware images in build ${id}`);
        for (const [path, sha256] of Object.entries(build.images)) {
            const image = images.get(path);
            assert.ok(image, `Built firmware is absent from the Circuit gallery: ${path}`);
            assert.equal(image.sha256, sha256, `Stale native firmware build record: ${path}`);
            assert.ok(!image.build, `Multiple native builds claimed for ${path}`);
            image.build = id;
        }
    }

    return {
        schemaVersion: 1,
        assetBase: '../../examples/',
        installedSources: 'manifest.json#/sources',
        builds: Object.fromEntries(Object.entries(builds).sort().map(([id, {images, ...details}]) => [id, details])),
        images: Object.fromEntries([...images].sort()),
        circuits: Object.fromEntries([...circuits].sort())
    };
}
