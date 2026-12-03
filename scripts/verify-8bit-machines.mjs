// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {defaultImageFetcher} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {lessonMachines} from '../overlay/scratch-gui/src/lib/bw-machines/lessons.js';
import {libraryMedia, openLibraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runCpmForth, runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const gui = new URL('../overlay/scratch-gui/', import.meta.url);
const roms = new URL('static/roms/', gui);
const debugWindow = new EventTarget();
const fetchNetwork = globalThis.fetch;
const cpmPrompt = /A>\s*$/;
const basicPrompt = /(?:^|\n)>\s*$/;
const primes = /(?:^|\n)2 3 5 7 11 13 17 19 23 29 31 37 41 43 47(?:\s|$)/;
const outputOf = runner => (runner.state().serialOutput || []).join('\n');
const digest = frame => createHash('sha256').update(frame.rgba).digest('hex');

function lesson (id) {
    const row = lessonMachines('en').find(item => item.config.id === id);
    assert.ok(row, `Missing Machines lesson ${id}.`);
    return row.config;
}

async function catalogConfig (id) {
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

async function withMachine (config, exercise, launch = opts => runMachineConfig(config, opts)) {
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
                        ...detail, slot: detail.slotId
                    }});
                    const started = await runner.start();
                    const state = runner.state();
                    assert.ok(started?.accepted !== false && state.phase !== 'error', state.message);
                }
                attach().then(detail.bootCompletion.resolve, detail.bootCompletion.reject);
            }
        });
        assert.equal(mode, 'functional');
        assert.equal(request.machineView, 'controller');
        const output = () => outputOf(runner);
        const wait = async (predicate, label) => {
            const deadline = performance.now() + 30_000;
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

async function checkBbcBasic (video) {
    const config = lesson(video ? 'lesson-cpm-z80-vdp' : 'lesson-cpm-z80');
    await withMachine(config, async ({runner, request, wait, command, output}) => {
        assert.equal(request.profile, 'cpm-system');
        await wait(() => cpmPrompt.test(output()), 'the CP/M prompt');
        if (video) {
            assert.equal(request.machinePreset, 'CPM64K_TMS9918');
            assert.ok(request.widgets.some(item => item.source === 'video'));
            await wait(() => {
                const frame = runner.video();
                return frame?.signal && frame.width === 256 && frame.height === 192 && frame.mode === 'text';
            }, 'the TMS9918 text framebuffer');
        }
        const listing = await command('DIR', /BBCBASIC\s+COM/, cpmPrompt);
        assert.equal([...listing.matchAll(/BBCBASIC\s+COM/g)].length, 1);
        await command('BBCBASIC', /BBC BASIC/, basicPrompt);
        const before = video && digest(runner.video());
        await command('PRINT 7*8', /(?:^|\n)\s*56\s*(?:\n|$)/, basicPrompt);
        if (video) {
            await wait(() => digest(runner.video()) !== before, 'a new BASIC framebuffer after typed input');
        }
        await command('*BYE', /A>\s*$/, cpmPrompt);
    });
    return video ? 'BBC BASIC returned 56 and updated the 256×192 VDP frame before returning to CP/M' :
        'the serial lesson listed BBC BASIC once, evaluated an expression and returned to CP/M';
}

const cases = {
    'cpm-workbench': async () => {
        await withMachine(await catalogConfig('cpm-workbench'), async ({request, wait, command, output}) => {
            assert.equal(request.profile, 'cpm-system');
            assert.equal(request.cpmLaunch, undefined);
            await wait(() => cpmPrompt.test(output()), 'the Workbench command prompt');
            const listing = await command('DIR', /HELLO\s+COM/, cpmPrompt);
            assert.match(listing, /SIEVE\s+COM/);
            assert.match(listing, /GUIDE\s+TXT/);
            await command('TYPE GUIDE.TXT', /CP\/M WORKBENCH/, cpmPrompt);
            await command('HELLO', /Hello from CP\/M 2\.2/, cpmPrompt);
            await command('SIEVE', primes, cpmPrompt);
        });
        return 'the real CP/M shell listed its files, read the guide and ran both mounted programs';
    },
    'cpm-bbc-serial': () => checkBbcBasic(false),
    'cpm-bbc-vdp': () => checkBbcBasic(true),
    'cpm-forth': async () => {
        const config = await catalogConfig('forth-cpm');
        const source = ': double-it 2 * ;\n21 double-it . cr\n';
        await withMachine(config, async ({request, wait, command, output}) => {
            assert.equal(request.cpmLaunch, 'FORTH');
            assert.equal(new TextDecoder().decode(request.cpmFiles['PROG.FTH']), source);
            await wait(() => /(?:^|\n)\s*42\s*\n/.test(output()) && cpmPrompt.test(output()),
                'automatic Forth launch with the edited worksheet');
            await command('TYPE PROG.FTH', /21 double-it/, cpmPrompt);
        }, opts => runCpmForth(config, source, opts));
        return 'the edited Code worksheet auto-ran to 42 and was readable on drive A afterward';
    },
    'z80-acia': async () => {
        await withMachine(lesson('lesson-z80-acia-echo'), async ({runner, wait, command}) => {
            assert.equal(debugWindow.__bwMachineBoard?.why, 'library machine map');
            await wait(() => debugWindow.__benchTarget?.regs()?.pc >= 8, 'the ACIA receive loop');
            assert.equal(typeof runner.sendSerial, 'function');
            await command('ACIA function?', /(?:^|\n)ACIA function\?(?:$|\n)/);
            await command('Second line 42!', /(?:^|\n)Second line 42!(?:$|\n)/);
        });
        return 'the virtual MC6850 echoed two complete lines through the production serial bridge';
    },
    '6502-bbc-video': async () => {
        await withMachine(lesson('lesson-bbc-video-6502'), async ({runner, request, wait}) => {
            assert.ok(request.widgets.some(item => item.source === 'video' && item.config.displayAspect === 4 / 3));
            const layouts = [[640, 256], [320, 256], [160, 256], [640, 200],
                [320, 256], [160, 256], [320, 200]];
            let previous;
            for (const [mode, [width, height]] of layouts.entries()) {
                if (mode) runner.sendSerial(String(mode));
                await wait(() => {
                    const frame = runner.video();
                    if (!frame?.signal || frame.width !== width || frame.height !== height) return false;
                    const lastPixel = ((height - 1) * width + width - 5) * 4;
                    if (frame.rgba[0] !== 255 || frame.rgba[lastPixel] !== 255) return false;
                    const current = digest(frame);
                    if (current === previous) return false;
                    previous = current;
                    return true;
                }, `the rendered frame for BBC mode ${mode}`);
            }
        });
        return 'all seven programmed 6502 video modes rendered after input';
    },
    '6502-msbasic': async () => {
        await withMachine(lesson('lesson-msbasic-6502'), async ({runner, wait, output}) => {
            await wait(() => /MICROSOFT BASIC V1\.1/.test(output()) && /OK\s*$/.test(output()),
                'automatic memory and width responses and the OK prompt');
            assert.match(output(), /MEMORY SIZE\?/);
            assert.match(output(), /WIDTH\?/);
            assert.doesNotMatch(output(), /\?SN ERROR/);
            const start = output().length;
            assert.equal(typeof runner.sendBasicLine, 'function');
            runner.sendBasicLine('PRINT 7*8');
            await wait(() => /(?:^|\n)\s*56\s*(?:\n|$)/.test(output().slice(start)) && /OK\s*$/.test(output()),
                '56 from the running BASIC interpreter');
        });
        return 'the ACIA crossed both startup prompts and evaluated a fresh BASIC expression';
    }
};

const requested = process.argv.slice(2);
if (requested.some(id => !Object.hasOwn(cases, id))) {
    console.error(`Usage: node scripts/verify-8bit-machines.mjs [${Object.keys(cases).join(' | ')}] …`);
    process.exitCode = 2;
} else {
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
        globalThis.fetch = fetchNetwork;
        delete globalThis.window;
        delete globalThis.document;
        delete globalThis.requestAnimationFrame;
        delete globalThis.cancelAnimationFrame;
    }
}
