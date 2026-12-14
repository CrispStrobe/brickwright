// SPDX-License-Identifier: BSD-3-Clause
// A controlled scheduling regression on the real assembled GUI. Pass its URL.
// Only the first real project-save promise is held; its bytes and result stay
// unchanged. This control does not replace the complete ASM gallery verifier.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chromium} from 'playwright';
import {openCodeAfterProjectLoad, selectCodeLanguage, selectCodeMachine}
    from '../../../../scripts/lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});

async function open () {
    const page = await browser.newPage({viewport: {width: 1600, height: 980},
        locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-diagnostic-capture', '1');
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await openCodeAfterProjectLoad(page);
    await page.getByTestId('bw-device-select').waitFor();
    const contract = await page.evaluate(() => {
        const vm = window.__brickwrightStore.getState().scratchGui.vm;
        const original = vm.saveProjectSb3.bind(vm);
        let first = true;
        vm.saveProjectSb3 = async (...args) => {
            const blob = await original(...args);
            if (first) {
                first = false;
                window.__heldSavedProject = true;
                await new Promise(resolve => { window.__releaseSavedProject = resolve; });
            }
            return blob;
        };
        return {history: vm.bwProjectHistory,
            machine: document.querySelector('[data-testid="bw-device-select"]').value};
    });
    assert.equal(contract.history, true);
    assert.equal(contract.machine, '');
    return page;
}

const snapshot = page => page.evaluate(() => ({
    device: document.querySelector('[data-testid="bw-device-select"]').value,
    menuVisible: Boolean(document.querySelector('[data-testid="bw-lang-more-menu"]')?.getClientRects().length),
    languages: [...document.querySelectorAll('[data-testid="bw-lang-row"] [data-code-language-tab]')]
        .map(element => element.dataset.codeLanguageTab),
    diagnostics: JSON.parse(sessionStorage.getItem('bw-diagnostic-session-v1') || '[]')
        .filter(entry => entry.event.startsWith('machine '))
}));

try {
    await test('unguarded ASM selection loses the open language menu when the real machine switch settles', async t => {
        const page = await open();
        try {
            await page.getByTestId('bw-device-select').selectOption('eater6502');
            await page.waitForFunction(() => window.__heldSavedProject === true);
            // Let the real switch finish between the existing helper's + click
            // and its next locator wait. This is a scheduler boundary, not a
            // substitute language selector or a changed application result.
            const wrapped = {getByTestId (id) {
                const locator = page.getByTestId(id);
                if (id !== 'bw-lang-row') return locator;
                return new Proxy(locator, {get (target, key) {
                    if (key === 'getByTestId') return nested => {
                        const child = target.getByTestId(nested);
                        if (nested !== 'bw-lang-more') return child;
                        const click = child.click.bind(child);
                        child.click = async options => {
                            await click(options);
                            const before = await snapshot(page);
                            assert.equal(before.device, '');
                            assert.equal(before.menuVisible, true);
                            t.diagnostic(`Before settlement: ${JSON.stringify(before)}`);
                            await page.evaluate(() => window.__releaseSavedProject());
                            await page.waitForFunction(() =>
                                JSON.parse(sessionStorage.getItem('bw-diagnostic-session-v1') || '[]')
                                    .some(entry => entry.event === 'machine switch settled'));
                            const after = await snapshot(page);
                            assert.equal(after.device, 'eater6502');
                            assert.equal(after.menuVisible, false);
                            assert.ok(!after.languages.includes('asm'));
                            assert.equal(after.diagnostics.at(-1).fields.outcome, 'applied');
                            t.diagnostic(`After settlement: ${JSON.stringify(after)}`);
                        };
                        return child;
                    };
                    const value = Reflect.get(target, key);
                    return typeof value === 'function' ? value.bind(target) : value;
                }});
            }};
            // Only this deliberately failing control has a short deadline.
            // The complete verifier retains its original execution deadlines.
            await assert.rejects(selectCodeLanguage(wrapped, '🔩 ASM', {timeout: 2000}),
                /locator.waitFor: Timeout 2000ms exceeded/);
        } finally {
            await page.close();
        }
    });

    await test('awaiting the applied machine switch preserves eater6502 and reaches the real ASM editor', async t => {
        const page = await open();
        try {
            const switching = selectCodeMachine(page, 'eater6502');
            await page.waitForFunction(() => window.__heldSavedProject === true);
            await page.evaluate(() => window.__releaseSavedProject());
            await switching;
            await selectCodeLanguage(page, '🔩 ASM');
            assert.equal(await page.getByTestId('bw-device-select').inputValue(), 'eater6502');
            assert.equal(await page.getByTestId('bw-lang-row')
                .getByRole('button', {name: '🔩 ASM', exact: true}).getAttribute('aria-pressed'), 'true');
            t.diagnostic(`Guarded selection: ${JSON.stringify(await snapshot(page))}`);
        } finally {
            await page.close();
        }
    });
} finally {
    await browser.close();
}
