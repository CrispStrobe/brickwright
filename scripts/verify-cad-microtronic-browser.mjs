// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const base = process.argv[2] || 'http://127.0.0.1:8242/';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1440, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-cad-enabled', '1');
    });
    await page.goto(base, {waitUntil: 'commit'});
    await page.getByTitle('Add Extension', {exact: true}).click();
    const search = page.getByPlaceholder('Search', {exact: true});
    await search.fill('CAD');
    // Each card has its own inset: CAD models the cube, CAD shapes its own mark
    // (extensions/index.jsx; verify-cad-gallery-workspace.mjs asserts the pairs).
    for (const [poster, inset] of [['cad-models', 'cad-cube.svg'], ['cad-shapes', 'cad-shapes-mark.svg']]) {
        const banner = page.locator(`img[src$="/${poster}.webp"]`);
        const card = banner.locator('../..');
        const badge = card.locator(`img[src$="/${inset}"]`);
        await banner.scrollIntoViewIfNeeded();
        assert.ok(await banner.evaluate(async image => {
            await image.decode();
            return image.naturalWidth > image.naturalHeight && image.clientWidth > 150;
        }));
        assert.ok(await badge.evaluate(async image => {
            await image.decode();
            return image.clientWidth > 0 && image.clientWidth < 100;
        }));
    }
    console.log('PASS both CAD cards have a distinct wide banner and a visible inset of their own');
    await page.getByText('Back', {exact: true}).click();

    await page.getByRole('tab', {name: 'Circuit', exact: true}).click();
    await page.getByTestId('bw-circuit-panel-examples').first().click();
    await page.getByPlaceholder(/^Search \d+ examples/).first().fill('Busch Microtronic');
    const lesson = page.locator('[data-example-id="busch-microtronic-wired-io"]:visible');
    const thumbnail = lesson.locator('img[data-example-artwork]');
    await thumbnail.scrollIntoViewIfNeeded();
    assert.ok(await thumbnail.evaluate(async image => {
        await image.decode();
        return image.naturalWidth > 0;
    }));
    await lesson.getByText(/Busch Microtronic 2090: Wired I\/O/).click();

    await page.getByRole('button', {name: 'OK', exact: true}).click();

    const panel = page.locator('[data-microtronic-panel="microtronic"]:visible');
    await panel.getByRole('button', {name: 'Run', exact: true}).click();
    // A loaded example starts with the designer's instruments column closed
    // (bw-circuit-ui CircuitDesigner, owner ruling 2026-12-08); the switch
    // controls live in that column, so open it with its toggle as a user would.
    const designer = page.locator('.bw-circuit-designer:visible').last();
    const expand = designer.getByRole('button', {name: 'Expand instruments panel'});
    if (await expand.count()) await expand.click();
    await page.locator('[data-switch-control="input1"]:visible').click();
    await page.waitForFunction(() => {
        const board = window.__board;
        const state = board?.getDeviceState('microtronic');
        return state?.running && (state.output & 7) === 1 && board.ledBrightness('lamp1') > 0.01;
    });
    await page.waitForFunction(() => window.__board?.getDeviceState('microtronic')?.output === 9);
    await page.waitForFunction(() => window.__board?.getDeviceState('microtronic')?.output === 1);

    await panel.getByRole('button', {name: 'Halt', exact: true}).click();
    // The Controller shows the front panel only (MicrotronicSurface variant
    // 'front'); the learner edits the program in Code's Microtronic editor
    // (variant 'code', CodeMirror), the route verify-microtronic-circuit.mjs drives.
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const code = page.locator('[data-microtronic-view="code"]:visible');
    await typeIntoEditor(page, '00: 1A0\n01: FE0\n02: F00', {within: code});
    await page.getByTestId('bw-code-actions-trigger').click();
    await page.getByTestId('bw-microtronic-code-run').click();
    await page.waitForFunction(() => {
        const state = window.__board?.getDeviceState('microtronic');
        const part = window.__circuit?.getPart('microtronic');
        return state?.output === 10 && !state.running && part?.params.program.includes('00: 1A0');
    });
    console.log('PASS Brickwright’s gallery loads the front panel, physical I/O, and editable learner program');
} finally {
    await browser.close();
}
