// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCardiacWorkspace} from '../overlay/scratch-gui/src/lib/cardiac-project.js';
import {cp1WorkspaceWithSource} from '../overlay/scratch-gui/src/lib/cp1-project.js';
import {confirmTrainerDraftReplacement} from '../overlay/scratch-gui/src/lib/trainer-draft-replacement.js';

const cp1 = cp1WorkspaceWithSource(null, {source: 'HLT'});
const monitor = {sha256: 'a'.repeat(64), byteLength: 2048};
const cardiac = createCardiacWorkspace('HRS');
const loadedProgram = {entry: 1, words: [{address: 1, value: 900}]};

function fixture (kind, draft, options = {}) {
    let saved = JSON.stringify(draft);
    const replace = overrides => confirmTrainerDraftReplacement({
        kind, storage: {getItem: () => saved}, source: draft.source, isCurrent: () => true,
        confirmAsync: () => assert.fail('unexpected confirmation'), ...options, ...overrides
    });
    return {replace, write: workspace => { saved = JSON.stringify(workspace); }};
}

for (const [label, workspace] of [
    ['custom monitor', {...cp1, rom: monitor}],
    ['custom configuration', {...cp1, configuration: {...cp1.configuration, expansion: true}}]
]) {
    test(`a Circuit CP1 example prompts before replacing a ${label} with the same listing`, async () => {
        const {replace} = fixture('cp1', workspace, {configuration: cp1.configuration});
        let prompted = false;
        assert.equal(await replace({confirmAsync: async () => { prompted = true; return false; }}), null);
        assert.equal(prompted, true);
    });
}

for (const [label, workspace] of [
    ['assembled image', {...cardiac, loadedProgram}],
    ['input mode', {...cardiac, inputMode: 'circuit'}]
]) {
    test(`a CARDIAC example prompts before replacing the saved ${label}`, async () => {
        const {replace} = fixture('cardiac', workspace);
        let prompted = false;
        assert.equal(await replace({confirmAsync: async () => { prompted = true; return false; }}), null);
        assert.equal(prompted, true);
    });
}

test('CARDIAC activation retains ownership, while a new assembled image invalidates it', async () => {
    const {replace, write} = fixture('cardiac', {...cardiac, active: false});
    const ownsDraft = await replace();
    write(cardiac);
    assert.equal(ownsDraft(), true);
    write({...cardiac, loadedProgram});
    assert.equal(ownsDraft(), false);
});

test('a CP1 monitor changed during confirmation invalidates the approval', async () => {
    const {replace, write} = fixture('cp1', cp1);
    assert.equal(await replace({source: 'different listing', confirmAsync: async () => {
        write({...cp1, rom: monitor});
        return true;
    }}), null);
});

test('an unrecognized saved workspace requires approval before it can be overwritten', async () => {
    const {replace} = fixture('cp1', {...cp1, version: 99});
    let prompted = false;
    assert.equal(await replace({confirmAsync: async () => { prompted = true; return false; }}), null);
    assert.equal(prompted, true);
});

test('a CP1 source handoff honors an explicit monitor reset in a mounted editor', () => {
    const workspace = {...cp1, rom: monitor};
    assert.deepEqual(cp1WorkspaceWithSource(workspace, {source: 'new listing'}).rom, monitor);
    assert.equal(cp1WorkspaceWithSource(workspace, {source: 'new listing', rom: null}).rom, null);
});
