// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {codeExampleBasicProfile, codeExampleVariantKey, examplesForCode, groupCodeExamples,
    matchesCodeExampleScope, matchesCodeExampleSearch, resolveCodeExampleTarget}
    from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {basicProfileFor, codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {projectIds} from '../scripts/lib/electron-basic-ii-projects.mjs';
import {liveActivities} from '../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';

const entries = examplesForCode.filter(row => row.collection === 'Electron Starter');
const filters = (machine, basicProfile, edition, locale) => entries.filter(row =>
    matchesCodeExampleScope(row, {machine, language: 'basic', basicProfile}) &&
    row.sourceLocale === locale && row.resource.edition === edition);

test('only metadata enters the shared catalogue, with one card per activity and stable variant keys', () => {
    const groups = groupCodeExamples(entries, row => row.title);
    assert.equal(groups.length, 19);
    assert.deepEqual(groups.map(group => group.title.toLowerCase()).sort(), [...liveActivities].sort());
    assert.equal(new Set(entries.map(codeExampleVariantKey)).size, entries.length);
    assert.equal(new Set(entries.map(row => row.id)).size, entries.length);
    assert.equal(entries.length, 7 * 38 + 76 + 2 * projectIds.length + 16);
    for (const item of entries) {
        assert.equal(item.source, undefined);
        assert.equal(item.resource.asset?.program, undefined);
        assert.ok(item.summary.en && item.summary.de);
        assert.equal(codeExampleBasicProfile(item), basicProfileFor(item.machine === 'stage' ? null : item.machine, item.profile)?.id);
        for (const current of [null, 'z80', 'pico', 'acorn-electron']) {
            assert.equal(resolveCodeExampleTarget(item, null, current), item.machine === 'stage' ? null : item.machine);
        }
        for (const locale of ['en', 'de']) {
            assert.ok(matchesCodeExampleSearch('electron ' + item.summary[locale], [item.collection, item.summary[locale]]));
        }
        assert.equal(matchesCodeExampleScope(item, {machine: 'pico', language: 'c'}), false);
        assert.equal(matchesCodeExampleScope(item, {language: 'basic', basicProfile: 'crispbasic-cpc'}),
            item.resource.edition === 'cpc');
        if (item.resource.edition === 'cpc') {
            assert.ok(item.resource.asset.bytes > 0);
            assert.match(item.resource.asset.sha256, /^[a-f0-9]{64}$/);
        }
        if (item.resource.edition.endsWith('6502')) {
            assert.ok(['en', 'de'].every(locale => item.editionLabel[locale].includes('6502')));
        }
    }
});

for (const language of ['en', 'de']) {
    const accelerated = ['biorhythms', 'marslander', 'dodgems'];
    const standalone = liveActivities.filter(id => id !== 'intro');
    for (const [machine, profile, edition, ids] of [
        // CPC editions sit on the simulated CPC 6128 since #2647, not on the Stage.
        ['cpc6128', 'crispbasic-cpc', 'cpc', liveActivities],
        ['acorn-electron', 'basic-ii', 'standalone6502', accelerated],
        ['acorn-electron', 'basic-ii', 'visit6502', accelerated],
        ['acorn-electron', 'basic-ii', 'project6502', ['dodgems']],
        ['acorn-electron', 'basic-ii', 'tour6502', ['intro']],
        ['stage', 'crispbasic', 'full', liveActivities], ['stage', 'crispbasic-sdl', 'full', liveActivities],
        ['stage', 'crispbasic-sdl', 'wasm', liveActivities], ['z80', 'bbc', 'z80', liveActivities],
        ['pico', 'pico-bbcbasic', 'pico', liveActivities], ['pico', 'pico-crispbasic', 'pico', liveActivities],
        ['acorn-electron', 'basic-ii', 'standalone', liveActivities], ['acorn-electron', 'basic-ii', 'visit', standalone],
        ['acorn-electron', 'basic-ii', 'tour', ['intro']], ['acorn-electron', 'basic-ii', 'project', projectIds]
    ]) test([language, machine, profile, edition].join(' · '), () => {
        const rows = filters(machine, profile, edition, language);
        assert.deepEqual(rows.map(row => row.resource.id).sort(), [...ids].sort());
        assert.ok(rows.every(row => row.id === ['electron', row.resource.id, profile, edition, language].join('-')));
    });
}

test('no legacy selection surface or substitute Electron execution engine', async () => {
    const source = await readFile('overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', 'utf8');
    assert.doesNotMatch(source, /bw-crispbasic-electron|basicStarter|loadElectronStarter|electronStarterIds/);
    assert.ok(source.includes('bw-code-examples-trigger'));
    const routes = codeLanguageRoutes('basic', 'acorn-electron');
    assert.equal(routes.length, 1);
    assert.equal(routes[0].kind, 'simulator');
    assert.equal(routes[0].requires, 'local-roms');
});

test('the cross-platform audit counts each runnable edition on its own machine and profile exactly once', () => {
    const script = fileURLToPath(new URL('../scripts/audit-code-example-coverage.mjs', import.meta.url));
    const rows = JSON.parse(execFileSync(process.execPath, [script, '--cases'], {maxBuffer: 1 << 28}));
    const ids = new Set(entries.map(example => example.id));
    const actual = rows.flatMap(row => row.examples.filter(example => ids.has(example.id))
        .map(example => [row.machine, row.language, row.profile, example.id]));
    const expected = entries
        .map(example => [example.machine, example.language, example.profile, example.id]);
    assert.deepEqual(actual.sort(), expected.sort());
});
