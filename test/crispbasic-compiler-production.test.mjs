// SPDX-License-Identifier: BSD-3-Clause
// Exercise the shipping browser driver's public-control sequence and refusal
// assertions. Its DOM/download edges are controlled here; the mandatory full
// Chromium scenario separately executes the built application and compiler.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {packageCrispBasicCompiler} from '../scripts/package-crispbasic-compiler.mjs';
import {prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {balancedFrom} from './helpers/js-scope.mjs';
import {openCodeActions, selectCodeLanguage} from '../scripts/lib-code-actions.mjs';

const root = resolve(import.meta.dirname, '..');
const source = readFileSync(join(root, 'scripts/verify-crispbasic-production.mjs'), 'utf8');
const signature = 'async function compileBasicInEditor (page, evidence, record) {';
const start = source.indexOf(signature);
assert.ok(start >= 0, 'the production driver must contain the actual compiler scenario');
const body = start + signature.lastIndexOf('{');
const method = source.slice(start, body) + balancedFrom(source, body, '{', '}', signature);

const isCompilerAsset = name => /\.(m?js|json)$/.test(name);

async function fixture(t, {script = method, missingModule = null, corruptModule = null,
    generatedOverride = null, retainedOverride = null} = {}) {
    const directory = await mkdtemp(join(tmpdir(), 'compiler-production-driver-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const build = join(directory, 'build'), artifacts = join(directory, 'artifacts');
    const staged = join(build, 'static/crispbasic-compiler');
    await mkdir(artifacts);
    const manifest = await packageCrispBasicCompiler({packageRoot: join(root, 'packages/crisp-basic'), destination: staged});
    const origin = 'https://production.example.invalid';
    const project = JSON.stringify({targets: [{isStage: true, name: 'Retained project', blocks: {}}]});
    const events = [], responses = [], omittedModules = [], record = {};
    const evidence = {requests: [], otherEngines: [], workers: []};
    let authored = '', lang = 'pseudocode', device = '', profile = 'bbc', generated = '', status = '';
    let requestedDevice, fileMenu = false, codeActionsMenu = false, pendingDownload;
    const window = {__brickwrightStore: {getState: () => ({scratchGui: {vm: {toJSON: () => project}}})}};
    const compileBasic = async () => {
        assert.equal(codeActionsMenu, true, 'the Code actions menu must open before Compile BASIC');
        assert.equal(lang, 'basic'); assert.equal(profile, 'bbc-c99');
        codeActionsMenu = false;
        events.push('click:Compile BASIC');
        // The driver's simulated control boundary still executes the
        // real adapter and exact locked compiler package.
        const compiled = await prepareCompiledBasic({source: authored, device,
            filename: 'editor.bas', baseURL: pathToFileURL(staged + '/').href});
        generated = generatedOverride ?? compiled.c;
        for (const name of Object.keys(manifest.files).filter(isCompilerAsset)) {
            if (name === missingModule) { omittedModules.push(name); continue; }
            const bytes = await readFile(join(staged, name));
            const response = {url: () => `${origin}/workbench/static/crispbasic-compiler/${name}`,
                ok: () => true, body: async () => name === corruptModule ? Buffer.concat([bytes, Buffer.from('\n')]) : bytes};
            for (const callback of responses) callback(response);
        }
        lang = 'c'; status = 'C99 source is ready. The original BASIC is retained.';
    };
    const page = {
        locator(selector) {
            assert.equal(selector, '[data-testid="bw-code-actions"]');
            return {async waitFor(options) { assert.equal(options.state, 'attached'); }};
        },
        on(name, callback) { assert.equal(name, 'response'); responses.push(callback); },
        getByTestId(id) {
            if (id === 'bw-device-select') return {
                async selectOption(value) {
                    events.push(`device:${value}`);
                    requestedDevice = value;
                },
                locator(selector) {
                    assert.equal(selector, 'option[value=arduino-uno]:checked');
                    return {async waitFor(options) {
                        assert.equal(options.state, 'attached');
                        assert.equal(requestedDevice, 'arduino-uno');
                        device = requestedDevice;
                    }};
                }
            };
            if (id === 'bw-basic-profile') return {
                async selectOption(value) { events.push(`profile:${value}`); profile = value; },
                async inputValue() { return profile; }
            };
            if (id === 'bw-code-actions-trigger') return {
                async count() { return 1; },
                async getAttribute(name) {
                    assert.equal(name, 'aria-expanded');
                    return String(codeActionsMenu);
                },
                async click() {
                    assert.equal(lang, 'basic');
                    codeActionsMenu = !codeActionsMenu;
                    events.push(`menu:${codeActionsMenu ? 'open' : 'close'}`);
                }
            };
            if (id === 'bw-code-actions-menu') return {
                async waitFor(options) {
                    assert.equal(options.state, 'visible');
                    assert.equal(codeActionsMenu, true);
                },
                getByTestId(control) {
                    assert.equal(control, 'bw-basic-compile-menu');
                    return {click: compileBasic};
                }
            };
            if (id === 'bw-crispbasic-diagnostic') return {async count() { return 0; }};
            if (id === 'bw-lang-row') return {
                async waitFor() {},
                getByRole(role, options) {
                    assert.equal(role, 'button');
                    assert.deepEqual(options, {name: '📺 BAS', exact: true});
                    return {
                        async isVisible() { return true; },
                        async click() { assert.equal(lang, 'c'); events.push('tab:BASIC'); lang = 'basic'; }
                    };
                }
            };
            throw new Error(`unexpected control ${id}`);
        },
        getByText(text, options) {
            assert.deepEqual(options, {exact: true});
            return {async click() {
                if (text === 'File') { fileMenu = true; return; }
                assert.equal(text, 'Save code as…'); assert.equal(fileMenu, true); fileMenu = false;
                assert.equal(typeof pendingDownload, 'function');
                const extension = lang === 'c' ? '.c' : '.bas';
                events.push(`save:${extension}`);
                pendingDownload({suggestedFilename: () => `program${extension}`,
                    saveAs: filename => writeFile(filename, lang === 'c' ? generated : retainedOverride ?? authored)});
                pendingDownload = null;
            }};
        },
        waitForEvent(name) {
            assert.equal(name, 'download');
            return new Promise(resolve => { pendingDownload = resolve; });
        },
        async evaluate(callback) { return new Function('window', `return (${callback.toString()})();`)(window); },
        async screenshot({path, fullPage}) { assert.equal(fullPage, true); assert.ok(path.endsWith('compiled-basic-retained.png')); }
    };
    const codeTab = async (_page, options) => {
        assert.equal(_page, page);
        assert.equal(options, undefined);
        lang = 'basic';
    };
    const editSource = async (_page, text) => {
        assert.equal(_page, page);
        assert.equal(lang, 'basic');
        assert.equal(device, 'arduino-uno');
        assert.match(text, /^REM original BASIC stays editable/m);
        events.push('edit:BASIC');
        authored = text;
    };
    const waitForCodeStatus = async (_page, expected) => {
        assert.equal(_page, page); assert.match(status, expected, 'the public Compile BASIC click must complete first');
    };
    const bindings = {assert, createHash, readFile, resolve, pathToFileURL, root, build, artifacts, origin,
        codeTab, editSource, openCodeActions, selectCodeLanguage, waitForCodeStatus};
    const run = new Function(...Object.keys(bindings), `${script}\nreturn compileBasicInEditor;`)(...Object.values(bindings));
    return {run: () => run(page, evidence, record), events, omittedModules, record, manifest};
}

test('Compile BASIC and Electron lessons are mandatory complete-editor production scenarios', () => {
    assert.match(source, /expectedScenarios: 17\b/);
    assert.equal((source.match(/^scenario\('/gm) || []).length, 17);
    assert.ok(source.includes("scenario('production Electron catalogue runs all 36 editions in Code',"));
    assert.ok(source.includes("scenario('production Electron lessons persist across language changes, reload and a learner switch',"));
    assert.ok(source.includes("scenario('production Compile BASIC loads the locked C99 compiler and retains authored BASIC', compileBasicInEditor);"));
});

test('the public compiler proof checks all loaded locked bytes, complete C download and retained BASIC', async t => {
    const f = await fixture(t);
    await f.run();
    assert.deepEqual(f.events, ['device:arduino-uno', 'profile:bbc-c99', 'edit:BASIC', 'menu:open',
        'click:Compile BASIC', 'save:.c', 'tab:BASIC', 'save:.bas']);
    assert.equal(f.record.compiler.commit, f.manifest.source.commit);
    assert.deepEqual(f.record.compiler.modules.map(entry => entry.path).sort(),
        Object.keys(f.manifest.files).filter(isCompilerAsset).sort());
    assert.ok(f.record.generated.bytes > f.record.authored.bytes);
    assert.notEqual(f.record.generated.sha256, f.record.authored.sha256);
});

test('the production proof refuses an omitted public compiler click', async t => {
    const needle = "    await page.getByTestId('bw-code-actions-menu').getByTestId('bw-basic-compile-menu').click();\n";
    assert.equal(method.split(needle).length, 2);
    const f = await fixture(t, {script: method.replace(needle, '')});
    await assert.rejects(f.run(), /public Compile BASIC click must complete first/);
});

for (const name of ['omitted', 'late']) {
    test(`the production proof refuses an ${name === 'omitted' ? 'omitted' : 'out-of-order'} Code actions menu click`, async t => {
        const open = "    await openCodeActions(page);\n";
        const compile = "    await page.getByTestId('bw-code-actions-menu').getByTestId('bw-basic-compile-menu').click();\n";
        assert.equal(method.split(open + compile).length, 2);
        const f = await fixture(t, {script: method.replace(open + compile,
            name === 'omitted' ? compile : compile + open)});
        await assert.rejects(f.run(), /Code actions menu must open before Compile BASIC/);
        assert.equal(f.events.includes('click:Compile BASIC'), false,
            'a closed menu must refuse before executing the real compiler');
    });
}

test('the production proof cannot silently select the browser interpreter instead of C99', async t => {
    const needle = "await profile.selectOption('bbc-c99');";
    assert.equal(method.split(needle).length, 2);
    const f = await fixture(t, {script: method.replace(needle, "await profile.selectOption('crispbasic');")});
    await assert.rejects(f.run(), /bbc-c99/);
});

for (const [name, options, diagnostic] of [
    ['missing compiler module', {missingModule: 'src/compiler/runtime.mjs'}, /load every compiler module/],
    ['missing compiler board data', {missingModule: 'src/compiler/sdk-boards.json'}, /load every compiler module/],
    ['changed emitted compiler bytes', {corruptModule: 'src/compiler/index.mjs'}, /src\/compiler\/index\.mjs/],
    ['replacement C source', {generatedOverride: 'int main(void) { return 0; }\n'}, /published C must compile/],
    ['lost authored BASIC', {retainedOverride: 'PRINT "replaced"\n'}, /replaced or regenerated the authored BASIC/]
]) {
    test(`the production compiler proof detects ${name}`, async t => {
        const f = await fixture(t, options);
        await assert.rejects(f.run(), diagnostic);
        assert.deepEqual(f.omittedModules, options.missingModule ? [options.missingModule] : []);
    });
}
