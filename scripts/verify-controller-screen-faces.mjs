// SPDX-License-Identifier: BSD-3-Clause
// Browser check for the Controller screen faces: a C64 and a CPC 6128 run a
// BASIC program into their face and take typed keys; in-app CrispBASIC runs an
// interactive program (the owner's bugzap.bas) into the program screen face
// and reads keys from it. Frame times are measured with the face (frames via
// a channel) and with the pre-face Code-tab canvas (frames via React state).
// Then: CPCBasic draws into the CPC face; the Z80 bench's BBC BASIC (Acorn
// build over the MOS shim) draws MODE/GCOL/CIRCLE into the program screen face
// and reads GET from it (and runs bugzap.bas without "Sorry"); mirrored machine
// screens (the ZX Spectrum, PC and CP/M TMS9918 faces, fed by a synthetic frame
// source through window.bwMirrorMachineVideo) are laid out as faces with no
// Screen/Widgets takeover, take keys and go full screen on their own.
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
    const frameImage = canvas => canvas.evaluate(node => node.toDataURL());
    const nextPaint = () => page.evaluate(() => new Promise(resolve =>
        requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const waitForPicture = async (canvas, previous = null) => {
        const node = await canvas.elementHandle();
        try {
            await page.waitForFunction(({node, previous}) => {
                if (previous !== null) return node.toDataURL() !== previous;
                const pixels = node.getContext('2d').getImageData(0, 0, node.width, node.height).data;
                for (let i = 0; i < pixels.length; i += 4) {
                    if (pixels[i + 3] && (pixels[i] || pixels[i + 1] || pixels[i + 2])) return true;
                }
                return false;
            }, {node, previous}, {polling: 50});
        } finally {
            await node.dispose();
        }
    };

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
        await waitForPicture(screen);
        report[`${face} with face`] = await measure(page);
        await screen.click();
        // Break the endless loop with the face's machine key, then type at READY.
        for (const label of breakKeys) {
            await widget.getByRole('button', {name: label, exact: true}).click();
            await nextPaint();
        }
        await page.keyboard.type(typed, {delay: 80});
        const entered = await frameImage(screen);
        await page.keyboard.press('Enter');
        await waitForPicture(screen, entered);
        await widget.screenshot({path: `${shots}/${face}-face.png`});
        await page.screenshot({path: `${shots}/${face}-app.png`});
        if (expectText) console.log(`${face}: typed "${typed}" (expect ${expectText} on the screenshot)`);
        await stop.click();
        await widget.waitFor({state: 'hidden'});
        assert.equal(await widget.isVisible(), false, 'the face hides once its machine stops');

        // Before: the pre-face path (frames through the editor's React state).
        await page.evaluate(() => {
            window.__bwMount = window.bwMountScreenSession;
            delete window.bwMountScreenSession;
        });
        await run.click();
        const legacy = page.getByTestId('bw-cpcbasic-display');
        await legacy.waitFor();
        await waitForPicture(legacy);
        report[`${face} code-pane canvas (before)`] = await measure(page);
        await stop.click();
        await page.evaluate(() => { window.bwMountScreenSession = window.__bwMount; });
    };

    await machine('c64-basic', 'c64', '10 PRINT "HELLO FROM THE C64 ";\n20 GOTO 10', 'print 6*7', '42', ['RUN/STOP']);
    await machine('crispbasic-cpc', 'cpc', '10 MODE 1\n20 PRINT "HELLO FROM THE CPC ";\n30 GOTO 20', 'PRINT 6*7', '42', ['ESC', 'ESC']);

    // Compact CPC files: SAVE, NEW, LOAD, LIST through the Open CPC firmware's
    // file doorbell (&B580), kept in this browser's file store.
    {
        await device.selectOption('cpc6128');
        await profile.selectOption('compact-cpc');
        await typeIntoEditor(page, '10 PRINT "ROUND TRIP"');
        await run.click();
        const widget = dock.getByTestId('bw-screen-face-cpc');
        await widget.waitFor();
        const screen = widget.getByTestId('bw-screen-face-canvas');
        await waitForPicture(screen);
        await screen.click();
        await page.keyboard.type('SAVE "TRIP"', {delay: 80});
        await page.keyboard.press('Enter');
        const saved = await page.waitForFunction(() => {
            const names = Object.keys(JSON.parse(localStorage.getItem('bw-crispbasic-cpc-files-v1') || '{}'));
            return names.some(name => name.startsWith('TRIP')) ? names : false;
        });
        for (const line of ['NEW', 'LOAD "TRIP"', 'LIST', 'LOAD "NOPE"']) {
            await page.keyboard.type(line, {delay: 80});
            const entered = await frameImage(screen);
            await page.keyboard.press('Enter');
            await waitForPicture(screen, entered);
        }
        const stored = await saved.jsonValue();
        await saved.dispose();
        report['compact cpc files after SAVE'] = stored;
        assert.ok(stored.some(name => name.startsWith('TRIP')), `SAVE reached the browser's file store: ${stored}`);
        await widget.screenshot({path: `${shots}/compact-cpc-files.png`});
        if (await stop.isVisible()) await stop.click();
        await stop.waitFor({state: 'hidden'});
    }

    // C64 joystick and RESTORE: the loop paints the border with the port-2 bits, so
    // the stick shows on the frame; RUN/STOP+RESTORE then stops it through the NMI.
    {
        await device.selectOption('c64');
        await profile.selectOption('c64-basic');
        // Cycling the background gives the port 1 assertion a guest-side
        // progress witness while the border is expected to stay unchanged.
        await typeIntoEditor(page, '10 POKE 53280,PEEK(56320) AND 15\n' +
            '20 POKE 53281,(PEEK(53281)+1) AND 15:GOTO 10');
        await run.click();
        const widget = dock.getByTestId('bw-screen-face-c64');
        await widget.waitFor();
        const screen = widget.getByTestId('bw-screen-face-canvas');
        await waitForPicture(screen);
        const pixel = (x, y) => screen.evaluate((node, [px, py]) =>
            Array.from(node.getContext('2d').getImageData(px, py, 1, 1).data.slice(0, 3)), [x, y]);
        const pixelChange = async (x, y, previous) => {
            const node = await screen.elementHandle();
            try {
                const value = await page.waitForFunction(({node, x, y, previous}) => {
                    const rgba = node.getContext('2d').getImageData(x, y, 1, 1).data;
                    const rgb = Array.from(rgba.slice(0, 3));
                    return rgb.some((item, index) => item !== previous[index]) ? rgb : false;
                }, {node, x, y, previous});
                try { return await value.jsonValue(); } finally { await value.dispose(); }
            } finally { await node.dispose(); }
        };
        await pixelChange(160, 150, await pixel(160, 150));
        const idle = await pixel(4, 4);
        await widget.getByTestId('bw-joystick-toggle').click();
        await widget.getByTestId('bw-joystick-left').hover();
        await page.mouse.down();
        const left = await pixelChange(4, 4, idle);
        await page.mouse.up();
        const released = await pixelChange(4, 4, left);
        assert.deepEqual(released, idle, 'releasing the pad restores the idle port');
        await widget.getByTestId('bw-screen-face-screen').click();
        await page.keyboard.down('ArrowUp');
        const up = await pixelChange(4, 4, idle);
        await page.keyboard.up('ArrowUp');
        assert.deepEqual(await pixelChange(4, 4, up), idle, 'releasing the keyboard restores the idle port');
        await widget.screenshot({path: `${shots}/c64-joystick.png`});
        await widget.getByTestId('bw-joystick-port').click();
        await widget.getByTestId('bw-joystick-left').hover();
        await page.mouse.down();
        await pixelChange(160, 150, await pixel(160, 150));
        const port1 = await pixel(4, 4);
        await page.mouse.up();
        report['c64 joystick border (idle, port 2 left, port 2 up, port 1 left)'] = [idle, left, up, port1];
        assert.notDeepEqual(left, idle, 'the pad reaches port 2 (PEEK(56320))');
        assert.notDeepEqual(up, idle, 'the arrow keys reach port 2 while the joystick is on');
        assert.notDeepEqual(up, left);
        assert.deepEqual(port1, idle, 'port 1 does not change 56320');
        const beforeRestore = await frameImage(screen);
        await widget.getByRole('button', {name: 'RUN/STOP+RESTORE', exact: true}).click();
        await waitForPicture(screen, beforeRestore);
        const restored = await pixel(4, 4);
        report['c64 border after RUN/STOP+RESTORE'] = restored;
        await widget.screenshot({path: `${shots}/c64-restore.png`});
        await stop.click();
        await stop.waitFor({state: 'hidden'});
    }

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
        await run.click();
        const widget = dock.getByTestId('bw-screen-face-code-screen');
        await widget.waitFor();
        const screen = widget.getByTestId('bw-vdu-terminal').locator('canvas');
        await waitForPicture(screen);
        await widget.getByTestId('bw-screen-face-screen').click();
        for (const key of ['d', 'd', 'd', 'd', ' ', 'a', 'a', ' ']) {
            await page.keyboard.press(key === ' ' ? 'Space' : key);
            await nextPaint();
        }
        report['bugzap in-app (VDU face)'] = await measure(page);
        await widget.screenshot({path: `${shots}/bugzap-face.png`});
        await page.screenshot({path: `${shots}/bugzap-app.png`});
        assert.equal(await page.getByTestId('bw-basic-output').filter({hasText: 'BEACON'}).count(), 0,
            'the program screen is not duplicated below the editor');
        await page.keyboard.press('q');
        await stop.waitFor({state: 'hidden'});
        await widget.screenshot({path: `${shots}/bugzap-quit.png`});

        // Edit mode: the face is an ordinary widget (moves, resizes, removes).
        await dock.getByTestId('bw-ctl-mode-edit').click();
        await page.screenshot({path: `${shots}/edit-mode.png`});
        await dock.getByTestId('bw-ctl-mode-play').click();
    }
    // CPCBasic (vendored Locomotive BASIC in a worker): frames into the CPC face.
    await device.selectOption('cpc6128');
    await profile.selectOption('cpcbasic');
    await typeIntoEditor(page, '10 MODE 1\n20 PRINT "HELLO FROM CPCBASIC"\n30 FOR I=1 TO 2000:NEXT\n40 GOTO 20');
    await run.click();
    const cpcFace = dock.getByTestId('bw-screen-face-cpc');
    await cpcFace.waitFor();
    await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-screen-face-cpc"] canvas');
        return canvas && canvas.width > 100;
    });
    assert.equal(await page.getByTestId('bw-cpcbasic-display').count(), 0, 'CPCBasic has no second screen in the Code tab');
    await waitForPicture(cpcFace.getByTestId('bw-screen-face-canvas'));
    await cpcFace.screenshot({path: `${shots}/cpcbasic-face.png`});
    if (await stop.isVisible()) await stop.click();
    await stop.waitFor({state: 'hidden'});

    // Z80 bench BBC BASIC: graphics reach the program screen face, GET reads its keys.
    await device.selectOption('z80');
    await profile.selectOption('bbc');
    await typeIntoEditor(page, '10 MODE 1\n20 GCOL 0,2\n30 CIRCLE FILL 640,512,200\n40 PRINT "BBC Z80 - press a key"\n' +
        '50 K=GET\n60 PRINT "key ";K');
    await run.click();
    const bbcFace = dock.getByTestId('bw-screen-face-code-screen');
    await bbcFace.waitFor();
    const bbcScreen = bbcFace.getByTestId('bw-vdu-terminal').locator('canvas');
    await waitForPicture(bbcScreen);
    await bbcFace.getByTestId('bw-screen-face-screen').click();
    const beforeKey = await frameImage(bbcScreen);
    await page.keyboard.press('x');
    await waitForPicture(bbcScreen, beforeKey);
    await bbcFace.screenshot({path: `${shots}/bbc-z80-face.png`});
    assert.equal(await page.getByText(/Sorry/).count(), 0, 'no "Sorry" for MODE/GCOL/CIRCLE');
    if (bugzapPath) {
        await page.locator('.cm-content').first().click();
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.insertText(await readFile(bugzapPath, 'utf8'));
        const previous = await frameImage(bbcScreen);
        await run.click();
        await waitForPicture(bbcScreen, previous);
        await bbcFace.getByTestId('bw-screen-face-screen').click();
        for (const key of ['d', 'd', 'a']) {
            await page.keyboard.press(key);
            await nextPaint();
        }
        await bbcFace.screenshot({path: `${shots}/bugzap-bbc-z80-face.png`});
        assert.equal(await page.getByText(/Sorry at line/).count(), 0, 'bugzap runs past its MODE line on the Z80 bench');
        await page.keyboard.press('q');
    }
    if (await stop.isVisible()) await stop.click();
    await stop.waitFor({state: 'hidden'});

    // The global red Stop freezes the program's screen in its Controller widget.
    await typeIntoEditor(page, '10 MODE 1\n20 GCOL 0,2\n30 CIRCLE FILL 640,512,200\n40 INPUT "Name",N$');
    await run.click();
    const bbcInput = bbcFace.getByTestId('bw-screen-face-line');
    await bbcInput.waitFor();
    const canvas = bbcFace.getByTestId('bw-vdu-terminal').locator('canvas');
    const beforeStop = await canvas.evaluate(node => node.toDataURL());
    const editor = page.locator('.cm-editor').first();
    const editorHeight = (await editor.boundingBox()).height;
    await page.getByTitle('Stop', {exact: true}).click();
    await bbcInput.waitFor({state: 'hidden'});
    assert.equal(await canvas.evaluate(node => node.toDataURL()), beforeStop, 'Stop preserves the Controller frame');
    assert.equal(await page.getByTestId('bw-vdu-terminal').count(), 1, 'one display after Stop');
    assert.equal((await editor.boundingBox()).height, editorHeight, 'Stop preserves the editor height');
    await run.click();
    await bbcInput.waitFor();
    await page.getByTitle('Stop', {exact: true}).click();
    await bbcInput.waitFor({state: 'hidden'});
    await device.selectOption('c64');
    await bbcFace.waitFor({state: 'hidden'});
    assert.equal(await page.getByTestId('bw-vdu-terminal').count(), 0, 'machine switch clears the stopped screen');

    // Mirrored machine screens: the same window.bwMirrorMachineVideo path the
    // Spectrum, the PC benches and CP/M TMS9918 use, fed by a synthetic source.
    for (const [face, width, height, keyboardSet] of [['zx', 320, 240, 'spectrum'], ['pc', 640, 400, 'xt-set1'],
        ['tms9918', 256, 192, 'xt-set1']]) {
        await page.evaluate(({face, width, height, keyboardSet}) => {
            let frame = 0;
            window.__bwKeys = [];
            const rgba = new Uint8ClampedArray(width * height * 4);
            for (let i = 0; i < rgba.length; i += 4) {
                const x = (i / 4) % width;
                const y = Math.floor(i / 4 / width);
                rgba[i] = x * 255 / width; rgba[i + 1] = y * 255 / height; rgba[i + 2] = 140; rgba[i + 3] = 255;
            }
            window.bwMirrorMachineVideo({face, keyboardSet, transient: true,
                widget: {name: `${face} verify screen`, type: 'simplevga', source: 'video', config: {width, height}},
                videoFn: () => ({width, height, rgba, frame: ++frame, signal: true}),
                keyInFn: value => window.__bwKeys.push(value)});
        }, {face, width, height, keyboardSet});
        const widget = dock.getByTestId(`bw-screen-face-${face}`);
        await widget.waitFor();
        assert.equal(await dock.locator('select[aria-label="Controller surface"]').count(), 0, 'no Screen/Widgets takeover');
        await page.waitForFunction(face => {
            const canvas = document.querySelector(`[data-testid="bw-screen-face-${face}"] [data-testid="bw-machine-canvas"]`);
            return canvas && canvas.width > 100;
        }, face);
        await widget.getByTestId('bw-machine-canvas').click();
        await page.keyboard.press('a');
        assert.ok(await page.evaluate(() => window.__bwKeys.length > 0), `${face}: keys reach the machine`);
        await widget.screenshot({path: `${shots}/${face}-face.png`});
        await widget.getByTestId('bw-machine-fullscreen').click();
        await widget.getByTitle('Exit full screen', {exact: true}).waitFor();
        await page.screenshot({path: `${shots}/${face}-fullscreen.png`});
        await widget.getByTestId('bw-machine-fullscreen').click();
        await page.evaluate(() => window.bwStopMachineVideo());
        await widget.waitFor({state: 'detached'});
        assert.equal(await widget.count(), 0, `${face}: the transient screen goes with its machine`);
    }
    console.log(JSON.stringify(report, null, 2));
    if (errors.length) console.log('page errors:', errors);
} finally {
    await browser.close();
}
