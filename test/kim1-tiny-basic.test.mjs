// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {EventEmitter} from 'node:events';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {controllerFixture, useProduction} from './helpers/controller-gui-effect.mjs';
import {MACHINE_CHANGE_EVENT, subscribeProjectStop} from '../overlay/scratch-gui/src/lib/project-stop.js';
import {kim1T} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-l10n.js';
import {createLibraryKim1TinyBasic, libraryMedia, libraryLicenseUrl, localizedMedia, kim1TinyBasicListing,
    parseKim1TinyBasicListing} from
    '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';

const item = libraryMedia.find(entry => entry.id === 'kim1-tiny-basic');

test('Tiny BASIC is an immutable GPL KIM-1 entry with the corresponding source', () => {
    assert.equal(item.machine, 'kim1');
    assert.equal(item.license, 'GPL-3.0-only');
    assert.match(item.revision, /^[0-9a-f]{40}$/);
    assert.match(item.kim1Basic.sha256, /^[0-9a-f]{64}$/);
    const path = '/' + item.revision + '/projects/kim1-tiny-basic/';
    assert.ok(new URL(libraryLicenseUrl(item)).pathname.endsWith(path + 'COPYING'));
    assert.ok(new URL(item.supportSource.url).pathname.endsWith(path + 'tinybasic-source.zip'));
    assert.match(localizedMedia(item, 'de').summary, /LIST und RUN/);
});

test('the BASIC terminal rejects corrupt downloaded bytes and forwards cancellation', async t => {
    const controller = new AbortController();
    const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.ok(new URL(url).pathname.endsWith('/projects/kim1-tiny-basic/tinybasic.bin'));
        assert.equal(options.signal, controller.signal);
        return new Response(new Uint8Array(item.kim1Basic.size));
    });
    await assert.rejects(createLibraryKim1TinyBasic(item, 'en', controller.signal), /sha256 mismatch/);
    controller.abort();
    await assert.rejects(createLibraryKim1TinyBasic(item, 'en', controller.signal), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 1);
});

test('Run Total verifies its separate Media Lab source pin and uses the launch signal', async t => {
    const controller = new AbortController();
    const urls = [];
    const rom = new Uint8Array(item.kim1Basic.size);
    const romHash = await crypto.subtle.digest('SHA-256', rom);
    const sha256 = Buffer.from(romHash).toString('hex');
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        assert.equal(options.signal, controller.signal);
        urls.push(new URL(url).pathname);
        return new Response(url.endsWith('/total.bas') ? '10 PRINT "ALTERED"\n' : rom);
    });
    const fixture = {...item, kim1Basic: {...item.kim1Basic, sha256}};
    await assert.rejects(createLibraryKim1TinyBasic(fixture, 'en', controller.signal, {runSample: true}), /sha256 mismatch/);
    assert.deepEqual(urls.sort(), [
        `/${item.revision}/projects/kim1-tiny-basic/tinybasic.bin`,
        '/d13fff8fac68085d7f313204501ba13e9928212c/projects/kim1-tiny-basic/total.bas'
    ].sort().map(path => '/CrispStrobe/brickwright-media-lab' + path));
    controller.abort();
    await assert.rejects(createLibraryKim1TinyBasic(fixture, 'en', controller.signal, {runSample: true}), {name: 'AbortError'});
    assert.equal(urls.length, 2);
});

