// SPDX-License-Identifier: BSD-3-Clause
// Browser check for the Controller screen faces: a C64 and a CPC 6128 run a
// BASIC program into their face and take typed keys; in-app CrispBASIC runs an
// interactive program (the owner's bugzap.bas) into the program screen face
// and reads keys from it. Frame times are measured with the face (frames via
// a channel) and with the pre-face Code-tab canvas (frames via React state).
//
//   node scripts/verify-controller-screen-faces.mjs <build URL> <screenshot dir> [bugzap.bas]
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, shots, bugzapPath] = process.argv.slice(2);
assert.ok(url && shots, 'Pass the build URL and a screenshot directory');

// Main-thread time per second (CDP TaskDuration) plus rAF frame intervals,
// under 4x CPU throttling so a slower laptop's headroom shows.
let cdp = null;
const metric = async name => (await cdp.send('Performance.getMetrics')).metrics.find(m => m.name === name).value;
const measure = async page => {
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: 4});
    const [task0, script0, layout0] = [await metric('TaskDuration'), await metric('ScriptDuration'), await metric('LayoutDuration')];
    const frames = await measureFrames(page);
    const [task1, script1, layout1] = [await metric('TaskDuration'), await metric('ScriptDuration'), await metric('LayoutDuration')];
    await cdp.send('Emulation.setCPUThrottlingRate', {rate: 1});
    return {...frames, mainThreadBusyPct: Math.round((task1 - task0) / 4 * 100),
        scriptMsPerSec: Math.round((script1 - script0) / 4 * 1000), layoutMsPerSec: Math.round((layout1 - layout0) / 4 * 1000)};
};
const measureFrames = page => page.evaluate(() => new Promise(resolve => {
    const deltas = [];
    let long = 0;
    let longMs = 0;
    const observer = new PerformanceObserver(list => {
        for (const entry of list.getEntries()) { long++; longMs += entry.duration; }
    });
    try { observer.observe({type: 'longtask', buffered: false}); } catch { /* not supported */ }
    let last = performance.now();
    const started = last;
    const tick = now => {
        deltas.push(now - last);
        last = now;
        if (now - started < 4000) requestAnimationFrame(tick);
        else {
            observer.disconnect();
            deltas.sort((a, b) => a - b);
            const at = q => deltas[Math.min(deltas.length - 1, Math.floor(q * deltas.length))];
            resolve({frames: deltas.length, p50: +at(0.5).toFixed(1), p95: +at(0.95).toFixed(1),
                max: +deltas.at(-1).toFixed(1), longTasks: long, longTaskMs: Math.round(longMs)});
        }
    };
    requestAnimationFrame(tick);
}));

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const report = {};
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(60000);
    cdp = await page.context().newCDPSession(page);
    await cdp.send('Performance.enable');
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === new URL(url).origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const row = page.getByTestId('bw-lang-row');
    const basic = row.locator('[data-code-language-tab="basic"]');
    if (await basic.isVisible()) await basic.click();
    else {
        await row.getByTestId('bw-lang-more').click();
        await page.getByTestId('bw-lang-more-menu').getByRole('menuitem', {name: '📺 BAS', exact: true}).click();
    }
    const profile = page.getByTestId('bw-basic-profile');
    const run = page.getByTestId('bw-basic-run');
    const stop = page.getByTestId('bw-code-stop');
    const dock = page.locator('[data-bw-stage-dock=controller]');

    const device = page.getByTestId('bw-device-select');
    const machine = async (id, face, program, typed, expectText, breakKeys) => {
        // Since #2638 the CPC and C64 profiles belong to their own devices.
        await device.selectOption(face === 'c64' ? 'c64' : 'cpc6128');
        await profile.selectOption(id);
        await typeIntoEditor(page, program);
        await run.click();
        const widget = dock.getByTestId(`bw-screen-face-${face}`);
        await widget.waitFor();
        const screen = widget.getByTestId('bw-screen-face-canvas');
        await page.waitForFunction(face => {
            const canvas = document.querySelector(`[data-testid="bw-screen-face-${face}"] canvas`);
            return canvas && canvas.width > 100;
        }, face);
        assert.equal(await page.getByTestId('bw-cpcbasic-display').count(), 0, 'no second screen in the Code tab');
        await page.waitForTimeout(1500);
        report[`${face} with face`] = await measure(page);
        await screen.click();
        // Break the endless loop with the face's machine key, then type at READY.
        for (const label of breakKeys) {
            await widget.getByRole('button', {name: label, exact: true}).click();
            await page.waitForTimeout(300);
        }
        await page.waitForTimeout(800);
        await page.keyboard.type(typed, {delay: 80});
        await page.keyboard.press('Enter');
        await page.waitForTimeout(1500);
        await widget.screenshot({path: `${shots}/${face}-face.png`});
        await page.screenshot({path: `${shots}/${face}-app.png`});
        if (expectText) console.log(`${face}: typed "${typed}" (expect ${expectText} on the screenshot)`);
        await stop.click();
        await page.waitForTimeout(500);
        assert.equal(await widget.isVisible(), false, 'the face hides once its machine stops');

        // Before: the pre-face path (frames through the editor's React state).
        await page.evaluate(() => {
            window.__bwMount = window.bwMountScreenSession;
            delete window.bwMountScreenSession;
        });
        await run.click();
        const legacy = page.getByTestId('bw-cpcbasic-display');
        await legacy.waitFor();
        await page.waitForTimeout(1500);
        report[`${face} code-pane canvas (before)`] = await measure(page);
        await stop.click();
        await page.evaluate(() => { window.bwMountScreenSession = window.__bwMount; });
    };

    await machine('c64-basic', 'c64', '10 PRINT "HELLO FROM THE C64 ";\n20 GOTO 10', 'print 6*7', '42', ['RUN/STOP']);
    await machine('crispbasic-cpc', 'cpc', '10 MODE 1\n20 PRINT "HELLO FROM THE CPC ";\n30 GOTO 20', 'print 6*7', '42', ['ESC', 'ESC']);

    // In-app CrispBASIC: the owner's interactive bugzap.bas into the program screen.
    if (bugzapPath) {
        await device.selectOption('');
        await profile.selectOption('crispbasic');
        await typeIntoEditor(page, '10 REM');
        const listing = await readFile(bugzapPath, 'utf8');
        // 167 lines are too slow to type; insert them through CodeMirror.
        await page.locator('.cm-content').first().click();
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.insertText(listing);
        await page.waitForTimeout(1000);
        await run.click();
        const widget = dock.getByTestId('bw-screen-face-code-screen');
        await widget.waitFor();
        await widget.getByTestId('bw-vdu-terminal').waitFor();
        await page.waitForTimeout(2500);
        await widget.getByTestId('bw-screen-face-screen').click();
        for (const key of ['d', 'd', 'd', 'd', ' ', 'a', 'a', ' ']) {
            await page.keyboard.press(key === ' ' ? 'Space' : key);
            await page.waitForTimeout(250);
        }
        report['bugzap in-app (VDU face)'] = await measure(page);
        await widget.screenshot({path: `${shots}/bugzap-face.png`});
        await page.screenshot({path: `${shots}/bugzap-app.png`});
        assert.equal(await page.getByTestId('bw-basic-output').filter({hasText: 'BEACON'}).count(), 0,
            'the program screen is not duplicated below the editor');
        await page.keyboard.press('q');
        await page.waitForTimeout(1500);
        await widget.screenshot({path: `${shots}/bugzap-quit.png`});

        // Edit mode: the face is an ordinary widget (moves, resizes, removes).
        await dock.getByTestId('bw-ctl-mode-edit').click();
        await page.screenshot({path: `${shots}/edit-mode.png`});
        await dock.getByTestId('bw-ctl-mode-play').click();
    }
    console.log(JSON.stringify(report, null, 2));
    if (errors.length) console.log('page errors:', errors);
} finally {
    await browser.close();
}
