// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {applyMedia, createDebugTarget} from 'bw-board';
import {PCXT8086, PCXT8086_FIRMWARE} from 'bw-board/i8086-machine.js';
import {installFloppyDriveType} from 'bw-board/machine-media-i8086.js';
import nativeArtifacts from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json' with {type: 'json'};
import {downloadFreedosFloppy} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-guest.js';
import {activateConfig, defaultImageFetcher, sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {resolveGuestDownloads, canDownloadGuestOnWeb, downloadGuestWebArtifact} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {localFreedosVgaMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-freedos-vga.js';
import {localFloppyMedia, readLocalXtFloppy} from '../overlay/scratch-gui/src/lib/bw-machines/local-floppy.js';
import {lessonMachines} from '../overlay/scratch-gui/src/lib/bw-machines/lessons.js';
import {libraryMedia, loadLibraryFloppy, openLibraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {asciiToScancodes} from '../overlay/scratch-gui/src/lib/bw-machines/keyboard-steer.js';
import {readDosFloppyFiles, readXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {runLiveSqlite} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-live.js';
import {imgEditStarterBmp} from '../overlay/scratch-gui/src/lib/bw-machines/imgedit-dos.js';
import {grafx2StarterBmp} from '../overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js';
import {microWebIndex} from '../overlay/scratch-gui/src/lib/bw-machines/microweb-dos.js';

import {mapPattern, textPattern} from './lib/microweb-glyphs.mjs';
import {reviseAmbBook} from './prepare-machine-route-media.mjs';

const decoder = new TextDecoder();
const readRom = name => readFile(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));

async function guestDownloads (id, signal) {
    const web = canDownloadGuestOnWeb(id);
    // Use the native artifact table for entries whose publisher download is not
    // exposed to the web app. The CLI has no browser CORS restrictions.
    const invoke = async (command, {artifactId}) => {
        assert.equal(command, 'download_machine_media');
        const {bytes} = await defaultImageFetcher(nativeArtifacts[artifactId], {signal});
        return bytes;
    };
    return resolveGuestDownloads(id, [], {signal, web, invoke, artifacts: nativeArtifacts});
}

async function loadGuest (id, signal, {savedFloppy, editSource, guestFile}) {
    const entry = libraryMedia.find(item => item.id === id);
    assert.ok(entry, `Missing Machines entry for ${id}`);
    if (entry.localFloppy) {
        const file = savedFloppy && new Blob([savedFloppy]);
        const sourceFiles = !file && entry.localFloppy.prepare ? await guestDownloads(id, signal) : undefined;
        const launch = await loadLibraryFloppy(entry, file, signal, undefined, sourceFiles);
        return {launch, code: entry.codeFromFloppy?.(launch)};
    }
    if (entry.xtFirmware) {
        return {launch: {config: await openLibraryMedia(entry, {signal})}};
    }
    const [floppy, ...files] = await guestDownloads(id, signal);
    assert.ok(floppy, `Missing download inputs for ${id}`);
    if (editSource && entry.readGuestCode) return {code: await entry.readGuestCode([floppy, ...files, guestFile], signal)};
    return {launch: await entry.freedosGuest(floppy, signal, ...files, guestFile)};
}

async function startMachine (media, profile) {
    if (media.targetKind === 'i8086') {
        const externalBios = profile === 'PCXT8086_FIRMWARE';
        if (!externalBios) assert.equal(profile, 'PCXT8086');
        const rom = externalBios ? media.media.bios.bytes : await readRom('i8086-xt-bios.bin');
        const config = externalBios ? PCXT8086_FIRMWARE : PCXT8086;
        const result = await createDebugTarget('i8086', {config, rom, romAt: 0x100000 - rom.length});
        const {machine} = result.adapter;
        installFloppyDriveType(machine);
        machine.chips.fdc1.insert(0, new Uint8Array(media.bootMedia.bytes), media.bootMedia.geometry);
        machine.reset();
        return result;
    }

    assert.equal(media.targetKind, 'i80386');
    assert.ok(['freedos-vga', 'PCAT80386_EXPERIMENTAL_4M_HDD_FREEDOS_VGA'].includes(profile),
        `Unexpected 386 catalog preset ${profile}`);
    const result = await createDebugTarget(media.targetKind, {profile: 'freedos-vga'});
    const {adapter} = result;
    const {machine} = adapter;
    const applied = applyMedia({kind: media.targetKind, adapter, machine}, {
        floppy: media.bootMedia.bytes,
        ...(media.media.hdd ? {hdd: media.media.hdd.bytes} : {}),
        bios: await readRom('free-386-bochs-bios.rom'),
        'vga-rom': await readRom('free-386-vgabios-lgpl.bin')
    });
    assert.deepEqual(applied.errors, []);
    machine.reset();
    return result;
}

async function bootGuest (id, options = {}) {
    const {editSource} = options;
    const signal = AbortSignal.timeout(120_000);
    let {launch, code} = await loadGuest(id, signal, options);
    if (editSource) assert.ok(code, `Missing editable source for ${id}`);
    const source = editSource ? editSource(code.text) : code?.text;
    if (editSource) assert.notEqual(source, code.text, 'The fixture must exercise edited Code text.');
    if (code) launch = await code.rebuild(source, signal);
    return bootMedia(id, launch, signal, source);
}

async function reopenDosFloppy (id, kind, bytes) {
    const signal = AbortSignal.timeout(120_000);
    const image = new Blob([bytes]);
    const launch = kind === 'i8086' ? await readLocalXtFloppy(image, signal) :
        localFloppyMedia(localFreedosVgaMachine({floppy: {size: image.size, name: id}}), bytes);
    return bootMedia(id, launch, signal);
}

async function bootMedia (id, launch, signal, source) {
    const media = await activateConfig(launch.config, {fetcher: launch.fetcher, signal});
    const {adapter, target} = await startMachine(media, launch.config.machineConfig);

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
    const send = text => {
        for (const char of text) scan(...asciiToScancodes(char.charCodeAt(0)));
    };
    const captureFloppy = () => {
        const image = media.targetKind === 'i8086' ? adapter.machine.chips.fdc1.drives[0]?.image :
            adapter.captureFloppy();
        assert.ok(image?.length, `${id} has no boot floppy to capture.`);
        return image.slice();
    };
    const disk = () => readDosFloppyFiles(captureFloppy());
    const mouse = (dx, dy, buttons = 0) => {
        assert.ok(adapter.mouseIn({dx, dy, buttons}), `${id} rejected PS/2 mouse input.`);
        advance(35);
    };
    return {target, screen, wait, scan, send, disk, captureFloppy, source, advance, mouse};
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

function logoSquare (target) {
    const frame = target.video();
    if (frame?.width !== 640 || frame.height !== 200) return false;
    const bytes = target.readMem('mem', 0xb8000, 0x4000);
    const lit = (x, y) => Boolean(bytes[((y & 1) << 13) + (y >> 1) * 80 + (x >> 3)] & (128 >> (x & 7)));
    const left = 320;
    const right = 365;
    const top = 68;
    const bottom = 100;
    for (let x = left; x <= right; x++) if (!lit(x, top) || !lit(x, bottom)) return false;
    for (let y = top; y <= bottom; y++) if (!lit(left, y) || !lit(right, y)) return false;
    return !lit(342, 84) && !lit(366, top) && !lit(left, top - 1);
}

function logoVgaSquare (frame) {
    if (frame?.width !== 320 || frame.height !== 200) return false;
    const left = 160;
    const right = 205;
    const top = 62;
    const bottom = 100;
    const lit = (x, y) => colorAt(frame, x, y).subarray(0, 3).every(channel => channel > 240);
    for (let x = left; x <= right; x++) if (!lit(x, top) || !lit(x, bottom)) return false;
    for (let y = top; y <= bottom; y++) if (!lit(left, y) || !lit(right, y)) return false;
    return !lit(182, 81) && !lit(right + 1, top) && !lit(left, top - 1);
}

function sopwithPlane (frame, airborne) {
    if (frame?.width !== 320 || frame.height !== 200 || colorAt(frame, 250, 181)[0] <= 160) return false;
    let first = 135;
    let last = 0;
    const colored = countPixels(frame, 150, 50, 20, 85,
        (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) >= 65);
    if (colored <= 30) return false;
    for (let y = 50; y < 135; y++) {
        const row = countPixels(frame, 150, y, 20, 1, (r, g, b) => Math.max(r, g, b) - Math.min(r, g, b) >= 65);
        if (!row) continue;
        first = Math.min(first, y);
        last = y;
    }
    return last - first < 17 && (airborne ? last < 118 : first >= 124);
}

function sopwithTerrain (frame) {
    const bytesPerRow = 145 * 4;
    const pixels = new Uint8Array(64 * bytesPerRow);
    for (let row = 0; row < 64; row++) {
        const start = (115 + row) * frame.width * 4;
        pixels.set(frame.rgba.subarray(start, start + bytesPerRow), row * bytesPerRow);
    }
    return pixels;
}

function floppyBirdColors (frame) {
    if (frame?.width !== 320 || frame.height !== 200) return 0;
    const colors = new Set();
    for (let offset = 0; offset < frame.rgba.length; offset += 4) {
        const [r, g, b] = frame.rgba.subarray(offset, offset + 3);
        colors.add((r << 16) | (g << 8) | b);
    }
    return colors.size;
}

function enterMikeosShell ({wait, screen, scan}) {
    wait(() => screen().includes('Thanks for trying out MikeOS!'), 'the MikeOS startup dialog');
    scan(0x4d, 0xcd, 0x1c, 0x9c);
    wait(() => screen().trimEnd().endsWith('>'), 'the MikeOS command prompt', 10);
}

async function verifyUhex (id, kind, kib) {
    const bench = await bootGuest(id);
    bench.wait(() => bench.screen().includes('BRICKWRIGHT HEX'), 'the starter bytes in uHex');
    bench.send('43');
    bench.wait(() => bench.screen().includes('CRICKWRIGHT HEX'), 'the edited byte in uHex', 10);
    bench.scan(0x38, 0x1f, 0x9f, 0xb8);
    bench.wait(() => bench.screen().includes('File saved.'), 'the saved uHex file', 10);
    bench.scan(0x01, 0x81);
    bench.wait(() => bench.screen().includes('A:\\>'), 'the returning DOS prompt', 10);
    const bytes = bench.captureFloppy();
    assert.equal(bytes.length, kib * 1024);
    const sample = bench.disk().find(file => file.name === 'SAMPLE.BIN');
    assert.ok(sample, 'The boot floppy retained SAMPLE.BIN.');
    assert.equal(decoder.decode(sample.bytes), 'CRICKWRIGHT HEX LAB\r\n');
    const reopened = await reopenDosFloppy(`${id}-reopen`, kind, bytes);
    reopened.wait(() => reopened.screen().includes('CRICKWRIGHT HEX'), 'the edit after reboot');
    return `uHex saved byte $43 and reopened it from the ${kib} KiB floppy`;
}

function snakeRows (frame) {
    if (frame?.width !== 720 || frame.height !== 400) return [];
    const rows = [];
    for (let y = 2; y < 22; y++) {
        for (let x = 2; x < 78; x++) {
            const [r, g, b] = colorAt(frame, x * 9 + 4, y * 16 + 8);
            if (r > 120 && g > 40 && b < 110) rows.push(y);
        }
    }
    return rows;
}

function cgaHasPattern (frame, pattern, minY, maxY) {
    if (frame?.width !== 640 || frame.height !== 200) return false;
    for (let y = minY; y <= maxY; y++) {
        for (let x = 0; x <= 24; x++) {
            const matched = pattern.every((line, row) => line.every((ink, col) =>
                (frame.rgba[((y + row) * frame.width + x + col) * 4] < 128) === ink));
            if (matched) return true;
        }
    }
    return false;
}

function waitForGuestText ({wait, screen}, text, seconds = 12) {
    wait(() => screen().replace(/\s+/g, ' ').includes(text), text, seconds);
}

async function verifyEdrDos (id) {
    const prompt = 'A:\\>';
    const ready = bench => bench.screen().includes('Enhanced DR-DOS kernel 20260309') &&
        bench.screen().trimEnd().endsWith(prompt);
    const original = await bootGuest(id);
    original.wait(() => ready(original), 'the Enhanced DR-DOS shell', 240);
    const marker = 'CATALOG-WORKS';
    original.send(`echo ${marker}>PROBE.TXT\r`);
    let saved;
    original.wait(() => {
        saved = original.disk().find(file => file.name === 'PROBE.TXT')?.bytes;
        return saved?.length === marker.length + 2 && original.screen().trimEnd().endsWith(prompt);
    }, 'the file written by the shell', 20);
    assert.equal(decoder.decode(saved), marker + '\r\n');

    const reopened = await bootGuest(id, {savedFloppy: original.captureFloppy()});
    reopened.wait(() => ready(reopened), 'the shell on the reopened disk', 240);
    reopened.send('type PROBE.TXT\r');
    reopened.wait(() => reopened.screen().split('\n').includes(marker) &&
        reopened.screen().trimEnd().endsWith(prompt), 'the contents of the restored file', 20);
    return 'the EDR-DOS shell wrote a file and read it again from the reopened library floppy';
}

function waitForPrompt (bench, prompt, label, {text, seconds = 20} = {}) {
    bench.wait(() => {
        const screen = bench.screen();
        return screen.trimEnd().endsWith(prompt) && (!text || text.test(screen));
    }, label, seconds);
}

async function verifyDosSystem (id, kind, {prompt, banner, marker, listedFile = 'COMMAND.COM'}) {
    const bench = await bootGuest(id);
    const externalFirmware = libraryMedia.find(item => item.id === id)?.xtFirmware;
    waitForPrompt(bench, prompt, 'the DOS startup prompt', {text: banner, seconds: 180});
    assert.doesNotMatch(bench.screen(), /POST Error|Press the Any Key/i);
    if (externalFirmware) {
        const rom = bench.target.readMem('mem', 0xfe000, 8192);
        assert.equal(await sha256Hex(rom), externalFirmware.sha256, 'The machine mapped the catalog XT firmware.');
    }

    bench.send(`dir ${listedFile.toLowerCase()}\r`);
    const [name, extension] = listedFile.split('.');
    const listing = new RegExp(`^ *${name} +${extension} +[0-9]`, 'im');
    waitForPrompt(bench, prompt, `the ${listedFile} directory listing`, {text: listing});
    bench.send(`echo ${marker}>PROBE.TXT\r`);
    bench.wait(() => bench.disk().some(file => file.name === 'PROBE.TXT' && file.bytes.length === marker.length + 2),
        'the DOS shell write', 20);
    const saved = bench.disk().find(file => file.name === 'PROBE.TXT');
    assert.equal(decoder.decode(saved.bytes), marker + '\r\n');

    const reader = externalFirmware ? bench : await reopenDosFloppy(`${id}-reopen`, kind, bench.captureFloppy());
    waitForPrompt(reader, prompt, 'the shell ready for the file read', {text: banner, seconds: 180});
    reader.send('type PROBE.TXT\r');
    reader.wait(() => reader.screen().split('\n').includes(marker) && reader.screen().trimEnd().endsWith(prompt),
        'the exact file contents from DOS', 20);
    return externalFirmware ?
        'the pinned GLaBIOS ROM booted MS-DOS, listed COMMAND.COM, and wrote and read an exact file' :
        `the shell listed ${listedFile} and read the exact file back after the locally reopened floppy booted`;
}

function enterMinixShell (bench) {
    waitForGuestText(bench, 'Minix boot monitor', 120);
    bench.send('\x1b');
    waitForPrompt(bench, 'fd0>', 'the MINIX boot monitor prompt');
    bench.send('rootdev=fd0\r');
    waitForPrompt(bench, 'fd0>', 'the floppy root device setting', {text: /rootdev=fd0/});
    bench.send('boot\r');
    bench.wait(() => /please enter date/i.test(bench.screen()), 'the filesystem and date prompt', 120);
    assert.match(bench.screen(), /Executing in real mode/);
    assert.match(bench.screen(), /Memory size =\s+640K.*RAM disk =\s+0K/);
    bench.send('010196120000\r');
    waitForPrompt(bench, 'noname login:', 'the MINIX login prompt');
    bench.send('root\r');
    waitForPrompt(bench, '#', 'the MINIX root shell');
}

function answerElksBasic (bench, input, total) {
    waitForGuestText(bench, 'Tiles across?', 120);
    bench.send(input + '\r');
    waitForGuestText(bench, `Total tiles: ${total}`);
}

function waitForElksBuild (bench, value) {
    const buildResult = new RegExp(`^${value}$[\\s\\S]*^BUILD-ONE-OK$`, 'm');
    waitForPrompt(bench, '#', 'the completed DeSmet build and result', {text: buildResult, seconds: 180});
}

const guests = new Map([
    ['elks-basic', async () => {
        const lesson = lessonMachines('en').find(entry => entry.config.id === 'lesson-elks-basic');
        assert.ok(lesson, 'Machines publishes the ELKS BASIC lesson.');
        const signal = AbortSignal.timeout(120_000);
        const prepared = await lesson.prepare(undefined, signal);
        const original = await bootMedia('elks-basic', prepared, signal);
        answerElksBasic(original, '6', 42);
        const source = prepared.code.text.replace('A*7', 'A*8');
        assert.notEqual(source, prepared.code.text);
        const editSignal = AbortSignal.timeout(120_000);
        const edited = await bootMedia('elks-basic-edit', await prepared.code.rebuild(source, editSignal), editSignal);
        answerElksBasic(edited, '6', 48);
        assert.equal(decoder.decode(edited.disk().find(file => file.name === 'LESSON.BAS')?.bytes), source);

        const saved = edited.captureFloppy();
        const reopenSignal = AbortSignal.timeout(120_000);
        const restored = await lesson.prepare(new Blob([saved]), reopenSignal);
        assert.equal(restored.code.text, source);
        const reopened = await bootMedia('elks-basic-reopen', restored, reopenSignal);
        answerElksBasic(reopened, '7', 56);
        return 'the original BASIC worksheet returned 42, the edit returned 48, and the reopened floppy returned 56';
    }],
    ['elks-desmet', async () => {
        const edited = await bootGuest('elks-desmet-c', {editSource: source => source.replace('6 * 7', '6 * 8')});
        waitForElksBuild(edited, 48);
        assert.equal(decoder.decode(edited.disk().find(file => file.name === 'DEMO.C')?.bytes), edited.source);
        const reopened = await bootGuest('elks-desmet-c', {savedFloppy: edited.captureFloppy()});
        assert.equal(reopened.source, edited.source);
        waitForElksBuild(reopened, 48);
        return 'the ELKS compiler built and ran edited C, then recovered and rebuilt it from the saved floppy';
    }],
    ['svardos-at', async () => {
        const item = libraryMedia.find(entry => entry.id === 'svardos-installer');
        const {url, archive} = item.localFloppy;
        const signal = AbortSignal.timeout(120_000);
        const publisherZip = await downloadGuestWebArtifact({url, size: archive.size, sha256: archive.sha256}, signal);
        const launch = await loadLibraryFloppy(item, publisherZip, signal);
        const original = await bootMedia(item.id, launch, signal);
        original.wait(() => /escape|esc = quit to dos/i.test(original.screen()), 'the original installer menu', 240);
        original.send('\x1b');
        const prompt = 'A:\\>';
        waitForPrompt(original, prompt, 'the DOS prompt after leaving the installer');
        original.send('ver\r');
        waitForPrompt(original, prompt, 'the SvarCOM version', {text: /SvarCOM shell ver 2025\.1/i});
        const marker = 'SVAR-CATALOG';
        original.send(`echo ${marker}>PROBE.TXT\r`);
        waitForPrompt(original, prompt, 'the return from the shell write');
        assert.equal(decoder.decode(original.disk().find(file => file.name === 'PROBE.TXT')?.bytes), marker + '\r\n');

        const reopened = await bootGuest(item.id, {savedFloppy: original.captureFloppy()});
        reopened.wait(() => /escape|esc = quit to dos/i.test(reopened.screen()), 'the installer on the saved floppy', 240);
        reopened.send('\x1b');
        waitForPrompt(reopened, prompt, 'the DOS prompt from the reopened floppy');
        reopened.send('type PROBE.TXT\r');
        waitForPrompt(reopened, prompt, 'the exact file contents after reboot', {text: /^SVAR-CATALOG$/m});
        return 'the original installer reached SvarCOM and reopened a file written to the 1.44 MB floppy';
    }],
    ['msdos4-xt', () => verifyDosSystem('ms-dos-4.00', 'i8086', {
        prompt: 'A>', banner: /MS-DOS Version 4\.00/i, marker: 'MSDOS-XT'
    })],
    ['msdos4-at', () => verifyDosSystem('ms-dos-4.00-at', 'i80386', {
        prompt: 'A>', banner: /MS-DOS Version 4\.00/i, marker: 'MSDOS-AT'
    })],
    ['glabios-xt', () => verifyDosSystem('glabios-dos-xt', 'i8086', {
        prompt: 'A>', banner: /MS-DOS Version 4\.00/i, marker: 'GLABIOS-XT'
    })],
    ['freedos-xt', () => verifyDosSystem('freedos-xt', 'i8086', {
        prompt: 'A:\\>', banner: /FreeCom version 0\.86/i, marker: 'FREEDOS-XT', listedFile: 'FDAUTO.BAT'
    })],
    ['minix17-xt', async () => {
        const original = await bootGuest('minix-1.7');
        enterMinixShell(original);
        const marker = 'MINIX-XT PERSISTED';
        original.send(`echo ${marker} > /bwprobe.txt; sync; echo disk-ready\r`);
        waitForPrompt(original, '#', 'the flushed MINIX disk write', {text: /^disk-ready$/m});
        const reopened = await reopenDosFloppy('minix17-reopen', 'i8086', original.captureFloppy());
        enterMinixShell(reopened);
        reopened.send('cat /bwprobe.txt\r');
        waitForPrompt(reopened, '#', 'the file read from the reopened MINIX filesystem', {text: /^MINIX-XT PERSISTED$/m});
        return 'MINIX booted from the XT floppy, logged in as root, and recovered a synced file after reboot';
    }],
    ['minix20-at', async () => {
        const signal = AbortSignal.timeout(120_000);
        const item = libraryMedia.find(entry => entry.id === 'minix-2.0');
        const config = await openLibraryMedia(item, {signal});
        const bench = await bootMedia(item.id, {config}, signal);
        waitForGuestText(bench, 'Minix boot monitor', 120);
        bench.send('=');
        waitForGuestText(bench, 'login:', 120);
        assert.match(bench.screen(), /Executing in 16-bit protected mode/i);
        bench.send('root\r');
        waitForPrompt(bench, '#', 'the MINIX 2 root shell');
        bench.send('ls /\r');
        waitForPrompt(bench, '#', 'the MINIX 2 root directory', {text: /\bbin\s+etc\s+fd1\s+root\s+usr\b/});
        // MINIX uses an 80×50 text console. Its next prompt can be below row 25.
        const console = {...bench, screen: () => bench.screen(50)};
        console.send('echo BWCLI | cat\r');
        waitForPrompt(console, '#', 'the MINIX 2 pipeline result', {text: /^BWCLI$/m});
        return 'MINIX 2 booted in protected mode, listed its root directory and completed a shell pipeline';
    }],
    ['pdos-at', async () => {
        const bench = await bootGuest('pdos86-at');
        const prompt = 'A:\\]';
        waitForPrompt(bench, prompt, 'the AT PCOMM prompt', {text: /Welcome to PCOMM/, seconds: 240});
        bench.send('copy readme.txt check.txt\r');
        waitForPrompt(bench, prompt, 'the 728-byte copy', {text: /Copied 728 bytes/i});
        const files = new Map(bench.disk().map(file => [file.name, file.bytes]));
        assert.equal(files.get('CHECK.TXT')?.length, 728);
        assert.deepEqual(files.get('CHECK.TXT'), files.get('README.TXT'));
        const reopened = await bootGuest('pdos86-at', {savedFloppy: bench.captureFloppy()});
        waitForPrompt(reopened, prompt, 'the reopened AT PCOMM prompt', {text: /Welcome to PCOMM/, seconds: 240});
        reopened.send('type check.txt\r');
        waitForPrompt(reopened, prompt, 'the copied file read after reopening the AT floppy',
            {text: /If this scrolled by too fast, try:/});
        const restored = reopened.disk().find(file => file.name === 'CHECK.TXT');
        assert.deepEqual(restored?.bytes, files.get('README.TXT'));
        return 'PCOMM copied a 728-byte file and read the byte-exact copy after reopening it from the PDOS/86 AT entry';
    }],
    ['gwbasic', async () => {
        const worksheet = await bootGuest('gwbasic-dos');
        worksheet.wait(() => /GW-BASIC RESULT +91\b/.test(worksheet.screen()), 'the original BASIC worksheet');
        const editSource = source => source.replace('20 FOR I=1 TO 6', '20 FOR I=1 TO 7');
        const edited = await bootGuest('gwbasic-dos', {editSource});
        edited.wait(() => /GW-BASIC RESULT +140\b/.test(edited.screen()), 'the edited BASIC worksheet');
        let files;
        edited.wait(() => {
            files = new Map(edited.disk().map(file => [file.name, decoder.decode(file.bytes)]));
            return files.get('RESULT.TXT')?.split('\x1a')[0].trim() === '140';
        }, 'the worksheet output file', 10);
        assert.equal(files.get('PROG.BAS').replace(/\r\n/g, '\n'), edited.source);
        const reopened = await reopenDosFloppy('gwbasic-reopen', 'i8086', edited.captureFloppy());
        reopened.wait(() => /GW-BASIC RESULT +140\b/.test(reopened.screen()), 'the edited worksheet after reboot');
        return 'changing the loop changed 91 to 140, saved the result, and reran the edited worksheet after reboot';
    }],
    ['amb', async () => {
        const book = await readRom('brickwright-manual.amb');
        const visitArticle = async (bytes, heading) => {
            const bench = await bootGuest('amb-reader', {guestFile: new Blob([bytes])});
            bench.wait(() => bench.screen().includes('Disks and saved work'), 'the help index');
            bench.send('\t\r');
            bench.wait(() => bench.screen().includes(heading), 'the linked workshop article', 10);
            bench.send('\x1b');
            bench.wait(() => bench.screen().includes('Disks and saved work') &&
                !bench.screen().includes(heading), 'the help index after Escape', 10);
        };
        await visitArticle(book, 'Floppy Workshop');
        await visitArticle(reviseAmbBook(book), 'Floppy Workshop Revised');
        return 'the real AMB reader navigated the original and revised books, then returned to each index';
    }],
    ['microweb', async () => {
        const index = microWebIndex.join('\n').replace('OFFLINE ATLAS', 'CUSTOM ATLAS');
        const {target, wait, send, screen} = await bootGuest('microweb-dos', {guestFile: new Blob([index])});
        const waitPattern = (pattern, label, minY = 22, maxY = 100, seconds = 12) =>
            wait(() => cgaHasPattern(target.video(), pattern, minY, maxY), label, seconds);
        waitPattern(textPattern('CUSTOM ATLAS', 2, true), 'the rendered offline index', 22, 100, 120);
        send('\t');
        waitPattern(textPattern('file://A:/MAP.HTM', 1), 'the selected map link', 184, 192);
        send('\r');
        waitPattern(textPattern('FLOPPY MAP', 2, true), 'the map heading');
        waitPattern(mapPattern, 'the three blocks inside the decoded GIF', 35, 125);
        send('\t');
        waitPattern(textPattern('file://A:/INDEX.HTM', 1), 'the selected backlink', 184, 192);
        send('\r');
        waitPattern(textPattern('CUSTOM ATLAS', 2, true), 'the index after following the backlink');
        send('\x1b');
        wait(() => target.video()?.mode === 3 && screen().includes('A:\\>'), 'the returning DOS prompt', 12);
        return 'the guest rendered the uploaded HTML, followed a local link in both directions, decoded its GIF in CGA, and returned to DOS';
    }],
    ['relay-room', async () => {
        const bench = await bootGuest('relay-room-dos');
        waitForGuestText(bench, 'Read the lamp', 120);
        for (const [command, response] of [
            ['take jumper', 'Taken.'],
            ['north', 'Two test posts'],
            ['examine relay', 'The lamp is dark.'],
            ['put jumper in relay', 'The relay clicks.'],
            ['save', 'Default is'],
            ['', 'Ok.']
        ]) {
            bench.send(command + '\r');
            waitForGuestText(bench, response);
        }
        let saved;
        bench.wait(() => {
            saved = bench.disk().find(file => file.name === 'RELAY.QZL')?.bytes;
            return saved?.length > 12;
        }, 'the story save file', 10);
        assert.equal(decoder.decode(saved.subarray(0, 4)), 'FORM');
        assert.equal(decoder.decode(saved.subarray(8, 12)), 'IFZS');

        const reopened = await reopenDosFloppy('relay-reopen', 'i8086', bench.captureFloppy());
        waitForGuestText(reopened, 'Read the lamp', 120);
        for (const [command, response] of [
            ['restore', 'Default is'],
            ['', 'Ok.'],
            ['examine relay', 'The relay is closed.'],
            ['inventory', 'empty handed.']
        ]) {
            reopened.send(command + '\r');
            waitForGuestText(reopened, response);
        }
        return 'Frotz wrote a Quetzal save and restored the closed relay and inventory after reboot';
    }],
    ['edrdos-xt', () => verifyEdrDos('edr-dos-xt')],
    ['edrdos-at', () => verifyEdrDos('edr-dos-at')],
    ['tinyasm', async () => {
        const message = 'Assembled by TinyASM in DOS!';
        const bench = await bootGuest('tinyasm-dos', {editSource: source => source.replace('Hello from the XT!', message)});
        bench.wait(() => bench.screen().includes(message) && bench.screen().includes('A:\\>'), 'the assembled COM output');
        const files = new Map(bench.disk().map(file => [file.name, Buffer.from(file.bytes)]));
        for (const name of ['HELLO.ASM', 'HELLO.LST']) assert.ok(files.get(name)?.includes(message), name);
        const expected = Buffer.concat([Buffer.from('ba0c01b409cd21b8004ccd21', 'hex'), Buffer.from(message + '\r\n$')]);
        assert.deepEqual(files.get('HELLO.COM'), expected);
        const reopened = await reopenDosFloppy('tinyasm-reopen', 'i8086', bench.captureFloppy());
        reopened.wait(() => reopened.screen().includes(message) && reopened.screen().includes('A:\\>'), 'the rebuilt COM after reboot');
        return 'edited Assembly produced the exact COM file and ran again on the reopened XT floppy';
    }],
    ['uhex-xt', () => verifyUhex('uhex-dos-xt', 'i8086', 720)],
    ['uhex-at', () => verifyUhex('uhex-dos', 'i80386', 1200)],
    ['zmiy', async () => {
        const {target, wait, scan, screen, advance} = await bootGuest('zmiy');
        let rows;
        wait(() => (rows = snakeRows(target.video())).length >= 3, 'the CGA snake');
        const before = Math.max(...rows);
        scan(0xe0, 0x50, 0xe0, 0xd0);
        wait(() => {
            const next = snakeRows(target.video());
            return next.length >= 3 && Math.max(...next) > before;
        }, 'the snake turning down', 15);
        const hasPauseDialog = expected => {
            const frame = target.video();
            return frame?.width === 720 && frame.height === 400 &&
                (countPixels(frame, 245, 110, 230, 85, (r, g, b) => r > 120 && g > 120 && b > 120) > 500) === expected;
        };
        scan(0x19, 0x99);
        wait(() => hasPauseDialog(true), 'the pause dialog', 15);
        advance(800);
        assert.ok(hasPauseDialog(true));
        scan(0x1c, 0x9c);
        wait(() => hasPauseDialog(false), 'the resumed game', 15);
        scan(0x01, 0x81);
        wait(() => screen().includes('Zmiy v0.85.2') && screen().includes('A:\\>'), 'the returning DOS prompt', 25);
        return 'the original CGA game turned, paused, resumed and returned to FreeDOS';
    }],
    ['sudoku86', async () => {
        const {target, wait, scan, disk} = await bootGuest('sudoku86');
        wait(() => {
            const frame = target.video();
            return frame?.width === 320 && frame.height === 200 &&
                countPixels(frame, 90, 17, 189, 162, (r, g, b) => r + g + b > 200) > 1000;
        }, 'the VGA puzzle grid');
        scan(0x08, 0x88);
        wait(() => {
            const frame = target.video();
            if (frame?.width !== 320 || frame.height !== 200) return false;
            const [r, g, b] = colorAt(frame, 37, 131);
            return r > 95 && r > g && b < 55;
        }, 'the highlighted digit 7', 12);
        scan(0x3f, 0xbf);
        let saved;
        wait(() => {
            saved = disk().find(file => file.name === 'SUDOKU86.SAV')?.bytes;
            return saved?.length === 163;
        }, 'the saved Sudoku puzzle', 10);
        assert.equal(saved[0], 7);
        const cells = Buffer.from(saved).subarray(1);
        assert.equal(cells.length, 81 * 2);
        assert.ok(cells.some(byte => byte !== 0), 'The save holds a populated grid.');
        return 'digit 7 was selected on VGA and F5 wrote the 81-cell guest save';
    }],
    ['pdos-xt', async () => {
        const {wait, screen, send} = await bootGuest('pdos86');
        const prompt = () => /A:\\\]\s*$/.test(screen());
        wait(() => /Welcome to PCOMM/.test(screen()) && prompt(), 'the PCOMM prompt', 240);
        send('dir\r');
        wait(() => /README[.]TXT +728/i.test(screen()) && prompt(), 'the PDOS directory listing', 20);
        send('type readme.txt\r');
        wait(() => screen().includes('If this scrolled by too fast, try:') && prompt(), 'the file contents and shell prompt', 20);
        return 'the original PCOMM guest listed and read its 728-byte README from the XT floppy';
    }],
    ['logo', async () => {
        const {target, wait} = await bootGuest('berkeley-logo-dos', {editSource: source => source.replace('square 60', 'square 45')});
        wait(() => logoSquare(target), 'the edited 45-unit square on CGA');
        return 'edited Logo source drew a four-sided 45-unit square with a blank center';
    }],
    ['logo53', async () => {
        const archive = process.env.BW_LOGO53_ARCHIVE;
        assert.ok(archive, 'Set BW_LOGO53_ARCHIVE to the original Berkeley Logo blogo.exe.');
        const signal = AbortSignal.timeout(120_000);
        const entry = libraryMedia.find(item => item.id === 'berkeley-logo53-dos');
        const floppy = await downloadFreedosFloppy('120m', signal);
        const launch = await entry.freedosGuest(floppy, signal, new Blob([await readFile(archive)]));
        const {target, screen, wait, send, disk} = await bootMedia(entry.id, launch, signal);
        wait(() => /Berkeley Logo version 5[.]3/i.test(screen()), 'the Logo 5.3 banner');
        send('print sum 40 2\r');
        wait(() => /^42$/m.test(screen()), 'the arithmetic result');
        send('to bwtest\rprint product 7 11\rend\rbwtest\r');
        wait(() => /^77$/m.test(screen()), 'the user-defined procedure result');
        send('save "bwtest.lgo\r');
        wait(() => {
            const saved = disk().find(file => file.name === 'BWTEST.LGO');
            return saved && /to bwtest[\s\S]*print product 7 11[\s\S]*end/i.test(decoder.decode(saved.bytes));
        }, 'the saved Logo procedure on the boot floppy');
        send('cs repeat 4 [fd 45 rt 90] ht\r');
        wait(() => logoVgaSquare(target.video()), 'the four sides of a 45-unit square on VGA', 15);
        return 'the original 5.3 guest booted, evaluated arithmetic, ran a defined procedure, saved it and drew a square';
    }],
    ['sopwith', async () => {
        const {target, wait, scan} = await bootGuest('sopwith-dos');
        wait(() => sopwithPlane(target.video(), false), 'the CGA flight scene on the ground');
        const before = sopwithTerrain(target.video());
        scan(0x2d);
        try {
            wait(() => sopwithTerrain(target.video()).some((byte, i) => byte !== before[i]), 'terrain scrolling after X', 12);
        } finally {
            scan(0xad);
        }
        scan(0x33);
        try {
            wait(() => sopwithPlane(target.video(), true), 'the plane lifting after comma', 15);
        } finally {
            scan(0xb3);
        }
        return 'PC/XT keyboard input scrolled the CGA terrain and flew the plane';
    }],
    ['floppybird', async () => {
        const {target, wait, scan} = await bootGuest('floppybird');
        wait(() => floppyBirdColors(target.video()) === 18, 'the VGA title screen');
        const sky = colorAt(target.video(), 7, 50).join(',');
        scan(0x0e, 0x8e);
        wait(() => {
            const frame = target.video();
            return floppyBirdColors(frame) === 18 && colorAt(frame, 7, 50).join(',') !== sky;
        }, 'the recolored title screen', 10);
        scan(0x39, 0xb9);
        wait(() => floppyBirdColors(target.video()) === 27, 'the gameplay frame after Space', 10);
        return 'the publisher floppy booted, changed its VGA palette and entered gameplay';
    }],
    ['mikeos', async () => {
        const original = await bootGuest('mikeos-4.7');
        enterMikeosShell(original);
        original.send('copy lines.bin saved.bin\r');
        original.wait(() => original.screen().includes('File copied successfully'), 'the MikeOS file copy', 10);
        const files = original.disk();
        const saved = files.find(file => file.name === 'SAVED.BIN');
        assert.equal(saved?.bytes.length, 179);
        assert.deepEqual(saved.bytes, files.find(file => file.name === 'LINES.BIN')?.bytes);
        const reopened = await bootGuest('mikeos-4.7', {savedFloppy: original.captureFloppy()});
        enterMikeosShell(reopened);
        reopened.send('size saved.bin\r');
        reopened.wait(() => reopened.screen().includes('Size (in bytes) is: 179'), 'the saved file after reboot', 10);
        return 'the guest copied a file and read its size after reopening the saved floppy';
    }],
    ['mikeos-basic', async () => {
        const runLesson = (bench, total) => {
            bench.wait(() => bench.screen().includes('Tiles across?'), 'the BASIC input prompt');
            bench.send('6\r');
            bench.wait(() => bench.screen().includes(`Total tiles: ${total}`), 'the BASIC result', 10);
        };
        runLesson(await bootGuest('mikeos-basic'), 42);
        const edited = await bootGuest('mikeos-basic', {editSource: source => source.replace('A * 7', 'A * 9')});
        runLesson(edited, 54);
        const saved = edited.disk().find(file => file.name === 'AUTORUN.BAS');
        assert.ok(saved, 'The boot floppy retained AUTORUN.BAS.');
        assert.equal(decoder.decode(saved.bytes), edited.source);
        const reopened = await bootGuest('mikeos-basic', {savedFloppy: edited.captureFloppy()});
        assert.equal(reopened.source, edited.source);
        runLesson(reopened, 54);
        return 'the edited worksheet changed 42 to 54 and retained its source and behavior after reopening';
    }],
    ['tpasm', async () => {
        const {wait, screen, disk} = await bootGuest('tpasm-dos', {editSource: source => source.replace('#$2A', '#$2B')});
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
        const {target, wait, scan, disk} = await bootGuest('dojs-dos', {editSource: source => source.replace('var squareX = 32;', 'var squareX = 88;')});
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
        const bench = await bootGuest('grafx2-dos', {guestFile: new Blob([grafx2StarterBmp()])});
        bench.wait(() => {
            const frame = bench.target.video();
            if (frame?.width !== 320 || frame.height !== 200) return false;
            const [r, g] = colorAt(frame, 11, 11);
            return r > 80 && r < 165 && r === g && colorAt(frame, 257, 164)[2] > 160;
        }, 'the GrafX2 editing surface and palette');
        checkPointer(bench, 'GrafX2 pointer redraw');
        return 'the 320×200 editor opened the supplied BMP and redrew its PS/2 cursor';
    }]
]);

const requested = process.argv.slice(2);
if (requested.some(id => !guests.has(id))) {
    console.error(`Usage: node scripts/verify-dos-guests.mjs [${[...guests.keys()].join(' | ')}] …`);
    process.exitCode = 2;
} else {
    const available = [...guests.keys()].filter(id => id !== 'logo53' || process.env.BW_LOGO53_ARCHIVE);
    const selection = requested.length ? [...new Set(requested)] : available;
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
