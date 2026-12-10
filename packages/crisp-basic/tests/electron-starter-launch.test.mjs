// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {after, before, test} from 'node:test';
import {cp, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {packageElectronStarter} from '../scripts/package-electron-starter.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {runSDL} from './helpers/electron-starter-sdl.mjs';

let directory;
let packaged;

// These integration checks intentionally require both the real native
// tokenizer and the matching full SDL runtime. No generated program is stubbed.
before(async () => {
    directory = await mkdtemp(join(tmpdir(), 'crisp starter launch '));
    const outputDir = join(directory, 'tokenized activities');
    packaged = await packageElectronStarter({outputDir, native: nativeOptions()});
}, {timeout: 60000});

after(async () => {
    if (directory) await rm(directory, {recursive: true, force: true});
});

async function launch(t, outputDir, keys, expectedOutput) {
    const intro = join(outputDir, 'intro.bbc');
    assert.ok(intro.includes(' '), 'exercise CHAIN and @dir$ with spaces in the package path');
    const literal = intro.replaceAll('"', '""');
    return runSDL(t, 'intro', `CHAIN "${literal}"`, {
        // The real INTRO file replaces this wrapper. Its own CHAIN must then
        // find the generated child alongside it, outside the process cwd.
        programPath: intro, keys, expectedOutput
    });
}

const journeys = [
    {name: 'clock', choice: 1, keys: '12\r34\r56\rQ', title: /CLOCK - follow the hands/},
    {name: 'sketch', choice: 2, keys: 'ddwwp2ssQ', title: /SKETCH - make your own picture/},
    {name: 'piano', choice: 3, keys: 'awsekQ', title: /PIANO - try a tune of your own/},
    {name: 'marslander', choice: 4, keys: 'adwQ', title: /QUIET DESCENT/}
];

for (const journey of journeys) {
    test(`packaged INTRO launches ${journey.name.toUpperCase()} through the real SDL menu`, {timeout: 30000}, async t => {
        const {text} = await launch(t, packaged.outputDir, `x${journey.choice}\r${journey.keys}`, journey.title);
        assert.match(text, /WELCOME TO ELECTRON STARTER/);
        assert.match(text, /ELECTRON STARTER - new BASIC programs/);
        assert.doesNotMatch(text, /Cannot load /);
        assert.doesNotMatch(text, /STARTER_OK/, 'the packaged CHAIN must replace the test wrapper');
    });
}

test('packaged INTRO reports a missing companion, returns to its menu, and accepts Q', {timeout: 30000}, async t => {
    const incomplete = join(directory, 'missing companion activities');
    await cp(packaged.outputDir, incomplete, {recursive: true});
    await rm(join(incomplete, 'clock.bbc'));
    const {text} = await launch(t, incomplete, 'x1\rxQ\r', /Cannot load clock\. Press a key\./);
    const errorAt = text.indexOf('Cannot load clock. Press a key.');
    assert.ok(text.lastIndexOf('ELECTRON STARTER - new BASIC programs') > errorAt,
        'dismiss the error and redraw the menu before the queued Q exits');
    assert.doesNotMatch(text, /CLOCK - set a time/);
    assert.doesNotMatch(text, /STARTER_OK/, 'the packaged INTRO must own the recovery path');
});
