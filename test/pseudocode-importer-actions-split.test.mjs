// The Code tab's action methods load in their own chunk (P21 activation budget).
// PseudocodeImporter keeps one forwarding stub per moved method; the methods
// themselves live verbatim in pseudocode-importer-actions.jsx.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {parse as parseModule} from '@babel/parser';

import {
    importerActionRegions, importerActionStub, readImporterSources, readPseudocodeImporterSource
} from '../scripts/lib/pseudocode-importer-source.mjs';
import {forbiddenDosModuleReason} from '../scripts/lib/webpack-ownership.mjs';
import {scopeAfter} from './helpers/js-scope.mjs';

const parse = text => parseModule(text, {sourceType: 'module', plugins: ['jsx']});
const {importer, actions} = readImporterSources();
const regions = importerActionRegions(actions);
const stubNames = [...importer.matchAll(/^ {4}([A-Za-z_$][\w$]*) \(\.\.\.args\) \{ return importerAction\(this, '([^']+)', args\); \}$/gm)]
    .map(([, name, forwarded]) => {
        assert.equal(forwarded, name, `${name} forwards to another action`);
        return name;
    });

test('every moved method has exactly one importer stub, and every stub an action', () => {
    assert.ok(regions.size >= 100, `only ${regions.size} action methods moved`);
    assert.deepEqual([...stubNames].sort(), [...regions.keys()].sort());
    for (const name of regions.keys()) {
        assert.equal(importer.split(importerActionStub(name)).length, 2, name);
        assert.ok(!new RegExp(`^ {4}async ${name.replace(/\$/g, '\\$')} \\(`, 'm').test(importer),
            `${name} is still defined in the importer as well`);
    }
});

test('the moved methods are the async class methods they were, in place of their stubs', () => {
    const joined = readPseudocodeImporterSource();
    const ast = parse(joined);
    const component = ast.program.body.find(node => node.type === 'ClassDeclaration' &&
        node.id.name === 'PseudocodeImporter');
    const methods = new Map(component.body.body.filter(node => node.type === 'ClassMethod')
        .map(node => [node.key.name, node]));
    for (const name of regions.keys()) {
        assert.equal(methods.get(name)?.async, true, `${name} is not an async class method once joined`);
        assert.equal(methods.get(name).static, false, name);
    }
    assert.ok(!joined.includes('return importerAction(this, '), 'a stub survived the join');
});

test('the importer loads the actions chunk lazily, by a name the P21 probe does not count', () => {
    const lazy = /import\(\/\* webpackChunkName: "([^"]+)" \*\/ '\.\/pseudocode-importer-actions\.jsx'\)/.exec(importer);
    assert.ok(lazy, 'the actions module is not a named dynamic import');
    assert.ok(!/pseudocode-importer/i.test(lazy[1]), 'the P21 receipt expects one pseudocode-importer request');
    assert.ok(!/^import\b[^;]*pseudocode-importer-actions/m.test(importer), 'the actions module is imported statically');
    // A stub forwards synchronously once loaded, so an action behaves as the method did.
    assert.match(importer, /const importerAction = \(component, name, args\) => \(importerActions \?\s+importerActions\[name\]\.apply\(component, args\) :/);
    const mount = scopeAfter(importer, '    componentDidMount () {');
    assert.match(mount, /prefetchImporterActions\(\);/);
    assert.match(importer, /window\.requestIdleCallback\(load, \{timeout: 2000\}\)/);
});

test('the actions chunk imports nothing the 8086 DOS-load ownership audit forbids', () => {
    // The chunk can be fetched on the first action, inside that audit's window.
    const ast = parse(actions);
    const sources = ast.program.body.filter(node => node.type === 'ImportDeclaration').map(node => node.source.value);
    assert.ok(sources.includes('./pseudocode-importer.jsx'));
    for (const source of sources) {
        assert.equal(forbiddenDosModuleReason(source.replace(/^(\.\.\/)+/, './src/')), null, source);
    }
});

test('the wired catalog callback resolves targets with its own actions-module imports', async () => {
    // Keep the action module's import declarations intact: joining the class
    // sources would silently lend it resolveCodeTarget from the importer.
    const sources = ['../../lib/code-source-document.js', '../../lib/example-bench.js'];
    const declarations = parse(actions).program.body.filter(node => node.type === 'ImportDeclaration' &&
        sources.includes(node.source.value));
    assert.equal(declarations.length, sources.length);
    const base = new URL('../overlay/scratch-gui/src/components/tw-pseudocode/', import.meta.url);
    const imports = declarations.map(node => actions.slice(node.start, node.source.start) +
        JSON.stringify(new URL(node.source.value, base).href) + actions.slice(node.source.end, node.end)).join('\n');
    const scope = `${imports}
        export default ({fetch, window, pickLocale, setProjectTitle}) =>
            ({${regions.get('loadCatalogExample')}}).loadCatalogExample;`;
    const factory = (await import('data:text/javascript;base64,' + Buffer.from(scope).toString('base64'))).default;
    const {normalizeDeviceId} = await import('../overlay/scratch-gui/src/lib/example-bench.js');
    const supplier = await import('../overlay/scratch-gui/src/lib/sb3-creator.js');
    const assets = new URL('../overlay/scratch-gui/', import.meta.url);
    const example = JSON.parse(readFileSync(new URL('examples/index.json', assets), 'utf8'))
        .find(entry => entry.id === '03-night-light');
    for (const [selection, target, led] of [['STM32F030', 'stm32f030', 'PA0'], ['UNO', 'arduino-uno', 'D13']]) {
        const fetched = [], handoffs = [], titles = [], revealed = [];
        const host = {dispatchEvent (event) {
            assert.equal(event.type, 'bw-example-bench');
            handoffs.push(event.detail);
            event.detail.onResult({ok: true});
            return false;
        }};
        const loadCatalogExample = factory({window: host, pickLocale: () => 'en', setProjectTitle: title => ({title}),
            fetch: async path => {
                fetched.push(path);
                return new Response(readFileSync(new URL(path, assets)), {status: 200});
            }});
        const request = {controller: new AbortController()};
        let compiled = 0, finished = 0;
        const editor = {
            state: {}, props: {locale: 'en', dispatch: action => titles.push(action.title)},
            L: {stError: message => `Error: ${message}`}, _normDevice: normalizeDeviceId,
            ownsCodeExampleSelection: current => current === request,
            setState (patch) { Object.assign(this.state, patch); }, lib: async () => supplier,
            authoredCodeState: (lang, source) => ({lang, source}),
            async applyCodeExamplePatch (current, patch) {
                assert.equal(current, request);
                this.setState(patch);
                return true;
            },
            leaveCardiac () {}, leaveCp1 () {}, publishGameControls () {}, replaceCatalogExample () {},
            async compileCodeExample (current) { assert.equal(current, request); compiled++; return true; },
            revealCodeExampleOutput: (...args) => revealed.push(args),
            finishCodeExampleSelection (current) { assert.equal(current, request); finished++; }
        };
        assert.equal(await loadCatalogExample.call(editor, example, selection, {request}), true, editor.state.status);
        const benchPath = `03-night-light/circuit.${target}.json`;
        assert.deepEqual(fetched, ['examples/03-night-light/program.bw', `examples/${benchPath}`]);
        assert.match(editor.state.source, new RegExp(`^DEVICE ${target.toUpperCase()}\\n`));
        assert.match(editor.state.source, new RegExp(`PIN led1 = ${led} OUTPUT`));
        assert.equal(handoffs.length, 1);
        assert.equal(handoffs[0].device, target);
        assert.deepEqual(handoffs[0].data, JSON.parse(readFileSync(new URL(`examples/${benchPath}`, assets), 'utf8')));
        assert.deepEqual(host.__bwExampleBench, {benchPath, exampleId: example.id, device: target});
        assert.deepEqual(titles, ['Automatic night light']);
        assert.deepEqual(revealed, [['pseudocode', editor.state.source, true, false, {machine: target}]]);
        assert.equal(compiled, 1);
        assert.equal(finished, 1);
    }
});

test('the shown Code tab paints its textarea before it requests CodeMirror (P21)', () => {
    const lazy = readFileSync(new URL('../overlay/scratch-gui/src/containers/lazy-pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    assert.doesNotMatch(lazy, /webpackChunkName: "bw-codemirror"/,
        'activating Code must not evaluate CodeMirror ahead of the importer');
    assert.match(importer, /import\(\/\* webpackChunkName: "bw-codemirror" \*\/ '\.\.\/\.\.\/lib\/codemirror-editor\.jsx'\)/);
    assert.match(importer, /codeEditorReady: false/);
    assert.match(importer, /\{this\.state\.revealed && this\.state\.codeEditorReady \? \(/);
    const reveal = importer.slice(importer.indexOf('    _reveal () {'), importer.indexOf('    static getDerivedStateFromProps'));
    assert.match(reveal, /this\.scheduleCodeEditor\(\);/);
    assert.match(reveal, /requestAnimationFrame\(\(\) => setTimeout\(whenIdle, CODE_EDITOR_SETTLE_MS\)\)/,
        'CodeMirror is requested only after the textarea has painted');
});

test('the debug runner loads other CPU families\' source machines only with their own boot', () => {
    const runner = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');
    for (const family of ['m6502', 'z80', 'riscv', 'ack-cpm']) {
        assert.ok(!new RegExp(`^import [^;]*'\\./${family}-source-machine\\.js';`, 'm').test(runner),
            `${family}-source-machine.js is a static import of the debug runner`);
        assert.match(runner, new RegExp(`await import\\('\\./${family}-source-machine\\.js'\\)|import\\('\\./${family}-source-machine\\.js'\\)`));
    }
});

test('stopping an owned retro run aborts boot, stops the session and clears the running status', () => {
    const component = parse(importer).program.body.find(node => node.id?.name === 'PseudocodeImporter');
    const method = component.body.body.find(node => node.key?.name === 'stopRetroMachine');
    const {stopRetroMachine} = runInNewContext(`({${importer.slice(method.start, method.end)}})`);
    for (const booting of [true, false]) {
        const controller = new AbortController();
        const request = {};
        let framesClosed = 0;
        let stops = 0;
        const editor = {
            _retroSession: {controller, request, session: booting ? null : {stop: () => { stops++; }}},
            _codeRunRequest: request,
            state: {running: true, codeSessionRunning: true, codeRunLabel: 'CPC',
                status: booting ? 'Starting the machine…' : 'Running. Click the screen to type.',
                cpcFrame: booting ? null : {}},
            closeRetroScreen: () => { framesClosed++; },
            setState(next) { Object.assign(this.state, next); }
        };
        stopRetroMachine.call(editor);
        assert.equal(editor._retroSession, null);
        assert.equal(editor._codeRunRequest, null);
        assert.deepEqual(editor.state, {running: false, codeSessionRunning: false, codeRunLabel: '', status: '', cpcFrame: null});
        assert.equal(controller.signal.aborted, true);
        assert.equal(framesClosed, 1);
        assert.equal(stops, booting ? 0 : 1);
    }
});

test('a retro frame failure clears the Controller or inline screen and reports the error in Code', async () => {
    for (const mountController of [true, false]) {
        let releases = 0;
        const {runRetroMachine} = runInNewContext(`({${regions.get('runRetroMachine')}})`, {
            RETRO_PROFILES: {'c64-basic': {machine: 'c64', open: true}},
            AbortController,
            createFrameChannel: () => ({publish (frame) { this.latest = frame; }}),
            pickLocale: () => 'en',
            recordDiagnostic () {},
            loadOpenC64Roms: async () => ({}),
            window: mountController ? {bwMountScreenSession: () => () => { releases++; }} : {},
            SCREEN_FACE_KEYS: {c64: []},
            joystickPorts: () => [1, 2],
            createRetroSession: async ({onFrame}) => {
                onFrame({width: 1, height: 1});
                return {promise: Promise.reject(new Error('Video failed'))};
            },
            retroErrorMessage: error => error.message
        });
        const editor = {
            props: {},
            state: {},
            L: {stError: message => `Error: ${message}`},
            basicProfileLabel: () => 'C64 BASIC',
            disposeCodeRun () {},
            setState (update) { Object.assign(this.state, update); },
            closeRetroScreen () {
                this._retroScreenRelease?.();
                this._retroScreenRelease = null;
            }
        };
        await runRetroMachine.call(editor, 'c64-basic', '10 END');
        assert.equal(editor.state.status, 'Error: Video failed');
        assert.equal(editor.state.cpcFrame, null);
        assert.equal(editor.state.running, false);
        assert.equal(editor._retroSession, null);
        assert.equal(releases, mountController ? 1 : 0);
    }
});

test('compiled board BASIC exports C without replacing the authored BASIC draft', async () => {
    for (const [device, profile, standard] of [['pico', 'bbc-c99', 'C99'], ['stc89c52rc', 'bbc-c89', 'C89']]) {
        const downloads = [];
        const {compileCrispBasic} = runInNewContext(`({${regions.get('compileCrispBasic')}})`, {
            AbortController,
            basicCompilerTarget: target => target,
            prepareCompiledBasic: async ({source, device: target}) => {
                assert.equal(source, 'PRINT 42');
                assert.equal(target, device);
                return {c: 'int main(void) { return 0; }', target, standard};
            },
            CRISPBASIC_SPECTRUM_TARGET: 'zx-spectrum-rom'
        });
        const document = {lang: 'basic', revision: 1};
        const editor = {
            props: {},
            state: {lang: 'basic', codeDocument: document},
            L: {basicC99Compiling: 'Compiling', basicC99Ready: 'C ready'},
            selectedBasicProfile: () => ({id: profile, compiled: true}),
            activeCode: () => 'PRINT 42',
            basicGenerationPlaceholder: () => false,
            codeDevice: () => device,
            codeProblemContext () {},
            codeDocumentSnapshot: () => document,
            beginCodeProblems () {},
            setState (update, done) {
                Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
                done?.();
            },
            saveBlob (text, name, mime, {isCurrent}) {
                assert.equal(isCurrent(), true);
                downloads.push({text, name, mime});
            }
        };
        await compileCrispBasic.call(editor, {download: true});
        assert.deepEqual(downloads, [{text: 'int main(void) { return 0; }', name: `${device}-basic.c`, mime: 'text/x-c'}]);
        assert.equal(editor.state.codeDocument, document);
        assert.equal(editor.state.lang, 'basic');
        assert.equal(editor.state.status, 'C ready');
    }
});
