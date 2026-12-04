// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire, registerHooks} from 'node:module';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {defaultImageFetcher} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {lessonMachines} from '../overlay/scratch-gui/src/lib/bw-machines/lessons.js';
import {libraryMedia, openLibraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const gui = new URL('../overlay/scratch-gui/', import.meta.url);
const roms = new URL('static/roms/', gui);
export const debugWindow = new EventTarget();
const fetchNetwork = globalThis.fetch;
const outputOf = runner => (runner.state().serialOutput || []).join('\n');

export function lesson (id) {
    const row = lessonMachines('en').find(item => item.config.id === id);
    assert.ok(row, `Missing Machines lesson ${id}.`);
    return row.config;
}

export async function catalogConfig (id) {
    const row = libraryMedia.find(item => item.id === id);
    assert.ok(row, `Missing Machines catalog entry ${id}.`);
    return openLibraryMedia(row, {signal: AbortSignal.timeout(30_000)});
}

async function fetchGuiRom (input, options) {
    const url = new URL(input instanceof Request ? input.url : input, gui);
    if (url.protocol !== 'file:') return fetchNetwork(input, options);
    assert.ok(url.href.startsWith(roms.href), 'Only bundled ROMs are read through the CLI local fetcher.');
    return new Response(await readFile(url, {signal: options?.signal}));
}

const fetchSlot = (ref, options) => defaultImageFetcher({...ref, url: new URL(ref.url, gui).href}, options);

export async function withMachine (config, exercise, launch = opts => runMachineConfig(config, opts), timeout = 30_000) {
    let runner;
    let request;
    try {
        const {mode} = await launch({
            signal: AbortSignal.timeout(60_000),
            fetcher: fetchSlot, awaitBoot: true, controllerConsole: true,
            dispatch (detail) {
                request = detail;
                async function attach () {
                    const runtime = {targets: [], on () {}, off () {}, emit () {}};
                    runner = createDebugRunner({vm: {runtime}, targetKind: detail.kind, bootMedia: {
                        ...detail, slot: detail.slotId,
                        // The Debugger uses the virtual ROM map when no circuit is present.
                        ...(config.machine === 'i8086' && detail.slotId === 'rom' && {i8086Hardware: 'virtual'})
                    }});
                    const started = await runner.start();
                    const state = runner.state();
                    assert.ok(started?.accepted !== false && state.phase !== 'error', state.message);
                }
                attach().then(detail.bootCompletion.resolve, detail.bootCompletion.reject);
            }
        });
        assert.equal(mode, 'functional');
        if (config.machine === 'i8086' && request.slotId === 'rom') {
            assert.equal(request.machineView, undefined);
        } else {
            assert.equal(request.machineView, 'controller');
        }
        const output = () => outputOf(runner);
        const wait = async (predicate, label) => {
            const deadline = performance.now() + timeout;
            do {
                const state = runner.state();
                assert.notEqual(state.phase, 'error', state.message);
                if (predicate()) return;
                await delay(8);
            } while (performance.now() < deadline);
            assert.fail(`${config.id || config.title} did not reach ${label}.\n${output().slice(-800)}`);
        };
        const command = async (line, expected, prompt) => {
            const start = output().length;
            runner.sendSerial(line + '\r');
            await wait(() => {
                const text = output();
                return expected.test(text.slice(start)) && (!prompt || prompt.test(text));
            }, `the response to ${line}`);
            return output().slice(start);
        };
        await exercise({runner, request, wait, command, output});
    } finally {
        runner?.destroy();
        delete debugWindow.__benchTarget;
        delete debugWindow.__bwMachineBoard;
    }
}

export async function runCases (script, cases, requested = process.argv.slice(2)) {
    if (requested.some(id => !Object.hasOwn(cases, id))) {
        console.error(`Usage: node ${script} [${Object.keys(cases).join(' | ')}] …`);
        process.exitCode = 2;
    } else {
        const require = createRequire(import.meta.url);
        // Match webpack's ESM entry for the offscreen Pico terminal parser.
        const terminalHook = registerHooks({resolve (specifier, context, next) {
            if (specifier !== '@xterm/xterm') return next(specifier, context);
            const manifestPath = require.resolve('@xterm/xterm/package.json');
            const {module} = require(manifestPath);
            return next(new URL(module, pathToFileURL(manifestPath)).href, context);
        }});
        globalThis.window = debugWindow;
        globalThis.document = {baseURI: gui.href};
        globalThis.fetch = fetchGuiRom;
        globalThis.requestAnimationFrame = callback => setTimeout(() => callback(performance.now()), 4);
        globalThis.cancelAnimationFrame = clearTimeout;
        try {
            for (const id of requested.length ? [...new Set(requested)] : Object.keys(cases)) {
                try {
                    console.log(`Starting ${id}`);
                    const result = await cases[id]();
                    console.log(`PASS ${id}: ${result}`);
                } catch (error) {
                    process.exitCode = 1;
                    console.error(`FAIL ${id}: ${error.stack || error}`);
                }
            }
        } finally {
            terminalHook.deregister();
            globalThis.fetch = fetchNetwork;
            delete globalThis.window;
            delete globalThis.document;
            delete globalThis.requestAnimationFrame;
            delete globalThis.cancelAnimationFrame;
        }
    }
}
