// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createReadStream} from 'node:fs';
import {readFile, stat} from 'node:fs/promises';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {extname, resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {openRobotLabTab, tool} from './lib/sim-lab-toolbar-gate.mjs';
import {openSimLabExamples} from './lib/sim-lab-open-examples.mjs';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';

const root = resolve(process.env.BW_ACCEPTANCE_BUILD || 'packages/scratch-gui/build');
const types = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html',
    '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp'};
const server = createServer(async (req, res) => {
    try {
        const path = resolve(root, '.' + decodeURIComponent(new URL(req.url, 'http://localhost').pathname));
        if (path !== root && !path.startsWith(root + sep)) throw new Error('Invalid path');
        const file = (await stat(path)).isDirectory() ? resolve(path, 'index.html') : path;
        const {size} = await stat(file);
        res.writeHead(200, {
            'Content-Type': types[extname(file)] || 'application/octet-stream',
            'Content-Length': size,
            'Cross-Origin-Opener-Policy': 'same-origin',
            'Cross-Origin-Embedder-Policy': 'require-corp'
        });
        createReadStream(file).pipe(res);
    } catch {
        res.writeHead(404).end();
    }
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const url = `http://127.0.0.1:${server.address().port}/`;
let browser;
const frames = page => page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
const changed = (a, b) => a.some((value, i) => Math.abs(value - b[i]) > 1e-6);
const cameraOf = (page, build) => page.evaluate(isBuild =>
    (isBuild ? window.__bwSimLab.editView : window.__bwSimLab._pane.view).camera, build);
const offset = camera => camera.position.map((value, i) => value - camera.target[i]);

async function robotReady (page, file) {
    await page.waitForFunction(name => {
        const lab = window.__bwSimLab?._pane;
        return lab?.state.status === 'ready' && !lab.state.programLoading && (!name || lab.state.modelFile === name);
    }, file || null);
}

async function gesture (page, label, value) {
    await page.getByTestId('bw-settings-menu-trigger').click();
    const setting = page.getByLabel(label, {exact: true});
    if (!await setting.isVisible()) await page.getByLabel('3D navigation', {exact: true}).getByText('3D navigation', {exact: true}).click();
    await setting.selectOption(value);
}

async function secondaryDrag (page, canvas) {
    const box = await canvas.boundingBox();
    const x = box.x + box.width * 0.35;
    const y = box.y + box.height * 0.35;
    await page.mouse.move(x, y);
    await page.mouse.down({button: 'right'});
    await page.mouse.move(x + 24, y + 15, {steps: 3});
    await page.mouse.up({button: 'right'});
    await frames(page);
}

async function camera (page) {
    await openRobotLabTab(page);
    await robotReady(page);
    for (const build of [false, true]) {
        if (build) await tool(page, 'mode-build');
        const canvas = page.getByTestId(build ? 'bw-sim-lab-editor-canvas' : 'bw-sim-lab-3d-canvas');
        await canvas.waitFor();
        const before = await cameraOf(page, build);
        await canvas.dispatchEvent('wheel', {deltaX: 16, deltaY: 9, cancelable: true});
        await frames(page);
        const panned = await cameraOf(page, build);
        assert.ok(changed(before.target, panned.target));
        assert.ok(!changed(offset(before), offset(panned)));
        const box = await canvas.boundingBox();
        await canvas.dispatchEvent('wheel', {deltaY: -10, ctrlKey: true,
            clientX: box.x + box.width / 2, clientY: box.y + box.height / 2, cancelable: true});
        await frames(page);
        assert.ok((await cameraOf(page, build)).distance < panned.distance);
        await gesture(page, 'Secondary-button drag', 'pan');
        const beforeDrag = await cameraOf(page, build);
        await secondaryDrag(page, canvas);
        const afterDrag = await cameraOf(page, build);
        assert.ok(changed(beforeDrag.target, afterDrag.target));
        assert.ok(!changed(offset(beforeDrag), offset(afterDrag)));
        await gesture(page, 'Secondary-button drag', 'orbit');
        await secondaryDrag(page, canvas);
        assert.ok(changed(offset(afterDrag), offset(await cameraOf(page, build))));
    }
    await page.getByRole('tab', {name: 'CAD', exact: true}).click();
    await page.waitForFunction(() => window.__bwCad?.editor);
    const canvas = page.getByTestId('cad-canvas');
    await canvas.waitFor();
    await frames(page);
    const before = await canvas.screenshot();
    await canvas.dispatchEvent('wheel', {deltaX: 32, deltaY: 15, cancelable: true});
    await frames(page);
    assert.ok(!before.equals(await canvas.screenshot()), 'a two-finger slide moves the CAD viewport');
    await gesture(page, 'Secondary-button drag', 'pan');
    const beforeDrag = await canvas.screenshot();
    await secondaryDrag(page, canvas);
    assert.ok(!beforeDrag.equals(await canvas.screenshot()), 'secondary drag pans CAD after changing the setting');
}

async function servo (page) {
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const trigger = page.getByTestId('bw-code-examples-trigger');
    page.on('dialog', dialog => dialog.accept());
    for (const [board, kind, pin] of [['arduino-nano', 'arduino_nano', 'd9'], ['pico', 'pi_pico', 'gp16']]) {
        await trigger.click();
        await page.getByTestId('bw-catalog-search').fill('rc servo');
        const card = page.locator('[data-group-id="crisplib-servo"]');
        await card.getByTestId('bw-catalog-item').click();
        await card.getByTestId('bw-catalog-variant-machine').selectOption(board);
        await card.getByTestId('bw-catalog-variant').filter({hasText: 'Pseudocode'}).click();
        await page.waitForFunction(({board, kind, pin}) => {
            const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
            const data = runtime?.circuitModel?.toJSON();
            const code = document.querySelector('.cm-content')?.innerText || '';
            return window.__bwExampleBench?.device === board &&
                code.toLowerCase().includes(`pin servo = ${pin}`) &&
                data?.parts.some(part => part.id === 'MCU' && part.kind === kind) &&
                data?.wires.some(wire => (wire.from.part || wire.from) === 'MCU' && wire.fromTerminal?.toLowerCase() === pin &&
                    (wire.to.part || wire.to) === 'SERVO_servo' && wire.toTerminal === 'signal');
        }, {board, kind, pin});
    }
}

async function electron (page) {
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-catalog-search').fill('intro Acorn Electron');
    const card = page.locator('[data-group-id="electron-intro"]');
    await card.getByTestId('bw-catalog-item').click();
    page.on('dialog', dialog => dialog.accept());
    await card.locator('[data-variant-id="electron-intro-basic-ii-standalone-en"]').click();
    await page.locator('[data-bw-stage-dock="controller"]').waitFor();
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'basic-ii');

}

async function electronLive (page) {
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-basic-profile').selectOption('electron6502');
    const editor = page.locator('.cm-content');
    await editor.click();
    await page.keyboard.press('ControlOrMeta+a');
    const pixels = await readFile(new URL('../packages/crisp-basic/examples/assembler/electron/pixels.bas', import.meta.url), 'utf8');
    await page.keyboard.insertText(pixels.replace('210 END', '210 INPUT A'));
    await openCodeActions(page);
    await page.getByTestId('bw-open-circuit-debugger-menu').click();
    const debuggerPane = page.locator('[data-debugger-solo-pane]');
    await debuggerPane.getByTestId('bw-code-outline-toggle').click();
    await debuggerPane.getByTestId('bw-code-outline').waitFor();
    assert.equal(await page.locator('.cm-editor').getByTestId('bw-code-language-tools').count(), 0);
    await debuggerPane.getByTestId('bw-6502-live').click();
    const screen = page.getByTestId('bw-screen-face-electron').getByTestId('bw-screen-face-canvas');
    await screen.waitFor();
    await screen.evaluate(canvas => new Promise((resolve, reject) => {
        let frames = 0;
        const paint = () => {
            const {data} = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
            if (data.some((value, i) => value > 0 && i % 4 !== 3)) resolve();
            else if (++frames > 240) reject(new Error('Electron controller received no visible pixels'));
            else requestAnimationFrame(paint);
        };
        requestAnimationFrame(paint);
    }));
    await openCodeActions(page);
    await page.getByTestId('bw-open-circuit-debugger-menu').click();
    const stop = debuggerPane.getByTestId('bw-6502-stop');
    await stop.click();
}

async function relatedRobot (page) {
    await openRobotLabTab(page);
    await robotReady(page);
    await openSimLabExamples(page);
    const gallery = page.getByTestId('bw-sim-examples');
    await gallery.getByRole('searchbox').fill('boost-rover');
    await gallery.getByRole('button', {name: /^Read lesson:/}).click();
    const lesson = page.getByTestId('bw-sim-lesson');
    await lesson.locator('[data-related-model="pivot-rover.ldr"]').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-sim-lesson"]')?.dataset.lesson === 'pivot-rover');
    await lesson.getByRole('button', {name: 'Open model + program', exact: true}).click();
    await robotReady(page, 'pivot-rover.ldr');
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.locator('.cm-content').getByText(/run motor C clockwise 20 degrees/).first().waitFor();
}

try {
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
        args: ['--disable-dev-shm-usage', '--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']});
    const cases = {camera, servo, electron, electronLive, relatedRobot};
    const failures = [];
    for (const [name, run] of Object.entries(cases)) {
        if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue;
        const page = await browser.newPage({locale: 'en-US', viewport: {width: 1560, height: 900}, serviceWorkers: 'block'});
        page.setDefaultTimeout(Number(process.env.BW_ACCEPTANCE_TIMEOUT) || 45000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-cad-enabled', '1');
        });
        try {
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            await run(page);
            assert.deepEqual(errors, []);
            console.log(`PASS ${name}`);
        } catch (error) {
            console.error(`FAIL ${name}`, error, errors, await page.evaluate(() => {
                const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
                const bench = runtime?.circuitModel?.toJSON?.();
                const attr = (selector, attribute) => document.querySelector(selector)?.getAttribute(attribute);
                return {panes: [...document.querySelectorAll('[data-bw-stage-dock]')].map(e => e.dataset.bwStageDock),
                    debuggerVisible: Boolean(document.querySelector('[data-debugger-solo-pane]')),
                    tools: document.querySelector('[data-testid="bw-code-language-tools"]')?.textContent,
                    basic: document.querySelector('[data-testid="bw-basic-profile"]')?.value,
                    code: document.querySelector('.cm-content')?.innerText.slice(0, 320),
                    status: attr('[data-testid="bw-code-editor"]', 'data-code-operation-status'),
                    bench: window.__bwExampleBench, firstParts: bench?.parts.slice(0, 5).map(({id, kind}) => [id, kind]),
                    firstWires: bench?.wires?.slice(0, 4), electron: document.querySelector('[data-testid="bw-6502-debugger"]')?.textContent.slice(0, 320)
                };
            }).catch(() => null));
            failures.push(name);
        } finally {
            await page.close();
        }
    }
    assert.deepEqual(failures, [], 'Browser acceptance failures');
} finally {
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
}
