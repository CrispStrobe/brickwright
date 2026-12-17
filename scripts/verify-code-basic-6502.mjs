// SPDX-License-Identifier: BSD-3-Clause
// Run after building the GUI with its packaged CrispBASIC source modules.
// node scripts/verify-code-basic-6502.mjs [directory-containing-index.html]
// BW_ELECTRON_BROWSER=1 runs the mixed debugger and compiled transfer check.
// Build the GUI and run this script with the same loopback endpoint, e.g.
// BW_CRISPBASIC_WASM_ENDPOINT=http://127.0.0.1:18087/compile. Set WASI_SDK_PATH
// for the compiler started by the test. The source suite needs neither.
import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import {chromium} from 'playwright';
import starterLessons from '../overlay/scratch-gui/src/lib/code-example-electron.js';
import lessons, {electronLessons, w65c02Lessons, z80Lessons} from '../overlay/scratch-gui/src/lib/code-example-basic-6502.js';
import {shareOfBudget} from './lib/gate-budget.mjs';
import {p5BuildServer} from './lib/p5-build-server.mjs';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const root = path.resolve(import.meta.dirname, '..');
const build = path.resolve(process.argv[2] || path.join(root, 'packages/scratch-gui/build'));
const artifacts = process.env.BW_BASIC_6502_ARTIFACTS;
const supplier = async (name, cpu = 'nmos6502') => (await readFile(
    path.join(root, 'packages/crisp-basic/examples/assembler', cpu, name + '.bas'), 'utf8'
)).replace(/\r\n/g, '\n');
const [multiply, parameters, flag, z80Multiply, z80Table] = await Promise.all([
    supplier('multiply'), supplier('parameters'), supplier('flag', 'w65c02'),
    supplier('multiply', 'z80'), supplier('table', 'z80')
]);
const [pixels, keys] = await Promise.all([supplier('pixels', 'electron'), supplier('keys', 'electron')]);
const electronProject = {name: 'electron-pixels.sb3', id: 'electron6502',
    source: pixels.replace('#&FF', '#&AA'), result: ['Cursor', 5, 2, 'Byte', 170]};
const pianoLesson = starterLessons.find(row => row.id === 'starter-piano-en-expanded');
const introLesson = starterLessons.find(row => row.id === 'starter-intro-de-expanded');
const songProject = {name: 'starter-intro.sb3', id: 'electron6502', source: introLesson.source + '\n'};
const editedSongProject = {name: 'starter-piano-edited.sb3', id: 'electron6502', source: pianoLesson.source + '\n'};
const ordinary = 'PRINT "ordinary"\nEND\n';
const edited = multiply.replace('base%=7', 'base%=30');
const originalResult = [42, 70, 0, 54, 90, 0];
const editedResult = [180, 44, 0, 192, 64, 0];
const nmosProject = {name: 'multiply.sb3', id: 'bbc6502', source: edited, result: editedResult};
const cmosProject = {name: 'bit-flag.sb3', id: 'bbcw65c02', source: flag.replace('SMB3', 'RMB3'), result: [0, 0]};
const z80Project = {name: 'z80-multiply.sb3', id: 'bbcz80asm', source: z80Multiply.replace('n%=6', 'n%=9'), result: [63]};
const z80TableResult = [6, 12, 18, 24, 30, 36, 42, 48];
const serviceRequests = [], errors = [];
const server = p5BuildServer(() => build);
const disconnect = async page => {
    // Stop the origin as well as switching Chromium offline. Even a request
    // initiated inside a worker cannot succeed without the real app cache.
    const closed = new Promise(resolve => server.close(resolve));
    server.closeAllConnections();
    await closed;
    await page.context().setOffline(true);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
};
async function reloadOffline (page) {
    const offline = await page.reload();
    assert.ok(offline.ok() && offline.fromServiceWorker());
    // A new renderer may report navigator.onLine=true after a service worker
    // navigation. Prove that even an uncached request cannot reach the origin.
    assert.equal(server.listening, false);
    assert.equal(await page.evaluate(async () => {
        try {
            await fetch('/offline-probe-' + crypto.randomUUID(), {cache: 'no-store'});
            return true; // Even an HTTP 404 would mean a reachable server.
        } catch (error) { if (error.name !== 'TypeError') throw error; }
        return false;
    }), false, 'unexpected response from the stopped origin');
}

const browser = await chromium.launch({
    headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    args: ['--enable-unsafe-swiftshader', '--disable-dev-shm-usage']
});

const editor = page => page.getByTestId('bw-code-editor').locator('.cm-content');
const source = page => editor(page).evaluate(el => el.cmTile.root.view.state.doc.toString());
const profile = page => page.getByTestId('bw-basic-profile');
const output = page => page.getByTestId('bw-basic-output');
const button = (page, id) => page.getByTestId('bw-6502-' + id);
const codeTab = page => page.getByRole('tab', {name: /^(?:Code|Skripte)$/}).click();
const screenshot = (page, name) => artifacts && page.screenshot({path: path.join(artifacts, name + '.png')});
const run = page => page.getByTestId('bw-basic-run').click();
async function activeLine (page, text, reason, number) {
    await page.locator('[data-testid="bw-6502-status"][data-reason="' + reason + '"][data-line="' + number + '"]').waitFor();
    await page.locator('.cm-bw-highlighted-line').filter({hasText: text}).waitFor();
}
const execution = page => page.waitForEvent('worker', worker => worker.url().endsWith('/assembler/debug-worker.mjs'));
const moveCursor = (page, needle, offset = 0) => editor(page).evaluate((el, {needle, offset}) => {
    const view = el.cmTile.root.view;
    const index = view.state.doc.toString().indexOf(needle);
    if (index < 0) throw new Error('No such source token: ' + needle);
    view.focus();
    view.dispatch({selection: {anchor: index + offset}, scrollIntoView: true});
}, {needle, offset});

async function showCodeDebugger (page) {
    const pane = page.locator('[data-debugger-solo-pane]');
    if (!await pane.isVisible()) {
        await openCodeActions(page);
        await page.getByTestId('bw-open-circuit-debugger-menu').click();
    }
    await pane.locator('[data-bw-code-debugger-slot] [data-bw-code-debugger-host]').waitFor({state: 'attached'});
}

async function readyElectronScreen (page) {
    const screen = page.getByTestId('bw-screen-face-electron');
    await screen.getByTestId('bw-screen-face-canvas').waitFor();
    await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-screen-face-electron"] canvas');
        return canvas && (canvas.width !== 300 || canvas.height !== 150);
    });
    await screen.locator('[tabindex="0"]').focus();
}

async function select (page, id) {
    await profile(page).selectOption(id);
    await profile(page).locator('option[value="' + id + '"]:checked').waitFor({state: 'attached'});
    if (id === 'electron6502') await showCodeDebugger(page);
}

