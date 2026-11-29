// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {LOGIKUS_PRESETS} from '../overlay/scratch-gui/src/lib/logikus/presets.js';
import {listTests} from '../scripts/list-tests.mjs';
import {productionCatalogSources, productionObservableEvents, readProductionCatalog,
    validateProductionCatalog} from './helpers/guided-lesson-catalog.mjs';

const base = new URL('../overlay/scratch-gui/src/components/gui/', import.meta.url);
const source = await readFile(new URL('guided-lessons.jsx', base), 'utf8');
const readJson = async path => JSON.parse(await readFile(new URL(path, base), 'utf8'));
const catalog = await readProductionCatalog(source, readJson);
const gallery = JSON.parse(await readFile(new URL('../overlay/scratch-gui/examples/index.json', import.meta.url), 'utf8'));
const refs = {
    examples: new Set((Array.isArray(gallery) ? gallery : gallery.examples).map(example => example.id)),
    presets: new Set(LOGIKUS_PRESETS.map(preset => preset.id)),
    events: productionObservableEvents(source)
};

test('every production lesson participates in one global catalogue validation', () => {
    const result = validateProductionCatalog(catalog, refs);
    assert.equal(result.lessons, catalog.lessons.length);
    for (const wave of ['cp1-8', 'logikus-9', 'cardiac-9']) {
        assert.ok(catalog.sources.includes(`./lesson-waves/${wave}.json`), `${wave} remains globally covered`);
    }
    assert.ok(refs.events.has('cp1-command'), 'the existing CP1 observable is admitted');
});

test('catalogue order matches the production spread order rather than filesystem order', async () => {
    const loadedIds = [];
    for (const path of productionCatalogSources(source)) loadedIds.push(...(await readJson(path)).lessons.map(x => x.id));
    assert.deepEqual(catalog.lessons.map(lesson => lesson.id), loadedIds);
});

test('the complete catalogue gate is discovered by the ordinary fast source suite', () => {
    assert.ok(listTests('fast').includes('test/guided-lesson-catalog.test.mjs'));
});

test('source inventory rejects omitted, unresolved, duplicate and nonliteral spreads', () => {
    assert.throws(() => productionCatalogSources(source.replace('...cp1Wave.lessons, ', '')), /missing/);
    assert.throws(() => productionCatalogSources(source.replace('...cp1Wave.lessons', '...unknownWave.lessons')), /unresolved/);
    assert.throws(() => productionCatalogSources(source.replace('...cp1Wave.lessons', '...cp1Wave.lessons, ...cp1Wave.lessons')), /duplicate/);
    assert.throws(() => productionCatalogSources(source.replace('...cp1Wave.lessons', '...cp1Wave.lessons.filter(Boolean)')), /unsupported/);
    assert.throws(() => productionCatalogSources(source.replace('./lesson-waves/cp1-8.json', './lesson-waves/../cp1-8.json')), /unsafe/);
    assert.throws(() => productionCatalogSources(source.replace('./lesson-waves/cp1-8.json', './lesson-waves/cardiac-9.json')), /duplicate/);
});

test('new statically published waves are included without a second import list', async () => {
    const added = source.replace("import coreCatalog from './lessons.json';",
        "import coreCatalog from './lessons.json';\nimport futureWave from './lesson-waves/future-10.json';")
        .replace('...cardiacWave.lessons]', '...cardiacWave.lessons, ...futureWave.lessons]');
    const future = structuredClone(catalog.lessons[0]);
    future.id = 'future-independent-id';
    future.prerequisites = [];
    const loaded = await readProductionCatalog(added, path => path.endsWith('future-10.json') ?
        {lessons: [future]} : readJson(path));
    assert.equal(loaded.lessons.at(-1).id, future.id);
    assert.equal(loaded.lessons.length, catalog.lessons.length + 1);
    validateProductionCatalog(loaded, refs);
});

test('missing, empty and incompatible catalogues fail rather than silently shrinking coverage', async () => {
    await assert.rejects(readProductionCatalog(source, path => path.endsWith('cp1-8.json') ?
        Promise.reject(new Error('missing catalogue file')) : readJson(path)), /missing catalogue/);
    await assert.rejects(readProductionCatalog(source, path => path.endsWith('cp1-8.json') ?
        {lessons: []} : readJson(path)), /silently empty/);
    await assert.rejects(readProductionCatalog(source, path => path.endsWith('cp1-8.json') ?
        {schemaVersion: 999, lessons: catalog.lessons.slice(0, 1)} : readJson(path)), /schema/);
});

const mutate = (change, expected) => {
    const copy = structuredClone(catalog);
    change(copy.lessons);
    assert.throws(() => validateProductionCatalog(copy, refs), expected);
};

test('cross-wave duplicate IDs, dangling prerequisites and cycles are refused', () => {
    mutate(lessons => { lessons.at(-1).id = lessons[0].id; }, /duplicate lesson/);
    mutate(lessons => { lessons.at(-1).prerequisites.push('missing-prerequisite'); }, /missing prerequisite/);
    mutate(lessons => {
        lessons[0].prerequisites = [lessons.at(-1).id];
        lessons.at(-1).prerequisites = [lessons[0].id];
    }, /cycle/);
});

test('invalid gallery/preset routes, unsupported events and missing translations are refused', () => {
    mutate(lessons => { lessons[0].exampleId = 'missing-example'; }, /unknown example/);
    mutate(lessons => { lessons.find(x => x.loadMode === 'logikus').presetId = 'missing-preset'; }, /unknown preset/);
    mutate(lessons => { lessons[0].checkpoints[0].observe = {event: 'arbitrary-host-code'}; }, /unsupported event/);
    mutate(lessons => { delete lessons.at(-1).checkpoints[0].copy.de.hint; }, /de\/hint/);
});
