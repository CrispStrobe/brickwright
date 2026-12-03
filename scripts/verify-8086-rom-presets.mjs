// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {virtual8086Presets, graphics8086Presets, i8086RomPreset} from
    '../overlay/scratch-gui/src/lib/bw-machines/machine-config.js';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {debugWindow, runCases, withMachine} from './machine-cli-harness.mjs';

const read = (address, count) => debugWindow.__benchTarget.readMem('mem', address, count);
const textAt = (offset, columns) => String.fromCharCode(...read(0xb8000 + offset, columns * 2)
    .filter((_, index) => index % 2 === 0));
const readColor = (frame, x, y) => frame.rgba.slice((y * frame.width + x) * 4, (y * frame.width + x) * 4 + 4).join(',');
const colorsAt = (frame, points) => points.map(([x, y]) => readColor(frame, x, y));

function expectDisplay (runner, device) {
    assert.equal(runner.i8086MediaIo?.display, device);
    assert.equal(typeof runner.video, 'function');
}

async function expectStripes ({runner, wait}, device, width, height, period, firstGroup) {
    expectDisplay(runner, device);
    let stripe;
    await wait(() => {
        const frame = runner.video();
        if (frame?.width !== width || frame.height !== height) return false;
        stripe = colorsAt(frame, firstGroup.map(x => [x, 0]));
        const finalGroup = Math.floor(width / period) * period - period;
        return new Set(stripe).size === firstGroup.length &&
            firstGroup.every((x, index) => readColor(frame, finalGroup + x, height - 1) === stripe[index]);
    }, `the ${width}×${height} ${device} stripe pattern`);
    const frame = runner.video();
    for (const y of [0, 1, 2, 3, height - 2, height - 1]) {
        for (const x of [0, period, Math.floor(width / period) * period - period]) {
            assert.deepEqual(colorsAt(frame, firstGroup.map(dx => [x + dx, y])), stripe);
        }
    }
}

async function keyboardEcho ({runner, wait}, offset) {
    expectDisplay(runner, 'cga');
    await wait(() => {
        const frame = runner.video();
        return frame?.mode === 3 && Boolean(debugWindow.__benchTarget.regs()?.flags & 0x200);
    }, 'the CGA display and enabled keyboard interrupt');
    const text = 'hi there';
    for (const char of text) {
        for (const byte of asciiToScancodes(char.charCodeAt(0))) runner.keyIn(byte);
    }
    await wait(() => textAt(offset, text.length) === text, 'all eight keystrokes on the CGA screen');
}

async function timerTicks ({runner, wait}, address) {
    expectDisplay(runner, 'cga');
    const ticks = () => {
        const [low, high] = read(address, 2);
        return low | high << 8;
    };
    const previous = ticks();
    await wait(() => ticks() > previous && parseInt(textAt(0x8c, 4), 16) === ticks(), 'live timer digits on CGA');
}

const verify = {
    'cga-demo': async ({runner, wait}) => {
        expectDisplay(runner, 'cga');
        const banner = '8086 PC/XT - CGA text ready';
        await wait(() => textAt(0, banner.length) === banner && runner.video()?.mode === 3, 'the CGA text banner');
        assert.equal(read(0xb8001, 1)[0], 0x1f);
        const frame = runner.video();
        assert.equal(frame.width, 720);
        assert.equal(frame.height, 400);
        const firstCell = Array.from({length: 9 * 16}, (_, pixel) => [pixel % 9, Math.floor(pixel / 9)]);
        assert.equal(new Set(colorsAt(frame, firstCell)).size, 2, 'the first glyph has foreground and background pixels');
    },
    'cga-gfx-demo': session => expectStripes(session, 'cga', 320, 200, 4, [0, 1, 2, 3]),
    'vga-demo': async ({runner, wait}) => {
        expectDisplay(runner, 'vga');
        const rows = Array.from({length: 200}, (_, y) => [0, y]);
        await wait(() => {
            const frame = runner.video();
            return frame?.mode === 0x13 && frame.width === 320 && frame.height === 200 &&
                new Set(colorsAt(frame, rows)).size >= 128 && read(0xa0000 + 320 * 200 - 1, 1)[0] === 199;
        }, 'the complete mode 13h palette sweep');
        const frame = runner.video();
        assert.deepEqual(colorsAt(frame, rows), colorsAt(frame, rows.map(([, y]) => [319, y])));
    },
    'hercules-demo': session => expectStripes(session, 'hercules', 720, 348, 8, [0, 4]),
    'ega-demo': session => expectStripes(session, 'ega', 320, 200, 8, [0, 1, 2, 3, 4, 5, 6, 7]),
    'serial-monitor': async ({runner, wait, output, command}) => {
        assert.equal(runner.i8086MediaIo?.serial, true);
        await wait(() => /8086 serial shell.*\n>\s*$/.test(output()), 'the serial shell prompt');
        await command('Hello XT!', /Hello XT!/);
        await command('Next line 42', /Next line 42/);
    },
    'keyboard-demo': session => keyboardEcho(session, 0),
    'desk-demo': async session => {
        await timerTicks(session, 0x502);
        await keyboardEcho(session, 0x140);
        await timerTicks(session, 0x502);
    },
    'blink-demo': async ({runner, wait}) => {
        assert.equal(runner.i8086MediaIo?.gpio, true);
        const portB = () => runner.outputs().find(item => String(item.port).toUpperCase() === 'B')?.value;
        await wait(() => Number.isInteger(portB()) && portB() !== 0, 'the GPIO ROM driving port B');
        const value = portB();
        await wait(() => Number.isInteger(portB()) && portB() !== value, 'a second GPIO value from the ROM');
    },
    'timer-demo': session => timerTicks(session, 0x500)
};
const cases = Object.fromEntries([...graphics8086Presets, ...virtual8086Presets].map(([title, id, profile]) =>
    [id, async () => {
        const {config, options} = i8086RomPreset(title, id, profile);
        await withMachine(config, async session => {
            assert.equal(session.request.profile, profile);
            assert.equal(session.request.slotId, 'rom');
            await verify[id](session);
        }, opts => runMachineConfig(config, {...opts, ...options}));
        return title;
    }]));

await runCases('scripts/verify-8086-rom-presets.mjs', cases);
