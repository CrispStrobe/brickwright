// Test-only package bytes. Change the inventory before importing the real
// downloader; production has no bypass for verification or alternate digests.
import {createHash} from 'node:crypto';
import inventory from '../../overlay/scratch-gui/src/lib/runtime-package-inventory.mjs';

const record = inventory.packages.find(pkg => pkg.id === 'sdcc-wasm');
export const fixtureBytes = name => Buffer.from(`payload:${record.origin}static/sdcc-wasm/${name}`);
const fixtureRecord = name => {
    const bytes = fixtureBytes(name);
    return {
        sha256: createHash('sha256').update(bytes).digest('hex'),
        bytes: bytes.length,
        gitBlobSha: createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex')
    };
};
record.integrity = {
    ...record.integrity,
    artifacts: Object.fromEntries(record.files.map(name => [name, fixtureRecord(name)])),
    supplements: Object.fromEntries(Object.keys(record.integrity.supplements || {})
        .map(name => [name, fixtureRecord(name)]))
};

export const {
    primeToolchainCache, inspectToolchain, removeToolchain, measureToolchain,
    cachedResolver, cachedSupplement, TOOLCHAIN_FILES, TOOLCHAIN_SUPPLEMENTS, GPL_TOOLCHAIN_ORIGIN, TOOLCHAIN_CACHE,
    getToolchainMode, setToolchainMode, localToolchainEnabled, localCompilerRequest
} = await import('../../overlay/scratch-gui/src/lib/sdcc-wasm/toolchain-source.js');