test('Tiny BASIC Code keeps the old terminal until validation and survives its own synchronous Stop', async () => {
    const gui = readFileSync(new URL('../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
    const code = readPseudocodeImporterSource();
    const runtime = new EventEmitter();
    const vm = {runtime, stopAll: () => runtime.emit('PROJECT_STOP_ALL')};
    const window = new EventTarget();
    let session;
    const start = candidate => {
        vm.stopAll();
        session = candidate;
    };
    const marker = 'onOpenKim1BasicCode={({title, text, rebuild}) =>';
    const offset = gui.indexOf(marker);
    assert.ok(offset >= 0);
    let openedCode = 0;
    const open = new Function('vm', 'window', 'activateCodeTab', 'startStandaloneTerminal', 'setStandaloneMachine',
        `return ({title, text, rebuild}) => ${balancedFrom(gui, offset + marker.length, '{', '}')};`
    )(vm, window, () => { openedCode++; }, start, () => {});
    const editor = {
        props: {vm},
        L: {},
        state: {busy: false, lang: 'basic', buffers: {}},
        activeCode () { return this.state.buffers['kim1-tiny-basic']; },
        standaloneBasicProfile () { return this.state.libraryProgram.basicProfile; },
        academyOwnsDocument: () => false,
        invalidateArcadeReport () {},
        setState (update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); }
    };
    const method = (signature, declaration) => new Function(
        `return ${declaration} ${scopeAfter(code, signature)};`)().bind(editor);
    editor.cancelLibraryProgramRun = method('cancelLibraryProgramRun ()', 'function ()');
    const edit = method('setActiveCode (text, onChange)', 'function (text, onChange)');
    runtime.on('PROJECT_STOP_ALL', method('stopCodeRun ()', 'function ()'));
    const run = method('runLibraryProgram = async () =>', 'async function ()');
    let prepare;
    open({title: 'Tiny BASIC', text: '10 END', rebuild: (...args) => prepare(...args)});
    assert.equal(openedCode, 1);
    editor.state.libraryProgram = runtime.bwLibraryCode;

    const commands = [];
    const candidate = {
        dispose () { this.disposed = true; },
        send (line) {
            assert.equal(this, session);
            commands.push(line);
        }
    };
    prepare = async (source, signal) => {
        assert.equal(source, '10 INPUT A');
        assert.equal(signal.aborted, false);
        return candidate;
    };
    edit('10 INPUT A');
    await run();
    assert.equal(session, candidate);
    assert.deepEqual(commands, ['RUN']);
    assert.equal(editor.state.busy, false);

    prepare = async () => { throw new Error('Rejected listing'); };
    await run();
    assert.equal(session, candidate);
    assert.equal(editor.state.status, 'Rejected listing');

    for (const cancel of [() => vm.stopAll(), () => { edit('10 END'); edit('10 INPUT A'); }]) {
        const waiting = Promise.withResolvers();
        const ready = Promise.withResolvers();
        prepare = (_source, signal) => {
            waiting.resolve(signal);
            return ready.promise;
        };
        const building = run();
        const signal = await waiting.promise;
        cancel();
        assert.equal(signal.aborted, true);
        const obsolete = {...candidate};
        ready.resolve(obsolete);
        await building;
        assert.equal(obsolete.disposed, true);
        assert.equal(session, candidate);
        assert.deepEqual(commands, ['RUN']);
    }
});

test('Save BASIC extracts the latest guest LIST and keeps the original source text', () => {
    const earlier = 'KIM> 0200 G\r\nTiny BASIC\r\n> LIST\r\r\n10 END\r\n> ';
    const listing = '10 LET A=7\n20 REM >LIST\n30 PRINT "TOTAL";A*7\n40 END\n';
    assert.equal(kim1TinyBasicListing(earlier + 'LIST\r\r\n' + listing.replace(/\n/g, '\r\n') + '> '), listing);
    assert.equal(kim1TinyBasicListing('opped old history\r\n> LIST\r\r\n> '), '');
    assert.throws(() => kim1TinyBasicListing('> LIST\r\r\nError 6\r\n> '), /did not return a BASIC listing/);
    assert.throws(() => kim1TinyBasicListing('> RUN\r\r\nTOTAL49\r\n> '), /did not return a BASIC listing/);
    assert.throws(() => kim1TinyBasicListing('> LIST\r\r\n10 END\r\n'), /did not return a BASIC listing/);
});

test('Open BASIC accepts numbered listings with CR, LF and CRLF and normalizes order', () => {
    assert.deepEqual(parseKim1TinyBasicListing('20  END\r\n\r  10 PRINT "Total"\n'), ['10 PRINT "Total"', '20 END']);
    assert.deepEqual(parseKim1TinyBasicListing(''), []);
    const longest = '10 REM ' + 'X'.repeat(72);
    assert.deepEqual(parseKim1TinyBasicListing(longest), [longest]);
    for (const bad of ['RUN', '0 END', '32768 END', '10', '10 END\n10 RUN', '20 REM Café', longest + 'X']) {
        assert.throws(() => parseKim1TinyBasicListing(bad), /Invalid BASIC listing at line [12]/, bad);
    }
    const tooBig = Array.from({length: 150}, (_, i) => `${i + 1} REM ${'X'.repeat(60)}`).join('\n');
    assert.throws(() => parseKim1TinyBasicListing(tooBig), /too large to verify/);
});

test('Tiny BASIC file operations wait for the guest and cancel when their terminal closes', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-machines/kim1-tty.js', import.meta.url), 'utf8');
    const scheduler = new Set();
    const writes = [];
    const saves = [];
    let exportIsCurrent;
    let returnPrompt = false;
    let startupChecked = false;
    const engine = {
        createKim1Machine: () => ({cpu: {cycles: 0}, running: true, ttyOutput: '', frontPanel: {incoming: []}}),
        controlKim1Machine (machine, verb, input) {
            if (verb === 'sendTty') {
                writes.push(input);
                machine.input = input;
            }
            return true;
        },
        stepKim1Machine (machine) {
            machine.cpu.cycles += 100_000;
            if (!machine.ttyOutput) machine.ttyOutput = 'KIM>';
            if (machine.input === '0200 G') machine.ttyOutput += ' Tiny BASIC\r\n> ';
            if (machine.input === '10 END\r') machine.ttyOutput += '10 END\r\r\n';
            if (machine.input === 'LIST\r') machine.ttyOutput += 'LIST\r\r\n10 END\r\n';
            if (returnPrompt) {
                machine.ttyOutput += '> ';
                returnPrompt = false;
            }
            machine.input = null;
            return 100_000;
        }
    };
    const factory = source.replace(/^import .*;$/m, '').replace('export async function', 'async function')
        .replace(/await import\(\/\*[^]*?\*\/ 'bw-board\/kim1-machine\.js'\)/, 'engine');
    const create = Function('engine', 'setTimeout', 'clearTimeout', 'kim1T', `${factory}\nreturn createKim1Tty;`)(
        engine, callback => { scheduler.add(callback); return callback; }, callback => scheduler.delete(callback), kim1T
    );
    const runTimer = () => {
        const [callback] = scheduler;
        assert.ok(scheduler.delete(callback));
        callback();
    };
    const terminal = await create({
        setup () {},
        boot: '0200 G',
        bootPrompt: /Tiny BASIC[\s\S]*\r\n>\s*$/,
        textExport: {label: 'Save BASIC', command: 'LIST', ready: /\r\n>\s*$/, notReady: 'Wait for BASIC',
            save: (transcript, isCurrent) => {
                exportIsCurrent = isCurrent;
                saves.push(kim1TinyBasicListing(transcript));
            }}
    });
    await assert.rejects(terminal.exportFiles(), /Wait for BASIC/);
    terminal.start();
    runTimer();
    runTimer();
    const saved = terminal.exportFiles();
    assert.equal(terminal.send('RUN'), false);
    await assert.rejects(terminal.exportFiles(), /Wait for BASIC/);
    for (let i = 0; i < 10; i++) runTimer();
    assert.deepEqual(saves, [], 'an idle gap in LIST must not save a partial listing');
    assert.equal(terminal.send('RUN'), false);
    returnPrompt = true;
    runTimer();
    await saved;
    assert.deepEqual(saves, ['10 END\n']);
    assert.equal(exportIsCurrent?.(), true);
    const cancelled = terminal.exportFiles();
    terminal.dispose();
    assert.equal(exportIsCurrent(), false);
    await assert.rejects(cancelled, {name: 'AbortError'});
    assert.deepEqual(writes, ['0200 G', 'LIST\r', 'LIST\r']);
    assert.equal(scheduler.size, 0);

    const options = {
        setup () {},
        boot: '0200 G',
        bootPrompt: /Tiny BASIC[\s\S]*\r\n>\s*$/,
        commandPrompt: /[>?]\s*$/,
        startupPrompt: /\r\n>\s*$/,
        startup: [{line: '10 END', check (response) {
            assert.match(response, /10 END\r\r\n>/);
            startupChecked = true;
        }}]
    };
    const candidate = await create(options);
    const prepared = candidate.prepare();
    runTimer();
    runTimer();
    runTimer();
    assert.equal(startupChecked, false, 'the startup command still needs a guest prompt');
    assert.equal(candidate.send('RUN'), false);
    returnPrompt = true;
    runTimer();
    await prepared;
    assert.equal(startupChecked, true);
    assert.equal(scheduler.size, 0);
    candidate.dispose();

    const rejected = await create({...options, startup: [{line: '10 END', check: () => 'Rejected listing'}]});
    const rejectedStartup = assert.rejects(rejected.prepare(), /Rejected listing/);
    runTimer();
    runTimer();
    returnPrompt = true;
    runTimer();
    await rejectedStartup;
    rejected.dispose();

    const abandoned = await create(options);
    const abort = new AbortController();
    const cancelledStartup = assert.rejects(abandoned.prepare(abort.signal), {name: 'AbortError'});
    abort.abort();
    await cancelledStartup;
    assert.equal(scheduler.size, 0);
});

