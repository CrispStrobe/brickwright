import * as codeExampleLibrary from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {packageSourceFile} from './helpers/package-source.mjs';
// The example journey: browse, pick a device, see which example you are in.
//
// Three owner-reported defects (Lane U in docs/LANGUAGE-DEVICE-MATRIX-PLAN.md),
// and each one is about a fact reaching the place it is needed.
//
//   U1-1  Picking a device AFTER loading an example left the authored board
//         under a retargeted program. The Code tab already resolves the matching
//         bench and refuses a device the example has no circuit for — but only
//         `if (this._lastCatalogExample)`, which only the importer's own
//         catalogue path ever set. The Examples browser's path left it null, so
//         the check was skipped entirely.
//   U1-2  The catalogue narrowed and annotated by the CURRENTLY selected device,
//         which is chosen after the example. The importer's copy did not merely
//         annotate — it FILTERED, which also made its own "Needs:" label
//         unreachable and its sort comment describe an impossible ordering.
//   U1-3  Loading an example overwrites the PROJECT NAME, and nothing said which
//         example that name came from.
//
// ASSERTED ON SOURCE, because this repo's tests read .jsx as text — no test
// imports a component. So these are structural claims, and the browser gate
// (scripts/verify-example-journey.mjs) is where the behaviour is proved. Said
// plainly rather than implied: this file cannot tell you the UI works.
//
// COMMENTS ARE STRIPPED FIRST. Every forbidden token below now appears in a
// comment explaining why it is forbidden — the fix for U1-2 is documented in the
// file it changed. A rule matching the plain text of what it forbids goes red on
// its own explanation, which this repo has hit three times in two days.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve, dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {scopeAfter} from './helpers/js-scope.mjs';
import {codeLanguageRoutes, codeProfileMachines} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {PYBADGE_BASIC_PROFILE} from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';
import {MICROBIT_BASIC_SOURCE_PROFILE} from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';
import {asmExamplesFor} from '../overlay/scratch-gui/src/lib/bw-asm/examples.js';
import {asmPickerExamples, blinkChoices, blinkFamily, blinkSource} from '../overlay/scratch-gui/src/lib/bw-asm/blink-machines.js';
import {isSpectrumDevice} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const gui = join(repo, 'overlay/scratch-gui/src');
const read = p => readFileSync(p.startsWith('bw-circuit-ui/') ? packageSourceFile(p) : join(gui, p), 'utf8');

