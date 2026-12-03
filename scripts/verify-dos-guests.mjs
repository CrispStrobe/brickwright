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
import {imgEditStarterBmp} from '../overlay/scratch-gui/src/lib/bw-machines/imgedit-dos.js';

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
    const mouse = (dx, dy, buttons = 0) => {
        assert.ok(adapter.mouseIn({dx, dy, buttons}), `${id} rejected PS/2 mouse input.`);
        advance(35);
    };
    return {target, screen, wait, scan, disk, advance, mouse};
}

const colorAt = (frame, x, y) => {
    const offset = (y * frame.width + x) * 4;
    return frame.rgba.subarray(offset, offset + 3);
};

function countPixels (frame, x, y, width, height, matches) {
    let count = 0;
    for (let row = y; row < y + height; row++) {
        for (let col = x; col < x + width; col++) {
            if (matches(...colorAt(frame, col, row))) count++;
        }
    }
    return count;
}

function checkPointer (bench, label) {
    for (const [dx, dy] of [[32, 24], [-32, -24]]) {
        const {target, mouse, wait} = bench;
        const frame = target.video();
        const previous = frame.rgba.slice();
        mouse(dx, dy);
        wait(() => {
            const next = target.video();
            if (next?.width !== frame.width || next.height !== frame.height) return false;
            let changed = 0;
            for (let at = 0; at < previous.length; at += 4) {
                if (previous[at] !== next.rgba[at] || previous[at + 1] !== next.rgba[at + 1] ||
                    previous[at + 2] !== next.rgba[at + 2]) changed++;
            }
            return changed >= 6 && changed <= 800;
        }, label, 8);
    }
}

