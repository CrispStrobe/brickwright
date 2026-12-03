// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applyMedia, createDebugTarget} from 'bw-board';
import {activateConfig} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {resolveGuestDownloads, canDownloadGuestOnWeb} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {libraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {readDosFloppyFiles, readXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {runLiveSqlite} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-live.js';

const decoder = new TextDecoder();
const readRom = name => readFile(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));

async function bootGuest (id, editSource) {
    const entry = libraryMedia.find(item => item.id === id);
    assert.ok(entry && canDownloadGuestOnWeb(id), `Missing hosted media for ${id}`);
    const signal = AbortSignal.timeout(120_000);
    const [floppy, ...files] = await resolveGuestDownloads(id, [], {signal, web: true});
    let launch;
    if (editSource) {
        const code = await entry.readGuestCode(floppy, ...files);
        const source = editSource(code.text);
        assert.notEqual(source, code.text, 'The fixture must exercise edited Code text.');
        launch = await code.rebuild(source, signal);
    } else {
        launch = await entry.freedosGuest(floppy, signal, ...files);
    }
    const media = await activateConfig(launch.config, {fetcher: launch.fetcher, signal});
    assert.equal(media.targetKind, 'i80386');
    assert.equal(launch.config.machineConfig, 'freedos-vga');
    const {adapter, target} = await createDebugTarget(media.targetKind, {profile: launch.config.machineConfig});
    const {machine} = adapter;
    const applied = applyMedia({kind: media.targetKind, adapter, machine}, {
        floppy: media.bootMedia.bytes,
        ...(media.media.hdd ? {hdd: media.media.hdd.bytes} : {}),
        bios: await readRom('free-386-bochs-bios.rom'),
        'vga-rom': await readRom('free-386-vgabios-lgpl.bin')
    });
    assert.deepEqual(applied.errors, []);
    machine.reset();

    const advance = ms => adapter.advanceNs(ms * 1_000_000);
    const screen = (rows = 25) => {
        const bytes = target.readMem('mem', 0xb8000, rows * 160);
        return Array.from({length: rows}, (_, row) => {
            const chars = Array.from({length: 80}, (_, col) => bytes[(row * 80 + col) * 2] || 32);
            return String.fromCharCode(...chars).trimEnd();
        }).join('\n');
    };
    const wait = (predicate, label, seconds = 120) => {
        for (let tick = 0; tick < seconds * 10; tick++) {
            advance(100);
            if (predicate()) return;
        }
        const {width, height, unsupported} = target.video() || {};
        const tail = screen().replace(/[^\x20-\x7e\n]/g, ' ').split('\n').map(line => line.trimEnd())
            .filter(Boolean).slice(-8).join('\n');
        assert.fail(`${id} did not reach ${label} in ${seconds}s of guest time (${unsupported || `${width}×${height}`}):\n${tail}`);
    };
    const scan = (...bytes) => {
        for (const byte of bytes) {
            target.keyIn(byte);
            advance(50);
        }
    };
    const disk = () => readDosFloppyFiles(adapter.captureFloppy());
    return {target, screen, wait, scan, disk, advance};
}

const guests = new Map([
    ['tpasm', async () => {
        const {wait, screen, disk} = await bootGuest('tpasm-dos', source => source.replace('#$2A', '#$2B'));
        wait(() => /^PROG\.HEX ready$/m.test(screen()), 'the assembler completion');
        const hex = disk().find(file => file.name === 'PROG.HEX');
        assert.ok(hex, 'The guest wrote PROG.HEX.');
        assert.equal(decoder.decode(hex.bytes), ':07020000A200A92B951000DC\r\n:00000001FF\r\n');
        return 'edited 6502 source assembled to the expected Intel HEX';
    }],
    ['sqlite', async () => {
        const {target, wait, screen, advance} = await bootGuest('sqlite-dos');
        wait(() => /^sqlite>\s*$/m.test(screen()), 'the SQLite prompt');
        assert.match(screen(), /heat\|19\nlight\|54/);
        const runner = {
            readMem: target.readMem.bind(target),
            keyIn: target.keyIn.bind(target),
            state: () => ({phase: 'running'})
        };
        const options = {isCurrent: () => true, delay: async ms => advance(ms), timeoutMs: 5000};
        await runLiveSqlite(runner, "UPDATE readings SET value=37 WHERE id=2;\nSELECT sum(value) FROM readings WHERE sensor='light';", options);
        assert.match(screen(), /^61$/m);
        await runLiveSqlite(runner, 'SELECT value FROM readings WHERE id=2;', options);
        assert.match(screen(), /^37$/m);
        return 'the same SQLite session returned the updated total and retained the row';
    }],
    ['ldebug', async () => {
        const {wait, screen, scan} = await bootGuest('ldebug-dos');
        wait(() => /(?:^|\n)-\s*$/.test(screen()), 'the debugger prompt');
        for (const char of 'g 103\r') scan(...asciiToScancodes(char.charCodeAt(0)));
        wait(() => /AX=002A[^\n]*\n[^\n]*IP=0103/i.test(screen()), 'the original branch exercise breakpoint', 10);
        return 'keyboard input ran the sample to AX=002A and IP=0103';
    }],
    ['wde', async () => {
        const {wait, screen, scan, disk} = await bootGuest('wde-dos');
        const text = () => screen(50);
        wait(() => /BRICKWRT/.test(text()) && /F7-Save/.test(text()), 'the 50-row disk editor');
        const extendedKey = key => scan(0xe0, key, 0xe0, key | 0x80);
        // Ctrl+Home opens the boot sector. Three page turns reach the root entry.
        scan(0x1d);
        extendedKey(0x47);
        scan(0x9d);
        wait(() => /BRICKWRT/.test(text()), 'the boot sector', 5);
        for (let page = 0; page < 3; page++) extendedKey(0x51);
        wait(() => /SAMPLE/.test(text()), 'the SAMPLE entry', 5);
        scan(0x1c, 0x9c);
        wait(() => /BRICKWRIGHT FAT/.test(text()), 'the sample data', 5);
        // Tab selects ASCII. Shift+C edits its first byte, and F7 writes it.
        scan(0x0f, 0x8f, 0x2a, 0x2e, 0xae, 0xaa);
        wait(() => /CRICKWRIGHT FAT/.test(text()), 'the edited byte', 5);
        scan(0x41, 0xc1);
        wait(() => /Finished Writing to Disk/.test(text()), 'the disk write', 5);
        const lab = disk().find(file => file.name === 'LAB.IMG');
        assert.ok(lab, 'The boot floppy retained LAB.IMG.');
        const sample = readXkimFatImage(lab.bytes).find(file => file.name === 'SAMPLE.TXT');
        assert.ok(sample, 'The nested disk retained SAMPLE.TXT.');
        assert.equal(decoder.decode(sample.bytes), 'CRICKWRIGHT FAT LAB\r\n');
        return 'the nested FAT12 file contains the exact saved edit';
    }],
    ['dojs', async () => {
        const {target, wait, scan, disk} = await bootGuest('dojs-dos', source => source.replace('var squareX = 32;', 'var squareX = 88;'));
        const square = (present, absent) => {
            const frame = target.video();
            if (frame?.width !== 320 || frame.height !== 240) return false;
            const color = x => [...frame.rgba.subarray((46 * 320 + x) * 4, (46 * 320 + x) * 4 + 3)].join(',');
            return color(present) === '0,255,0' && color(absent) === '0,0,0';
        };
        wait(() => square(96, 160), 'the edited Mode X frame');
        scan(0x39, 0xb9);
        wait(() => square(160, 96), 'the relocated square', 10);
        wait(() => disk().find(file => file.name === 'FRAME.BMP')?.bytes.length > 2000, 'the BMP write', 10);
        const bmp = Buffer.from(disk().find(file => file.name === 'FRAME.BMP').bytes);
        assert.equal(bmp.toString('ascii', 0, 2), 'BM');
        assert.deepEqual([bmp.readInt32LE(18), bmp.readInt32LE(22), bmp.readUInt16LE(28)], [320, 240, 8]);
        return 'the edited VGA sketch accepted Space and saved its 320×240 BMP';
    }]
]);

const requested = process.argv.slice(2);
if (requested.some(id => !guests.has(id))) {
    console.error(`Usage: node scripts/verify-dos-guests.mjs [${[...guests.keys()].join(' | ')}] …`);
    process.exitCode = 2;
} else {
    const selection = requested.length ? [...new Set(requested)] : [...guests.keys()];
    for (const id of selection) {
        try {
            console.log(`Starting ${id}`);
            const result = await guests.get(id)();
            console.log(`PASS ${id}: ${result}`);
        } catch (error) {
            process.exitCode = 1;
            console.error(`FAIL ${id}: ${error.stack || error}`);
        }
    }
}
