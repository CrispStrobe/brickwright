// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {FUNSCII} from 'bw-board/funscii-font.js';

export async function checkCpmVdpController(vdp, {verifyDrive = false, failureImage} = {}) {
    await vdp.getByTestId('bw-file-menu-trigger').click();
    await vdp.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await vdp.getByRole('combobox', {name: 'Machine type'}).selectOption('z80');
    await vdp.locator('[data-lesson-id="lesson-cpm-z80-vdp"]').getByTestId('bw-mm-lesson-run').click();
    const screen = vdp.getByTestId('bw-machine-canvas');
    // gate-shapes-allow: synchronisation; the VDP text checks below read the canvas pixels, including text that must be gone.
    await screen.waitFor();
    const waitForVdpText = (value, atStart = false, present = true) => vdp.waitForFunction(({glyphs, length, atStart, present}) => {
        const screenCanvas = document.querySelector('[data-testid="bw-machine-canvas"]');
        if (!screenCanvas || screenCanvas.width !== 256 || screenCanvas.height !== 192) return false;
        const {data} = screenCanvas.getContext('2d').getImageData(0, 0, 256, 192);
        // Read the six visible pixels of each character cell from the actual frame.
        for (let row = 0; row < 24; row++) {
            for (let col = 0; col <= (atStart ? 0 : 40 - length); col++) {
                if (glyphs.every((pattern, chr) => pattern.every((bits, y) =>
                    Array.from({length: 6}, (_, x) => x).every(x => {
                        const pixel = ((row * 8 + y) * 256 + 8 + (col + chr) * 6 + x) * 4;
                        return (data[pixel] > 128) === Boolean((bits >> (x + 1)) & 1);
                    })))) return present;
            }
        }
        return !present;
    }, {
        glyphs: Array.from(value, ch => Array.from(FUNSCII.slice(ch.charCodeAt(0) * 8, ch.charCodeAt(0) * 8 + 8))),
        length: value.length, atStart, present
    }, {timeout: 15000});
    await waitForVdpText('A>');
    await screen.click();
    await vdp.keyboard.type('DIR');
    await vdp.keyboard.press('Enter');
    await waitForVdpText('BBCBASIC COM');
    await vdp.keyboard.type('BBCBASIC');
    await vdp.keyboard.press('Enter');
    await waitForVdpText('BBC BASIC (Z80)');
    await waitForVdpText('>', true);
    await vdp.keyboard.type('PRINT 2+2', {delay: 30});
    await vdp.keyboard.press('Enter');
    await waitForVdpText('         4', true).catch(async error => {
        if (failureImage) await screen.screenshot({path: failureImage});
        throw error;
    });
    if (verifyDrive) {
        const machine = vdp.getByTestId('bw-machine-console');
        const open = machine.getByRole('button', {name: 'Open disk', exact: true});
        const save = machine.getByRole('button', {name: 'Save image', exact: true});
        const enter = async command => {
            await vdp.keyboard.type(command, {delay: 30});
            await vdp.keyboard.press('Enter');
        };
        await enter('10 PRINT "DISKPROOF"');
        await enter('SAVE "BWPROOF.BAS"');
        await enter('PRINT 8*8');
        await waitForVdpText('        64', true);
        const [download] = await Promise.all([vdp.waitForEvent('download'), save.click()]);
        assert.equal(download.suggestedFilename(), 'cpm-drive-a.img');
        const buffer = await readFile(await download.path());
        const chooseImage = async (name, image) => {
            const [chooser] = await Promise.all([vdp.waitForEvent('filechooser'), open.click()]);
            await chooser.setFiles({name, mimeType: 'application/octet-stream', buffer: image});
        };
        await chooseImage('invalid.img', Buffer.alloc(buffer.length));
        await machine.getByRole('alert').filter({hasText: /different CCP\/BDOS system tracks/}).waitFor();
        await screen.click();
        await enter('PRINT 7*6');
        await waitForVdpText('        42', true);
        await chooseImage('cpm-drive-a.img', buffer);
        await waitForVdpText('        42', true, false);
        await waitForVdpText('A>');
        await screen.click();
        await enter('BBCBASIC');
        await waitForVdpText('BBC BASIC (Z80)');
        await waitForVdpText('>', true);
        await enter('LOAD "BWPROOF.BAS"');
        await enter('RUN');
        await waitForVdpText('DISKPROOF', true);
        console.log('Controller reopens a saved CP/M program and rejects invalid media without stopping BASIC.');
    }
    console.log('BBC BASIC on CP/M produces the directory and arithmetic result on the TMS9918A raster.');
}
