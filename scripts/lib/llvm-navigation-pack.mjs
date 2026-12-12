// SPDX-License-Identifier: BSD-3-Clause
// Qualification only. Never register a compiler in the application inventory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {llvmPackRecord} from '../../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';

// CrispLLVM run 48941474097. The two manifests differ only in version.
const revision = '48205f55395781db45ad6d8fa37dd7f240ba590b';
const version = '0.5.0';
const candidatePin = 'c2020bc8214b024583fd094916420ad68f8196709a62dd293a28aecea548f269';
const releasePin = 'fc261c0e8d072383a44f36f4546d7dc2ebad50509c8dcb08767c724a9d9d90ff';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export async function navigationPack (candidate, fetchImpl = fetch) {
    const base = llvmPackRecord();
    const local = candidate !== undefined;
    const origin = `https://crispstrobe.github.io/CrispLLVM/packs/${version}/`;
    const releaseUrl = `https://github.com/CrispStrobe/CrispLLVM/releases/tag/v${version}`;
    const get = async url => {
        const response = await fetchImpl(url, {cache: 'no-store'});
        assert.equal(response.status, 200, url + ' HTTP ' + response.status);
        return Buffer.from(await response.arrayBuffer());
    };
    let bytes;
    if (local) {
        assert.ok(candidate, 'supply the extracted main build directory');
        bytes = await readFile(resolve(candidate, 'manifest.json'));
        assert.equal(sha256(bytes), candidatePin, 'unexpected main build manifest');
    } else {
        const [pages, asset] = await Promise.all([
            get(origin + 'manifest.json'), get(releaseUrl.replace('/tag/', '/download/') + '/manifest.json')
        ]);
        assert.ok(pages.equals(asset), 'Pages and release manifests differ');
        assert.equal(sha256(asset), releasePin, 'unexpected published manifest');
        bytes = asset;
    }
    const manifest = JSON.parse(bytes);
    assert.equal(manifest.inputs.sourceRevision, revision);
    assert.equal(manifest.version, local ? '0.0.0-ci.' + revision.slice(0, 12) : version);
    if (local) assert.equal(sha256(JSON.stringify({...manifest, version}, null, 2) + '\n'), releasePin);
    assert.equal(manifest.adapter, '0.8.0');
    assert.deepEqual(manifest.navigation?.operations, ['hover', 'definition']);
    assert.deepEqual(Object.keys(manifest.targets), base.targets);
    const files = ['manifest.json', ...manifest.files.map(f => f.path)];
    assert.equal(new Set(files).size, files.length);
    return {
        id: base.id, cacheName: base.cacheName, storage: base.storage, files, targets: base.targets,
        origin: local ? null : origin, version: manifest.version, adapterVersion: manifest.adapter,
        integrity: {status: 'manifest-pinned', algorithm: 'SHA-256', sourceRevision: revision,
            manifest: {sha256: sha256(bytes), bytes: bytes.length}}
    };
}
