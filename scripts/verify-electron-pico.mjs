// SPDX-License-Identifier: BSD-3-Clause
// Browser check of the real Code controls, interpreter, canvas and Web Audio.
// The surrounding editor shell supplies a local, digest-checked firmware image.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {chromium} from 'playwright';
import {createCrispBasicEditorHarness} from './lib/crispbasic-editor-harness.mjs';
import {monitorAudio} from '../packages/crisp-basic/tests/helpers/electron-starter-browser.mjs';

if (!process.env.PICOBB_UF2) throw new Error('Set PICOBB_UF2 to the pinned PicoBB console image.');
const {build} = createRequire(new URL('../packages/crisp-basic/package.json', import.meta.url))('esbuild');
const gui = new URL('../overlay/scratch-gui/src/', import.meta.url);
const starter = new URL('../packages/crisp-basic/examples/electron-starter/', import.meta.url);
const [editor, uf2, lock, manifest, german] = await Promise.all([
    readFile(new URL('components/tw-pseudocode/pseudocode-importer.jsx', gui), 'utf8'),
    readFile(process.env.PICOBB_UF2), readFile(new URL('picobb/picobb.lock.json', import.meta.url), 'utf8').then(JSON.parse),
    readFile(new URL('manifest.json', starter), 'utf8').then(JSON.parse),
    readFile(new URL('de/activities.json', starter), 'utf8').then(JSON.parse)
]);
assert.equal(createHash('sha256').update(uf2).digest('hex'), lock.firmware.flash.sha256);
const hints = Object.fromEntries(manifest.programs.flatMap(({id, controls}) =>
    [[id + '-en.bas', controls], [id + '-de.bas', german[id].controls]]));
const shell = createCrispBasicEditorHarness(editor)
    .replaceAll('/test-gui/', '../../')
    .replace("'../../components/tw-pseudocode/electron-files.js'", "'./electron-files.jsx'")
    .replace("import {createCrispBasicRunner} from '/adapter.js';", '')
    .replace("'/terminal.js'", "'./vdu-terminal.jsx'")
    .replace("'/test/toolbar/sim-lab-toolbar.js'", "'./sim-lab-toolbar.jsx'");
const {outputFiles} = await build({
    stdin: {loader: 'jsx', resolveDir: fileURLToPath(new URL('components/tw-pseudocode/', gui)), contents: `
import {picoEdition, picoListing} from '../../lib/bw-basic/electron-pico.js';
import {loadElectronSource} from '../../lib/bw-basic/electron-wasm.js';
import electronCatalogue from '../../lib/bw-basic/electron-wasm.json';
import {remoteMachineImagesAllowed} from '../../lib/distribution-policy.js';
const loadPicoBasicFirmware = async (profile, {signal}) => new Uint8Array(await (await fetch('/flash', {signal})).arrayBuffer());
${shell}
mountCrispBasicEditor(document.getElementById('editor'), {vm: {runtime: {}}, onReady: instance =>
    instance.setState({libraryTarget: 'pico', basicProfile: 'pico-bbcbasic'})});
`},
    plugins: [{name: 'defer-other-machines', setup (build) {
        build.onResolve({filter: /.*/}, ({kind, path}) => {
            if (kind === 'dynamic-import' && !path.endsWith('/live-pico.js')) return {path, external: true};
        });
    }}],
    minify: true, bundle: true, external: ['node:*', '@xterm/xterm'], format: 'esm', write: false,
    platform: 'browser', define: {'process.env': '{}'}, logLevel: 'error'
});

