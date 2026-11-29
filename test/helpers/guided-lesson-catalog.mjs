// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
import assert from 'node:assert/strict';

const CATALOG_PATH = /^\.\/(?:lessons\.json|lesson-waves\/[a-z0-9-]+\.json)$/;
const LANGUAGES = new Set(['blocks', 'pseudocode', 'python', 'javascript', 'c', 'basic', 'asm']);
const ROUTES = new Set(['circuit-only', 'program-and-circuit', 'program-only', 'logikus']);

// Read only the deliberately small production import/spread form. Do not
// execute JSX, scan unpublished wave files, or silently accept a new loader.
export function productionCatalogSources (source) {
    const imports = new Map();
    const paths = new Set();
    for (const match of source.matchAll(/^import\s+([\w$]+)\s+from\s+(['"])(\.\/[^'"\n]+\.json)\2;\s*$/gm)) {
        const [, binding, , path] = match;
        if (path !== './lessons.json' && !path.startsWith('./lesson-waves/')) continue;
        assert.match(path, CATALOG_PATH, `unsafe catalogue import ${path}`);
        assert.ok(!imports.has(binding), `duplicate catalogue binding ${binding}`);
        assert.ok(!paths.has(path), `duplicate catalogue source ${path}`);
        imports.set(binding, path);
        paths.add(path);
    }
    const declarations = [...source.matchAll(/\bconst catalog\s*=\s*\{\s*lessons:\s*\[([^\]]*)\]\s*\};/g)];
    assert.equal(declarations.length, 1, 'production catalogue must have one supported literal spread list');
    const expression = declarations[0][1];
    const spreads = [...expression.matchAll(/\.\.\.([\w$]+)\.lessons/g)].map(match => match[1]);
    assert.equal(expression.replace(/\.\.\.[\w$]+\.lessons|\s|,/g, ''), '',
        'unsupported production catalogue expression; update this gate with the loader');
    assert.ok(spreads.length, 'production catalogue cannot be empty');
    assert.equal(new Set(spreads).size, spreads.length, 'duplicate catalogue spread');
    for (const binding of spreads) assert.ok(imports.has(binding), `unresolved catalogue spread ${binding}`);
    assert.equal(imports.size, spreads.length, 'an imported catalogue is missing from the production spread list');
    const sources = spreads.map(binding => imports.get(binding));
    assert.equal(sources[0], './lessons.json', 'the schema-v1 core catalogue must be first');
    return sources;
}

export function productionObservableEvents (source) {
    const match = source.match(/const eventNames\s*=\s*\{([^}]+)\}/);
    assert.ok(match, 'the production observable mapping must be inspected when its shape changes');
    const entries = [...match[1].matchAll(/['"]([a-z0-9-]+)['"]\s*:\s*['"](bw-[a-z0-9-]+)['"]/g)];
    assert.equal(match[1].replace(/['"][a-z0-9-]+['"]\s*:\s*['"]bw-[a-z0-9-]+['"]|\s|,/g, ''), '',
        'unsupported observable mapping');
    assert.ok(entries.length, 'production observable mapping is not empty');
    // This legacy marker is retained as manual guidance; the renderer
    // deliberately skips it instead of completing a step on project open.
    assert.match(source, /checkpoint\.observe\.event === 'starter-loaded'\) continue;/,
        'legacy starter-loaded remains manual, not a completion event');
    return new Set([...entries.map(entry => entry[1]), 'starter-loaded']);
}

export async function readProductionCatalog (source, readJson) {
    const sources = productionCatalogSources(source);
    const catalogs = await Promise.all(sources.map(path => readJson(path)));
    assert.equal(catalogs[0].schemaVersion, 1, 'supported legacy core schema');
    for (let i = 0; i < catalogs.length; i++) {
        const catalog = catalogs[i];
        assert.equal(catalog.schemaVersion ?? catalogs[0].schemaVersion, 1, `${sources[i]} schema`);
        assert.ok(Array.isArray(catalog.lessons), `${sources[i]} supplies lessons`);
        assert.ok(catalog.lessons.length, `${sources[i]} must not silently empty a shipped wave`);
    }
    return {schemaVersion: 1, sources, lessons: catalogs.flatMap(catalog => catalog.lessons)};
}

export function validateProductionCatalog (catalog, {examples, presets, events}) {
    const ids = new Map();
    const text = (value, label) => assert.ok(typeof value === 'string' && value.trim(), label);
    for (const lesson of catalog.lessons) {
        text(lesson.id, 'stable lesson id');
        assert.ok(!ids.has(lesson.id), `duplicate lesson id ${lesson.id}`);
        ids.set(lesson.id, lesson);
    }
    for (const lesson of catalog.lessons) {
        const id = lesson.id;
        assert.ok(Number.isInteger(lesson.version) && lesson.version > 0, `${id} version`);
        assert.ok(ROUTES.has(lesson.loadMode), `${id} unsupported route ${lesson.loadMode}`);
        if (lesson.loadMode === 'logikus') {
            assert.ok(presets.has(lesson.presetId), `${id} unknown preset ${lesson.presetId}`);
            assert.equal(lesson.exampleId, undefined, `${id} preset route must not load a gallery example`);
        } else {
            assert.ok(examples.has(lesson.exampleId), `${id} unknown example ${lesson.exampleId}`);
        }
        assert.ok(Array.isArray(lesson.domains) && lesson.domains.length, `${id} domains`);
        text(lesson.depth, `${id} depth`);
        text(lesson.environment, `${id} environment`);
        assert.ok(Array.isArray(lesson.languages), `${id} languages`);
        for (const language of lesson.languages) assert.ok(LANGUAGES.has(language), `${id} language ${language}`);
        for (const locale of ['en', 'de']) {
            text(lesson.copy?.[locale]?.title, `${id}/${locale} title`);
            text(lesson.copy?.[locale]?.objective, `${id}/${locale} objective`);
        }
        for (const [language, copy] of Object.entries(lesson.variants || {})) {
            assert.ok(lesson.languages.includes(language), `${id} undeclared variant ${language}`);
            for (const locale of ['en', 'de']) text(copy[locale], `${id}/${language}/${locale} variant`);
        }
        assert.ok(Array.isArray(lesson.prerequisites), `${id} prerequisites`);
        for (const prerequisite of lesson.prerequisites) {
            assert.ok(ids.has(prerequisite), `${id} missing prerequisite ${prerequisite}`);
        }
        assert.ok(Array.isArray(lesson.checkpoints) && lesson.checkpoints.length, `${id} checkpoints`);
        const checkpoints = new Set();
        for (const checkpoint of lesson.checkpoints) {
            text(checkpoint.id, `${id} checkpoint id`);
            assert.ok(!checkpoints.has(checkpoint.id), `${id} duplicate checkpoint ${checkpoint.id}`);
            checkpoints.add(checkpoint.id);
            for (const locale of ['en', 'de']) for (const field of ['action', 'explain', 'hint', 'manual']) {
                text(checkpoint.copy?.[locale]?.[field], `${id}/${checkpoint.id}/${locale}/${field}`);
            }
            if (checkpoint.observe) assert.ok(events.has(checkpoint.observe.event),
                `${id}/${checkpoint.id} unsupported event ${checkpoint.observe.event}`);
        }
    }
    const complete = new Set();
    const active = new Set();
    function visit (id) {
        assert.ok(!active.has(id), `prerequisite cycle involving ${id}`);
        if (complete.has(id)) return;
        active.add(id);
        for (const prerequisite of ids.get(id).prerequisites) visit(prerequisite);
        active.delete(id);
        complete.add(id);
    }
    for (const id of ids.keys()) visit(id);
    return {lessons: ids.size, sources: catalog.sources.length};
}
