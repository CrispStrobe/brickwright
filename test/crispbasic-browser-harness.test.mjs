// SPDX-License-Identifier: BSD-3-Clause
// Qualify the generated browser shell itself: the shared Node editor fixture
// adds document methods and can therefore conceal a missing browser dependency.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import * as galleryApi from '../overlay/scratch-gui/src/lib/code-example-electron.js';
import * as codeExampleApi from '../overlay/scratch-gui/src/lib/code-example-library.js';
import * as wasmApi from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.js';
import * as cpcWorkApi from '../overlay/scratch-gui/src/lib/bw-basic/electron-cpc-work.js';
import * as dialogApi from '../overlay/scratch-gui/src/lib/native-dialog.js';
import * as workApi from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import * as documentApi from '../overlay/scratch-gui/src/lib/code-source-document.js';
import * as profileApi from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import * as ackApi from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import * as diagnosticApi from '../overlay/scratch-gui/src/lib/bw-diagnostic-log.js';
import * as problemsApi from '../overlay/scratch-gui/src/lib/code-problems.js';
import * as wasmBuildApi from '../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js';
import * as compilerApi from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import * as portableApi from '../overlay/scratch-gui/src/lib/sb3-creator-crispbasic-mode.js';
import {createCrispBasicEditorHarness} from '../scripts/lib/crispbasic-editor-harness.mjs';
import {createCrispBasicBrowserServer} from '../scripts/lib/crispbasic-browser-server.mjs';
import * as pybadgeApi from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';
import * as calliopeBasicApi from '../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js';
import * as kim1BasicApi from '../overlay/scratch-gui/src/lib/bw-machines/kim1-basic.js';
import * as avrBasicApi from '../overlay/scratch-gui/src/lib/bw-debug/avr-basic-firmware.js';
import * as esp8266BasicApi from '../overlay/scratch-gui/src/lib/bw-debug/esp8266-basic-firmware.js';
import * as microbitBasicApi from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';
import * as distributionApi from '../overlay/scratch-gui/src/lib/distribution-policy.js';
import * as retroApi from '../overlay/scratch-gui/src/lib/retro-chips.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const editorSource = readPseudocodeImporterSource();
const generated = createCrispBasicEditorHarness(editorSource);

async function browserServer(t) {
    const gui = fileURLToPath(new URL('../overlay/scratch-gui/src/', import.meta.url));
    const source = fileURLToPath(new URL('../packages/crisp-basic/', import.meta.url));
    const server = createCrispBasicBrowserServer({html: '<main>qualification</main>', dynamic: new Map(),
        gui, boardSource: source, runtimeAssets: source, compilerAssets: source});
    t.after(async () => {
        server.closeAllConnections();
        await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    });
    await new Promise((resolve, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolve);
    });
    return new URL(`http://127.0.0.1:${server.address().port}/`);
}

