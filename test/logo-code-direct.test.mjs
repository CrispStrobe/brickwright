// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {LOGO_BERKELEY_PROFILE, logoEmAvailable, logoEmProfile, logoEmTargetFor}
    from '../overlay/scratch-gui/src/lib/logo-compact-compiler.js';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const body = scopeAfter(source, 'runHostedLogo = async () =>');
const lifecycle = ['codeDevice () {', 'selectedLogoProfile () {', 'cancelLibraryBuild () {',
    'finishLibraryBuild (build, isCurrent) {', 'stopCodeRun () {'].map(signature => codeEditorMethod(source, signature)).join('\n');
// The DOS guest is the default Logo profile when machine images are allowed.
const logoProfiles = {LOGO_BERKELEY_PROFILE, logoEmAvailable, logoEmProfile, logoEmTargetFor,
    remoteMachineImagesAllowed: () => true};
const Lifecycle = new Function(...Object.keys(logoProfiles), `return class { ${lifecycle} }`)(...Object.values(logoProfiles));

function fixture (remote = true) {
    const calls = [];
    let release;
    let signal;
    const download = new Promise(resolve => { release = resolve; });
    const editor = Object.assign(new Lifecycle(), {
        props: {vm: {}}, state: {lang: 'logo'}, _codeRunRoute: {},
        code: 'print sum 40 2',
        activeCode() { return this.code; },
        currentDevice() { return this.target || null; },
        setState(change) { Object.assign(this.state, change); }
    });
    const dependencies = {
        remoteMachineImagesAllowed: () => remote,
        resolveGuestDownloads(id, files, options) {
            assert.equal(id, 'berkeley-logo-dos');
            assert.deepEqual(files, []);
            assert.equal(options.web, true);
            signal = options.signal;
            calls.push('download');
            return download;
        },
        readBerkeleyLogoCode(floppy) {
            assert.equal(floppy, 'boot');
            return {rebuild(code, buildSignal) {
                assert.equal(buildSignal, signal);
                assert.equal(code, 'print sum 40 2');
                calls.push('rebuild');
                return {config: {code}, fetcher: assert.fail};
            }};
        },
        setCircuitView(layout) { assert.equal(layout.dock, 'controller'); },
        async runMachineConfig(config, options) {
            assert.equal(config.code, 'print sum 40 2');
            assert.ok(options.isCurrent() && options.awaitBoot);
            calls.push('boot');
        }
    };
    const action = Function(...Object.keys(dependencies), `return async function () ${body};`)(...Object.values(dependencies));
    return {editor, calls, get signal () { return signal; }, release: () => release(['boot']),
        run: () => action.call(editor)};
}

test('Logo is offered from Code and runs with the hosted FreeDOS image', async () => {
    assert.match(source, /\['logo', 'Logo', 'Berkeley Logo \(DOS\)'\]/);
    assert.match(source, /onClick=\{this\.runHostedLogo\}/);
    const f = fixture();
    const pending = f.run();
    f.release();
    await pending;
    assert.deepEqual(f.calls, ['download', 'rebuild', 'boot']);
    assert.equal(f.editor.state.busy, false);
});

test('blocked assets and stale editor source never boot a guest', async () => {
    const blocked = fixture(false);
    await blocked.run();
    assert.deepEqual(blocked.calls, []);
    const changed = fixture();
    const pending = changed.run();
    changed.editor.code = 'print 0';
    changed.release();
    await pending;
    assert.deepEqual(changed.calls, ['download']);
    assert.equal(changed.editor.state.busy, false);
});

test('Logo defaults to the XT and follows an explicit machine selection', async () => {
    const f = fixture();
    assert.equal(f.editor.codeDevice(), 'i8086');
    f.editor.state.libraryTarget = 'z80';
    assert.equal(f.editor.codeDevice(), 'z80');
    await f.run();
    assert.deepEqual(f.calls, []);
    f.editor.state.lang = 'c';
    assert.equal(f.editor.codeDevice(), 'z80');
});

test('Stop aborts a pending Logo download and ignores a late result', async () => {
    const f = fixture();
    const pending = f.run();
    assert.equal(f.editor.state.busy, true);
    assert.equal(f.signal.aborted, false);
    f.editor.stopCodeRun();
    assert.equal(f.signal.aborted, true);
    assert.equal(f.editor.state.busy, false);
    f.release();
    await pending;
    assert.deepEqual(f.calls, ['download']);
    assert.equal(f.editor.state.status, '');
});

test('changing machines during Logo startup revokes a late guest launch', async () => {
    const f = fixture();
    const pending = f.run();
    f.editor.state.libraryTarget = 'z80';
    f.release();
    await pending;
    assert.deepEqual(f.calls, ['download']);
    assert.equal(f.editor.state.busy, false);
});
