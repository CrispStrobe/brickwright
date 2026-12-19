import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const methodBody = signature => {
    const needle = signature + ' {';
    assert.equal(source.split(needle).length, 2, 'the actual method signature must occur once');
    return balancedFrom(source, source.indexOf(needle) + needle.length - 1, '{', '}', signature);
};

test('device discovery does not speculatively load the full compiler', () => {
    assert.doesNotMatch(source, /computeExampleCompat|exampleCompat|_exampleCompatCache/,
        'the removed compatibility cache made no-pin device selection fetch sb3-creator');

    const mount = source.slice(source.indexOf('componentDidMount ()'), source.indexOf('_publishControlsFor (source)'));
    assert.match(mount, /if \(device\) \{\s*this\.loadCatalog\(\);\s*\}/,
        'restored devices still need lightweight catalog metadata');
    // Event listeners the mount installs run on demand (e.g. a Robot Lab Blocks
    // lesson decompiles its project only when it is loaded), not while mounting.
    let eager = mount;
    for (const handler of mount.matchAll(/this\._on\w+ = (?:async )?event => \{/g)) {
        const body = balancedFrom(mount, handler.index + handler[0].length - 1, '{', '}', handler[0]);
        eager = eager.replace(body, '{}');
    }
    assert.ok(eager.length < mount.length, 'the mount still installs its on-demand listeners');
    assert.doesNotMatch(eager, /this\.lib\(/,
        'mounting Code must not load the compiler');
});

test('real compiler consumers retain the lazy registering door', () => {
    assert.match(source, /webpackChunkName: "sb3-creator"[\s\S]*sb3-creator-register-art\.js/,
        'real compilation paths must retain vector-art registration');
    const setDevice = methodBody('async applyDeviceSelection (deviceId, {preserveHistory = false, ' +
        'keepCircuit = false, preserveWiring = false,\n        keepPythonDraft = false} = {})');
    assert.match(setDevice, /if \(hasPins\) \{[\s\S]*await this\.lib\(\)/,
        'retargeting a program with pins still needs the compiler');
    const loadExample = methodBody('async loadExample (key, options = {})');
    assert.match(loadExample, /device && exampleDevice && device !== exampleDevice\)[\s\S]*await this\.lib\(\)/,
        'loading an example for a different device still needs the compiler');
});

test('hosted pre-Circuit receipts reject a speculative compiler fetch', () => {
    const bench = readFileSync(new URL('../scripts/bench-i8086-browser.mjs', import.meta.url), 'utf8');
    assert.match(bench, /speculativeCompilerAssets/);
    assert.match(bench, /sb3-creator\\\.js/);
    assert.ok(bench.includes('Code layout fetched the compiler without a `') &&
        bench.includes('retarget, conversion, compile, or export request:'),
    'the verdict must explain which user actions legitimately load the compiler');
});

test('bundled examples stay lazy while the current example library exposes loading and retry', () => {
    const reveal = source.slice(source.indexOf('_reveal ()'), source.indexOf('componentDidUpdate'));
    assert.doesNotMatch(reveal, /loadExamples|_loadBundledExamples|loadCodeExampleLibrary/,
        'showing Code must not fetch its optional bundled-example picker');

    const menu = scopeAfter(source,
        '    renderActionMenu (csel, renderCodeControls, renderLanguages, machine, renderDeviceSelect, profileOptions, overflow)');
    assert.match(menu, /onToggle=\{\(\) => this\.setState\(state => \(\{actionsOpen: !state\.actionsOpen\}\)\)\}/,
        'the popup must retain whether Tools is open across device changes');
    assert.match(menu, /onClose=\{\(\) => this\.setState\(\{actionsOpen: false, languageModeOverride: false\}\)\}/,
        'dismissal must clear deferred example loading and the temporary language-mode override');
    const update = source.slice(source.indexOf('componentDidUpdate (prevProps, prevState)'),
        source.indexOf('readAutosave ()'));
    assert.match(update,
        /this\.state\.actionsOpen && !this\.currentDevice\(\)[\s\S]*bundledExamplesStatus === 'idle'[\s\S]*this\._loadBundledExamples\(\)/,
        'opening Tools, or changing its selected device to none, must demand the bundled picker');
    const picker = scopeAfter(source, 'renderExamplePicker (compact, machine, language, runProfile)');
    assert.match(scopeAfter(picker, 'onToggle={() =>'), /this\.loadCodeExampleLibrary\(\)/,
        'opening the public example picker must demand the same shared library');
    const catalog = scopeAfter(source, 'renderCatalogControl (full, activeMachine, activeLanguage, runProfile)');
    assert.match(catalog, /codeExampleLibraryError \? <button[\s\S]*this\.loadCodeExampleLibrary\(\)[\s\S]*bw-code-example-library-retry/,
        'a failed chunk fetch must expose a retry action');
    assert.match(catalog, /!library \? this\.L\.catalogLoading/,
        'the picker must describe its loading state instead of appearing empty');
    for (const text of ['Loading built-in examples…', 'Built-in examples unavailable — retry',
        'Eingebaute Beispiele werden geladen…',
        'Eingebaute Beispiele nicht verfügbar — erneut versuchen']) {
        assert.ok(source.includes(text), `the retry/loading UX lost its localized text: ${text}`);
    }
});

test('bundled example loading is retryable, race-safe and unmount-safe', () => {
    const loader = source.slice(source.indexOf('const loadExamples = () =>'),
        source.indexOf('// Device groups'));
    assert.match(loader, /if \(examplesPending === pending\) examplesPending = null/,
        'only the failed request may reopen the shared loader for retry');

    const componentLoader = source.slice(source.indexOf('_loadBundledExamples ()'),
        source.indexOf('/** The tab is (or has been) shown'));
    assert.match(componentLoader, /if \(examplesReady\)[\s\S]*return Promise\.resolve\(examples\)/,
        'reopening Tools after success must not flash a second loading state');
    assert.match(componentLoader, /this\._examplesLoadRequest = request/);
    assert.match(componentLoader, /!this\._unmounted && this\._examplesLoadRequest === request/g,
        'late or stale async completions must not mutate component state');

    const controls = source.slice(source.indexOf('_publishControlsFor (source)'),
        source.indexOf('_loadBundledExamples ()'));
    assert.match(controls, /loadExamples\(\)\.then/,
        'restored games still demand-load examples to publish their controls');
    assert.match(controls, /catch\([\s\S]*publishGameControls\(null\)/,
        'a failed restored-source lookup must not leave stale game controls active');
    const loadExample = methodBody('async loadExample (key, options = {})');
    assert.match(loadExample, /await this\._loadBundledExamples\(\)/,
        'selecting while a fetch is pending must await that same loader');
});

const libraryLoader = () => {
    const body = scopeAfter(source, 'async loadCodeExampleLibrary ()');
    const edge = 'import(/* webpackChunkName: "code-example-library" */ \'../../lib/code-example-library.js\')';
    assert.equal(body.split(edge).length, 2, 'only the real module-loading boundary is controlled');
    let imports = 0;
    const context = {state: {}, loadModule: async () => ({examplesForCode: [{id: 'board-example'}]}),
        bundle: async () => null, catalog: async () => null,
        setState(patch) { Object.assign(this.state, patch); },
        _loadBundledExamples() { return this.bundle(); }, loadCatalog() { return this.catalog(); }};
    const load = new Function('GROUPS', 'codeTargetFromSource', 'loadLibrary',
        'return async function () ' + body.replace(edge, 'loadLibrary()'))(
        [{items: [['stage', 'Stage example']]}], () => null,
        () => { imports++; return context.loadModule(); });
    return {context, open: () => load.call(context), imports: () => imports};
};

test('a bundled-chunk outage leaves local language examples usable and retry fetches only the missing bundle', async () => {
    const {context, open, imports} = libraryLoader();
    await open();
    assert.deepEqual(context.state.codeExampleLibrary.examplesForCode.map(example => example.id), ['board-example']);
    assert.equal(context.state.codeExampleLibrary.bundledReady, undefined);
    assert.equal(context.state.codeExampleLibraryError, '');
    context.bundle = async () => ({stage: 'PRINT 1'});
    await open();
    assert.deepEqual(context.state.codeExampleLibrary.existing.map(example => example.id), ['stage']);
    assert.equal(context.state.codeExampleLibrary.bundledReady, true);
    assert.equal(imports(), 1);
});

test('a slowly responding Circuit index never delays either local language examples or Scratch games', async () => {
    const {context, open, imports} = libraryLoader();
    const catalog = Promise.withResolvers();
    const bundled = Promise.withResolvers();
    context.catalog = () => catalog.promise;
    context.bundle = () => bundled.promise;
    const first = open();
    const second = open();
    await Promise.resolve();
    assert.equal(context.state.codeExampleLibrary.examplesForCode.length, 1);
    bundled.resolve({stage: 'WHEN flag clicked:'});
    await Promise.all([first, second]);
    assert.deepEqual(context.state.codeExampleLibrary.existing.map(example => example.id), ['stage']);
    assert.equal(imports(), 1);
    catalog.resolve(null);
});

test('a failed Code library chunk reports the failure and can recover on retry', async () => {
    const {context, open, imports} = libraryLoader();
    context.loadModule = async () => { throw new Error('module unavailable'); };
    await open();
    assert.equal(context.state.codeExampleLibrary, undefined);
    assert.equal(context.state.codeExampleLibraryError, 'module unavailable');
    context.loadModule = async () => ({examplesForCode: []});
    await open();
    assert.equal(context.state.codeExampleLibraryError, '');
    assert.equal(imports(), 2);
});

test('late catalog chunk completion cannot update an unmounted Code pane', async () => {
    const {context, open} = libraryLoader();
    const module = Promise.withResolvers();
    context.loadModule = () => module.promise;
    context.bundle = async () => ({stage: 'WHEN flag clicked:'});
    const pending = open();
    context._unmounted = true;
    module.resolve({examplesForCode: []});
    await pending;
    assert.equal(context.state.codeExampleLibrary, undefined);
});

test('hosted pre-Circuit receipts reject speculative bundled examples', () => {
    const bench = readFileSync(new URL('../scripts/bench-i8086-browser.mjs', import.meta.url), 'utf8');
    assert.match(bench, /speculativeExampleAssets/);
    assert.match(bench, /pseudocode-examples\\\.js/);
    assert.match(bench, /bundled examples before[\s\S]*no-device Tools menu opened/);
});

test('the browser journey waits for and receipts the deferred examples picker', () => {
    const gate = readFileSync(new URL('../scripts/verify-example-selector.mjs', import.meta.url), 'utf8');
    assert.match(gate, /opening Code does not fetch bundled examples/,
        'the activation journey must prove Code reveal keeps the chunk cold');
    assert.match(gate, /getByTestId\('bw-code-examples-trigger'\)/,
        'the journey must use the public Examples control');
    assert.match(gate, /picker\.locator\('\[data-catalog=ready\]'\)\.waitFor\(\)/,
        'the journey must wait through the intentional loading placeholder');
    assert.match(gate, /opening Examples fetches one bundled-examples chunk/,
        'opening Examples must receipt the demand-loaded chunk');
    assert.match(gate, /reopening Examples reuses the bundled-examples chunk/,
        'the journey must reject duplicate loads after reopening Examples');
});
