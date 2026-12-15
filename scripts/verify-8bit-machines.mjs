// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {runCpmForth} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {catalogConfig, debugWindow, lesson, runCases, withMachine} from './machine-cli-harness.mjs';

const cpmPrompt = /A>\s*$/;
const basicPrompt = /(?:^|\n)>\s*$/;
const primes = /(?:^|\n)2 3 5 7 11 13 17 19 23 29 31 37 41 43 47(?:\s|$)/;
const digest = frame => createHash('sha256').update(frame.rgba).digest('hex');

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

async function checkSteamboat (variant) {
    const config = await catalogConfig(`steamboat-willie-${variant}`);
    const frames = new Set();
    await withMachine(config, async ({runner, request, wait}) => {
        assert.equal(request.slotId, 'rom');
        assert.ok(request.sdImage?.length > 512, 'the ROM launch must receive the companion SD image');
        assert.ok(request.widgets.some(item => item.source === 'video' && item.name === '100 × 64'));
        assert.equal(request.machineConfig6502.chips.find(chip => chip.kind === 'framebuffer')?.nmi, true);
        await wait(() => {
            const frame = runner.video();
            if (!frame?.signal || frame.width !== 100 || frame.height !== 64) return false;
            // Ignore the solid startup screen and observe more than one distinct rendered image.
            const pixels = frame.rgba;
            if (!pixels.some((level, index) => index % 4 === 0 && level !== pixels[0])) return false;
            frames.add(digest(frame));
            return frames.size >= 3;
        }, 'three distinct, non-uniform 100 × 64 movie frames');
    });
    return 'the catalog ROM and SD image produced three distinct frames for the Controller video widget';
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
    '6502-steamboat-original': () => checkSteamboat('original'),
    '6502-steamboat-extra-bw': () => checkSteamboat('extra-bw'),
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

await runCases('scripts/verify-8bit-machines.mjs', cases);
