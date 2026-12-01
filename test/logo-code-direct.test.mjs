// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {scopeAfter} from './helpers/js-scope.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const body = scopeAfter(source, 'runHostedLogo = async () =>');

function fixture (remote = true) {
    const calls = [];
    let release;
    const download = new Promise(resolve => { release = resolve; });
    const editor = {
        props: {vm: {}}, state: {lang: 'logo'}, _codeRunRoute: {},
        code: 'print sum 40 2',
        activeCode() { return this.code; },
        setState(change) { Object.assign(this.state, change); },
        finishLibraryBuild(build) {
            assert.equal(this._libraryBuild, build);
            this._libraryBuild = null;
            this.state.busy = false;
        }
    };
    const dependencies = {
        remoteMachineImagesAllowed: () => remote,
        resolveGuestDownloads(id, files, options) {
            assert.equal(id, 'berkeley-logo-dos');
            assert.deepEqual(files, []);
            assert.equal(options.web, true);
            calls.push('download');
            return download;
        },
        readBerkeleyLogoCode(floppy) {
            assert.equal(floppy, 'boot');
            return {rebuild(code) {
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
    return {editor, calls, release: () => release(['boot']), run: () => action.call(editor)};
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
