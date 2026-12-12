// SPDX-License-Identifier: BSD-3-Clause
// The CPC and C64 BASIC profiles belong to their simulated machines (machine x
// language), not to the Scratch stage. With the stage selected they are listed
// under "Other machines" like OpenSE BASIC on the Spectrum; with the Amstrad
// CPC 6128 or Commodore 64 selected they are that machine's primary choices.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {C64_DEVICE, CPC6128_DEVICE, DEVICE_GROUPS, deviceById} from '../overlay/scratch-gui/src/lib/bw-matrix/capabilities.js';
import {
    basicProfileChoices, basicProfileCompatible, basicProfileFor, codeLanguageAvailable, codeLanguageRoutes,
    codeProfileLanguages, RETRO_BASIC_MACHINES
} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {RETRO_PROFILES} from '../overlay/scratch-gui/src/lib/retro-chips.js';
import stageExamples from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {retroBasicLessons} from '../overlay/scratch-gui/src/lib/code-example-retro-basic.js';

const CPC = ['cpcbasic', 'crispbasic-cpc', 'compact-cpc', 'cpc6128-basic'];
const C64 = ['c64-basic', 'compact-c64'];
const RETRO = [...CPC, ...C64];

// The BASIC profile selector's two sections, as pseudocode-importer.jsx
// renderProfileChoices splits them: the machine's own profiles on top, the
// rest under the "Other machines" optgroup.
const selector = device => {
    const choices = basicProfileChoices(device);
    return {
        top: choices.filter(profile => basicProfileCompatible(profile, device)).map(profile => profile.id),
        other: choices.filter(profile => !basicProfileCompatible(profile, device)).map(profile => profile.id)
    };
};

test('the Amstrad CPC 6128 and Commodore 64 are picker machines beside the Z80 and 6502 groups', () => {
    const labels = DEVICE_GROUPS.map(group => group.label);
    assert.equal(labels.indexOf('Commodore 64'), labels.indexOf('6502') + 1);
    assert.equal(labels.indexOf('Amstrad CPC'), labels.indexOf('ZX Spectrum') + 1);
    assert.ok(labels.indexOf('ZX Spectrum') > labels.indexOf('Z80'));
    for (const [label, id, name, core] of [['Amstrad CPC', CPC6128_DEVICE, 'Amstrad CPC 6128', 'cpc6128'],
        ['Commodore 64', C64_DEVICE, 'Commodore 64', 'c64']]) {
        const group = DEVICE_GROUPS.find(item => item.label === label);
        // Own core, like the KIM-1: never the Z80 or 6502 bench engines.
        assert.equal(group.core, core);
        assert.deepEqual(group.devices, [{id, label: name, compile: false, emulator: null}]);
        assert.equal(deviceById(id).programmable, false);
        assert.deepEqual([deviceById(id).sim, deviceById(id).silicon], [[], []]);
    }
});

test('Scratch stage: the six CPC/C64 profiles are under Other machines, not in the top section', () => {
    const {top, other} = selector(null);
    for (const id of RETRO) {
        assert.ok(!top.includes(id), `${id} is in the stage's top section`);
        assert.ok(other.includes(id), `${id} is missing from Other machines`);
    }
    // Machine-bound like OpenSE BASIC and BBC BASIC (Z80).
    assert.ok(other.includes('opense-basic-48k') && other.includes('bbc'));
    assert.ok(top.includes('crispbasic') && top.includes('crispbasic-sdl'));
    const routes = codeLanguageRoutes('basic', null).map(route => route.id);
    for (const id of RETRO) assert.ok(!routes.includes(id), id);
    assert.equal(basicProfileFor(null).id, 'crispbasic');
});

for (const [device, own, foreign, first] of [[CPC6128_DEVICE, CPC, C64, 'cpcbasic'], [C64_DEVICE, C64, CPC, 'c64-basic']]) {
    test(`${device}: its BASIC profiles are the top section, the other machine's are not`, () => {
        const {top, other} = selector(device);
        assert.deepEqual(top.filter(id => RETRO.includes(id)), own);
        for (const id of foreign) assert.ok(other.includes(id), id);
        assert.ok(!top.includes('crispbasic') && !top.includes('crispbasic-sdl'));
        assert.equal(basicProfileFor(device).id, first);
        // Every route runs in the simulator (the retro screen in the code pane).
        assert.deepEqual(codeLanguageRoutes('basic', device).map(route => [route.id, route.kind]),
            own.map(id => [id, 'simulator']));
        for (const id of own) {
            if (RETRO_PROFILES[id]) assert.equal(RETRO_PROFILES[id].machine, device === C64_DEVICE ? 'c64' : 'cpc6128');
        }
    });

    test(`${device} offers only its machine-specific languages`, () => {
        assert.ok(RETRO_BASIC_MACHINES.includes(device));
        const languages = codeProfileLanguages.map(({id}) => id).filter(id => codeLanguageAvailable(id, device));
        assert.deepEqual(languages.sort(), device === CPC6128_DEVICE ? ['asm', 'basic'] : ['basic']);
    });
}

test('the CPCBasic catalog examples load onto the Amstrad CPC 6128', () => {
    const examples = stageExamples.filter(example => example.profile === 'cpcbasic');
    assert.ok(examples.length > 0);
    for (const example of examples) {
        assert.equal(example.machine, CPC6128_DEVICE, example.id);
        assert.equal(example.kind, 'simulator', example.id);
        assert.match(example.id, /^basic-cpcbasic-/);
    }
});


test('the Examples selector finds all twelve retro BASIC lessons only on their owning machine', () => {
    for (const [profile, {machine}] of Object.entries(RETRO_PROFILES)) {
        const ids = new Set(retroBasicLessons.map(({id}) => `basic-${profile}-${id}`));
        const select = device => examplesForCode.filter(example => ids.has(example.id) &&
            matchesCodeExampleScope(example, {machine: device, language: 'basic', basicProfile: profile}));
        assert.deepEqual(select(machine).map(({id}) => id), [...ids], profile);
        assert.deepEqual(select('stage'), [], profile);
        assert.deepEqual(select(machine === C64_DEVICE ? CPC6128_DEVICE : C64_DEVICE), [], profile);
    }
});


test('the Electron Code tab offers BASIC II and no Scratch or circuit language routes', () => {
    const device = 'acorn-electron';
    assert.deepEqual(codeProfileLanguages.map(({id}) => id).filter(id => codeLanguageAvailable(id, device)), ['basic']);
    assert.deepEqual(codeLanguageRoutes('basic', device).map(({id}) => id), ['basic-ii']);
    assert.equal(basicProfileFor(device).id, 'basic-ii');
    assert.deepEqual(codeLanguageRoutes('pseudocode', device), []);
});
