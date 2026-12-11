import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.argv[2];
if (!url) throw new Error('Supply the local Brickwright build URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-autosave-settings', JSON.stringify({enabled: false, intervalSec: 60, keep: 30}));
        window.showDirectoryPicker = async () => { throw new DOMException('Dismissed', 'AbortError'); };
    });
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    const byId = id => page.getByTestId(id);
    const history = byId('bw-global-history');
    const panel = byId('bw-history-panel');
    const close = byId('bw-history-close');
    await history.click();
    await close.waitFor({timeout: 60000});
    assert.equal(await close.evaluate(el => el === document.activeElement), true, 'the History panel takes focus');
    await page.keyboard.press('Escape');
    await panel.waitFor({state: 'detached'});
    assert.equal(await history.evaluate(el => el === document.activeElement), true, 'Escape restores focus');
    await history.click();
    await byId('bw-history-tab-autosave').click();
    await page.setViewportSize({width: 550, height: 440});
    await page.waitForFunction(() => {
        const rect = document.querySelector('[data-testid="bw-history-panel"]').getBoundingClientRect();
        return rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight;
    });
    await page.setViewportSize({width: 1440, height: 900});
    await byId('bw-autosave-choose-folder').click();
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-history-panel"]').getAttribute('aria-busy') === 'false');
    assert.equal(await panel.getByRole('status').count(), 0, 'dismissing the folder picker is silent');
    await page.waitForFunction(() => window.__brickwrightStore?.getState().scratchGui.vm.editingTarget &&
        !window.__brickwrightStore.getState().scratchGui.vm.editingTarget.isStage);
    const rename = name => page.evaluate(value => {
        const vm = window.__brickwrightStore.getState().scratchGui.vm;
        vm.renameSprite(vm.editingTarget.id, value);
    }, name);
    const names = () => page.evaluate(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.targets.map(t => t.getName()));
    const versions = byId('bw-autosave-versions');
    await rename('Saved sprite');
    await byId('bw-autosave-save-now').click();
    await versions.getByText(/manual/).waitFor();
    await rename('Current sprite');
    await versions.getByRole('button', {name: 'Delete'}).click();
    await byId('bw-autosave-cancel-confirm').waitFor();
    assert.equal(await byId('bw-autosave-cancel-confirm').evaluate(el => el === document.activeElement), true);
    await page.keyboard.press('Escape');
    await byId('bw-autosave-cancel-confirm').waitFor({state: 'detached'});
    assert.equal(await versions.getByRole('button', {name: 'Delete'}).evaluate(el => el === document.activeElement), true);
    await byId('bw-autosave-restore').click();
    await byId('bw-autosave-cancel-confirm').click();
    assert.deepEqual((await names()).slice(-1), ['Current sprite']);

    await page.evaluate(() => {
        const add = IDBObjectStore.prototype.add;
        window.__restoreVersionAdd = () => { IDBObjectStore.prototype.add = add; };
        IDBObjectStore.prototype.add = function (record, ...args) {
            if (this.name === 'versions' && record.reason === 'before-restore') {
                throw new Error('Test backup write failed');
            }
            return add.call(this, record, ...args);
        };
    });
    await byId('bw-autosave-restore').click();
    await byId('bw-autosave-confirm-restore').click();
    await panel.getByRole('status').filter({hasText: 'Test backup write failed'}).waitFor();
    assert.ok((await names()).includes('Current sprite'), 'failed backup keeps the live project open');
    await page.evaluate(() => window.__restoreVersionAdd());
    await byId('bw-autosave-confirm-restore').click();
    await panel.getByRole('status').filter({hasText: /Version restored/}).waitFor({timeout: 60000});
    assert.ok((await names()).includes('Saved sprite'), 'restore loads the selected version');
    await versions.getByText(/before restore/).waitFor();
    const backup = versions.locator('[data-version-id]').filter({hasText: 'before restore'});
    await backup.getByRole('button', {name: 'Delete'}).click();
    await byId('bw-autosave-confirm-delete').click();
    await backup.waitFor({state: 'detached'});
    assert.equal(await versions.locator('[data-version-id]').count(), 1);
    assert.deepEqual(errors, []);
    console.log('PASS production History focus, viewport, picker cancellation, delete and restore confirmation, failed backup, restore retry, and retained version');
} finally {
    await browser.close();
}