test('the Code picker offers the Spectrum assembly lessons on both Spectrum models', () => {
    assert.match(readPseudocodeImporterSource(),
        /_asmExamples \(device = this\.codeDevice\(\)\) \{\n\s*return asmPickerExamples\(device, asmTargetForDevice, isSpectrumDevice\);/);
    for (const device of ['zx48', 'zx128']) {
        const examples = asmPickerExamples(device, () => 'z80', isSpectrumDevice);
        assert.deepEqual(examples.map(example => example.id), asmExamplesFor(device).map(example => example.id), device);
        assert.match(examples.find(example => example.id === 'spectrum-border').source, /out \(0xfe\), a/i);
    }
});

test('a Spectrum assembly starter replaces the confirmed draft for either model', async () => {
    const source = readPseudocodeImporterSource();
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    const load = new AsyncFunction('id', 'blinkFamily', 'blinkChoices', 'blinkSource', 'confirmAsync',
        scopeAfter(source, 'async loadAsmExample (id)'));
    for (const device of ['zx48', 'zx128']) {
        const applied = [];
        const context = {
            state: {lang: 'asm', buffers: {asm: 'prior assembly draft'}},
            L: {asmExampleReplace: 'Replace assembly draft?'},
            codeDevice: () => device,
            _asmExamples: () => asmExamplesFor(device),
            applyAsmExample: (...args) => applied.push(args)
        };
        await load.call(context, 'spectrum-border', blinkFamily, blinkChoices, blinkSource, async () => false);
        assert.deepEqual(applied, []);
        await load.call(context, 'spectrum-border', blinkFamily, blinkChoices, blinkSource, async () => true);
        assert.equal(applied.length, 1);
        assert.equal(applied[0][0].id, 'spectrum-border');
        assert.match(applied[0][1], /out \(0xfe\), a/);
        assert.equal(applied[0][2], null);
    }
});
const code = text => text
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .split('\n').map(l => l.replace(/(^|[^:])\/\/.*$/, '$1')).join('\n');

/** Code with comments AND string literals removed — 'STC12' is a value, not a name. */
const bare = text => code(text)
    .replace(/'(?:[^'\\]|\\.)*'/g, "''")
    .replace(/"(?:[^"\\]|\\.)*"/g, '""')
    .replace(/`(?:[^`\\]|\\.)*`/g, '``');

test('the comment stripper strips, and only comments', () => {
    // Pinned both ways: a stripper that returns the text unchanged puts every
    // assertion below back on comments, and one that strips too much makes them
    // pass on absent code.
    assert.equal(code('a(); // deviceCompat here\nb();').includes('deviceCompat'), false);
    assert.equal(code('/* catalogNeeds */ keep();').includes('catalogNeeds'), false);
    assert.equal(code("const u = 'https://x/y'; // c").includes('https://x/y'), true);
    assert.equal(code('const a = 1;').includes('const a = 1'), true);
});

const catalogRows = (source, {full = false, machine = 'arduino-uno', language = 'basic', filters = {}, extra = [],
    profile = {id: 'crispbasic', browser: true}} = {}) => {
    const body = scopeAfter(source, 'renderCatalogControl (full, activeMachine, activeLanguage, runProfile)');
    const end = body.indexOf('        const filterCatalog =');
    assert.ok(end > 0, 'the actual renderer must select its visible rows before creating controls');
    const examplesForCode = [
        {id: 'uno-basic', language: 'basic', devices: ['ARDUINO-UNO'], kind: 'circuit', source: 'PRINT 1'},
        {id: 'pico-basic', language: 'basic', machine: 'pico', kind: 'circuit', source: 'PRINT 2'},
        {id: 'uno-python', language: 'python', machine: 'arduino-uno', kind: 'circuit', source: 'print(1)'},
        {id: 'stage-basic', language: 'basic', surfaces: ['stage'], source: 'PRINT 3'}
    ];
    const context = {props: {locale: 'en'}, L: {noChips: 'Stage'},
        selectedBasicProfile: () => profile, codeProfileEnvironment: () => ({}), _asmExamples: () => [],
        basicProfileLabel: id => id,
        state: {codeExampleLibrary: {...codeExampleLibrary, examplesForCode: [...examplesForCode, ...extra], existing: []},
            catalog: [{id: 'uno-catalog', devices: ['ARDUINO-UNO'], files: {program: 'program.bw', circuit: 'circuit.json'}}],
            ...filters}};
    const select = new Function('pickLocale', 'LANG_LABEL', 'DEVICE_CHIP_LABELS', 'DEVICE_BY_ID',
        'CATALOG_BATCH_SIZE', 'full', 'activeMachine', 'activeLanguage', 'runProfile', 'codeLanguageRoutes', 'codeProfileMachines',
        'cowgolExampleRunProfile', 'PYBADGE_BASIC_PROFILE', 'MICROBIT_BASIC_SOURCE_PROFILE',
        body.slice(1, end) + '\nreturn visibleRows;');
    return select.call(context, locale => locale, {basic: 'BASIC', python: 'Python', pseudocode: 'Pseudocode'},
        {}, {}, 48, full, machine, language, undefined, codeLanguageRoutes, codeProfileMachines, profile => profile,
        PYBADGE_BASIC_PROFILE, MICROBIT_BASIC_SOURCE_PROFILE)
        .map(group => group.variants[0].id);
};

const assertCatalogTargets = source => {
    assert.deepEqual(catalogRows(source), ['uno-basic'], 'compact examples match normalized target and language');
    assert.deepEqual(catalogRows(source, {machine: 'pico'}), ['pico-basic']);
    assert.deepEqual(catalogRows(source, {machine: 'stage'}), ['stage-basic']);
    for (const machine of ['zx48', 'zx128']) {
        assert.deepEqual(catalogRows(source, {machine}), [], 'a stale host profile cannot add stage examples');
        assert.deepEqual(catalogRows(source, {machine, profile: null}), []);
    }
    // A quick search is the one compact route that looks past the chosen target
    // (563ca2860b): typing a query searches every machine and language, and the
    // result then hands its own target to the loader.
    assert.deepEqual(catalogRows(source, {machine: 'arduino-uno', filters: {exampleFilter: 'stage'}}), ['stage-basic'],
        'a quick search finds a matching example on another target');
    assert.deepEqual(catalogRows(source, {machine: 'arduino-uno', filters: {exampleFilter: 'no such example'}}), [],
        'a quick search still filters by its query');
    assert.deepEqual(catalogRows(source, {machine: 'unknown-target'}),
        [], 'a target without examples leaves the scoped list empty');
    assert.deepEqual(catalogRows(source, {full: true}),
        ['uno-basic', 'pico-basic', 'uno-python', 'stage-basic', 'uno-catalog'],
        'the full library starts with all available targets and languages');
    assert.deepEqual(catalogRows(source, {full: true, filters: {catalogMachineFilter: 'arduino-uno'}}),
        ['uno-basic', 'uno-python', 'uno-catalog']);
    assert.deepEqual(catalogRows(source, {full: true, filters: {
        catalogMachineFilter: 'arduino-uno', catalogLanguageFilter: 'basic', catalogSurfaceFilters: ['circuit']
    }}), ['uno-basic']);
};

test('Circuit examples stay general while Code keeps quick examples scoped to the chosen target', async () => {
    const browser = code(read('bw-circuit-ui/components/ExamplesBrowser.jsx'));
    assert.ok(browser.length > 2000, 'the catalogue source did not load');
    assert.doesNotMatch(browser, /deviceCompat\s*\(|deviceCompatReason/);

    const importer = code(readPseudocodeImporterSource());
    assertCatalogTargets(importer);
    const picker = scopeAfter(importer, 'renderCatalogControl (full, activeMachine, activeLanguage, runProfile)');
    // Execute the current picker callback with its real target/language
    // resolver. Observe only the handoff to the example installation method.
    const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor;
    const load = new AsyncFunction('variant', 'selectedMachine', 'activeMachine', 'language', 'library',
        scopeAfter(picker, 'const load = variant => this.selectCatalogVariant(async () =>'));
    const chosen = [];
    const context = {state: {lang: 'basic'}, activeCodeMachine: () => 'arduino-uno',
        chooseCodeExample: (...args) => chosen.push(args)};
    const stage = {id: 'stage-basic', language: 'basic', surfaces: ['stage'], source: 'PRINT 3'};
    const pico = {id: 'pico-basic', language: 'basic', machine: 'pico', source: 'PRINT 2'};
    await load.call(context, stage, null, 'arduino-uno', 'basic', codeExampleLibrary);
    await load.call(context, pico, 'pico', 'arduino-uno', 'basic', codeExampleLibrary);
    assert.deepEqual(chosen, [[stage, null, undefined, true], [pico, 'pico', undefined, true]],
        'the full library preserves Stage ownership and an explicit machine selection');
    assert.equal(codeExampleLibrary.resolveCodeExampleTarget(...chosen[0].slice(0, 2), 'arduino-uno'), null,
        'a Stage example cannot inherit the currently selected board');
    assert.match(picker, /onClick=\{\(\) => this\.openFullCatalog\(\{query: exampleFilter\}\)\}[\s\S]*bw-open-full-example-library/,
        'the full library opens on the quick query, unscoped');
    const choose = scopeAfter(importer, 'async chooseCodeExample (example, selectedMachine, circuitRequest, fromPicker = false)');
    const options = new Function('example', 'exampleMachine', 'library', 'request',
        `return (${scopeAfter(choose, 'this.loadCatalogExample(example, exampleMachine,')});`);
    const request = {};
    assert.deepEqual(options(stage, null, codeExampleLibrary, request),
        {useAuthoredTarget: true, stageTarget: true, request});
    assert.deepEqual(options(pico, 'pico', codeExampleLibrary, request),
        {useAuthoredTarget: false, stageTarget: false, request});
    assert.doesNotMatch(importer, /data-testid="bw-catalog-device"/);
});

test('the full catalog and the quick picker append matching groups in order, one batch at a time', () => {
    const importer = code(readPseudocodeImporterSource());
    const ids = Array.from({length: 100}, (_, index) => `stage-example-${index}`);
    const extra = ids.map(id => ({id, machine: null, language: 'basic', surfaces: ['stage'], source: 'PRINT 1'}));
    const filters = {catalogMachineFilter: 'stage', catalogLanguageFilter: 'basic', catalogSurfaceFilters: ['stage']};
    const expected = ['stage-basic', ...ids];
    assert.deepEqual(catalogRows(importer, {full: true, extra, filters}), expected.slice(0, 48));
    assert.deepEqual(catalogRows(importer, {full: true, extra, filters: {...filters, catalogLimit: 96}}), expected.slice(0, 96));
    // The quick picker pages the same way (appendRows serves both lists).
    assert.deepEqual(catalogRows(importer, {machine: 'stage', extra}), expected.slice(0, 48));
    assert.deepEqual(catalogRows(importer, {machine: 'stage', extra, filters: {catalogLimit: 101}}), expected);
});

test('the actual catalog selector rejects lost machine and language scoping', () => {
    const importer = code(readPseudocodeImporterSource());
    for (const [before, after] of [
        ['machine, language, tags, basicProfile: quickProfile', 'machine: null, language, tags, basicProfile: quickProfile'],
        ['machine, language, tags, basicProfile: quickProfile', 'machine, language: null, tags, basicProfile: quickProfile'],
        ['return inScope(example) &&', "return (inScope(example) || (!full && quickBasic?.browser && example.id === 'stage-basic')) &&"]
    ]) {
        assert.equal(importer.split(before).length, 2, 'the mutation must change one actual renderer expression');
        assert.throws(() => assertCatalogTargets(importer.replace(before, after)), assert.AssertionError);
    }
});

test('compact variants omit machine lists and the full library summarizes generic targets', () => {
    const source = readPseudocodeImporterSource();
    const renderer = scopeAfter(source, 'const describe = variant =>');
    const describe = new Function('full', 'multiple', 'machine', 'selectedMachine', 'chooseBoard', 'searchAll',
        'getMachines', 'machineLabel',
        'library', 'local', 'getLanguages', 'languageLabel', 'getProfile', 'surfaceNames', 'locale',
        'ackRouteFor', 'ackInAppRoutes', 'ackProfileLabel', 'cowgolCompilerLabel', 'cowgolEm22BootRoutes', 'variant', renderer);
    const targets = ['zx48', 'zx128', 'pico'];
    const unused = () => { throw new Error('no ACK or Cowgol route in this variant'); };
    // As the renderer derives them for a card with no board chooser: the selected
    // machine is the scope's machine (none in an unscoped full library).
    const label = (full, machine, multiple = false, chooseBoard = false) => describe.call({L: {noChips: 'Stage'}}, full, multiple, machine,
        machine || null, chooseBoard, false,
        variant => variant.machines, id => id, {codeExampleSurfaces: () => ['simulator']}, en => en, () => ['basic'],
        id => id, () => undefined, {simulator: 'Simulator'}, 'en', unused, unused, unused, unused, unused, {machines: targets});
    assert.equal(label(false, 'pico'), 'Simulator');
    // Sibling variants of one card name their language and target so they can be
    // told apart (563ca2860b: a card can now group several languages' variants).
    assert.equal(label(false, 'pico', true), 'basic · pico · Simulator');
    // A card with its own machine chooser does not repeat the chosen machine per variant.
    assert.equal(label(false, 'pico', true, true), 'basic · Simulator');
    assert.equal(label(true, 'pico'), 'basic · pico · Simulator');
    assert.equal(label(true, ''), 'basic · 3 machines · Simulator');
});

test('both Spectrum media profiles retain their identity and leave the Code draft intact', () => {
    const source = readPseudocodeImporterSource();
    const body = scopeAfter(source, 'onLibraryMachineSelected = event =>');
    const selected = new Function('isSpectrumDevice', 'DEVICE_BY_ID', 'picoBasicProfileForDialect', 'event', body);
    for (const id of ['zx48', 'zx128']) {
        const selection = {kind: 'z80', config: {machine: id}};
        const runtime = {bwLibraryMachineSelection: selection};
        const buffers = {basic: 'PRINT 42', pseudocode: 'DEVICE Z80'};
        const editor = {props: {vm: {runtime}}, state: {buffers, quickExamplesOpen: true, asmRunDevice: 'z80'},
            cancelLibraryBuild () {}, cancelLibraryProgramRun () {}, leaveCardiac () {}, leaveCp1 () {}, disposeCodeRun () {},
            setState (patch) { Object.assign(this.state, patch); }};
        selected.call(editor, device => ['zx48', 'zx128'].includes(device), {z80: {}}, () => undefined,
            {detail: selection});
        assert.equal(editor.state.libraryTarget, id);
        assert.equal(editor.state.quickExamplesOpen, false);
        assert.equal(editor.state.asmRunDevice, null);
        assert.equal(editor.state.buffers, buffers);
        assert.equal(runtime.bwLibraryMachineSelection, undefined);
    }
});

test('a guest BASIC profile belongs to its own selected machine', () => {
    const source = readPseudocodeImporterSource();
    const body = scopeAfter(source, 'selectedBasicProfile ()');
    const profileFor = new Function('basicProfileFor', body);
    const profile = {id: 'gwbasic-dos'};
    const editor = {state: {libraryProgram: {machine: 'i8086', basicProfile: profile}},
        selectedPicoBasicMachine: () => null, codeDevice: () => 'i8086'};
    assert.equal(profileFor.call(editor, () => assert.fail('expected the mounted guest profile')), profile);
    editor.codeDevice = () => 'zx48';
    assert.equal(profileFor.call(editor, () => undefined), undefined);
});

test('U1-1: the active example reaches the Code tab from BOTH load paths', () => {
    const circuitTab = code(read('components/tw-pseudocode/circuit-tab.jsx'));
    assert.match(circuitTab, /new CustomEvent\('bw-example-loaded'/,
        'circuit-tab no longer publishes which example was loaded, so a device picked afterwards '
        + 'skips the bench check and leaves the authored board under a retargeted program');
    assert.match(circuitTab, /window\.__bwActiveExample\s*=/,
        'the last-loaded example is not stashed, so a consumer mounting later starts blind');

    const importer = code(readPseudocodeImporterSource());
    assert.match(importer, /addEventListener\('bw-example-loaded'/,
        'the importer does not listen, so the Examples browser path still leaves it blind');
    assert.match(importer, /removeEventListener\('bw-example-loaded'/,
        'the listener is never removed; a remounted importer would accumulate handlers');
    assert.match(importer, /_lastCatalogExample = detail/,
        'the event is heard but not recorded, so setDevice still sees null');
    // The check it feeds must still be there — this fix is worthless if the
    // refusal it enables was removed.
    assert.match(importer, /resolveExampleBench\(ex, deviceId, sourceDevice\)/,
        'setDevice no longer resolves the bench, so nothing refuses a device the example has no '
        + 'circuit for — which is the behaviour this whole lane exists to reach');
});

test('U1-3: one intro renderer, imported by both readers', () => {
    const shared = code(read('bw-circuit-ui/intro-doc.jsx'));
    for (const sym of ['parseIntro', 'renderMarkdown', 'INTRO_L10N']) {
        assert.ok(new RegExp(`export (const|function) ${sym}\\b`).test(shared),
            `intro-doc does not export ${sym}`);
    }
    const browser = code(read('bw-circuit-ui/components/ExamplesBrowser.jsx'));
    const button = code(read('components/menu-bar/example-intro-button.jsx'));
    for (const [name, src] of [['ExamplesBrowser', browser], ['example-intro-button', button]]) {
        assert.match(src, /from '(?:\.\.?\/|bw-circuit-ui\/)intro-doc\.jsx'/,
            `${name} does not import the shared intro module`);
        assert.ok(!/function (parseIntro|renderMarkdown)\b/.test(src),
            `${name} defines its own ${'parseIntro/renderMarkdown'} again. Two renderers for one `
            + 'markdown file is two things to keep in agreement, which is the defect shape this '
            + 'repo has spent the week cataloguing.');
    }
});

test('U1-3: the (i) is mounted beside the title field and is absent without an example', () => {
    const menu = code(read('components/menu-bar/menu-bar.jsx'));
    assert.match(menu, /<ExampleIntroButton/, 'the button is not mounted in the menu bar');
    // Beside the title field specifically — the name shown there IS the
    // example's, which is the whole reason the affordance belongs at that spot.
    const near = menu.slice(menu.indexOf('<ProjectTitleInput'), menu.indexOf('<ProjectTitleInput') + 700);
    assert.match(near, /<ExampleIntroButton/,
        'the button is mounted somewhere else; it must sit with the project name it explains');

    const button = code(read('components/menu-bar/example-intro-button.jsx'));
    assert.match(button, /if \(!example\) return null;/,
        'the button renders even with no example loaded. An affordance that is usually inert '
        + 'teaches people to ignore it; absence is the honest state for a project that is not '
        + 'an example.');
    assert.match(button, /data-testid="bw-example-intro"/, 'no stable handle for the browser gate');
    assert.match(button, /examples\/\$\{example\.id\}\/intro/,
        'the intro path no longer keys on the example id, which is the directory convention the '
        + 'catalogue uses');
});

test('nothing an edited file uses went missing when code moved between files', () => {
    // THE ASSERTION THAT WOULD HAVE SAVED A CI RUN, added after it did not exist.
    //
    // Extracting the intro renderer took CATEGORY_COLORS and DIFFICULTY_LABELS
    // with it — catalogue concerns that happened to sit inside the line span I
    // moved. ExamplesBrowser kept using them, so it referenced two undefined
    // identifiers. Webpack COMPILED IT ANYWAY (a bare identifier is only a
    // ReferenceError at run time), so the build was green and the browser gates
    // failed in a heap with no obvious cause.
    //
    // An extraction by SPAN cannot know what it took; only a check of what the
    // file still needs can. This walks every SCREAMING_CASE constant a file
    // mentions and requires it to be defined or imported there.
    const files = [
        'bw-circuit-ui/components/ExamplesBrowser.jsx',
        'bw-circuit-ui/intro-doc.jsx',
        'components/menu-bar/example-intro-button.jsx'
    ];
    const missing = [];
    for (const rel of files) {
        const src = bare(read(rel));
        const used = new Set(src.match(/\b[A-Z][A-Z0-9_]{3,}\b/g) || []);
        // Import names collected ONCE, linearly. A per-name regex across the
        // whole file backtracks catastrophically on a 700-line component — the
        // first version of this check hung the suite rather than failing it,
        // which is its own small lesson about gates.
        const imported = new Set(
            // `[^'"]*` and not `+`: string literals are blanked to '' before this
            // runs, so a module path is empty by the time the matcher sees it.
            // Requiring one character made every import invisible and reported
            // four correctly-imported names as missing.
            (src.match(/^import\s+[\s\S]*?from\s+['"][^'"]*['"]/gm) || [])
                .flatMap(line => line.match(/\b[A-Z][A-Z0-9_]{3,}\b/g) || []));
        for (const name of used) {
            const defined = new RegExp(`(export )?(const|let|function|class)\\s+${name}\\b`).test(src);
            // Globals and DOM/JS builtins are not this file's to define.
            const builtin = /^(NaN|Infinity|JSON|Math|Object|Array|String|Number|Boolean|Promise|Map|Set|RegExp|Error|URL|URLSearchParams|Intl|Symbol|Reflect|Proxy|WeakMap|WeakSet|Date|BigInt|TRUE|FALSE|NULL)$/.test(name);
            if (!defined && !imported.has(name) && !builtin) missing.push(`${rel}: ${name}`);
        }
    }
    assert.deepEqual(missing, [],
        'these files reference constants they neither define nor import — webpack compiles that '
        + 'and the browser throws ReferenceError at render:\n  ' + missing.join('\n  '));
});