const base = 'http://localhost/';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(base).origin) return route.abort();
        if (url.pathname === '/') return route.fulfill({contentType: 'text/html',
            body: '<meta charset="utf-8"><main id="editor"></main><script type="module" src="shell.js"></script>'});
        if (url.pathname === '/shell.js') return route.fulfill({contentType: 'text/javascript', body: outputFiles[0].text});
        if (url.pathname === '/flash') return route.fulfill({body: uf2});
        if (url.pathname === '/static/crispbasic/electron/controls.json') return route.fulfill({json: hints});
        if (/^\/static\/electron-wasm\/[a-z]+-(en|de)\.bas$/.test(url.pathname)) {
            return route.fulfill({body: await readFile(new URL('..' + url.pathname, gui))});
        }
        errors.push(url.href);
        await route.abort();
    });
    await page.addInitScript(monitorAudio);
    await page.addInitScript(() => {
        const canvas = CanvasRenderingContext2D.prototype;
        const draw = canvas.fillText;
        window.painted = '';
        canvas.fillText = function (text, ...args) {
            window.painted += text;
            return draw.call(this, text, ...args);
        };
    });
    await page.goto(base);
    const picker = page.getByTestId('bw-crispbasic-electron');
    const keys = page.getByTestId('bw-crispbasic-direct-keys');
    const canvas = page.getByTestId('bw-vdu-terminal').locator('canvas');
    const see = async label => {
        await page.waitForFunction(text => window.painted.includes(text), label);
        console.log(label);
    };
    const press = async (...names) => {
        await page.evaluate(() => { window.painted = ''; });
        for (const key of names) await page.keyboard.press(key);
    };
    await picker.waitFor();
    assert.equal(await picker.locator('optgroup option').count(), 38);
    await picker.selectOption('en-intro');
    await page.getByTestId('bw-electron-pico').waitFor();
    await page.getByTestId('bw-basic-run').click();
    await see('WELCOME TO ELECTRON STARTER');
    await keys.click();
    await press('Space');
    await see('CHOOSE AN ACTIVITY');
    await press('3', 'Enter');
    await see('P I A N O');
    await press('a');
    await see('Note C4   Pitch 53');
    await page.waitForFunction(() => window.peak() > 0.005);
    await press('s');
    await see('Pitch 61');
    assert.deepEqual(await canvas.evaluate(el => [el.width, el.height]), [640, 512]);
    assert.equal(await page.getByTestId('bw-vdu-unsupported').count(), 0);
    await page.waitForFunction(() => {
        const ctx = document.querySelector('canvas').getContext('2d');
        const pixel = (x, y) => Array.from(ctx.getImageData(x, y, 1, 1).data).slice(0, 3).join(',');
        return pixel(100, 200) === '245,240,222' && pixel(125, 370) === '26,32,45' &&
            pixel(160, 422) === '215,95,40';
    });
    if (process.env.BW_PICOBB_SCREENSHOT) await canvas.screenshot({path: process.env.BW_PICOBB_SCREENSHOT});
    await press('ArrowUp');
    await see('C5  150 BPM');
    await press('ArrowDown');
    await see('C4  150 BPM');
    await press('p');
    await see('Playing 2/2');
    await press('3');
    await see('PLAY BY EAR');
    await press('a', 's');
    await see('Phrase complete!');
    await press('q');
    await see('PIANOSide Avisited');
    await press('l', 'Enter');
    await see('PIANOSeite Abesucht');
    await press('q', 'Enter');
    await picker.waitFor();
    await page.waitForFunction(() => !window.crispBasicEditor.state.running);
    await page.reload();
    await picker.waitFor();
    await page.evaluate(() => new Promise(resolve => window.crispBasicEditor.setState({
        basicProfile: 'pico-crispbasic', libraryTarget: 'pico'
    }, resolve)));
    await picker.selectOption('de-piano');
    await page.waitForFunction(() => window.crispBasicEditor.activeCode().includes('REM BW-PICOBB de piano'));
    await page.getByTestId('bw-basic-run').click();
    await see('P I A N O');
    await keys.click();
    await press('a');
    await see('Ton C4   Tonhoehe 53');
    await page.evaluate(() => window.crispBasicEditor.disposeCodeRun());
    await page.waitForFunction(() => !window.crispBasicEditor.state.running && window.peak() === 0);
    assert.equal(await keys.count(), 0);
    assert.deepEqual(errors, []);
    console.log('PicoBB INTRO / PIANO: browser keyboard, canvas, audio and language switch passed');
} finally {
    await browser.close();
}
