// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {minixCompilerDisk} from '../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js';
import {PC_SET1} from '../overlay/scratch-gui/src/lib/bw-machines/pc-scancodes.js';

const [url, originalArchive] = process.argv.slice(2);
assert.ok(url && originalArchive, 'Usage: node scripts/verify-minix-native-cc-browser.mjs GUI_URL hd-64MB.img.gz');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US',
        serviceWorkers: 'block', acceptDownloads: true});
    const scratch = await mkdtemp(join(tmpdir(), 'bw-minix-browser-'));
    try {
        await verifyMinix(page, join(scratch, 'minix204-session.img'));
    } finally {
        await rm(scratch, {recursive: true, force: true});
    }
} finally {
    await browser.close();
}

function readVga (pattern) {
    const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
    const text = bytes ? Array.from({length: 25}, (_, row) => String.fromCharCode(...Array.from({length: 80},
        (_, column) => bytes[2 * (row * 80 + column)] || 32)).trimEnd()).join('\n').trimEnd() : '';
    return pattern ? new RegExp(pattern.source, pattern.flags).test(text) : text;
}

const physicalKeyByMake = new Map(Object.entries(PC_SET1).map(([key, make]) => [make, key]));
async function sendLine (keyboard, line) {
    // The Controller consumes physical key events. A symbol sent through
    // keyboard.type() can carry its base key code without a Shift key event.
    for (const char of line + '\r') {
        const scans = asciiToScancodes(char.charCodeAt(0));
        const shifted = scans.length === 4;
        const key = physicalKeyByMake.get(scans[shifted ? 1 : 0]);
        assert.ok(key, `Unsupported physical key for ${JSON.stringify(char)}`);
        await keyboard.press(shifted ? `ShiftLeft+${key}` : key, {delay: 35});
    }
}

async function verifyMinix (page, savedPath) {
    const manager = page.getByTestId('bw-machine-manager');
    const row = manager.locator('[data-machine-media="minix-native-cc"]');
    const controller = page.locator('[data-bw-stage-dock="controller"]');
    const canvas = controller.getByTestId('bw-machine-canvas');
    const save = controller.getByRole('button', {name: 'Save image', exact: true});
    const errors = [];
    const downloads = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('download', download => downloads.push(download.suggestedFilename()));
    const observe = (pattern, timeout = 120000) => page.waitForFunction(readVga,
        {source: pattern.source, flags: pattern.flags}, {timeout});
    const send = line => sendLine(page.keyboard, line);
    const openMachines = async () => {
        await page.getByTestId('bw-file-menu-trigger').click();
        await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
        await manager.getByRole('combobox', {name: 'Machine type'}).selectOption('i80386');
        await row.waitFor();
    };
    const login = async () => {
        await manager.waitFor({state: 'hidden', timeout: 60000});
        await canvas.waitFor();
        await observe(/login:\s*$/, 280000);
        await canvas.click();
        await send('root');
        await observe(/(?:^|\n)#$/);
    };
    const exitStatus = status => new RegExp(`(?:^|\\n)result-${status}\\n+#$`);

    try {
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-right-pane-hidden', '1');
        });
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await openMachines();
        const original = row.getByTestId('bw-mm-freedos-guest-package');
        assert.match(await original.getAttribute('accept'), /(?:^|,)\.gz(?:,|$)/);
        await original.setInputFiles(originalArchive);
        await row.getByRole('button', {name: 'Run', exact: true}).click();
        await login();

        await save.click();
        await controller.getByRole('alert').filter({hasText: /run shutdown -h now/i}).waitFor();
        assert.deepEqual(downloads, [], 'an active guest must refuse the disk download');
        await canvas.click();
        const source = 'int main() { return 6 * 7; }';
        await send(`cd / && echo '${source}' > demo.c && echo source-ready`);
        await observe(/(?:^|\n)source-ready\n(?:\n)*#$/);
        await send('cc demo.c -o demo && ./demo; echo result-$?');
        await observe(exitStatus(42));
        await send('shutdown -h now');
        await observe(/(?:^|\n)(?:c0|h)?d0(?:p\d+)?\s*>$/i);
        const [download] = await Promise.all([page.waitForEvent('download', {timeout: 60000}), save.click()]);
        assert.equal(download.suggestedFilename(), 'minix204-session.img');
        await download.saveAs(savedPath);
        const bytes = await readFile(savedPath);
        assert.equal(bytes.length, minixCompilerDisk.size);
        assert.notEqual(createHash('sha256').update(bytes).digest('hex'), minixCompilerDisk.sha256);
        console.log('Controller refused a live disk save, then exported the modified MINIX hard disk after shutdown.');

        await openMachines();
        const saved = row.getByTestId('bw-mm-minix-saved-disk');
        if (!(await saved.isVisible())) await row.getByTestId('bw-mm-item-info').click();
        await saved.setInputFiles(savedPath);
        await login();
        await send('cd / && cat demo.c');
        await observe(/(?:^|\n)int main\(\) \{ return 6 \* 7; \}\n(?:\n)*#$/);
        await send('./demo; echo result-$?');
        await observe(exitStatus(42));
        assert.deepEqual(downloads, ['minix204-session.img']);
        assert.deepEqual(errors, []);
        console.log('Machines reopened the Controller download. The guest recovered its C source and ran the saved executable to exit status 42.');
    } catch (error) {
        console.error(await page.evaluate(readVga).catch(() => 'Screen unavailable'));
        if (await manager.isVisible()) console.error(await manager.getByRole('alert').allTextContents());
        throw error;
    }
}
