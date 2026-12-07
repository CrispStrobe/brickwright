// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {codeExampleStage} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {codeExampleSurfaces, groupCodeExamples} from '../overlay/scratch-gui/src/lib/code-example-library.js';

test('CrispLib Circuit checks are discoverable as editable Code examples', async () => {
    const rows = codeExampleStage.filter(example => example.crispLibCircuit);
    assert.equal(rows.length, 151);
    assert.equal(new Set(rows.map(example => example.id)).size, rows.length);
    assert.equal(groupCodeExamples(rows, example => example.title.en).length, 31);
    for (const row of rows) {
        assert.equal(row.machine, 'arduino-uno');
        assert.ok(codeExampleSurfaces(row).includes('circuit'));
        assert.ok(row.source.trim());
        assert.ok(row.title.en.includes('CrispLib'));
        const path = new URL(`../overlay/scratch-gui/static/code-examples/${row.circuitPath}`, import.meta.url);
        const fixture = JSON.parse(await readFile(path, 'utf8'));
        assert.ok(fixture.parts.some(part => part.kind === 'arduino_uno'));
        if (row.id.endsWith('-bus-held')) {
            assert.ok(!fixture.parts.some(part => part.id === 'sclR' || part.id === 'sdaR'));
        }
    }
});
