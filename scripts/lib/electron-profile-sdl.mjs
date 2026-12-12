// SPDX-License-Identifier: BSD-3-Clause
// Mount Code's Controller session and exercise the production SDL display.
// Serve only this checkout's local assets. No build or external server needed.
import {readFile} from 'node:fs/promises';

const gui = new URL('../../overlay/scratch-gui/', import.meta.url);
const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp'};

export async function probeController (editions, record) {
    const {chromium} = await import('playwright');
    const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    try {
        const context = await browser.newContext({serviceWorkers: 'block'});
        await context.route('**/*', async route => {
            const {origin, pathname} = new URL(route.request().url());
            if (origin !== 'http://localhost') return route.abort();
            if (pathname === '/') return route.fulfill({contentType: 'text/html', headers, body: '<!doctype html><body>'});
            if (pathname !== '/src/lib/crispbasic-sdl-session.js' && !pathname.startsWith('/static/crispbasic-sdl/')) {
                return route.abort();
            }
            const bytes = await readFile(new URL(pathname.slice(1), gui));
            const contentType = pathname.endsWith('.html') ? 'text/html' :
                /\.m?js$/.test(pathname) ? 'text/javascript' : 'application/octet-stream';
            return route.fulfill({contentType, headers, body: bytes});
        });
        for (const {id, language, readable, input} of editions) {
            const page = await context.newPage();
            try {
                await page.goto('http://localhost/');
                const result = await page.evaluate(async ({source, keys}) => {
                    const {mountCrispBasicSdl} = await import('/src/lib/crispbasic-sdl-session.js');
                    if (!crossOriginIsolated) throw new Error('SDL requires cross-origin isolation');
                    const viewer = document.createElement('iframe');
                    let session;
                    try {
                        return await new Promise((resolve, reject) => {
                            const timeout = setTimeout(() => reject(new Error('SDL timed out')), 20000);
                            const finish = value => { clearTimeout(timeout); resolve(value); };
                            session = mountCrispBasicSdl(source, 'Electron Starter', {
                                mount: ({url}) => {
                                    viewer.src = url;
                                    document.body.append(viewer);
                                    return {close: () => viewer.remove()};
                                },
                                onStatus: message => {
                                    if (!message.startsWith('Press Start')) return;
                                    const api = viewer.contentDocument.querySelector('iframe').contentWindow.crispbasicSDL;
                                    api.run({input: keys, capture: true}).then(({status, exitCode, output, error}) => {
                                        const text = new TextDecoder('windows-1252').decode(output);
                                        finish({status, exitCode, text, error});
                                    }, reject);
                                },
                                onFinish: message => reject(new Error(message))
                            });
                        });
                    } finally {
                        session?.dispose();
                    }
                }, {source: readable, keys: input});
                record({id, language, ...result});
            } finally {
                await page.close();
            }
        }
    } finally {
        await browser.close();
    }
}
