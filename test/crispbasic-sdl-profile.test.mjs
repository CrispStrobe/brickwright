// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {basicProfileChoices, basicProfileCompatible, codeLanguageRoutes, codeProfileMachines}
    from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

const assets = new URL('../overlay/scratch-gui/static/crispbasic-sdl/', import.meta.url);

test('the SDL payload matches its supplier receipt byte for byte', async () => {
    const bytes = await readFile(new URL('build.json', assets));
    const hash = data => createHash('sha256').update(data).digest('hex');
    assert.equal(hash(bytes), 'b3ecbbb069a7b6347e6c8deca85a62a8bd6fc543beb9e63229fe12bbbb3aab1c');
    const receipt = JSON.parse(bytes);
    assert.equal(receipt.backend, 'bbcsdl-sdl-wasm');
    assert.equal(receipt.notices.some(item => item.name === 'BBCSDL'), true);
    for (const item of receipt.files) {
        const file = await readFile(new URL(item.path, assets));
        assert.equal(file.length, item.bytes, item.path);
        assert.equal(hash(file), item.sha256, item.path);
    }
});

test('the Code SDL profile uses the in-app target and appears disabled for other machines', () => {
    const hasSdl = rows => rows.some(row => row.id === 'crispbasic-sdl');
    assert.ok(hasSdl(codeLanguageRoutes('basic', null)));
    for (const {id} of codeProfileMachines.filter(machine => machine.id)) {
        const profile = basicProfileChoices(id).find(row => row.id === 'crispbasic-sdl');
        assert.equal(basicProfileCompatible(profile, id), false, id);
        assert.ok(!hasSdl(codeLanguageRoutes('basic', id)), id);
    }
});
