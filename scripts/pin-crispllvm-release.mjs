#!/usr/bin/env node
// Pin a CrispLLVM release as the optional 'crispllvm-wasm' runtime package.
//   node scripts/pin-crispllvm-release.mjs v0.1.0 [--write]
// Reads manifest.json from the release's CORS mirror (GitHub Pages) AND from the
// GitHub release itself, requires them to be byte-identical, and prints (or with
// --write, stores) the manifest-pinned inventory record. Regenerate the inventory
// module afterwards: node scripts/generate-runtime-package-inventory.mjs
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {validateRuntimePackageInventory} from './lib/runtime-package-inventory.mjs';

const tag = process.argv[2];
if (!/^v\d+\.\d+\.\d+$/.test(tag || '')) throw new Error('usage: pin-crispllvm-release.mjs vX.Y.Z [--write]');
const version = tag.slice(1);
const REPO = 'CrispStrobe/CrispLLVM';
const origin = `https://crispstrobe.github.io/CrispLLVM/packs/${version}/`;
const INVENTORY = new URL('../overlay/scratch-gui/src/lib/runtime-package-inventory.json', import.meta.url);

const response = await fetch(new URL('manifest.json', origin));
if (!response.ok) throw new Error(`the Pages mirror returned HTTP ${response.status} for ${tag}`);
const fromPages = new Uint8Array(await response.arrayBuffer());
const fromRelease = execFileSync('gh', ['release', 'download', tag, '-R', REPO, '-p', 'manifest.json', '-O', '-'], {maxBuffer: 1 << 26});
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
if (sha(fromPages) !== sha(fromRelease)) throw new Error('the Pages mirror and the GitHub release disagree on manifest.json');
const manifest = JSON.parse(new TextDecoder().decode(fromPages));
const commit = execFileSync('git', ['ls-remote', `https://github.com/${REPO}`, `refs/tags/${tag}^{}`], {encoding: 'utf8'}).split(/\s/)[0];
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error(`cannot resolve ${tag} to a commit`);
if (manifest.version !== version || manifest.inputs?.sourceRevision !== commit) {
    throw new Error(`manifest version or source revision does not match ${tag}`);
}

const record = {
    id: 'crispllvm-wasm',
    name: 'CrispLLVM Clang/LLD WebAssembly pack',
    version,
    adapterVersion: manifest.adapter,
    kind: 'compiler-toolchain',
    targets: Object.keys(manifest.targets || {}),
    compilerLicense: {
        declaredSpdx: 'Apache-2.0 WITH LLVM-exception',
        status: 'permissive-declared',
        licenseUrl: `https://github.com/llvm/llvm-project/blob/${manifest.inputs.llvm.commit}/llvm/LICENSE.TXT`,
        sourceUrl: `https://github.com/llvm/llvm-project/releases/tag/${manifest.inputs.llvm.release}`,
        buildInfoUrl: `https://github.com/${REPO}/tree/${commit}`,
        note: 'Clang and LLD built unmodified from the pinned LLVM release; compiler-host runtime notices (Emscripten MIT/NCSA, musl MIT) ship in notices/. Per-file licenses are in the pinned manifest.'
    },
    runtimeLicense: {
        status: 'declared-per-file',
        evidenceUrl: `https://github.com/${REPO}/blob/${commit}/lock/package-allowlist.json`,
        note: 'Every member carries its own license in the pinned manifest; target runtimes are inventoried separately from the compiler.'
    },
    delivery: 'optional-user-download',
    bundled: false,
    origin,
    cacheName: 'bw-llvm-wasm-v1',
    // CrispLLVM installs into IndexedDB (database bw-llvm-wasm-v1); sw.js's
    // Cache Storage purge does not apply to it.
    storage: 'indexeddb',
    files: ['manifest.json', ...manifest.files.map(f => f.path)],
    integrity: {
        status: 'manifest-pinned',
        algorithm: 'SHA-256',
        sourceRevision: commit,
        release: tag,
        releaseUrl: `https://github.com/${REPO}/releases/tag/${tag}`,
        manifest: {sha256: sha(fromPages), bytes: fromPages.byteLength},
        note: 'The pinned manifest lists every member with its length and SHA-256; the app verifies the manifest against this pin and each member against the manifest before use.'
    },
    buildExclusions: {directories: ['crispllvm'], filenames: ['clang.wasm', 'lld.wasm', 'crispllvm-adapter.js']}
};
const inventory = JSON.parse(readFileSync(INVENTORY, 'utf8'));
const previous = inventory.packages.findIndex(pkg => pkg.id === record.id);
if (previous < 0) inventory.packages.push(record);
else inventory.packages[previous] = record;
validateRuntimePackageInventory(inventory);
if (process.argv.includes('--write')) {
    writeFileSync(INVENTORY, `${JSON.stringify(inventory, null, 2)}\n`);
    console.log(`pinned ${tag}: manifest ${record.integrity.manifest.sha256} (${record.files.length} files, targets ${record.targets.join(', ')})`);
} else {
    console.log(JSON.stringify(record, null, 2));
}