test('the browser server delivers actual ACK validator imports at their resolved module URLs', async t => {
    const origin = await browserServer(t);
    const ackUrl = new URL('/test-gui/lib/bw-lang/ack.js', origin);
    const ack = await fetch(ackUrl);
    assert.equal(ack.status, 200);
    const ackSource = await ack.text();
    assert.equal(ackSource, readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-lang/ack.js', import.meta.url), 'utf8'));
    const imports = [...ackSource.matchAll(/from ['"]([^'"]*\/static\/[^'"]+)['"]/g)].map(match => match[1]);
    assert.equal(imports.length, 2, 'exercise both current production runtime validators');
    for (const specifier of imports) {
        const url = new URL(specifier, ackUrl);
        const expected = readFileSync(new URL(specifier,
            new URL('../overlay/scratch-gui/src/lib/bw-lang/ack.js', import.meta.url)));
        const response = await fetch(url);
        assert.equal(response.status, 200, `production import ${url.pathname} must load`);
        assert.equal(response.headers.get('content-type'), 'text/javascript');
        assert.equal(response.headers.get('cache-control'), 'no-store');
        assert.deepEqual(Buffer.from(await response.arrayBuffer()), expected);
        const head = await fetch(url, {method: 'HEAD'});
        assert.equal(head.status, 200);
        assert.equal(await head.text(), '');
    }
});

test('the browser server preserves prefixed packages and refuses unrelated static assets or traversal', async t => {
    const origin = await browserServer(t);
    for (const [pathname, file] of [
        ['/workbench/static/crispbasic/browser.mjs', '../packages/crisp-basic/browser.mjs'],
        ['/workbench/static/crispbasic-compiler/src/compiler/index.mjs', '../packages/crisp-basic/src/compiler/index.mjs'],
        ['/packages/crisp-basic/src/compiler/compact-platforms.mjs', '../packages/crisp-basic/src/compiler/compact-platforms.mjs']
    ]) {
        const response = await fetch(new URL(pathname, origin));
        assert.equal(response.status, 200);
        assert.equal(await response.text(), readFileSync(new URL(file, import.meta.url), 'utf8'));
    }
    for (const pathname of ['/static/ack-em22/missing.mjs', '/static/ack-em22/stage-em-int.mjs',
        '/static/ack-emvm/emvm.wasm', '/static/other/runtime.mjs']) {
        assert.equal((await fetch(new URL(pathname, origin))).status, 404);
    }
    assert.equal((await fetch(new URL('/static/ack-em22/runtime.mjs', origin), {method: 'POST'})).status, 405);
    assert.equal((await fetch(new URL('/test-gui/lib/%2e%2e%2f%2e%2e%2fpackage.json', origin))).status, 403);
});

test('the browser server delivers the Electron assembly gallery and its relative imports', async t => {
    const origin = await browserServer(t);
    const galleryUrl = new URL('/test-gui/lib/code-example-electron.js', origin);
    const galleryPath = new URL('../overlay/scratch-gui/src/lib/code-example-electron.js', import.meta.url);
    const gallery = await fetch(galleryUrl);
    assert.equal(gallery.status, 200);
    const [entry] = [...(await gallery.text()).matchAll(/from ['"]([^'"]*\/electron-expanded\.mjs)['"]/g)]
        .map(match => match[1]);
    assert.ok(entry, 'the production gallery must import its expanded workshops');
    const visited = new Set();
    async function verify(url, path) {
        if (visited.has(url.href)) return;
        visited.add(url.href);
        const response = await fetch(url);
        assert.equal(response.status, 200, `Electron gallery import ${url.pathname} must load`);
        assert.equal(response.headers.get('content-type'), 'text/javascript');
        const source = await response.text();
        assert.equal(source, readFileSync(path, 'utf8'));
        for (const [, specifier] of source.matchAll(/^import .* from ['"](\.\/[^'"]+)['"]/gm)) {
            await verify(new URL(specifier, url), new URL(specifier, path));
        }
    }
    await verify(new URL(entry, galleryUrl), new URL(entry, galleryPath));
    assert.ok(visited.size > 1, 'exercise the workshops and their source modules');
});

function shell (source = generated, compiler = compilerApi, {batched = false} = {}) {
    // Rendering and actual workers remain covered by verify-crispbasic-browser.
    // Only React's synchronous state boundary is supplied here; the constructor,
    // editing methods, document model and profile lookup are production code.
    const bindings = {React: {Component: class {
        constructor (props) { this.props = props; this.pendingStateUpdates = []; }
        setState (update, callback) {
            if (batched) { this.pendingStateUpdates.push({update, callback}); return; }
            const patch = typeof update === 'function' ? update(this.state) : update;
            if (patch) Object.assign(this.state, patch);
            callback?.();
        }
        flushState () {
            // React evaluates queued updater functions against the pending
            // state, then publishes this.state and invokes commit callbacks.
            let state = this.state;
            const callbacks = [];
            for (const {update, callback} of this.pendingStateUpdates.splice(0)) {
                const patch = typeof update === 'function' ? update(state) : update;
                if (patch) state = {...state, ...patch};
                if (callback) callbacks.push(callback);
            }
            this.state = state;
            for (const callback of callbacks) callback();
        }
    }}};
    const namespaces = new Map([
        ['/test-gui/lib/code-example-electron.js', galleryApi],
        ['/test-gui/lib/code-example-library.js', codeExampleApi],
        ['/test-gui/lib/bw-basic/electron-wasm.js', wasmApi],
        ['/test-gui/lib/bw-basic/electron-cpc-work.js', cpcWorkApi],
        ['/test-gui/lib/native-dialog.js', dialogApi],
        ['/test-gui/lib/bw-basic/z80-work.js', workApi],
        ['/test-gui/lib/bw-lang/ack.js', ackApi],
        ['/test-gui/lib/bw-diagnostic-log.js', diagnosticApi],
        ['/test-gui/lib/code-problems.js', problemsApi],
        ['/test-gui/lib/crispbasic-wasm-build.js', wasmBuildApi],
        ['/test-gui/lib/code-source-document.js', documentApi],
        ['/test-gui/lib/bw-matrix/code-languages.js', profileApi],
        ['/test-gui/lib/crispbasic-compiler.js', {...compilerApi, ...compiler}],
        ['/test-gui/lib/bw-debug/pybadge-compile.js', pybadgeApi],
        ['/test-gui/lib/bw-debug/calliope-basic-firmware.js', calliopeBasicApi],
        ['/test-gui/lib/bw-machines/kim1-basic.js', kim1BasicApi],
        ['/test-gui/lib/bw-debug/avr-basic-firmware.js', avrBasicApi],
        ['/test-gui/lib/bw-debug/esp8266-basic-firmware.js', esp8266BasicApi],
        ['/test-gui/lib/bw-debug/microbit-basic-firmware.js', microbitBasicApi],
        ['/test-gui/lib/retro-chips.js', retroApi],
        ['/test-gui/lib/distribution-policy.js', distributionApi],
        ['/test-gui/lib/sb3-creator-crispbasic-mode.js', portableApi]
    ]);
    const render = source.indexOf('    render() {');
    assert.ok(render > 0, 'generated shell must retain its actual class and constructor');
    const constructor = source.slice(0, render).replace(
        /^import\s+([\s\S]*?)\s+from\s+(['"])([^'"]+)\2;\s*/gm,
        (_declaration, names, _quote, specifier) => {
            const namespace = namespaces.get(specifier);
            if (namespace) {
                assert.match(names.trim(), /^\{[\s\S]*\}$/);
                for (const name of names.trim().slice(1, -1).split(',').map(value => value.trim()).filter(Boolean)) {
                    assert.ok(Object.hasOwn(namespace, name), `unknown production export ${name}`);
                    bindings[name] = namespace[name];
                }
            } else {
                assert.ok(['react', 'react-dom/client', '/adapter.js', '/terminal.js',
                    '/test-gui/components/tw-pseudocode/electron-files.js', '/test/toolbar/sim-lab-toolbar.js'].includes(specifier),
                    `unhandled browser module ${specifier}`);
            }
            return '';
        }).replace('export default class', 'class');
    // Bind only names the generated browser module actually imports. Supplying
    // every document export unconditionally would hide the original regression.
    const Editor = new Function(...Object.keys(bindings),
        constructor + '\n}\nreturn CrispBasicEditorHarness;')(...Object.values(bindings));
    return new Editor({source: 'PRINT "before"\n'});
}

test('the browser shell uses the Code target resolver when selecting gallery programs', () => {
    const {codeExampleLibrary} = shell().state;
    const pico = {language: 'basic', machine: 'pico', profile: 'pico-bbcbasic'};
    assert.equal(codeExampleLibrary.codeExampleAcceptsTarget(pico, 'pico'), true);
    assert.equal(codeExampleLibrary.codeExampleAcceptsTarget(pico, 'stage'), false);
    assert.equal(codeExampleLibrary.resolveCodeExampleTarget(pico, 'pico'), 'pico');
    assert.equal(codeExampleLibrary.codeExampleBasicProfile(pico), 'pico-bbcbasic');
});

test('the browser shell follows the production IDE highlight and invalidates it on edits', () => {
    const editor = shell();
    editor.setHighlightedLine(2);
    assert.equal(editor.highlightedLine, 2);
    editor.setActiveCode('PRINT "edited"\n');
    assert.equal(editor.highlightedLine, null);
});

function initialRenderBindings (editor, source = generated, routeLookup = profileApi.codeLanguageRoutes) {
    const start = source.indexOf('    render() {');
    const body = start + '    render() {'.length;
    const end = source.indexOf('        return <main>', body);
    assert.ok(start >= 0 && end > body, 'the actual generated render initializer must be present');
    assert.match(source.slice(end), /guestBasic \? `▶ \$\{this\.state\.libraryProgram\.title\}`/,
        'the extracted BASIC Run control must still read the guest-profile binding');
    assert.match(source.slice(end), /\{showBasicVdu \? \(/,
        'the extracted output must still read the actual VDU visibility binding');
    // Execute the generated render locals, without replacing the production
    // profile expression or requiring a JSX compiler in this Node-only gate.
    const names = ['retroCodeTarget', 'crispBasicSourceTargets', 'isRetroProfile', 'codeLanguageRoutes',
        'CRISPBASIC_SDL_ARCADE_ROUTE', 'PYBADGE_BASIC_PROFILE', 'PYBADGE_BASIC_RUN_ACTION', 'PYBADGE_TFT_RUN_ACTION'];
    const values = [profileApi.retroCodeTarget, compilerApi.crispBasicSourceTargets, retroApi.isRetroProfile,
        routeLookup, profileApi.CRISPBASIC_SDL_ARCADE_ROUTE, pybadgeApi.PYBADGE_BASIC_PROFILE,
        pybadgeApi.PYBADGE_BASIC_RUN_ACTION, pybadgeApi.PYBADGE_TFT_RUN_ACTION];
    return new Function(...names, source.slice(body, end) +
        '\nreturn {guestBasic, basicInBrowser, basicSourceLabel, showBasicVdu, cpcFrame, inlineCpu,' +
        ' sdlRoutes, sdlArcadeRoute, sdlActionAvailable, pybadgeSerialRoute, pybadgeTftRoute};').call(editor, ...values);
}

test('the standalone render defines the SDL and PyBadge route bindings used by its BASIC controls', () => {
    const editor = shell();
    const routes = initialRenderBindings(editor);
    assert.deepEqual(routes.sdlRoutes, []);
    assert.equal(routes.sdlArcadeRoute, undefined);
    assert.equal(routes.sdlActionAvailable(profileApi.CRISPBASIC_SDL_ARCADE_ROUTE.id), false);
    assert.equal(routes.pybadgeSerialRoute, undefined);
    assert.equal(routes.pybadgeTftRoute, undefined);
    const start = '        const profileEnvironment = this.codeProfileEnvironment();';
    assert.throws(() => createCrispBasicEditorHarness(editorSource.replace(start, '')),
        /CrispBASIC editor harness boundary changed: const profileEnvironment/);
    for (const name of ['sdlArcadeRoute', 'sdlActionAvailable', 'pybadgeSerialRoute']) {
        const broken = generated.replace(new RegExp(`        const ${name} = .*;\\n`), '');
        assert.notEqual(broken, generated, `missing mutation for ${name}`);
        assert.throws(() => initialRenderBindings(shell(broken), broken),
            error => error instanceof ReferenceError && error.message === `${name} is not defined`);
    }
});

test('BBC and PicoBB render without exposing SDL or PyBadge actions', () => {
    const editor = shell();
    for (const [basicProfile, libraryTarget] of [['bbc', null], ['pico-bbcbasic', 'pico']]) {
        Object.assign(editor.state, {basicProfile, libraryTarget});
        const routes = initialRenderBindings(editor);
        assert.deepEqual(routes.sdlRoutes, [], basicProfile);
        assert.equal(routes.sdlArcadeRoute, undefined, basicProfile);
        assert.equal(routes.sdlActionAvailable(profileApi.CRISPBASIC_SDL_ARCADE_ROUTE.id), false, basicProfile);
        assert.equal(routes.pybadgeSerialRoute, undefined, basicProfile);
        assert.equal(routes.pybadgeTftRoute, undefined, basicProfile);
    }
});

test('the SDL Stage render follows isolated host capability when selecting Arcade controls', () => {
    const editor = shell();
    editor.state.basicProfile = 'crispbasic-sdl';
    for (const isolatedSdl of [false, true]) {
        editor.codeProfileEnvironment = () => ({remoteToolchains: false, remoteImages: false, isolatedSdl});
        const routes = initialRenderBindings(editor);
        assert.equal(routes.sdlActionAvailable('bw-basic-run-sdl-arcade'), isolatedSdl);
        assert.equal(routes.sdlActionAvailable('unknown-sdl-action'), false);
        assert.equal(routes.pybadgeSerialRoute, undefined);
        assert.equal(routes.pybadgeTftRoute, undefined);
        if (isolatedSdl) {
            assert.equal(routes.sdlArcadeRoute.runAction, 'bw-basic-run-sdl-arcade');
            assert.equal(routes.sdlArcadeRoute.editorProfile, 'crispbasic-sdl');
        } else assert.equal(routes.sdlArcadeRoute, undefined);
    }
});

test('the PyBadge render selects only available actions for the current editor profile', () => {
    const editor = shell();
    Object.assign(editor.state, {basicProfile: pybadgeApi.PYBADGE_BASIC_PROFILE, libraryTarget: 'pybadge'});
    const environment = {remoteToolchains: true, remoteImages: true};
    editor.codeProfileEnvironment = () => environment;
    for (const available of [false, true]) {
        // The build service is outside this render test. Use its declared route
        // records while varying availability; execute the actual editor filter.
        const lookup = (language, device, suppliedEnvironment) => {
            assert.equal(language, 'basic');
            assert.equal(device, 'pybadge');
            assert.equal(suppliedEnvironment, environment);
            return [
                {...profileApi.pybadgeBasicSimulatorProfile, available: true, editorProfile: 'another-profile'},
                {...profileApi.pybadgeBasicSimulatorProfile, available},
                {...profileApi.pybadgeTftSimulatorProfile, available}
            ];
        };
        const routes = initialRenderBindings(editor, generated, lookup);
        assert.deepEqual(routes.sdlRoutes, []);
        assert.equal(routes.sdlArcadeRoute, undefined);
        assert.equal(routes.sdlActionAvailable('bw-basic-run-sdl-arcade'), false);
        if (available) {
            assert.equal(routes.pybadgeSerialRoute.runAction, 'bw-basic-run-pybadge');
            assert.equal(routes.pybadgeTftRoute.runAction, 'bw-basic-run-pybadge-tft');
            assert.equal(routes.pybadgeSerialRoute.editorProfile, 'source:pybadge');
            assert.equal(routes.pybadgeTftRoute.editorProfile, 'source:pybadge');
        } else {
            assert.equal(routes.pybadgeSerialRoute, undefined);
            assert.equal(routes.pybadgeTftRoute, undefined);
        }
    }
});

test('the BASIC-only render keeps terminal, input and diagnostics outside the Arduboy notice', () => {
    const output = generated.slice(generated.indexOf('        return <main>'));
    assert.match(output, /showBasicVdu/);
    assert.match(output, /bw-crispbasic-input-form/);
    assert.match(output, /bw-crispbasic-diagnostic/);
    assert.match(output, /this\.state\.output != null/);
    assert.doesNotMatch(output, /arduboySourceMismatch|bw-code-source-target-mismatch/);
});

test('unmount aborts both source-owned library operations in the generated BASIC shell', () => {
    const editor = shell();
    const libraryBuild = new AbortController();
    const libraryRun = new AbortController();
    editor._libraryBuild = libraryBuild;
    editor._libraryProgramRun = libraryRun;
    const window = globalThis.window;
    try {
        globalThis.window = new EventTarget();
        editor.componentWillUnmount();
        assert.equal(libraryBuild.signal.aborted, true);
        assert.equal(libraryRun.signal.aborted, true);
        assert.equal(editor._libraryBuild, null);
        assert.equal(editor._libraryProgramRun, null);
    } finally {
        if (window === undefined) delete globalThis.window;
        else globalThis.window = window;
    }
});

test('the browser render derives CPC output and inline CPU from the current standalone BASIC profile', () => {
    const editor = shell();
    const frame = {};
    // CPCBasic lives under the simulated CPC 6128 since #2638/#2647.
    Object.assign(editor.state, {libraryTarget: 'cpc6128', basicProfile: 'cpcbasic', cpcFrame: frame});
    assert.equal(initialRenderBindings(editor).cpcFrame, frame);
    assert.equal(initialRenderBindings(editor).inlineCpu, undefined);
    const profiles = profileApi.basicProfilesFor(null).filter(profile => profile.inlineCpu);
    assert.ok(profiles.length >= 2, 'switch between at least two inline CPU profiles');
    editor.state.libraryTarget = null;
    for (const profile of profiles) {
        editor.state.basicProfile = profile.id;
        const {cpcFrame, inlineCpu} = initialRenderBindings(editor);
        assert.equal(cpcFrame, false);
        assert.equal(inlineCpu, profile.inlineCpu);
    }
    editor.state.libraryProgram = {};
    assert.equal(initialRenderBindings(editor).inlineCpu, false);
    const binding = '        const standaloneProfile = this.standaloneBasicProfile();';
    assert.throws(() => createCrispBasicEditorHarness(editorSource.replace(binding, '')),
        /CrispBASIC editor harness boundary changed: const standaloneProfile =/);
});

test('the browser render initializes the actual guest BASIC profile used by its Run control', () => {
    const editor = shell();
    for (const program of [undefined, {}, {basicProfile: 'mikeos'}, {basicProfile: 'gwbasic-dos'}]) {
        editor.state.libraryProgram = program;
        assert.equal(initialRenderBindings(editor).guestBasic, program?.basicProfile);
    }
});

test('the browser render control rejects a missing guest-profile binding or production declaration', () => {
    const binding = '        const guestBasic = this.state.libraryProgram?.basicProfile;';
    assert.equal(generated.split(binding).length, 2, 'the shell must include the one actual declaration');
    assert.equal(editorSource.split(binding).length, 2, 'the declaration must be unique in the production editor');
    const missingBinding = generated.replace(binding, '');
    assert.throws(() => initialRenderBindings(shell(missingBinding), missingBinding),
        error => error instanceof ReferenceError && error.message === 'guestBasic is not defined');
    assert.throws(() => createCrispBasicEditorHarness(editorSource.replace(binding, '')),
        /CrispBASIC editor harness boundary changed: const guestBasic =/);
});

test('the generated browser control uses the active BASIC interpreter label binding', () => {
    const editor = shell();
    assert.equal(initialRenderBindings(editor).basicInBrowser, true);
    editor.state.lang = 'pseudocode';
    assert.equal(initialRenderBindings(editor).basicInBrowser, false);
    const binding = "        const basicInBrowser = this.state.lang === 'basic' && this.usesCrispBasicInterpreter();";
    assert.throws(() => createCrispBasicEditorHarness(editorSource.replace(binding, '')),
        /CrispBASIC editor harness boundary changed: const basicInBrowser =/);
});

test('BASIC console controls follow the selected profile in the generated browser shell', () => {
    const guard = generated.match(/basicRunProfile\?\.ackTarget && crispBasicConsoleRoute\(codeDevice, basicRunProfile.ackTarget\)/)?.[0];
    assert.ok(guard, 'the shell must use the same download predicate as the editor');
    assert.match(generated, /this\.basicProfileLabel\(basicRunProfile\.id\)/);
    assert.match(generated, /import \{[^}]*crispBasicConsoleRoute[^}]*\} from '\/test-gui\/lib\/crispbasic-compiler\.js';/);
    const available = new Function('codeDevice', 'basicRunProfile', 'crispBasicConsoleRoute', `return Boolean(${guard});`);
    for (const target of ['em22', 'em44', 'pc86', 'msdos86']) {
        assert.equal(available(null, {ackTarget: target}, compilerApi.crispBasicConsoleRoute), true);
        assert.equal(available('zx48', {ackTarget: target}, compilerApi.crispBasicConsoleRoute), false);
    }
    assert.equal(available(null, {id: 'crispbasic'}, compilerApi.crispBasicConsoleRoute), false);
});

test('the browser render can select the BASIC source download label for micro:bit', () => {
    const editor = shell();
    assert.equal(initialRenderBindings(editor).basicSourceLabel, null);
    editor.state.libraryTarget = 'microbit';
    assert.equal(initialRenderBindings(editor).basicSourceLabel, 'micro:bit V2');
    editor.state.lang = 'pseudocode';
    assert.equal(initialRenderBindings(editor).basicSourceLabel, null);
});

test('text output uses the production CPC frame predicate and ignores stale frames in BBC mode', () => {
    const editor = shell();
    editor.state.cpcFrame = {width: 320, height: 200};
    editor.standaloneBasicProfile = () => ({id: 'cpcbasic'});
    assert.equal(initialRenderBindings(editor).cpcFrame, editor.state.cpcFrame);
    editor.standaloneBasicProfile = () => ({id: 'bbc'});
    assert.equal(initialRenderBindings(editor).cpcFrame, false);
});

test('the browser render uses the actual BASIC VDU predicate without hiding plain text', () => {
    const editor = shell();
    for (const [lang, basicIsBbc, basicRawOutput, expected] of [
        ['basic', true, '', false], ['basic', true, 'plain text\r\n\t', false],
        ['basic', true, '\x0c', true], ['basic', false, '\x0c', false],
        ['python', true, '\x0c', false]
    ]) {
        Object.assign(editor.state, {lang, basicIsBbc, basicRawOutput});
        assert.equal(initialRenderBindings(editor).showBasicVdu, expected);
    }
});

test('the browser render control rejects a missing VDU binding or production declaration', () => {
    const first = editorSource.indexOf('        const showBasicVdu = ');
    const last = editorSource.indexOf('        const codeInput = ', first);
    assert.ok(first >= 0 && last > first);
    const binding = editorSource.slice(first, last);
    assert.equal(generated.split(binding).length, 2, 'the complete production VDU predicate must be included once');
    const missingBinding = generated.replace(binding, '');
    assert.throws(() => initialRenderBindings(shell(missingBinding), missingBinding),
        error => error instanceof ReferenceError && error.message === 'showBasicVdu is not defined');
    assert.throws(() => createCrispBasicEditorHarness(editorSource.replace(binding, '')),
        /CrispBASIC editor harness boundary changed: const showBasicVdu =/);
});

test('the browser shell edits BASIC through the actual authored document', () => {
    const editor = shell();
    editor.setActiveCode('PRINT "after"\n');
    assert.equal(editor.activeCode(), 'PRINT "after"\n');
    assert.equal(editor.state.codeDocument.lang, 'basic');
    assert.equal(editor.state.codeDocument.code, editor.activeCode());
    assert.equal(editor.state.codeDocument.revision, 2);
    editor.setActiveCode('PRINT "again"\n');
    assert.equal(editor.state.codeDocument.revision, 3);
    assert.equal(editor.state.codeDocument.code, editor.activeCode());
});

test('browser edits retain the target and independent drafts while invalidating stale projections', () => {
    const editor = shell();
    const original = documentApi.createCodeDocument({
        lang: 'basic', code: editor.activeCode(), target: 'arduino-nano'
    });
    editor.state.codeDocument = documentApi.selectCodeDocumentLanguage(
        documentApi.addCodeProjection(original, {
            lang: 'python', code: 'print("stale")', sourceRevision: original.revision
        }), 'basic');
    editor.state.buffers.python = 'print("stale")';
    editor.state.buffers.asm = 'NOP';
    editor.state.buffers.nqc = 'task main() {}';
    editor.setActiveCode('PRINT "new revision"\n');
    assert.equal(editor.state.codeDocument.target, 'arduino-nano');
    assert.deepEqual(editor.state.codeDocument.projections, {});
    assert.equal(editor.state.buffers.python, '');
    assert.equal(editor.state.buffers.asm, 'NOP');
    assert.equal(editor.state.buffers.nqc, 'task main() {}');
});

test('the browser shell restores a marked source through its actual runtime-profile imports', () => {
    const editor = shell();
    const code = '# @crispbasic-portable 1\nDEVICE PICO\nWHEN flag clicked:\n  print 7\n';
    const document = documentApi.createCodeDocument({lang: 'pseudocode', code});
    Object.assign(editor.state, editor.codeDocumentState(document));
    assert.equal(editor.state.basicProfile, 'crispbasic');
    assert.equal(editor.state.basicEngine, 'crispbasic');
    assert.equal(editor.state.basicPortableLibrary, true);
    assert.equal(editor.state.codeDocument.code, code);
    assert.equal(editor.state.codeDocument.generationOptions.basicMode, 'crispbasic');
});

test('the browser-shell regression control detects the missing document import', () => {
    const withoutImport = generated.replace(
        /import \{createCodeDocument,[\s\S]*?from '\/test-gui\/lib\/code-source-document\.js';\n/, '');
    assert.notEqual(withoutImport, generated, 'mutation must remove the generated import');
    const editor = shell(withoutImport);
    const before = JSON.stringify(editor.state);
    // Whichever name from that import the edit path reaches first is missing.
    assert.throws(() => editor.setActiveCode('PRINT "unreachable"\n'),
        /\b(editCodeDocument|codeTargetFromSource|resolveCodeTarget|createCodeDocument) is not defined/);
    // Reading the source back needs the same import, so compare the state: the failed edit changed nothing.
    assert.equal(JSON.stringify(editor.state), before);
});

test('the browser-shell regression control detects a missing production adapter', () => {
    const withoutSnapshot = generated.replace(
        /    codeDocumentSnapshot \(state = this\.state\) \{[\s\S]*?\n    \}\n/, '');
    assert.notEqual(withoutSnapshot, generated, 'mutation must remove the actual snapshot method');
    const editor = shell(withoutSnapshot);
    assert.throws(() => editor.setActiveCode('PRINT "unreachable"\n'), /codeDocumentSnapshot is not a function/);
    assert.equal(editor.activeCode(), 'PRINT "before"\n');
});

for (const [device, target, profile] of [[null, 'native', 'bbc'], ['arduino-uno', 'arduino-uno', 'bbc'],
    ['arduino-uno', 'arduino-uno', 'crispbasic'], ['pico', 'pico', 'bbc-c99']]) {
    test(`the browser shell binds Compile BASIC and preserves authored source for ${target} with ${profile}`, async () => {
        const requests = [];
        const editor = shell(generated, {prepareCompiledBasic: options => {
            requests.push(options);
            return compilerApi.prepareCompiledBasic({...options, baseURL: 'https://example.invalid/compiler/',
                loadCompiler: async () => ({compileSource})});
        }});
        editor.state.libraryTarget = device;
        editor.state.basicProfile = profile;
        editor.setActiveCode('PRINT "compiled shell"\nEND\n');
        const original = editor.state.codeDocument;
        await editor.compileCrispBasic();
        assert.equal(requests.length, 1);
        assert.equal(requests[0].device, device);
        assert.equal(requests[0].source, original.code);
        assert.equal(editor.state.lang, 'c', editor.state.status);
        assert.equal(editor.state.codeDocument.lang, 'basic');
        assert.equal(editor.state.codeDocument.code, original.code);
        assert.equal(editor.state.codeDocument.projections.c.sourceRevision, original.revision);
        assert.ok(editor.activeCode().startsWith(`/* CrispBASIC C99 target: ${target} */\n`));
        assert.equal(editor.state.basicDiagnostic, null);
        assert.equal(editor.state.busy, false);
    });
}

test('the compiled browser-shell control detects a missing production projection import', async () => {
    const missing = generated.replace('selectCodeDocumentLanguage, addCodeProjection,', 'selectCodeDocumentLanguage,');
    assert.notEqual(missing, generated);
    const editor = shell(missing, {prepareCompiledBasic: options =>
        compilerApi.prepareCompiledBasic({...options, baseURL: 'https://example.invalid/compiler/',
            loadCompiler: async () => ({compileSource})})});
    await editor.compileCrispBasic();
    assert.equal(editor.state.lang, 'basic');
    assert.match(editor.state.status, /addCodeProjection is not defined/);
    assert.equal(editor.state.buffers.c, '');
});

test('batched React state commits the compiled projection before releasing its request', async () => {
    const editor = shell(generated, {prepareCompiledBasic: options =>
        compilerApi.prepareCompiledBasic({...options, baseURL: 'https://example.invalid/compiler/',
            loadCompiler: async () => ({compileSource})})}, {batched: true});
    editor.setActiveCode('PRINT "batched compilation"\nEND\n');
    editor.flushState();
    const original = editor.state.codeDocument;
    await editor.compileCrispBasic();
    editor.flushState();
    assert.equal(editor.state.lang, 'c', editor.state.status);
    assert.equal(editor.state.codeDocument.lang, 'basic');
    assert.equal(editor.state.codeDocument.code, original.code);
    assert.equal(editor.state.codeDocument.projections.c.sourceRevision, original.revision);
    assert.match(editor.activeCode(), /^\/\* CrispBASIC C99 target: native \*\//);
    assert.equal(editor.state.busy, false);
    assert.equal(editor._basicCompileRequest, null);
});

for (const change of ['source', 'target', 'profile']) {
    test(`a queued ${change} edit wins over the delayed compiler result`, async () => {
        let release;
        const gate = new Promise(resolve => { release = resolve; });
        const editor = shell(generated, {prepareCompiledBasic: options =>
            compilerApi.prepareCompiledBasic({...options, baseURL: 'https://example.invalid/compiler/',
                loadCompiler: async () => { await gate; return {compileSource}; }})}, {batched: true});
        editor.setActiveCode('PRINT "old source"\nEND\n');
        editor.flushState();
        const original = editor.state.codeDocument;
        const pending = editor.compileCrispBasic();
        editor.flushState();
        assert.equal(editor.state.busy, true);
        if (change === 'source') editor.setActiveCode('PRINT "new source"\nEND\n');
        else if (change === 'target') editor.setState({libraryTarget: 'arduino-uno'});
        else editor.setState({basicProfile: 'i8086'});
        release();
        await pending;
        editor.flushState();
        assert.equal(editor.state.lang, 'basic');
        assert.equal(editor.activeCode(), change === 'source' ? 'PRINT "new source"\nEND\n' : original.code);
        assert.equal(editor.state.buffers.c, '');
        assert.equal(editor.state.codeDocument.projections.c, undefined);
        assert.equal(editor.state.busy, false);
        assert.equal(editor._basicCompileRequest, null);
    });
}

test('Run BASIC reaches the browser interpreter after recording the production diagnostic', async () => {
    const editor = shell();
    let source;
    editor.runCrispBasic = code => { source = code; };
    editor.setActiveCode('PRINT "browser run"\n');
    await editor.runBasic();
    assert.equal(source, 'PRINT "browser run"\n');
});

test('the browser server serves the exact compact profile dependency at its resolved URL', async t => {
    const origin = await browserServer(t);
    const moduleUrl = new URL('/test-gui/lib/crispbasic-compiler.js', origin);
    const moduleResponse = await fetch(moduleUrl);
    assert.equal(moduleResponse.status, 200);
    const source = await moduleResponse.text();
    const [specifier] = [...source.matchAll(/from ['"]([^'"]*\/compact-platforms\.mjs)['"]/g)].map(match => match[1]);
    assert.ok(specifier, 'the production compiler module must import its compact profile catalog');
    const url = new URL(specifier, moduleUrl);
    assert.equal(url.pathname, '/packages/crisp-basic/src/compiler/compact-platforms.mjs');
    const response = await fetch(url);
    assert.equal(response.status, 200, 'the browser must be able to link the production module');
    assert.equal(response.headers.get('content-type'), 'text/javascript');
    const sourcePath = new URL('../overlay/scratch-gui/src/lib/crispbasic-compiler.js', import.meta.url);
    assert.equal(await response.text(), readFileSync(new URL(specifier, sourcePath), 'utf8'));
    assert.equal((await fetch(new URL('/packages/crisp-basic/package.json', origin))).status, 404);
});
