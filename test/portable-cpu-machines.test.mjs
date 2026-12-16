// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {packagePortableCpu} from '../scripts/package-portable-cpu.mjs';

test('unavailable CPU runner assets fail the build without creating an incomplete installation', async () => {
    const root = await mkdtemp(join(tmpdir(), 'portable-cpu-test-'));
    try {
        await assert.rejects(packagePortableCpu(join(root, 'assets'), async () => ({
            ok: false,
            status: 404
        })), /HTTP 404/);
        assert.deepEqual(await readdir(root), []);
    } finally {
        await rm(root, {recursive: true, force: true});
    }
});

test('modified CPU runner assets are rejected before replacing the installed files', async () => {
    const root = await mkdtemp(join(tmpdir(), 'portable-cpu-test-'));
    try {
        const target = join(root, 'assets');
        await mkdir(target);
        await writeFile(join(target, 'LICENSE'), 'previous bytes');
        await assert.rejects(packagePortableCpu(target, async () => new Response('wrong bytes')), /SHA-256 mismatch/);
        assert.deepEqual(await readdir(target), ['LICENSE']);
        assert.equal(await readFile(join(target, 'LICENSE'), 'utf8'), 'previous bytes');
    } finally {
        await rm(root, {recursive: true, force: true});
    }
});