test('the Controller adopts a verified listing only while its original terminal still owns the pane', async t => {
    const f = controllerFixture(t);
    // Keep the runtime captured by the GUI effect and provide real Stop events.
    const runtime = f.vm.runtime;
    Object.setPrototypeOf(runtime, EventEmitter.prototype);
    EventEmitter.call(runtime);
    f.vm.stopAll = () => runtime.emit('PROJECT_STOP_ALL');
    const owned = {current: null};
    const releaseOwned = useProduction('        const releaseOwnedSession =',
        '    }, [props.vm, controllerRuntime]);', {
            ownedControllerSession: owned, props: f.props, controllerRuntime: runtime, window: f.window,
            MACHINE_CHANGE_EVENT, subscribeProjectStop
        });
    t.after(releaseOwned);
    const start = useProduction('    const startStandaloneTerminal =', '    const machineManagerModal', {
        props: f.props, controllerRuntime: runtime, window: f.window, ownedControllerSession: owned
    }, '\nreturn startStandaloneTerminal;');
    const shown = () => f.state.terminal?.session;

    const opened = new Blob(['10 END']);
    const signal = new AbortController().signal;
    let finish;
    const terminal = () => ({
        starts: 0, closed: false,
        start () { this.starts++; },
        dispose () { this.closed = true; }
    });
    const first = {...terminal(), openBasic (file, passedSignal) {
        assert.equal(file, opened);
        assert.equal(passedSignal, signal);
        return new Promise(resolve => { finish = resolve; });
    }};
    start(first);
    assert.equal(f.state.terminal.runtime, runtime);
    const replacement = terminal();
    const pending = shown().importFile(opened, signal);
    assert.equal(first.closed, false);
    assert.equal(replacement.starts, 0);
    finish(replacement);
    await pending;
    assert.equal(first.closed, true);
    assert.equal(shown(), replacement);
    assert.equal(f.state.terminal.runtime, runtime);
    assert.equal(replacement.starts, 1);

    const importing = {...terminal(), openBasic: first.openBasic};
    start(importing);
    const stale = shown().importFile(opened, signal);
    const newer = terminal();
    start(newer);
    assert.equal(importing.closed, true);
    const abandoned = terminal();
    finish(abandoned);
    await stale;
    assert.equal(abandoned.closed, true);
    assert.equal(abandoned.starts, 0);
    assert.equal(shown(), newer);

    const closing = {...terminal(), openBasic: first.openBasic};
    start(closing);
    const waiting = shown().importFile(opened, signal);
    const heldMirror = f.window.bwMirrorMachineTerminal;
    releaseOwned();
    f.unmount();
    assert.equal(closing.closed, true);
    assert.equal(owned.current, null);
    const unmounted = terminal();
    finish(unmounted);
    await waiting;
    assert.equal(unmounted.closed, true);
    assert.equal(unmounted.starts, 0);
    heldMirror({title: 'Retired terminal'}, true)();
    assert.equal(f.state.terminal, null);
    const retired = terminal();
    start(retired)();
    assert.equal(retired.closed, true);
    assert.equal(retired.starts, 0);
    assert.equal(f.state.terminal, null);
});

