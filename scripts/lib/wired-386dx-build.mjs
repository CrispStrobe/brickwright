// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';

const FULL_SHA = /^[0-9a-f]{40}$/;

async function readBuildRecord (base, filename, fetchImpl) {
    const url = new URL(filename, base);
    const response = await fetchImpl(url, {
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(10000)
    });
    assert.equal(response.status, 200, `Could not read ${url.href} (HTTP ${response.status})`);
    return response.json();
}

/** Check the served build before starting the browser. The workflow separately verifies installed package bytes. */
export async function verifyWired386DXBuild (base, {env = process.env, fetchImpl = globalThis.fetch} = {}) {
    const expectedCommit = env.GITHUB_SHA;
    const expectedPackages = {
        'bw-board': env.BW_WIRED_386DX_BOARD_SHA,
        'bw-circuit-ui': env.BW_WIRED_386DX_UI_SHA
    };
    if (env.CI || expectedCommit || Object.values(expectedPackages).some(Boolean)) {
        assert.match(expectedCommit || '', FULL_SHA, 'Expected a full Brickwright commit from GITHUB_SHA');
        for (const [name, sha] of Object.entries(expectedPackages)) {
            assert.match(sha || '', FULL_SHA, `Expected a full ${name} commit`);
        }
    }

    const manifest = await readBuildRecord(base, 'brickwright-build.json', fetchImpl);
    assert.ok(manifest?.schema === 2 && manifest.product === 'Brickwright', 'Expected a schema-2 Brickwright build');
    const {commit} = manifest;
    assert.match(commit || '', /^[0-9a-f]{7,40}$/, 'Missing Brickwright build commit');
    if (expectedCommit) {
        assert.equal(commit, expectedCommit.slice(0, 7), 'Served Brickwright build belongs to a different commit');
    }

    const notices = await readBuildRecord(base, 'static/licenses/bw-packages.sources.json', fetchImpl);
    assert.ok(notices?.schemaVersion === 1 && Array.isArray(notices.packages), 'Expected schema-1 package notices');
    const packages = {};
    for (const [name, expected] of Object.entries(expectedPackages)) {
        const entries = notices.packages.filter(entry => entry?.name === name);
        assert.equal(entries.length, 1, `Expected exactly one notice for ${name}`);
        const actual = entries[0].commit;
        assert.match(actual || '', FULL_SHA, `Invalid commit in the ${name} notice`);
        if (expected) assert.equal(actual, expected, `Served ${name} belongs to a different commit`);
        packages[name] = actual;
    }

    return {commit, board: packages['bw-board'], ui: packages['bw-circuit-ui']};
}
