// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const machine of ['zx48', 'zx128']) {
        for (const language of ['🔧 C', '🔩 ASM']) {
            const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
            const errors = [];
            const dialogs = [];
            page.on('pageerror', error => errors.push(error.message));
            page.on('dialog', async dialog => {
                dialogs.push(dialog.message());
                await dialog.accept();
            });
            await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            await selectCodeLanguage(page, language);
            const picker = page.getByTestId('bw-device-select');
            await picker.selectOption(machine);
            await picker.locator(`option[value="${machine}"]:checked`).waitFor({state: 'attached'});
            if (language === '🔧 C') {
                assert.equal(await page.getByTestId('bw-c-profile').count(), 0);
                await page.getByTestId('bw-run-c-spectrum').waitFor();
            }
            await page.waitForFunction(() => typeof window.bwMirrorMachineVideo === 'function');
            await page.evaluate(() => {
                const mirror = window.bwMirrorMachineVideo;
                window.bwMirrorMachineVideo = options => {
                    window.__bwSpectrumProofVideo = options.videoFn;
                    return mirror(options);
                };
            });
            await page.getByTestId('bw-code-examples-trigger').click();
            const examples = page.getByTestId('bw-code-examples-picker');
            const title = language === '🔧 C' ? 'Set the border to red' : 'Set the border color';
            const id = language === '🔧 C' ? 'c-spectrum-border' : 'spectrum-border';
            const example = examples.getByRole('button', {name: title, exact: true});
            const grouped = await example.getAttribute('aria-expanded') !== null;
            if (!grouped) assert.equal(await example.getAttribute('title'), id);
            await example.click();
            if (grouped) {
                await examples.getByTestId('bw-catalog-variant').and(examples.getByTitle(id, {exact: true})).click();
            }
            const source = language === '🔧 C' ? 'ula = 2' : 'out (0xfe), a';
            try {
                const result = await page.waitForFunction(({expectedTitle, expectedSource}) => {
                    // React reports a caught render failure through this panel.
                    const boundary = document.querySelector('[data-pseudocode-importer-load-error]');
                    if (boundary) return {boundary: boundary.textContent};
                    const editor = document.querySelector('[data-testid="bw-code-editor"] .cm-content');
                    const title = window.__brickwrightStore?.getState().scratchGui.projectTitle;
                    return title === expectedTitle && editor?.textContent.includes(expectedSource) && {loaded: true};
                }, {expectedTitle: title, expectedSource: source});
                const outcome = await result.jsonValue();
                assert.ok(outcome.loaded, outcome.boundary);
            } catch (error) {
                const state = await page.evaluate(() => ({
                    title: window.__brickwrightStore?.getState().scratchGui.projectTitle,
                    language: document.querySelector('[data-code-language-tab][aria-pressed="true"]')?.dataset.codeLanguageTab,
                    editor: document.querySelector('[data-testid="bw-code-editor"] .cm-content')?.textContent.slice(0, 500),
                    fallback: document.querySelector('[data-testid="bw-code-editor"] textarea')?.value.slice(0, 500),
                    activeTab: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent,
                    boundary: document.querySelector('[data-pseudocode-importer-load-error]')?.textContent
                }));
                throw new Error(`${machine} ${language} did not load ${id}: ${JSON.stringify({state, dialogs, errors})}`, {cause: error});
            }
            assert.equal(await picker.inputValue(), machine);
            const trigger = language === '🔧 C' ? page.getByTestId('bw-run-c-spectrum') :
                page.getByTestId('bw-asm-assemble');
            await trigger.click();
            await page.waitForFunction(() => {
                const frame = window.__bwSpectrumProofVideo?.();
                return frame?.width === 288 && frame?.height === 224 &&
                    [205, 0, 0, 255].every((value, index) => frame.rgba[index] === value);
            }, null, {timeout: 30000});
            assert.equal(await page.locator('[data-bw-stage-dock=controller]').first().isVisible(), true);
            assert.equal(await picker.inputValue(), machine);
            assert.deepEqual(errors, []);
            console.log(`${machine} ${language} drew the expected red ULA border in Controller.`);
            await page.close();
        }
    }
} finally {
    await browser.close();
}
