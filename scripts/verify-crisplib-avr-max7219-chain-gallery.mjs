// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openNativeCrispLibExample, setCircuitGalleryMode} from './lib/circuit-gallery-example.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-crisplib-avr-max7219-chain-gallery.mjs APP_URL');
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
assert.ok(executablePath, 'Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to the shared Chromium');
const browser = await chromium.launch({executablePath,
    ...(process.platform === 'linux' ? {
        args: ['--use-angle=swiftshader', '--in-process-gpu', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
    } : {})
});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const language of ['ack-basic', 'cowgol', 'crispbasic', 'logo', 'pascal']) {
        for (const board of ['uno', 'nano']) {
            await openNativeCrispLibExample(page, `crisplib-avr-max7219-chain-${language}`, `arduino-${board}`);
            await page.waitForFunction(({language, board}) => {
                const pending = window.__bwPendingMedia;
                const media = pending?.detail;
                const circuit = window.__board;
                return pending?.attached && media?.kind === 'avr8js' && media.firmware.name === `${language}.hex` &&
                    media.firmware.wiredBoard === circuit &&
                    circuit?.getParts().some(part => part.id === 'avr' && part.kind === `arduino_${board}`);
            }, {language, board});
            await setCircuitGalleryMode(page, 'sim');
            await page.waitForFunction(() => {
                const circuit = window.__board;
                const near = circuit?.getDeviceState('matrix');
                const far = circuit?.getDeviceState('far');
                return near?.shutdown === false && near.intensity === 4 && near.digits.join(',') === '0,0,0,0,0,0,0,2' &&
                    far?.shutdown === false && far.intensity === 2 && far.digits.join(',') === '65,0,0,0,0,0,0,1';
            });
            for (const [label, expected] of [['matrix', [57]], ['far', [0, 6, 56]]]) {
                await page.waitForFunction(({label, expected}) => {
                    const panel = [...document.querySelectorAll('svg text')].find(text => text.textContent === label);
                    const pixels = panel?.parentElement.querySelectorAll(':scope > circle');
                    return pixels?.length === 64 && [...pixels].every((pixel, index) =>
                        Boolean(pixel.getAttribute('fill')?.startsWith('rgba(255,')) === expected.includes(index));
                }, {label, expected});
            }
            await setCircuitGalleryMode(page, 'build');
            console.log(`${board} ${language} passed through the gallery and rendered both matrices`);
        }
    }
} finally {
    await browser.close();
}