async function warmElectronController (page) {
    // Visit both lazily loaded panes while the service worker can cache them.
    await select(page, 'electron6502');
    await typeIntoEditor(page, pixels.replace('210 END', '210 INPUT A'));
    const [worker] = await Promise.all([execution(page), button(page, 'live').click()]);
    await readyElectronScreen(page);
    await showCodeDebugger(page);
    await Promise.all([worker.waitForEvent('close'), button(page, 'stop').click()]);
    await select(page, 'bbc6502');
}

async function assertNumbers (page, expected) {
    await output(page).filter({hasText: new RegExp('^\\s*' + expected.join('\\s+') + '\\s*$')}).waitFor();
    assert.deepEqual((await output(page).textContent()).trim().split(/\s+/).map(Number), expected);
}

async function enter (page, cacheShell = false, german = false) {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    const url = 'http://127.0.0.1:' + server.address().port + '/';
    page.setDefaultTimeout(shareOfBudget(1 / 6, 30_000));
    page.context().on('request', request => {
        if (request.method() === 'POST' || /^https?:/.test(request.url()) && !request.url().startsWith(url)) {
            serviceRequests.push(request.url());
        }
    });
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '1');
    });
    const response = await page.goto(german ? url + '?locale=de' : url);
    assert.ok(response.ok(), 'Build a GUI with the 6502 assembler assets first');
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    // Only a navigation controlled by the service worker warms the app shell.
    if (cacheShell) assert.ok((await page.reload()).fromServiceWorker());
    await codeTab(page);
    await selectCodeLanguage(page, '📺 BAS');
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    assert.equal(await profile(page).inputValue(), 'crispbasic');
    await typeIntoEditor(page, ordinary);
    await select(page, 'bbc6502');
    await button(page, 'step').waitFor();
    assert.equal(await source(page), multiply);
    await Promise.all([execution(page), run(page)]);
    await assertNumbers(page, originalResult);
    await page.waitForFunction(async () =>
        Boolean(await caches.match('/static/crispbasic/src/assembler/debug-worker.mjs')));
}

