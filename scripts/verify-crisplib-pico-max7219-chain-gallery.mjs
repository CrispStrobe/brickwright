// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openNativeCrispLibExample, setCircuitGalleryMode} from './lib/circuit-gallery-example.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-crisplib-pico-max7219-chain-gallery.mjs APP_URL');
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
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        window.addEventListener('bw-machine-media-load', event => {
            if (event.detail.kind === 'rp2040js') window.__testPicoMedia = event.detail;
        });
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const language of ['ack-basic', 'cowgol', 'crispbasic', 'logo', 'pascal']) {
        for (const board of ['pico', 'pico2']) {
            await openNativeCrispLibExample(page, `crisplib-${board}-max7219-chain-${language}`, board);
            await page.waitForFunction(({language, board}) => {
                const pending = window.__bwPendingMedia;
                const media = pending?.detail;
                const circuit = window.__board;
                const pico = board === 'pico';
                if (pico) {
                    const picoMedia = window.__testPicoMedia;
                    return circuit && picoMedia?.wiredRp2040Board === circuit && picoMedia.name === `${language}.uf2`;
                }
                return pending?.attached && media?.kind === 'labwired' && circuit &&
                    media.firmware?.wiredBoard === circuit && media.firmware.name === `${language}.elf`;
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
