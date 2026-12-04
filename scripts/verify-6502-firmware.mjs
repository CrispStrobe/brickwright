// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {catalogConfig, runCases, withMachine} from './machine-cli-harness.mjs';
import {createLibraryAceKim} from '../overlay/scratch-gui/src/lib/bw-machines/ace-kim-library.js';
import {createLibraryKim1TinyBasic, libraryMedia, readTaliRecoverySource} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createTaliWorksheetCode, runTaliRecovery} from '../overlay/scratch-gui/src/lib/bw-machines/tali-recovery.js';

const itemFor = id => {
    const item = libraryMedia.find(entry => entry.id === id);
    assert.ok(item, `Missing Machines entry ${id}.`);
    return item;
};
const taliId = 'tali-forth-65c02';
const ok = /(?:^| {2,})ok *$/m;

function checkPixels (frame, width, height, gray) {
    assert.equal(frame.width, width);
    assert.equal(frame.height, height);
    assert.equal(frame.rgba.length, width * height * 4);
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            const offset = (y * width + x) * 4;
            const value = gray(x, y);
            const {rgba} = frame;
            assert.ok(rgba[offset] === value && rgba[offset + 1] === value &&
                rgba[offset + 2] === value && rgba[offset + 3] === 255, `Wrong pixel at (${x}, ${y})`);
        }
    }
}

async function checkAnimation () {
    const centers = [15, 37, 59, 81];
    const config = await catalogConfig('6502-animation');
    await withMachine(config, async ({runner, request, wait}) => {
        assert.ok(request.widgets.some(widget => widget.source === 'video'));
        const sequence = [];
        let publication;
        await wait(() => {
            const frame = runner.video();
            if (!frame?.signal || frame.frame === publication) return false;
            publication = frame.frame;
            const index = centers.findIndex(x => frame.rgba[(26 * 100 + x) * 4] === 255);
            if (index < 0 && !sequence.length && !frame.rgba.some((value, i) => i % 4 !== 3 && value)) return false;
            assert.notEqual(index, -1, 'Published frame is missing its diamond.');
            checkPixels(frame, 100, 64, (x, y) => Math.abs(x - centers[index]) + Math.abs(y - 31) <= 5 ? 255 : 0);
            if (sequence.length) assert.equal(index, (sequence.at(-1) + 1) % centers.length);
            sequence.push(index);
            return sequence.length === 8;
        }, 'two complete published animation loops');
    });
    return 'all pixels matched eight consecutive guest framebuffer publications';
}

async function checkTali () {
    const config = await catalogConfig(taliId);
    await withMachine(config, async ({runner, wait, command, output}) => {
        await wait(() => /Type 'bye' to exit/.test(output()), 'the Tali Forth welcome');
        await command('decimal', ok);
        await command(': square dup * ;', ok);
        await command('7 square . cr', /7 square \. cr 49 *\n/);
        await command(': square dup * 1 + ;', ok);
        await command('7 square . cr', /7 square \. cr 50 *\n/);
        await command(': pixel >r 64 * + 12288 + r> swap c! ;', ok);
        await command(': checker 32 0 do 64 0 do i j + 1 and 255 * i j rot pixel loop loop ;', ok);
        await command('checker', ok);
        await command('0 0 85 pixel', ok);
        await wait(() => runner.video()?.rgba[0] === 85, 'the edited grayscale pixel');
        checkPixels(runner.video(), 64, 32, (x, y) => x === 0 && y === 0 ? 85 : ((x + y) % 2) * 255);
    });
    return 'the real ACIA accepted a redefined word and a complete grayscale drawing program';
}

async function checkTaliWorksheet () {
    const config = await catalogConfig(taliId);
    const signal = AbortSignal.timeout(30_000);
    const original = await readTaliRecoverySource(itemFor(taliId), signal);
    const code = createTaliWorksheetCode(config, original, 'Recovery worksheet');
    // Keep the command and its receipt synchronized, as an edited Code worksheet would.
    assert.match(original, /: anchor 42 ;/);
    const edited = original.replace(': anchor 42 ;', ': anchor 43 ;').replace('expect: 42', 'expect: 43');
    const {taliRecovery} = code.rebuild(edited, signal);
    await withMachine(config, async ({runner, request, output}) => {
        assert.deepEqual(request.taliRecovery, taliRecovery);
        assert.equal(await runTaliRecovery(runner, request.taliRecovery, () => true), true);
        assert.match(output(), /Data stack underflow/);
        assert.match(output(), /Undefined word or invalid number/);
        assert.match(output(), /anchor \. cr 43 *\n/);
    }, opts => runMachineConfig(config, {...opts, taliRecovery}));
    return 'the edited worksheet recovered from both Forth errors and returned its new anchor value';
}

async function checkTinyBasic () {
    const item = itemFor('kim1-tiny-basic');
    const session = await createLibraryKim1TinyBasic(item, 'en', AbortSignal.timeout(60_000), {runSample: true});
    let transcript = '';
    const unsubscribe = session.subscribe(text => { transcript = text; });
    const check = async (command, expected) => {
        assert.equal(session.send(command), true);
        const deadline = performance.now() + 15_000;
        while (!expected.test(transcript) && performance.now() < deadline) await delay(8);
        assert.match(transcript, expected);
    };
    try {
        assert.match(transcript, /TOTAL42\r?\n+>\s*$/);
        await check('10 LET A=7', /10 LET A=7[\r\n]+>\s*$/);
        await check('RUN', /TOTAL49[\r\n]+>\s*$/);
        await check('INPUT A', /[\r\n]\?\s*$/);
        await check('8', /\?\s*8[\r\n]+>\s*$/);
        await check('PRINT A+1', /[\r\n]9[\r\n]+>\s*$/);
    } finally {
        unsubscribe();
        session.dispose();
    }
    assert.equal(session.send('RUN'), false);
    return 'the downloaded Total sample ran, accepted a listing edit, and processed numeric input';
}

async function checkAce () {
    const guest = await createLibraryAceKim('en', {signal: AbortSignal.timeout(30_000)});
    const display = () => guest.lcd.text.join('\n');
    const key = (index, expected) => {
        guest.pressKey(index);
        guest.run(100_000);
        assert.match(display(), expected);
    };
    guest.run(1_300_000);
    assert.match(display(), /ESC TO START/);
    key(16, /\$0800: \$00/); // ESC
    key(17, /INS/);
    key(5, /\$0800: \$05/);
    key(19, /\$0800: \$5A/); // A
    key(0, /\$07FF/); // Left
    key(11, /\$0800: \$5A/); // Right
    assert.equal(guest.read(0x0800), 0x5a);
    guest.reset();
    guest.run(1_300_000);
    assert.match(display(), /ESC TO START/);
    return 'both pinned ROMs booted and real keypad writes reached RAM and the LCD';
}

await runCases('scripts/verify-6502-firmware.mjs', {
    '6502-animation': checkAnimation,
    'tali-forth': checkTali,
    'tali-recovery': checkTaliWorksheet,
    'kim1-tiny-basic': checkTinyBasic,
    'ace-kim': checkAce
});