async function languageService (page) {
    await moveCursor(page, 'LDA #0', 3);
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Control+Space');
    await page.locator('.cm-completionLabel').filter({hasText: /^LDA$/}).click();
    assert.equal(await source(page), multiply);
    await page.keyboard.press('ControlOrMeta+z');
    assert.match(await source(page), /\nLD #0\n/);
    await page.keyboard.press('ControlOrMeta+Shift+z');
    await moveCursor(page, 'BEQ done', 6);
    await page.keyboard.press('F12');
    await page.waitForFunction(() => {
        const {state} = document.querySelector('[data-testid="bw-code-editor"] .cm-content').cmTile.root.view;
        return state.sliceDoc(state.selection.main.from, state.selection.main.to) === '.done';
    });
    assert.equal(await source(page), multiply);
    console.log('PASS CodeMirror opcode completion, undo, redo and label navigation');
}

async function gallery (page) {
    const expected = {
        multiply: originalResult, parameters: ['Sum:', 42, 42], patch: [7, 42], stack: [48],
        carry: [300], lookup: [0, 1, 4, 9, 16, 25], reverse: ['LOOP'], bits: [5],
        registers: [12, 34, 56], maximum: [195], pointer: [42], sequence: [0, 1, 1, 2, 3, 5, 8, 13, 21, 34],
        real: [10.5, 21, 42], mos: ['Hello', 'First', 'byte', 72, 'Mode', 7], line: ['Name?', 'Ada', 'Hello,', 'Ada', 'Length', 3]
    };
    assert.deepEqual(lessons.map(row => row.id).sort(), Object.keys(expected).sort());
    const picker = page.getByTestId('bw-code-examples-picker');
    const trigger = page.getByTestId('bw-code-examples-trigger');
    // Warm the lazy gallery itself before disconnecting the origin.
    await trigger.click();
    await picker.getByRole('button', {name: lessons[0].title.en, exact: true}).waitFor();
    await page.keyboard.press('Escape');
    await picker.waitFor({state: 'hidden'});
    await warmElectronController(page);
    await disconnect(page);
    await runGallery(page, 'bbc6502', lessons, expected);
    await select(page, 'bbcw65c02');
    await runGallery(page, 'bbcw65c02', w65c02Lessons, {
        ...expected, flag: [42, 42], dispatch: [10, 20, 30], masks: [63, 48], swap: [34, 12]
    });
    // A finished CPU still has a visible register snapshot. The new
    // profile must retire it before rendering a different register set.
    await select(page, 'bbcz80asm');
    await page.getByRole('region', {name: 'Z80 debugger', exact: true}).waitFor();
    await button(page, 'registers').waitFor({state: 'detached'});
    await runGallery(page, 'bbcz80asm', z80Lessons, {
        multiply: [42], table: z80TableResult, indexed: [34], stack: [52, 18], real: [10.5, 21],
        carry: [300], lookup: [25], 'copy-bytes': [7, 11, 13, 17], 'population-count': [5],
        maximum: [201], 'absolute-difference': [42], 'hex-digits': [10, 11]
    });
    await select(page, 'electron6502');
    await runGallery(page, 'electron6502', electronLessons, {
        pixels: ['Cursor', 5, 2, 'Byte', 255], colour: [], keys: ['BASIC', 0, 0, 'MOS', 0, 0],
        tone: ['Hz', '440.140845'], irq: ['IRQ', 1], strings: []
    });
    await runGallery(page, 'electron6502', starterLessons, Object.fromEntries(starterLessons.map(row => [row.id, []])));
    await playStarter(page);
    await pickLesson(page, pianoLesson.title.en);
    // PIANO packs C4, a rest and D4 into three score slots.
    const song = await saveSong(page, ['a', 'Space', 's'], [321, 320, 323], songProject);
    await select(page, 'bbc6502');
    await button(page, 'electron').waitFor({state: 'detached'});
    await button(page, 'step').waitFor();
    await button(page, 'registers').waitFor({state: 'detached'});
    return song;
}

async function pickLesson (page, title) {
    const picker = page.getByTestId('bw-code-examples-picker');
    await page.getByTestId('bw-code-examples-trigger').click();
    // Only the first batch is mounted on open. Playwright cannot scroll an
    // unmounted button into view, so use the same search field as learners.
    const choice = picker.getByRole('button', {name: title, exact: true});
    if (!await choice.count()) await picker.getByTestId('bw-catalog-search').fill(title);
    await choice.click();
    await picker.waitFor({state: 'hidden'});
    if (await profile(page).inputValue() === 'electron6502') await showCodeDebugger(page);
}

async function runGallery (page, cpu, rows, expected) {
    assert.deepEqual(rows.map(row => row.id).sort(), Object.keys(expected).sort());
    for (const lesson of rows) {
        await pickLesson(page, lesson.title.en);
        assert.equal(await profile(page).inputValue(), cpu);
        assert.equal(await source(page), lesson.source + '\n');
        if (lesson.id === 'line') assert.equal(await button(page, 'input').inputValue(), 'Ada\n');
        await Promise.all([execution(page), run(page)]);
        await page.locator('[data-testid="bw-6502-status"][data-reason="end"]').waitFor();
        if (lesson.id.startsWith('starter-')) {
            assert.equal(await button(page, 'input').inputValue(), lesson.assemblyInput);
            await button(page, 'electron-canvas').waitFor();
            assert.match(await button(page, 'status').textContent(), /[1-9]\d* instructions/);
        } else if (lesson.id === 'strings') {
            assert.equal(await output(page).count(), 0);
            assert.deepEqual(await samplePixels(page, 156, 131, 8), Array(8).fill(7));
            await screenshot(page, 'electron-strings');
        } else if (lesson.id === 'colour') {
            assert.equal(await output(page).count(), 0);
            assert.deepEqual(await samplePixels(page, 0, 0, 8, 32), [1, 3, 2, 6, 4, 5, 7, 0]);
            await screenshot(page, 'electron-colour');
        } else {
            assert.deepEqual((await output(page).textContent()).trim().split(/\s+/), expected[lesson.id].map(String), lesson.id);
        }
        if (lesson.id === 'tone') {
            assert.match(await button(page, 'preview').innerText(), /440\.14 Hz/);
            await button(page, 'preview').click();
        }
        if (lesson.id === 'mos') {
            assert.match(await button(page, 'screen').textContent(), /MODE 7.*40×25.*MOS calls 13/);
            assert.match(await output(page).textContent(), /^\n\n     Hello/);
        }
        console.log('PASS offline ' + cpu + ' · ' + lesson.title.en);
    }
}

async function playStarter (page) {
    const ready = () => readyElectronScreen(page);
    const stop = async reason => {
        await showCodeDebugger(page);
        await page.locator('[data-testid="bw-6502-status"][data-reason="' + reason + '"]').waitFor();
    };
    await pickLesson(page, 'Starter · INTRO · DE');
    await button(page, 'live').click();
    await ready();
    await page.keyboard.press('Space');
    await page.keyboard.press('3');
    await page.keyboard.press('Enter');
    await showCodeDebugger(page);
    const launch = button(page, 'next-workshop').filter({hasText: 'PIANO · DE'});
    let [worker] = await Promise.all([execution(page), launch.click()]);
    await ready();
    await showCodeDebugger(page);
    await button(page, 'pause').click();
    await stop('paused');
    await button(page, 'watches').fill('&72');
    await button(page, 'continue').click();
    await ready();
    await page.keyboard.press('a');
    await stop('write');
    assert.match(await button(page, 'variables').innerText(), /note% = 0/);
    await button(page, 'step').click();
    await stop('cpu');
    await button(page, 'back').click();
    await stop('back');
    await button(page, 'step').click();
    await stop('cpu');
    assert.match(await button(page, 'registers').innerText(), /CLC/);
    await button(page, 'byte').fill('48');
    await button(page, 'apply').click();
    await stop('patch');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"] .cm-content')
        .cmTile.root.view.state.doc.toString().includes('ADC #48'));
    await button(page, 'step').click();
    await stop('cpu');
    assert.match(await button(page, 'registers').innerText(), /ADC #&30/);
    await button(page, 'checkpoint').click();
    await button(page, 'saved').waitFor();
    await Promise.all([worker.waitForEvent('close'), button(page, 'stop').click()]);
    await button(page, 'watches').fill('');
    [worker] = await Promise.all([execution(page), button(page, 'restore').click()]);
    await stop('restored');
    assert.match(await button(page, 'registers').innerText(), /ADC #&30/);
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-6502-watches"]').value === '&0072');
    await button(page, 'history').locator('summary').click();
    await button(page, 'heat').locator('button').first().click();
    assert.equal(await button(page, 'ram').locator('input').inputValue(), '&3000');
    await button(page, 'watches').fill('');
    await button(page, 'continue').click();
    await ready();
    await screenshot(page, 'electron-piano-live');
    await Promise.all([worker.waitForEvent('close'), page.keyboard.press('q')]);
    await stop('end');
    await button(page, 'variables').filter({hasText: 'playPitch% = 148'}).waitFor();
    console.log('PASS INTRO opens PIANO in German, pause, watch, step back, edit, save, restore, resume and end');
}

async function saveSong (page, keys, notes, project) {
    const [worker] = await Promise.all([execution(page), button(page, 'live').click()]);
    await readyElectronScreen(page);
    for (const key of keys) await page.keyboard.press(key);
    await Promise.all([worker.waitForEvent('close'), page.keyboard.press('q')]);
    await showCodeDebugger(page);
    await page.locator('[data-testid="bw-6502-status"][data-reason="end"]').waitFor();
    await openProgress(page);
    await button(page, 'save-work').click();
    await page.waitForFunction(n => JSON.parse(localStorage.getItem('bw-code-autosave'))?.electronStarter
        ?.state.piano['pianoTotal%'] === n, notes.length);
    if (project === songProject) {
        // The collection belongs to the project even when its active listing changes.
        await pickLesson(page, introLesson.title.en);
        await button(page, 'load-work').waitFor({state: 'attached'});
        assert.equal(await source(page), project.source);
    }
    return saveProject(page, project, code => {
        assert.equal(code.electronCheckpoint, undefined);
        const song = code.electronStarter.state.piano;
        assert.equal(song['pianoTotal%'], notes.length);
        assert.deepEqual(song['pianoScore%'].slice(0, notes.length), notes);
    });
}

async function saveProject (page, project, check) {
    await page.getByText('File', {exact: true}).click();
    const [file] = await Promise.all([page.waitForEvent('download'),
        page.getByText('Save to your computer', {exact: true}).click()]);
    const bytes = await readFile(await file.path());
    const zip = await JSZip.loadAsync(bytes);
    assert.ok(zip.file('project.json'));
    const {state} = JSON.parse(await zip.file('brickwright/state.json').async('string'));
    assert.equal(state.code.lang, 'basic');
    assert.equal(state.code.code, project.source);
    assert.equal(state.code.generationOptions.basicProfile, project.id);
    if (check) check(state.code);
    if (artifacts) await file.saveAs(path.join(artifacts, project.name));
    return bytes;
}

async function openProject (page, buffer, project) {
    await page.getByText('File', {exact: true}).click();
    await page.getByText('Load from your computer', {exact: true}).click();
    await page.locator('body > input[type="file"][accept*=".sb3"]').setInputFiles({
        name: project.name, mimeType: 'application/x.scratch.sb3', buffer
    });
    await codeTab(page);
    await page.waitForFunction(({id, source}) => document.querySelector('[data-testid="bw-basic-profile"]')?.value === id &&
        document.querySelector('[data-testid="bw-code-editor"] .cm-content')?.cmTile?.root.view.state.doc.toString() === source, project);
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    if (project.id === 'electron6502') await showCodeDebugger(page);
}

async function restoreProject (page, buffer, project) {
    await openProject(page, buffer, project);
    await Promise.all([execution(page), run(page)]);
    if (project.id === 'electron6502') {
        await page.locator('[data-testid="bw-6502-status"][data-reason="end"]').waitFor();
        assert.deepEqual((await output(page).textContent()).trim().split(/\s+/), project.result.map(String));
        assert.deepEqual(await samplePixels(page, 0, 0, 8), [7, 0, 7, 0, 7, 0, 7, 0]);
    } else await assertNumbers(page, project.result);
}

async function trace (page) {
    await moveCursor(page, 'PRINT USR');
    await page.keyboard.press('F9');
    await page.locator('.cm-bw-breakpoint').waitFor();
    const [worker] = await Promise.all([execution(page), page.keyboard.press('F5')]);
    await activeLine(page, 'PRINT USR', 'breakpoint', 22);
    await page.keyboard.press('F9');
    await page.locator('.cm-bw-breakpoint').waitFor({state: 'detached'});
    await page.keyboard.press('F11');
    await activeLine(page, 'LDA #0', 'cpu', 8);
    await button(page, 'addresses').fill('&2007');
    await button(page, 'continue').click();
    await activeLine(page, 'ADC #n%', 'address', 13);
    await button(page, 'addresses').fill('');
    await button(page, 'watches').fill('&201F');
    await button(page, 'continue').click();
    await activeLine(page, 'STA code%+31', 'write', 17);
    assert.match(await button(page, 'registers').innerText(), /A 2A/);
    assert.equal(await button(page, 'ram').locator('.watched.written').innerText(), '2A');
    assert.match(await button(page, 'listing').locator('.entry.active').innerText(), /8D 1F 20/);
    assert.match(await button(page, 'variables').innerText(), /base% = 7/);
    assert.match(await button(page, 'status').innerText(), /\b63\b/);
    await page.mouse.move(4, 3);
    await screenshot(page, 'watchpoint');
    await button(page, 'watches').fill('');
    await button(page, 'basic').click();
    await activeLine(page, 'X%=10', 'basic', 23);
    await assertNumbers(page, [42]);
    await Promise.all([worker.waitForEvent('close'), button(page, 'continue').click()]);
    await assertNumbers(page, originalResult);
    console.log('PASS F9 breakpoint, F5, F11, write watch, return to BASIC and finish in one worker');
}

async function traceCMOS (page) {
    // Switch while paused. No pending stop, worker or source may leak.
    const [previous] = await Promise.all([execution(page), button(page, 'step').click()]);
    await activeLine(page, 'DIM code% 31', 'basic', 1);
    await button(page, 'watches').fill('&201F');
    await Promise.all([previous.waitForEvent('close'), select(page, 'bbcw65c02')]);
    assert.equal(await source(page), flag);
    assert.equal(await button(page, 'watches').inputValue(), '');
    await moveCursor(page, 'SMB3', 4);
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Control+Space');
    await page.locator('.cm-completionLabel').filter({hasText: /^SMB3$/}).click();
    assert.equal(await source(page), flag);

    await button(page, 'watches').fill('&203F');
    const [worker] = await Promise.all([execution(page), run(page)]);
    await activeLine(page, 'STA c%+63', 'write', 13);
    assert.match(await button(page, 'registers').innerText(), /A 2A/);
    assert.equal(await button(page, 'ram').locator('.watched.written').innerText(), '2A');
    assert.match(await button(page, 'listing').locator('.entry.active').innerText(), /8D 3F 20/);
    assert.match(await button(page, 'status').innerText(), /\b22\b/);
    await page.mouse.move(4, 3);
    await screenshot(page, 'w65c02-watchpoint');
    await button(page, 'watches').fill('');
    await button(page, 'basic').click();
    await activeLine(page, 'PRINT c%?63', 'basic', 18);
    await assertNumbers(page, [42]);
    await Promise.all([worker.waitForEvent('close'), button(page, 'continue').click()]);
    await assertNumbers(page, [42, 42]);

    await typeIntoEditor(page, cmosProject.source);
    await select(page, 'bbc6502');
    assert.equal(await source(page), nmosProject.source);
    await select(page, 'bbcw65c02');
    assert.equal(await source(page), cmosProject.source);
    await run(page);
    await assertNumbers(page, cmosProject.result);
    console.log('PASS CMOS completion, write at &203F, return, separate edited drafts and branch reversal');
}

async function traceZ80 (page) {
    // Switch from a paused, edited W65C02 program with a live watch.
    const [previous] = await Promise.all([execution(page), button(page, 'step').click()]);
    await activeLine(page, 'DIM c% 63', 'basic', 1);
    await button(page, 'watches').fill('&203F');
    await Promise.all([previous.waitForEvent('close'), select(page, 'bbcz80asm')]);
    await page.getByRole('region', {name: 'Z80 debugger', exact: true}).waitFor();
    assert.equal(await source(page), z80Multiply);
    assert.equal(await button(page, 'watches').inputValue(), '');
    await moveCursor(page, 'DJNZ again', 4);
    await page.keyboard.press('Backspace');
    await page.keyboard.press('Control+Space');
    await page.locator('.cm-completionLabel').filter({hasText: /^DJNZ$/}).click();
    assert.equal(await source(page), z80Multiply);

    // BASIC line number 120 occupies physical line 12. EXX is the first
    // instruction on physical line 9, followed by LD HL,0 and RET.
    await moveCursor(page, 'PRINT USR');
    await page.keyboard.press('F9');
    await page.locator('.cm-bw-breakpoint').waitFor();
    const [worker] = await Promise.all([execution(page), page.keyboard.press('F5')]);
    await activeLine(page, 'PRINT USR', 'breakpoint', 12);
    await page.keyboard.press('F9');
    await page.locator('.cm-bw-breakpoint').waitFor({state: 'detached'});
    await page.keyboard.press('F11');
    await activeLine(page, 'LD B,n%', 'cpu', 7);
    const registers = button(page, 'registers');
    assert.match(await registers.innerText(), /BC 0600/);
    assert.match(await registers.innerText(), /SP FFFC/);
    const ram = button(page, 'ram');
    await ram.getByRole('button', {name: 'Stack', exact: true}).click();
    assert.equal(await ram.locator('.pointer').innerText(), '00');
    assert.equal(await ram.locator('.pointer + span').innerText(), '03');
    await button(page, 'addresses').fill('&200B');
    await button(page, 'continue').click();
    await activeLine(page, 'EXX', 'address', 9);
    const exchange = await registers.innerText();
    assert.match(exchange, /&200B EXX/);
    assert.match(exchange, /HL 0000/);
    assert.match(exchange, /HL′ 002A/);
    assert.match(exchange, /DE′ 0007/);
    assert.match(await button(page, 'listing').locator('.entry.active').innerText(), /D9/);
    assert.match(await button(page, 'status').innerText(), /16 instructions.*170 T/);
    await page.mouse.move(4, 3);
    await screenshot(page, 'z80-exx');
    await button(page, 'addresses').fill('');
    await button(page, 'basic').click();
    await activeLine(page, 'END', 'basic', 13);
    assert.match(await registers.innerText(), /SP FFFE/);
    assert.match(await button(page, 'status').innerText(), /18 instructions.*190 T/);
    await assertNumbers(page, [42]);
    await Promise.all([worker.waitForEvent('close'), button(page, 'continue').click()]);

    await typeIntoEditor(page, z80Table);
    await button(page, 'watches').fill('&2023');
    const [tableWorker] = await Promise.all([execution(page), run(page)]);
    await activeLine(page, 'LD (HL),A', 'write', 9);
    assert.match(await registers.innerText(), /HL 2023/);
    assert.equal(await ram.locator('.watched.written').innerText(), '18');
    await button(page, 'watches').fill('');
    await Promise.all([tableWorker.waitForEvent('close'), button(page, 'continue').click()]);
    await assertNumbers(page, z80TableResult);
    assert.match(await button(page, 'status').innerText(), /36 instructions.*290 T/);

    await typeIntoEditor(page, z80Project.source);
    await select(page, 'bbcw65c02');
    assert.equal(await source(page), cmosProject.source);
    await select(page, 'bbcz80asm');
    assert.equal(await source(page), z80Project.source);
    await Promise.all([execution(page), run(page)]);
    await assertNumbers(page, z80Project.result);
    console.log('PASS Z80 completion, stack, EXX at 170 T, BASIC return, table write and separate edited drafts');
}

// Read the rendered canvas, independent of RAM and the worker's pixel buffer.
// A nonzero row stride samples one pixel from each horizontal colour band.
async function samplePixels (page, x, y, count, stride = 0) {
    return button(page, 'electron-canvas').evaluate((canvas, {x, y, count, stride}) => {
        const context = canvas.getContext('2d');
        return Array.from({length: count}, (_, i) => {
            const [r, g, b, a] = context.getImageData(x + (stride ? 0 : i), y + i * stride, 1, 1).data;
            return a === 255 ? (r + 2 * g + 4 * b) / 255 : -1;
        });
    }, {x, y, count, stride});
}

async function traceElectron (page) {
    await select(page, 'electron6502');
    await button(page, 'key-66').waitFor();
    assert.equal(await source(page), pixels);
    await button(page, 'watches').fill('&3000');
    await button(page, 'addresses').fill('&2009');
    const [worker] = await Promise.all([execution(page), run(page)]);
    await activeLine(page, 'LDA #&FF', 'address', 11);
    assert.deepEqual(await samplePixels(page, 0, 0, 8), Array(8).fill(0));
    await button(page, 'addresses').fill('');
    await button(page, 'step').click();
    await activeLine(page, 'STA &3000', 'write', 12);
    assert.match(await button(page, 'screen').innerText(), /Cursor \(5, 2\)/);
    assert.equal(await button(page, 'ram').locator('.watched.written').innerText(), 'FF');
    assert.deepEqual(await samplePixels(page, 0, 0, 9), [7, 7, 7, 7, 7, 7, 7, 7, 0]);
    assert.deepEqual(await samplePixels(page, 0, 1, 8), Array(8).fill(0));
    await button(page, 'electron-canvas').focus();
    await page.keyboard.press('ArrowDown');
    assert.match(await button(page, 'pixel').innerText(), /&3001 = 00/);
    await button(page, 'step').click();
    await activeLine(page, 'LDA #&81', 'cpu', 13);
    await button(page, 'step').click();
    await activeLine(page, 'STA &3001', 'cpu', 14);
    assert.deepEqual(await samplePixels(page, 0, 1, 8), [7, 0, 0, 0, 0, 0, 0, 7]);
    assert.match(await button(page, 'pixel').innerText(), /&3001 = 81/);
    await screenshot(page, 'electron-step');
    await Promise.all([worker.waitForEvent('close'), button(page, 'continue').click()]);

    await typeIntoEditor(page, keys);
    await button(page, 'watches').fill('&0070');
    await button(page, 'key-1').click();
    await button(page, 'key-66').click();
    await run(page);
    await activeLine(page, 'STX &70', 'write', 10);
    await button(page, 'key-66').click();
    await button(page, 'continue').click();
    await output(page).filter({hasText: /BASIC\s+-1\s+-1\s+MOS\s+255\s+0/}).waitFor();
    await button(page, 'release').click();
    await button(page, 'watches').fill('');

    await typeIntoEditor(page, electronProject.source);
    await run(page);
    await output(page).filter({hasText: /Byte 170/}).waitFor();
    assert.deepEqual(await samplePixels(page, 0, 0, 8), [7, 0, 7, 0, 7, 0, 7, 0]);
    console.log('PASS Electron display at STA, cursor, step, key change between scans and edited byte');
}

async function cancel (page) {
    const pause = async () => {
        const [worker] = await Promise.all([execution(page), button(page, 'step').click()]);
        await activeLine(page, 'DIM code% 31', 'basic', 1);
        return worker;
    };
    const stopped = await pause();
    await Promise.all([stopped.waitForEvent('close'), button(page, 'stop').click()]);
    await page.locator('.cm-bw-highlighted-line').waitFor({state: 'detached'});
    const switched = await pause();
    await Promise.all([switched.waitForEvent('close'), select(page, 'crispbasic')]);
    await button(page, 'step').waitFor({state: 'detached'});
    assert.equal(await source(page), ordinary);
    await select(page, 'bbc6502');
    assert.equal(await source(page), multiply);
    const modified = await pause();
    await Promise.all([modified.waitForEvent('close'), typeIntoEditor(page, 'DIM c% 7\n[OPT 2:STZ &20]')]);
    await run(page);
    await page.locator('.bw-code-problem').filter({hasText: /STZ/}).waitFor();
    await typeIntoEditor(page, parameters);
    await page.locator('.bw-code-problem').waitFor({state: 'detached'});
    await run(page);
    await output(page).filter({hasText: /^\s*Sum:\s+42\s+42\s*$/}).waitFor();
    console.log('PASS Stop, profile switch and edit terminate workers, unsupported opcode and CALL recovery');
}

const compiledURL = process.env.BW_CRISPBASIC_WASM_ENDPOINT || 'http://127.0.0.1:18087/compile';
const targets = ['wasm32-wasi', 'wasm32-brickwright'];
const mixedSource = `10 MODE 0
20 DIM extra% 15,score%(42)
30 P%=extra%
40 [OPT 2
50 CLC
60 ADC #48
70 STA &73
80 RTS
90 ]
100 score%(1)=53
110 A%=score%(1)
120 pitch%=USR(extra%) AND 255
130 score%(2)=pitch%
140 PRINT ;pitch%
150 END
`;
async function mixedTrace (page, target) {
    await button(page, 'backend').selectOption(target);
    await typeIntoEditor(page, mixedSource);
    await moveCursor(page, 'pitch%=USR');
    await page.keyboard.press('F9');
    await page.locator('.cm-bw-breakpoint').waitFor();
    await page.keyboard.press('F5');
    await activeLine(page, 'pitch%=USR', 'breakpoint', 12);
    assert.match(await button(page, 'variables').innerText(), /A% = 53/);
    assert.match(await button(page, 'variables').innerText(), /score%.*53/);
    const indices = page.getByLabel('score% · Indices');
    await indices.fill('43');
    const read = button(page, 'variables').getByRole('button', {name: 'Read'});
    assert.ok(await read.isDisabled());
    await indices.fill('1');
    await read.click();
    await button(page, 'array-cell').filter({hasText: 'score%(1) = 53'}).waitFor();
    // A real .sb3 can be opened locally without recompiling the listing.
    // This profile already holds the matching build for explicit restore.
    await button(page, 'checkpoint').click();
    await button(page, 'saved').waitFor();
    await button(page, 'stop').click();
    const project = {name: 'USR-' + target + '.sb3', id: 'electron6502', source: mixedSource};
    const bytes = await saveProject(page, project, code => {
        assert.equal(code.electronCheckpoint.backend, target);
        assert.deepEqual(code.electronCheckpoint.lines, [12]);
        assert.equal(JSON.parse(code.electronCheckpoint.history).rows.at(-1)[1], 'breakpoint');
    });
    const count = serviceRequests.length;
    await typeIntoEditor(page, ordinary);
    await openProject(page, bytes, project);
    await button(page, 'saved').waitFor();
    assert.equal(await button(page, 'backend').inputValue(), 'source');
    assert.ok(await button(page, 'restore').isDisabled());
    await button(page, 'backend').selectOption(target);
    assert.equal(serviceRequests.length, count);
    await button(page, 'restore').click();
    await activeLine(page, 'pitch%=USR', 'restored', 12);
    assert.equal(serviceRequests.length, count, 'reopened project should reuse the local build');
    assert.match(await button(page, 'variables').innerText(), /A% = 53/);
    await button(page, 'forget').click();
    await button(page, 'saved').waitFor({state: 'detached'});
    await moveCursor(page, 'pitch%=USR');
    await page.keyboard.press('F9');
    await page.locator('.cm-bw-breakpoint').waitFor({state: 'detached'});
    await page.keyboard.press('F11');
    await activeLine(page, 'CLC', 'cpu', 5);
    assert.match(await button(page, 'registers').innerText(), /A 35/);
    await button(page, 'watches').fill('&73');
    await button(page, 'continue').click();
    await activeLine(page, 'STA &73', 'write', 7);
    assert.equal(await button(page, 'ram').locator('.watched.written').innerText(), '65');
    assert.match(await button(page, 'registers').innerText(), /A 65/);
    await button(page, 'checkpoint').click();
    await button(page, 'saved').waitFor();
    await button(page, 'stop').click();
    await button(page, 'restore').click();
    await activeLine(page, 'STA &73', 'restored', 7);
    await button(page, 'ram').locator('input').fill('&0060');
    assert.equal(await button(page, 'ram').locator('.watched.written').innerText(), '65');
    await button(page, 'basic').click();
    await activeLine(page, 'score%(2)=pitch%', 'basic', 13);
    assert.match(await button(page, 'variables').innerText(), /pitch% = 101/);
    await editor(page).focus();
    await page.keyboard.press('F10');
    await activeLine(page, 'PRINT ;pitch%', 'basic', 14);
    assert.match(await button(page, 'variables').innerText(), /score%.*53.*101/);
    await screenshot(page, 'compiled-' + target);
    await button(page, 'watches').fill('');
    await button(page, 'continue').click();
    await assertNumbers(page, [101]);
    await button(page, 'forget').click();
    await button(page, 'saved').waitFor({state: 'detached'});
    console.log('PASS ' + target + ' · BASIC breakpoint, array, F11, watched store, checkpoint replay, F10 and USR result');
}

async function openProgress (page) {
    const details = button(page, 'progress');
    if (await details.getAttribute('open') === null) await details.locator('summary').click();
}
async function exportProgress (page) {
    const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'export-work').click()]);
    assert.equal(file.suggestedFilename(), 'Electron-Starter.json');
    return JSON.parse(await readFile(await file.path(), 'utf8'));
}