// The starter is an uncompressed 8-bit BMP. ImgEdit saves the same bitmap
// with RLE8, so compare decoded colors rather than file sizes or palette indices.
function imgEditPixels (bitmap) {
    const width = 24;
    assert.deepEqual([bitmap.readInt32LE(18), bitmap.readInt32LE(22), bitmap.readUInt16LE(28)], [width, width, 8]);
    const offset = bitmap.readUInt32LE(10);
    const palette = 14 + bitmap.readUInt32LE(14);
    const compression = bitmap.readUInt32LE(30);
    let indices;
    if (compression === 0) {
        indices = bitmap.subarray(offset, offset + width * width);
        assert.equal(indices.length, width * width);
    } else {
        assert.equal(compression, 1, 'Expected BI_RLE8.');
        indices = new Uint8Array(width * width);
        let x = 0;
        let y = 0;
        for (let at = offset; at + 1 < bitmap.length;) {
            const count = bitmap[at++];
            const value = bitmap[at++];
            if (count === 0 && value === 1) break;
            if (count === 0 && value === 0) { x = 0; y++; continue; }
            if (count === 0 && value === 2) {
                assert.ok(at + 1 < bitmap.length, 'Truncated RLE8 delta.');
                x += bitmap[at++];
                y += bitmap[at++];
                continue;
            }
            const length = count || value;
            assert.ok(y < width && x + length <= width, 'RLE8 run outside the bitmap.');
            const output = y * width + x;
            if (count) indices.fill(value, output, output + length);
            else {
                assert.ok(at + length <= bitmap.length, 'Truncated RLE8 literal pixels.');
                indices.set(bitmap.subarray(at, at + length), output);
                at += length + (length & 1);
            }
            x += length;
        }
    }
    return Array.from(indices, index => {
        const color = palette + index * 4;
        assert.ok(color + 3 < offset, 'Bitmap index outside the palette.');
        return bitmap.readUIntLE(color, 3);
    });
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
    }],
    ['opengem', async () => {
        const bench = await bootGuest('opengem');
        bench.wait(() => {
            const frame = bench.target.video();
            if (frame?.width !== 640 || frame.height !== 480) return false;
            const dark = (r, g, b) => r < 80 && g < 80 && b < 80;
            const menu = countPixels(frame, 10, 0, 172, 16, dark);
            const floppy = countPixels(frame, 552, 26, 79, 33, dark);
            return menu >= 110 && menu < 1500 && floppy >= 90 && floppy < 900 &&
                countPixels(frame, 45, 355, 480, 76, dark) > 350;
        }, 'the OpenGEM desktop');
        // Wait through the guest's transition to a partial CPU plane-write mask.
        for (let tick = 0; tick < 70; tick++) bench.advance(100);
        assert.equal(bench.target.video()?.height, 480, 'The live desktop must keep producing VGA frames.');
        checkPointer(bench, 'OpenGEM pointer redraw');
        return 'the live 640×480 desktop repainted its pointer in both directions';
    }],
    ['alice', async () => {
        const {screen, wait, scan} = await bootGuest('alice-pascal');
        wait(() => /writeln\s*\(6\s*\*\s*7\)/i.test(screen()), 'the Pascal lesson editor');
        scan(0x3b, 0xbb);
        wait(() => /^\s*42\s*$/m.test(screen()), 'the Pascal result after F1', 10);
        return 'F1 ran the original Pascal lesson and printed 42';
    }],
    ['gifsicle', async () => {
        const {wait, screen, disk} = await bootGuest('gifsicle-dos');
        wait(() => /^DEMO\.GIF ready$/m.test(screen()), 'the completed GIF build');
        const animation = disk().find(file => file.name === 'DEMO.GIF');
        assert.ok(animation, 'The guest saved DEMO.GIF.');
        const bytes = Buffer.from(animation.bytes);
        assert.equal(bytes.toString('ascii', 0, 6), 'GIF89a');
        assert.deepEqual([bytes.readUInt16LE(6), bytes.readUInt16LE(8)], [24, 16]);
        const centiseconds = [];
        for (let at = 0; at + 7 < bytes.length; at++) {
            if (bytes[at] === 0x21 && bytes[at + 1] === 0xf9 && bytes[at + 2] === 4) {
                centiseconds.push(bytes.readUInt16LE(at + 4));
            }
        }
        assert.deepEqual(centiseconds, [8, 24]);
        return 'the guest generated a 24×16 GIF with 80ms and 240ms frames';
    }],
    ['imgedit', async () => {
        const {target, wait, mouse, scan, disk} = await bootGuest('imgedit-dos');
        const preview = (white, count) => {
            const frame = target.video();
            if (frame?.width !== 320 || frame.height !== 200) return false;
            const match = white ? (r, g, b) => r > 240 && g > 240 && b > 240 :
                (r, g, b) => r > 8 && r < 240 && r === g && r === b;
            return countPixels(frame, 227, 77, 24, 24, match) === count;
        };
        wait(() => preview(false, 13) && preview(true, 0), 'the starter bitmap preview');
        let x = 0;
        let y = 0;
        for (let step = 1; step <= 32; step++) {
            const nextX = Math.round(-65 * step / 32);
            const nextY = Math.round(-48 * step / 32);
            mouse(nextX - x, nextY - y);
            x = nextX;
            y = nextY;
        }
        mouse(0, 0, 1);
        wait(() => preview(true, 1), 'the edited white pixel', 10);
        mouse(0, 0);
        // Alt+S saves the guest bitmap on the boot floppy.
        scan(0x38, 0x1f, 0x9f, 0xb8);
        const original = Buffer.from(imgEditStarterBmp());
        let saved;
        wait(() => {
            const entry = disk().find(file => file.name === 'DOT.BMP');
            if (!entry || entry.bytes.length < 54) return false;
            const candidate = Buffer.from(entry.bytes);
            if (candidate.toString('ascii', 0, 2) !== 'BM' ||
                candidate.length < candidate.readUInt32LE(2) || candidate.equals(original)) return false;
            saved = candidate;
            return true;
        }, 'the complete edited bitmap on disk', 10);
        const priorPixels = imgEditPixels(original);
        const savedPixels = imgEditPixels(saved);
        const changes = [];
        for (const [index, color] of priorPixels.entries()) {
            if (savedPixels[index] !== color) changes.push([color, savedPixels[index]]);
        }
        assert.deepEqual(changes, [[0, 0xfcfcfc]]);
        return 'PS/2 input painted a single pixel and saved it in DOT.BMP';
    }],
    ['grafx2', async () => {
        const bench = await bootGuest('grafx2-dos');
        bench.wait(() => {
            const frame = bench.target.video();
            if (frame?.width !== 320 || frame.height !== 200) return false;
            const [r, g] = colorAt(frame, 11, 11);
            return r > 80 && r < 165 && r === g && colorAt(frame, 257, 164)[2] > 160;
        }, 'the GrafX2 editing surface and palette');
        checkPointer(bench, 'GrafX2 pointer redraw');
        return 'the 320×200 editor displayed its starter and redrew its PS/2 cursor';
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