test('opening a listing clears unsent input when Controller reuses its terminal component', async () => {
    const requireGui = createRequire(process.env.BW_INTEGRATED_ROOT ?
        pathToFileURL(resolve(process.env.BW_INTEGRATED_ROOT, 'package.json')) :
        new URL('../packages/scratch-gui/package.json', import.meta.url));
    const React = requireGui('react');
    const jsdom = requireGui('jsdom');
    const document = jsdom.JSDOM ? new jsdom.JSDOM('<div></div>').window.document : jsdom.jsdom('<div></div>');
    const window = document.defaultView;
    window.requestAnimationFrame = callback => setTimeout(callback, 0);
    window.cancelAnimationFrame = clearTimeout;
    const globals = {window, document};
    const descriptors = Object.fromEntries(Object.keys(globals).map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    Object.assign(globalThis, globals);
    const root = document.querySelector('div');
    const channel = globalThis.MessageChannel;
    globalThis.MessageChannel = undefined;
    const ReactDOM = requireGui('react-dom');
    globalThis.MessageChannel = channel;
    try {
        const {act, Simulate} = requireGui('react-dom/test-utils');
        const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/machine-terminal.jsx',
            import.meta.url), 'utf8');
        const js = requireGui('@babel/core').transformSync(source, {configFile: false, babelrc: false,
            presets: [requireGui.resolve('@babel/preset-react')],
            plugins: [requireGui.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
        const module = {exports: {}};
        const imports = {react: React, './machine-screen-header.jsx': () => null,
            './use-machine-export.js': () => ({}),
            '../../lib/bw-i18n.js': await import('../overlay/scratch-gui/src/lib/bw-i18n.js')};
        new Function('require', 'module', 'exports', js)(key => imports[key], module, module.exports);
        const first = {title: 'Tiny BASIC', inputLabel: 'BASIC', subscribe: () => () => {}, send: () => true};
        const render = session => act(() => { ReactDOM.render(React.createElement(module.exports.default, {session}), root); });
        render(first);
        const input = root.querySelector('[data-testid="bw-serial-input"]');
        input.value = 'RUN';
        act(() => Simulate.change(input));
        render(first);
        assert.equal(input.value, 'RUN');
        render({...first});
        assert.equal(input.value, '');
    } finally {
        ReactDOM.unmountComponentAtNode(root);
        window.close();
        for (const [key, descriptor] of Object.entries(descriptors)) {
            if (descriptor) Object.defineProperty(globalThis, key, descriptor);
            else delete globalThis[key];
        }
    }
});
