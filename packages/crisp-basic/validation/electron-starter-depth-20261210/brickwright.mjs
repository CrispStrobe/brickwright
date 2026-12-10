// SPDX-License-Identifier: BSD-3-Clause
// Optional external consumer test. Compile the actual runner and React canvas
// from a local Brickwright checkout, supplying this PR's browser assets.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {build} from 'esbuild';
import {monitorAudio} from '../../tests/helpers/electron-starter-browser.mjs';

export async function checkConsumer(page, origin) {
    const root = resolve(process.env.CRISP_BASIC_BRICKWRIGHT);
    const gui = resolve(root, 'overlay/scratch-gui/src');
    const {outputFiles} = await build({
        stdin: {resolveDir: gui, loader: 'jsx', contents: `
            import React from 'react';
            import {createRoot} from 'react-dom/client';
            import {createCrispBasicRunner} from './lib/crispbasic-runner.js';
            import VduTerminal from './components/tw-pseudocode/vdu-terminal.jsx';
            const host = document.body.appendChild(document.createElement('div'));
            let root, sequence = 0;
            window.runActivity = source => {
                root?.unmount();
                root = createRoot(host);
                const resetKey = ++sequence;
                window.meters.length = 0;
                const alternate = document.createElement('canvas');
                alternate.width = 640;
                alternate.height = 512;
                window.starter = window.createScreen(alternate);
                window.alternate = alternate;
                window.notes = [];
                window.view = {};
                window.result = null;
                window.runner = createCrispBasicRunner({assetBaseURL: location.origin + '/', onEvent(event) {
                    if (event.type === 'output') window.starter.write(event.bytes);
                    if (event.type === 'sound') window.notes.push(event.sound);
                    if (event.type === 'view') {
                        window.view = event;
                        root.render(<VduTerminal output={event.rawOutput} resetKey={resetKey}/>);
                    }
                }});
                window.done = window.runner.run(source, {interactive:true}).then(r => {
                    window.result = {status:r.status, error:r.error};
                });
            };
        `},
        nodePaths: [resolve(root, 'node_modules'), resolve('node_modules')],
        alias: process.env.CRISP_BASIC_BOARD ? {'bw-board': resolve(process.env.CRISP_BASIC_BOARD, 'src')} : {},
        define: {'process.env.NODE_ENV': '"production"'}, bundle: true, write: false, format: 'esm'
    });
    await page.addInitScript(monitorAudio);
    await page.goto(origin);
    await page.route('**/wasm/crispbasic.*', async route => {
        const file = new URL(route.request().url()).pathname.split('/').at(-1);
        await route.fulfill({response: await route.fetch({url: origin + '/.build/wasm/' + file})});
    });
    await page.evaluate(async () => {
        ({createScreen: window.createScreen} = await import('/examples/electron-starter/web/screen.mjs'));
    });
    await page.addScriptTag({type: 'module', content: outputFiles[0].text});
    await page.waitForFunction(() => window.runActivity);
    await page.mouse.click(20, 20);
    // Each string is a single key or one complete INPUT LINE response.
    // GET/INKEY command prompts receive one key per acknowledgement.
    const journeys = {
        keyboard: [...'1a'], sketch: ['f', '\x89'], piano: [...'as'], dodgems: [...'t4i'],
        biorhythms: ['\r', '1'], clock: ['12\r', '34\r', '56\r', '2'], gomoku: [...'tvh '],
        message: [' '], patterns: [...'34p'], marslander: [...'sv'], bugzap: [' ', ' '],
        island: ['b'], planets: ['v'], bye: ['n'], greeter: [...'Alex\r'], rivergame: ['h'],
        turtle: [...'TO BOX REPEAT 4 [F N; R 90]\rDO BOX 120\r'],
        solver: [...'9\rLAB\r \r']
    };
    const pitches = {piano: [53, 61], bugzap: [176], gomoku: [140]};
    const checkpoints = {
        piano: [/Backspace delete/, /Rücktaste löscht/],
        sketch: [/ROW FILL/, /FÜLLEN/],
        clock: [/HOURS/, /STUNDEN/],
        patterns: [/Fans 34/, /Fächer 34/],
        turtle: [/Lines 4\/512/, /Striche 4\/512/],
        solver: [/Tunnels[\s\S]*24 robots/, /Tunnel mit Sackgassen[\s\S]*24 Roboter/]
    };
    const ids = await page.evaluate(async () => {
        const manifest = await fetch('/examples/electron-starter/manifest.json').then(r => r.json());
        return manifest.programs.map(p => p.id).filter(id => id !== 'intro');
    });
    assert.equal(ids.length, 18);
    assert.deepEqual(ids.slice().sort(), Object.keys(journeys).sort());
    for (const language of ['en', 'de']) for (const id of ids) {
        const label = language + '/' + id;
        await page.evaluate(async ({id, language}) => {
            const base = '/examples/electron-starter/';
            const {germanStarterSource} = await import('/scripts/electron-starter-locale.mjs');
            const [source, dictionary] = await Promise.all([fetch(base + id + '.bas').then(r => r.text()),
                fetch(base + 'de/' + id + '.json').then(r => r.json())]);
            window.runActivity(language === 'de' ? germanStarterSource(source, id, dictionary) : source);
        }, {id, language});
        try {
            const ready = async method => {
                await page.waitForFunction(() => window.result || window.view.inputMethod, null, {timeout: 5000});
                const state = await page.evaluate(() => window.result || window.view.inputMethod);
                assert.equal(state, method, label + ' expected ' + method + ', got ' + JSON.stringify(state));
            };
            for (const input of journeys[id]) {
                const line = (id === 'clock' || id === 'biorhythms') && input.endsWith('\r');
                await ready(line ? 'line' : 'key');
                assert.equal(await page.evaluate(value => window.runner.writeInput(value), input), true, label);
            }
            await ready('key');
            if (checkpoints[id]) {
                const output = await page.evaluate(() => window.view.output);
                assert.match(output, checkpoints[id][language === 'de' ? 1 : 0], label);
            }
            if (pitches[id]) await page.waitForFunction(() => window.peak() > 0.005, null, {timeout: 3000});
            const report = await page.evaluate(async () => {
                // Wait for React to commit this run's canvas and warning banner.
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
                const colours = (canvas, y = 0) => {
                    const ctx = canvas.getContext('2d');
                    const data = ctx.getImageData(0, y, canvas.width, canvas.height - y).data;
                    return new Set(new Uint32Array(data.buffer)).size;
                };
                const stock = document.querySelector('[data-testid=bw-vdu-terminal] canvas');
                return {
                    stock: colours(stock), size: [stock.width, stock.height],
                    bottom: stock.height === 512 ? colours(stock, 256) : 0,
                    warnings: document.querySelector('[data-testid=bw-vdu-unsupported]')?.textContent || '',
                    starter: colours(window.alternate), lower: colours(window.alternate, 256),
                    unsupported: [...window.starter.unsupported],
                    pitches: window.notes.filter(n => n.action === 'note').map(n => n.pitch)
                };
            });
            console.log(label, report);
            assert.ok(report.stock > 1, label + ' Brickwright preview was blank');
            if (process.env.CRISP_BASIC_FULL_VDU === '1') {
                assert.deepEqual(report.size, [640, 512], label);
                assert.equal(report.warnings, '', label);
                assert.ok(report.bottom > 1, label + ' lower half of Brickwright preview was blank');
            }
            assert.ok(report.starter > 1, label + ' starter display was blank');
            assert.deepEqual(report.unsupported, [], label);
            assert.ok(report.lower > 1, label + ' lower 16 rows were blank');
            if (pitches[id]) assert.deepEqual(report.pitches.slice(0, pitches[id].length), pitches[id], label);
            const result = await page.evaluate(async quit => {
                if (!window.runner.writeInput(quit)) throw Error('Quit input refused');
                await window.done;
                return window.result;
            }, id === 'turtle' ? 'q\r' : 'q');
            assert.equal(result.status, 'completed', label + ' ' + JSON.stringify(result));
            assert.deepEqual(await page.evaluate(() => [...window.starter.unsupported]), [], label);
        } finally {
            await page.evaluate(() => window.runner.dispose());
        }
    }
}