async function importProgress (page, record) {
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), button(page, 'import-work').click()]);
    await chooser.setFiles({name: 'progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(record))});
    assert.deepEqual(await exportProgress(page), record);
}

async function germanControls (page, record) {
    await enter(page, false, true);
    await select(page, 'electron6502');
    await pickLesson(page, starterLessons.find(row => row.id === 'starter-piano-de-expanded').title.de);
    await button(page, 'backend').selectOption('wasm32-brickwright');
    assert.equal(await button(page, 'basic').innerText(), 'Weiter bis BASIC');
    await openProgress(page);
    assert.equal(await button(page, 'import-work').innerText(), 'JSON importieren');
    await importProgress(page, record);
    assert.equal(await button(page, 'save-work').innerText(), 'Im Projekt sichern');
    await button(page, 'save-work').click();
    await button(page, 'load-work').waitFor();
    await button(page, 'reset-work').click();
    await button(page, 'save-work').waitFor({state: 'detached'});
    await button(page, 'load-work').click();
    assert.deepEqual(await exportProgress(page), record);
    await screenshot(page, 'compiled-de');
    await disconnect(page);
    console.log('PASS German Starter progress controls, JSON and project reload without compiling');
}

// Follow the same edit through the guest worker, the RAM view and the
// restored BASIC statement on each of the two compiled backends.
const experiments = [
    {name: 'flight', id: 'marslander', keys: 'FNQ', call: 'CALL flight%', result: 'IF labDiff%=0 THEN',
        step: 'STA &7A', instruction: 'ADC #12', replacement: '6', store: '.drift STX &74', watch: '&74',
        basic: 'labDown%', cpu: 'cpuDown%', expected: 1212, start: 1200, edited: 1206},
    {name: 'driver', id: 'dodgems', keys: 'CWQ', call: 'CALL driver%', result: 'IF driveDiff%=0 THEN',
        step: 'STA &7A', instruction: 'EOR #&00', replacement: '&02', store: '.drSave STA &74', watch: '&74',
        basic: 'driveCell%', cpu: 'cpuCell%', expected: 101, start: 82, edited: 63},
    {name: 'plot', id: 'biorhythms', keys: '\nFNQ', call: 'CALL wavePlot%', result: 'waveError%=ABS(waveBasic%-waveCpu%)',
        step: 'LDX &76', instruction: 'ADC #128', replacement: '136', store: 'STA &74', watch: '&74',
        basic: 'waveBasic%', cpu: 'waveCpu%', expected: 128, start: 0, edited: 136},
    {name: 'terrain', id: 'marslander', keys: 'FTAABQ', call: 'CALL terrain%', result: 'IF slopeDiff%=0 THEN',
        step: 'STA &8B', instruction: 'ADC #&00', replacement: '&08', store: 'STA &80', watch: '&80',
        basic: 'slopeVx%', cpu: 'chipVx%', expected: 544, start: 575, edited: 552}
];

async function traceExperiment (page, target, lang, trial) {
    const {id, call, result, step, instruction, replacement, store, watch, basic, cpu, expected, start, edited} = trial;
    const lesson = starterLessons.find(row => row.id === 'starter-' + id + '-' + lang + '-expanded');
    const line = text => {
        const number = lesson.source.split('\n').indexOf(text) + 1;
        assert.ok(number, text);
        return number;
    };
    const check = (text, reason) => activeLine(page, text, reason, line(text));
    const compare = async value => {
        const variables = (await button(page, 'variables').innerText()).split('\n');
        for (const [field, n] of [[basic, expected], [cpu, value]]) {
            assert.ok(variables.some(row => row.trim() === field + ' = ' + n), field + ' expected ' + n);
        }
    };
    await pickLesson(page, lesson.title.en);
    await button(page, 'backend').selectOption(target);
    await button(page, 'input').fill(trial.keys);
    await moveCursor(page, call);
    await page.keyboard.press('F9');
    await page.locator('.cm-bw-breakpoint').waitFor();
    await page.keyboard.press('F5');
    await check(call, 'breakpoint');
    await compare(start);
    await page.keyboard.press('F11');
    await check(step, 'cpu');
    await button(page, 'operand').selectOption(String(line(instruction)));
    await button(page, 'byte').fill(replacement);
    await button(page, 'apply').click();
    await check(step, 'patch');
    assert.equal((await source(page)).split('\n')[line(instruction) - 1], instruction.split('#')[0] + '#' + replacement);
    await button(page, 'checkpoint').click();
    await button(page, 'saved').filter({hasText: 'Build saved in this browser'}).waitFor();
    await button(page, 'stop').click();
    let project, bytes;
    if (trial.name === 'terrain') {
        project = {name: 'terrain-' + target + '.sb3', id: 'electron6502', source: await source(page)};
        bytes = await saveProject(page, project, code => {
            assert.equal(code.electronCheckpoint.backend, target);
            assert.equal(JSON.parse(code.electronCheckpoint.history).rows.at(-1)[1], 'patch');
            for (const key of ['bytes', 'compiler', 'local', 'sha256', 'binding']) {
                assert.ok(!Object.hasOwn(code.electronCheckpoint, key));
            }
        });
    }
    const count = serviceRequests.length;
    await page.context().setOffline(true);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    await button(page, 'restore').click();
    await check(step, 'restored');
    assert.ok((await button(page, 'registers').innerText()).includes(step));
    await button(page, 'watches').fill(watch);
    await button(page, 'continue').click();
    await check(store, 'write');
    assert.equal(await button(page, 'ram').locator('.watched.written').innerText(),
        (edited & 255).toString(16).toUpperCase().padStart(2, '0'));
    await screenshot(page, trial.name + '-store-' + target);
    await button(page, 'watches').fill('');
    await moveCursor(page, result);
    await page.keyboard.press('F9');
    await button(page, 'continue').click();
    await check(result, 'breakpoint');
    await compare(edited);
    assert.equal(serviceRequests.length, count, 'offline replay must not request a build');
    await page.context().setOffline(false);
    await screenshot(page, trial.name + '-end-' + target);
    for (const token of [call, result]) {
        await moveCursor(page, token);
        await page.keyboard.press('F9');
    }
    await page.locator('.cm-bw-breakpoint').waitFor({state: 'detached'});
    await button(page, 'stop').click();
    console.log('PASS ' + target + ' · ' + trial.name + ' · ' + lang + ' · ' + expected + ' vs ' + edited + ' after offline checkpoint replay');
    if (bytes) return {bytes, project, target, step, store, watch, edited, line};
    await button(page, 'forget').click();
    await button(page, 'saved').waitFor({state: 'detached'});
}

async function compiledCollection (page) {
    const starters = starterLessons.filter(row => row.id.endsWith('-en-expanded'));
    assert.equal(starters.length, 19);
    for (const [i, lesson] of starters.entries()) {
        const target = targets[i % 2];
        await pickLesson(page, lesson.title.en);
        await button(page, 'backend').selectOption(target);
        assert.equal(await button(page, 'input').inputValue(), lesson.assemblyInput);
        // Record a known short score for the cross-language continuation.
        if (lesson === pianoLesson) await button(page, 'input').fill('A SQ');
        await button(page, 'continue').click();
        const stop = page.locator('[data-testid="bw-6502-status"]:is([data-reason="paused"], [data-reason="end"])');
        await stop.waitFor();
        if (await stop.getAttribute('data-reason') === 'paused') {
            await button(page, 'live').click();
            await showCodeDebugger(page);
        }
        await page.locator('[data-testid="bw-6502-status"][data-reason="end"]').waitFor();
        assert.match(await button(page, 'status').innerText(), /[1-9]\d* instructions/);
        console.log('PASS ' + target + ' · ' + lesson.title.en);
    }
    await openProgress(page);
    const record = await exportProgress(page);
    assert.equal(record.visits, 131071);
    assert.deepEqual(record.state.piano['pianoScore%'].slice(0, 3), [321, 320, 323]);
    for (const starter of starters) {
        const name = starter.id.split('-')[1];
        if (name === 'intro') assert.equal(record.state.selection, 2);
        else assert.ok(record.state[name === 'clock' ? 'clockCs' : name] !== undefined, name);
    }
    await button(page, 'save-work').click();
    await button(page, 'load-work').waitFor();
    await pickLesson(page, introLesson.title.en);
    const bytes = await saveProject(page, songProject, code => assert.deepEqual(code.electronStarter, record));
    return {bytes, record};
}

async function offlineCollection (page, {bytes, record}) {
    await enter(page, true);
    const trigger = page.getByTestId('bw-code-examples-trigger');
    await trigger.click();
    const picker = page.getByTestId('bw-code-examples-picker');
    await picker.getByRole('button', {name: lessons[0].title.en, exact: true}).waitFor();
    await page.keyboard.press('Escape');
    await picker.waitFor({state: 'hidden'});
    await warmElectronController(page);
    await disconnect(page);
    await reloadOffline(page);
    await openProject(page, bytes, songProject);
    await openProgress(page);
    assert.equal(await button(page, 'save-work').count(), 0);
    await button(page, 'load-work').click();
    assert.deepEqual(await exportProgress(page), record);
    await button(page, 'reset-work').click();
    await button(page, 'save-work').waitFor({state: 'detached'});
    await importProgress(page, record);
    await pickLesson(page, starterLessons.find(row => row.id === 'starter-piano-de-expanded').title.en);
    await button(page, 'live').click();
    await readyElectronScreen(page);
    await page.keyboard.press('d');
    await page.keyboard.press('q');
    await showCodeDebugger(page);
    await page.locator('[data-testid="bw-6502-status"][data-reason="end"]').waitFor();
    await openProgress(page);
    const changed = await exportProgress(page);
    assert.deepEqual(changed.state.piano['pianoScore%'].slice(0, 4), [321, 320, 323, 325]);
    assert.deepEqual(changed.state.solver, record.state.solver);
    console.log('PASS independent offline .sb3, JSON export/reset/import and German PIANO extension with other records preserved');
}

// Compile only against the real loopback service. The separately warmed
// interpreter below must recover the saved work with both origins closed.
async function compiledBrowser () {
    const endpoint = new URL(compiledURL);
    assert.equal(endpoint.origin + '/compile', compiledURL);
    assert.equal(endpoint.hostname, '127.0.0.1');
    assert.equal(endpoint.protocol, 'http:');
    const isolated = (_, response) => {
        response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
        response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
    };
    server.prependListener('request', isolated);
    const {createCrispBasicWasmServer} = await import('../services/crispbasic-wasm/server.mjs');
    // Separate the debugger runs from the full workshop tour. Each has its
    // own browser context, so neither inherits the other's project or cache.
    const withCompiler = async (warm, run) => {
        page = await newPage();
        await enter(page, warm);
        assert.ok(await page.evaluate(() => crossOriginIsolated));
        const compiler = createCrispBasicWasmServer({origins: [new URL(page.url()).origin]});
        await new Promise((resolve, reject) => compiler.once('error', reject).listen(Number(endpoint.port), endpoint.hostname, resolve));
        let result;
        try {
            await select(page, 'electron6502');
            result = await run(page);
            assert.ok(serviceRequests.length > 0 && serviceRequests.every(url => url === compiledURL), serviceRequests);
            serviceRequests.length = 0;
        } finally {
            await new Promise(resolve => compiler.close(resolve));
        }
        assert.equal(compiler.listening, false);
        await disconnect(page);
        return result;
    };
    const projects = await withCompiler(true, async editorPage => {
        const savedProjects = [];
        for (const target of targets) await mixedTrace(editorPage, target);
        for (const [i, target] of targets.entries()) {
            for (const trial of experiments) {
                const saved = await traceExperiment(editorPage, target, i ? 'de' : 'en', trial);
                if (saved) savedProjects.push(saved);
            }
        }
        return savedProjects;
    });
    await reloadOffline(page);
    assert.ok(await page.evaluate(() => crossOriginIsolated && typeof SharedArrayBuffer === 'function'),
        'compiled restore needs an isolated document from the offline cache');
    assert.equal(projects.length, targets.length);
    for (const {project, bytes, target, step, store, watch, edited, line} of projects) {
        await openProject(page, bytes, project);
        await button(page, 'backend').selectOption(target);
        await button(page, 'restore').click();
        await activeLine(page, step, 'restored', line(step));
        await button(page, 'watches').fill(watch);
        await button(page, 'continue').click();
        await activeLine(page, store, 'write', line(store));
        assert.equal(await button(page, 'ram').locator('.watched.written').innerText(),
            (edited & 255).toString(16).toUpperCase().padStart(2, '0'));
        await button(page, 'stop').click();
        console.log('PASS ' + target + ' · edited terrain .sb3 after reload with both servers stopped');
    }
    assert.deepEqual(serviceRequests, []);
    await page.close();
    const collection = await withCompiler(false, compiledCollection);
    await page.close();
    page = await newPage('de-DE');
    await germanControls(page, collection.record);
    await page.close();
    server.removeListener('request', isolated);
    page = await newPage();
    await offlineCollection(page, collection);
    assert.deepEqual(serviceRequests, []);
    assert.deepEqual(errors, []);
}

const newPage = (locale = 'en-US') => browser.newPage({locale, viewport: {width: 1140, height: 1080}});
let page;
async function offlineBrowser () {
    page = await newPage();
    await enter(page);
    await languageService(page);
    await showCodeDebugger(page);
    await disconnect(page);
    await trace(page);
    await cancel(page);
    await typeIntoEditor(page, edited);
    await run(page);
    await assertNumbers(page, editedResult);
    const saved = await saveProject(page, nmosProject);
    await traceCMOS(page);
    const cmosSaved = await saveProject(page, cmosProject);
    await traceZ80(page);
    const z80Saved = await saveProject(page, z80Project);
    await traceElectron(page);
    const electronSaved = await saveProject(page, electronProject);
    console.log('PASS disconnected project download and archive inspection');
    await page.close();

    // A fresh storage context cannot inherit the edited worksheet via autosave.
    // Warm the unedited demo and gallery, disconnect, reload and reopen the archive.
    page = await newPage();
    await enter(page, true);
    const song = await gallery(page);
    await select(page, 'crispbasic');
    await reloadOffline(page);
    await restoreProject(page, saved, nmosProject);
    await screenshot(page, 'reopened');
    await restoreProject(page, cmosSaved, cmosProject);
    await screenshot(page, 'w65c02-reopened');
    await restoreProject(page, z80Saved, z80Project);
    assert.match(await button(page, 'registers').innerText(), /HL′ 003F/);
    await screenshot(page, 'z80-reopened');
    await restoreProject(page, electronSaved, electronProject);
    await screenshot(page, 'electron-reopened');
    await openProject(page, song, songProject);
    await openProgress(page);
    assert.equal(await button(page, 'save-work').count(), 0);
    await button(page, 'load-work').click();
    await button(page, 'save-work').waitFor();
    await pickLesson(page, pianoLesson.title.en);
    await button(page, 'load-work').waitFor({state: 'attached'});
    await saveSong(page, ['d'], [321, 320, 323, 325], editedSongProject);
    console.log('PASS offline Expanded PIANO .sb3 preserves two notes and a rest, then accepts a fourth entry');
    assert.deepEqual(serviceRequests, []);
    assert.deepEqual(errors, []);
    console.log('PASS ' + browser.version() + ' · offline .sb3 imports rerun NMOS (180 44 0 192 64 0), W65C02 (0 0), Z80 (63) and Electron (&AA)');
}

try {
    if (artifacts) await mkdir(artifacts, {recursive: true});
    if (process.env.BW_ELECTRON_BROWSER === '1') await compiledBrowser();
    else await offlineBrowser();
} catch (error) {
    if (page && !page.isClosed()) {
        try {
            await screenshot(page, 'failure');
            console.error({profile: await profile(page).evaluateAll(selects => selects[0]?.value),
                output: await output(page).allTextContents(), problems: await page.locator('.bw-code-problem').allTextContents(),
                editorError: await page.locator('[data-pseudocode-importer-load-error]').allTextContents(),
                errors, serviceRequests});
        } catch (captureError) {
            console.error('Could not inspect the failed page', captureError.message);
        }
    }
    throw error;
} finally {
    await browser.close();
    if (server.listening) server.close();
}
