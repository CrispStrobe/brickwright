// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compile} from '../../lib/pxt-node.mjs';
import {createGameplayReplay} from './gameplay-replay.mjs';
import {readArcadeProbeProject} from './project.mjs';

const {output, replay} = await createGameplayReplay('verify-project-inputs.mjs');
const project = (source, additional = {}) => ({
    ...additional,
    'main.ts': source,
    'pxt.json': JSON.stringify({
        name: 'metadata-fixture',
        dependencies: {device: '*'},
        files: ['main.ts', ...Object.keys(additional)]
    })
});

const docs = {
    'tutorial-extra.md': '# Guide\nThis can contain arbitrary tutorial text.',
    'docs/nested/guide.md': '# Nested guide',
    '_history': '[{"time":0}]'
};
const base = await compile('arcade', project('scene.setBackgroundColor(8)'));
const metadata = await compile('arcade', project('scene.setBackgroundColor(8)', docs));
assert.ok(base.success && metadata.success, JSON.stringify([base.diagnostics, metadata.diagnostics]));
assert.equal(base.outfiles['binary.js'], metadata.outfiles['binary.js']);

const main = [
    'scene.setBackgroundColor(shade)',
    'controller.A.onEvent(ControllerButtonEvent.Pressed, () => { scene.setBackgroundColor(2) })'
].join('\n');
const raw = project(main, {
    'src/settings.ts': 'let shade = 3',
    'src/ui/setup.ts': 'shade = shade + 2',
    ...docs
});
const files = await readArcadeProbeProject('pxt.json', key => raw[key]);
const nested = await replay('arcade-nested-helpers-and-metadata', main, 10, {4: '+a', 6: '-a'}, null, files);
await writeFile(join(output, 'receipt.json'),
    JSON.stringify({metadataCompilesToIdenticalSimulatorProgram: true, nested}, null, 2) + '\n');
