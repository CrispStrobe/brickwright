// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {resolveGuestDownloads} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {readXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createWdeMachine, createWdeSampleDisk} from '../overlay/scratch-gui/src/lib/bw-machines/wde-dos.js';

const rom = name => readFileSync(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));
const decode = new TextDecoder();
function readSample(bytes) {
    const sample = readXkimFatImage(bytes).find(file => file.name === 'SAMPLE.TXT');
    assert.ok(sample, 'FAT12 image has SAMPLE.TXT');
    return decode.decode(sample.bytes);
}

// BW_WDE_LIVE=1 node --test test/wde-headless.test.mjs
test('WDe edits the nested FAT12 file and reopens it after a cold boot', {
    skip: process.env.BW_WDE_LIVE !== '1' && 'requires pinned FreeDOS and WDe downloads',
    timeout: 240_000
}, async context => {
    const bios = rom('free-386-bochs-bios.rom');
    const vga = rom('free-386-vgabios-lgpl.bin');
    const [floppy, archive] = await resolveGuestDownloads('wde-dos', [], {web: true});
    const {config, fetcher} = await createWdeMachine(floppy, undefined, archive);
    let launch;
    await runMachineConfig(config, {fetcher, dispatch: detail => { launch = detail; }});
    assert.equal(launch.kind, 'i80386');
    assert.equal(launch.machinePreset, 'freedos-vga');
    assert.ok(launch.widgets.some(widget => widget.source === 'video'), 'launch declares a Controller screen');

    let nextFrame;
    const globals = {
        window: new EventTarget(),
        document: {baseURI: 'http://localhost/'},
        requestAnimationFrame: callback => { nextFrame = callback; return 1; },
        cancelAnimationFrame: () => { nextFrame = undefined; }
    };
    for (const [name, value] of Object.entries(globals)) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {value, configurable: true, writable: true});
        context.after(() => {
            if (previous) Object.defineProperty(globalThis, name, previous);
            else delete globalThis[name];
        });
    }

    async function boot(bytes) {
        const runner = createDebugRunner({
            targetKind: launch.kind,
            bootMedia: {...launch, slot: launch.slotId, bytes, i80386Media: {bios, 'vga-rom': vga}}
        });
        try {
            await runner.start();
            assert.equal(runner.state().phase, 'running', runner.state().message);
            return runner;
        } catch (error) {
            runner.destroy();
            throw error;
        }
    }

    const screen = () => {
        const bytes = globalThis.window.__benchTarget.readMem('mem', 0xb8000, 8000);
        return Array.from({length: 50}, (_, row) => String.fromCharCode(
            ...Array.from({length: 80}, (_, col) => bytes[(row * 80 + col) * 2] || 32)).trimEnd()).join('\n');
    };
    function pump(runner) {
        assert.equal(typeof nextFrame, 'function', runner.state().message);
        nextFrame();
    }
    function waitFor(runner, expected, limit = 4000) {
        for (let frame = 0; frame < limit; frame++) {
            const output = screen();
            if (expected.test(output)) return output;
            pump(runner);
        }
        assert.match(screen(), expected);
    }
    function key(runner, codes) {
        for (const code of codes) {
            runner.keyIn(code);
            for (let frame = 0; frame < 3; frame++) pump(runner);
        }
    }
    const enter = [0x1c, 0x9c];
    function openSample(runner, firstLetter) {
        waitFor(runner, /BRICKWRT/);
        for (let sector = 1; sector <= 3; sector++) key(runner, [0xe0, 0x51, 0xe0, 0xd1]);
        waitFor(runner, /SAMPLE/);
        key(runner, enter);
        waitFor(runner, new RegExp(firstLetter + 'RICKWRIGHT FAT'));
    }

    const runner = await boot(launch.bytes);
    let saved;
    try {
        const output = waitFor(runner, /F7-Save/);
        const menuRow = output.split('\n').findIndex(line => line.includes('F7-Save'));
        const video = runner.video();
        assert.ok(menuRow >= 42);
        assert.ok(video.height >= 8 * (menuRow + 1), 'the framebuffer includes the bottom menu');
        const menuPixels = video.rgba.subarray(menuRow * 8 * video.width * 4, (menuRow + 1) * 8 * video.width * 4);
        const firstPixel = menuPixels.subarray(0, 3);
        assert.ok(menuPixels.some((byte, index) => index % 4 < 3 && byte !== firstPixel[index % 4]),
            'the bottom menu has visible foreground pixels');
        context.diagnostic(`WDe drew its menu in a ${video.width} × ${video.height} framebuffer.`);
        openSample(runner, 'B');
        key(runner, [0x0f, 0x8f]); // Tab to ASCII editing.
        key(runner, [0x2a, 0x2e, 0xae, 0xaa]); // Shift+C
        waitFor(runner, /CRICKWRIGHT FAT/);
        key(runner, [0x41, 0xc1]); // F7
        waitFor(runner, /Finished Writing to Disk/);
        key(runner, enter);
        waitFor(runner, /F7-Save/);
        key(runner, [0x01, 0x81]); // Escape
        waitFor(runner, /Quit/);
        key(runner, [0x15, 0x95]); // Y
        waitFor(runner, /^A:\\>$/m);
        saved = runner.captureFloppy();
        assert.equal(saved.length, 1200 * 1024);
        const nested = readXkimFatImage(saved).find(file => file.name === 'LAB.IMG');
        assert.ok(nested, 'exported floppy has the nested disk');
        assert.equal(readSample(nested.bytes), 'CRICKWRIGHT FAT LAB\r\n');
        assert.equal(readSample(createWdeSampleDisk()), 'BRICKWRIGHT FAT LAB\r\n');
    } finally {
        runner.destroy();
    }

    const reopened = await boot(saved);
    try {
        openSample(reopened, 'C');
        context.diagnostic('A fresh FreeDOS boot reopened CRICKWRIGHT FAT LAB from the exported floppy.');
    } finally {
        reopened.destroy();
    }
});
