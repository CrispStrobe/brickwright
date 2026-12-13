// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);

test('the CrispLib Circuit bundle matches its compiler pins and asset inventory', () => {
    execFileSync(process.execPath, ['scripts/package-crisplib-circuit.mjs', '--check'], {
        cwd: fileURLToPath(root),
        stdio: 'pipe'
    });
});

test('the bundled Circuit manifest is mirrored for the GUI build', async () => {
    const path = 'scratch-gui/static/ack-circuit/manifest.json';
    const [overlay, bundled] = await Promise.all(['overlay', 'packages'].map(directory =>
        readFile(new URL(directory + '/' + path, root))));
    assert.deepEqual(bundled, overlay);
});
