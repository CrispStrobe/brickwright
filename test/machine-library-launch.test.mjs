// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {readLibraryFloppy} from '../overlay/scratch-gui/src/lib/bw-machines/local-floppy.js';
import {readFreedosGuestPackage} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-guest.js';
import {readFileSync} from 'node:fs';
import {balancedFrom} from './helpers/js-scope.mjs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {basicProfileCompatible, codeLanguageRoutes, gwBasicProfile} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {compiledBasicTarget, crispBasicEmTargets} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {fromMediaManifest} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createAlicePascalMachine} from '../overlay/scratch-gui/src/lib/bw-machines/alice-pascal.js';
import {KIM1_PASCAL_TARGET} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js';
import {libraryLicenseUrl, libraryMedia, loadLibraryFloppy, localizedMedia, openLibraryMedia, saveLibraryPlayer}
    from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {localAtBiosMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-freedos-vga.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

test('Pico Logo catalog rows fetch checksum-verified flash and launch into Controller', async t => {
    const bytes = Uint8Array.of(0x55, 0x46, 0x32);
    const sha256 = await sha256Hex(bytes);
    let mangleFirmware = false;
    for (const name of ['hello', 'parcel']) {
        const item = libraryMedia.find(entry => entry.id === `pico-logo-${name}`);
        assert.ok(item);
        assert.equal(item.machine, 'rp2040js');
        assert.match(item.revision, /^[a-f0-9]{40}$/);
        assert.match(libraryLicenseUrl(item), /pico-logo-rp2040\/NOTICES[.]md$/);
        assert.ok(localizedMedia(item, 'de').summary);
        const directory = `/CrispStrobe/brickwright-media-lab/${item.revision}/projects/pico-logo-rp2040/`;
        const fetch = t.mock.method(globalThis, 'fetch', async url => {
            const request = new URL(url);
            assert.equal(request.origin, 'https://raw.githubusercontent.com');
            assert.equal(request.search, '');
            assert.equal(request.hash, '');
            if (request.pathname === directory + name + '.json') return Response.json({
                title: item.title, machine: item.machine, boot: true, license: item.license,
                program: {kind: 'uf2', console: 'uart0', lineEnding: 'lf'},
                slots: {flash: {url: name + '.uf2', sha256}}
            });
            assert.equal(request.pathname, directory + name + '.uf2');
            return new Response(mangleFirmware ? Uint8Array.of(0) : bytes);
        });
        const config = await openLibraryMedia(item);
        await runMachineConfig(config, {controllerConsole: true, dispatch: detail => {
            assert.equal(detail.kind, 'rp2040js');
            assert.equal(detail.slotId, 'flash');
            assert.equal(detail.profile, 'uf2');
            assert.equal(detail.machineView, 'controller');
            assert.equal(detail.picoConvertEol, true);
            assert.deepEqual(detail.bytes, bytes);
        }});
        mangleFirmware = true;
        await assert.rejects(runMachineConfig(config, {
            dispatch: () => assert.fail('damaged firmware reached the runner')
        }), /flash: sha256 mismatch/);
        mangleFirmware = false;
        fetch.mock.restore();
    }
});

test('ordinary RP2040 flash imports retain the raw terminal line ending mode', async () => {
    const config = fromMediaManifest({
        title: 'Pico UART', machine: 'rp2040js', slots: {flash: 'example.uf2'}
    });
    await runMachineConfig(config, {
        fetcher: async () => ({bytes: Uint8Array.of(0x55)}),
        dispatch: detail => assert.equal(detail.picoConvertEol, undefined)
    });
});

test('the Tali Forth catalog localizes its pinned recovery worksheet without changing the boot media', () => {
    const item = libraryMedia.find(entry => entry.id === 'tali-forth-65c02');
    assert.equal(item.machine, 'eater6502');
    assert.equal(item.wiredExample, 'eater6502-bench');
    assert.match(item.romHash, /^[a-f0-9]{64}$/);
    for (const [locale, title] of [['en', 'Recovery worksheet'], ['de', 'Übung zur Fehlerbehebung']]) {
        const localized = localizedMedia(item, locale);
        assert.equal(localized.supportSource.title, title);
        assert.match(localized.supportSource.url,
            /^https:\/\/github\.com\/CrispStrobe\/brickwright-media-lab\/blob\/[a-f0-9]{40}\/projects\/tali-forth-65c02\/samples\/recovery\.fs$/);
        assert.equal(localized.romHash, item.romHash);
        assert.equal(localized.wiredExample, item.wiredExample);
    }
});

test('the night-light browser gate inspects the complete bounded part element', () => {
    const source = readFileSync(new URL('../scripts/verify-machine-library-launch.mjs', import.meta.url), 'utf8');
    const start = source.indexOf("await night.waitForFunction(() => Boolean(document.querySelector('[data-part-id]')");
    assert.ok(start >= 0, 'the actual replacement-board predicate remains identifiable');
    const args = balancedFrom(source, source.indexOf('(', start), '(', ')');
    const run = parts => new Function('document', `return (${args.slice(1, -1)})();`)({
        querySelector: () => parts[0] || null,
        querySelectorAll: () => parts
    });
    const prefix = '<div data-part-id="board" data-layout="' + 'x'.repeat(500) + '">';
    assert.equal(run([{outerHTML: prefix + '<span>STM32F030</span></div>'}]), true,
        'valid board identity after a long layout attribute must remain visible to the gate');
    assert.equal(run([{outerHTML: prefix + '<span>Arduino Uno</span></div>'}]), false);
    assert.equal(run([]), false, 'an absent replacement board cannot qualify');
});

test('partcl launch sends its 80186 variant and mounted script to the live runner', async () => {
    const baseUrl = 'https://example.test/projects/tcl-dos/';
    const executable = Uint8Array.of(0x4d, 0x5a);
    const script = new TextEncoder().encode('puts [* 6 7]\n');
    const config = fromMediaManifest({
        machine: 'i8086', program: {kind: 'dos', variant: '80186', args: '-i'},
        slots: {exe: 'TCL.EXE'}, mount: {'prog.tcl': 'samples/demo.tcl'}
    }, {baseUrl});
    let seen;
    const opts = {dispatch: detail => {
        seen = detail;
        detail.bootCompletion.resolve();
    }, awaitBoot: true, fetcher: async ref => {
        assert.ok(ref.url.startsWith(baseUrl));
        return {bytes: ref.url.endsWith('TCL.EXE') ? executable : script};
    }};
    await runMachineConfig(config, opts);
    assert.equal(seen.slotId, 'exe');
    assert.equal(seen.dosVariant, '80186');
    assert.equal(seen.dosArgs, '-i');
    assert.equal(seen.bytes, executable);
    assert.equal(seen.dosFiles.get('PROG.TCL'), script);
    await assert.rejects(runMachineConfig(config, {...opts, dispatch: detail =>
        detail.bootCompletion.reject(new Error('boot failed'))}), /boot failed/);
});

test('uBASIC Run replaces only the declared guest source for that launch', async () => {
    const baseUrl = 'https://example.test/ubasic/';
    const exe = Uint8Array.of(0x4d, 0x5a);
    const original = new TextEncoder().encode('10 PRINT 42\r\n');
    const config = fromMediaManifest({
        machine: 'i8086', program: {kind: 'dos', variant: '80186'},
        slots: {exe: 'UBASIC.EXE'}, mount: {'PROG.BAS': 'demo.bas'}
    }, {baseUrl});
    const options = {fetcher: ref => ({bytes: ref.url.endsWith('/demo.bas') ? original : exe})};
    await runMachineConfig(config, {...options,
        dosSource: {name: 'PROG.BAS', text: '10 PRINT 54'},
        dispatch: detail => {
            assert.equal(detail.dosVariant, '80186');
            assert.deepEqual(detail.bytes, exe);
            assert.equal(new TextDecoder().decode(detail.dosFiles.get('PROG.BAS')), '10 print 54\n');
        }
    });
    await assert.rejects(runMachineConfig(config, {...options,
        dosSource: {name: 'OTHER.BAS', text: '10 PRINT 54'},
        dispatch: () => assert.fail('an undeclared source reached the debugger')
    }), /does not declare this program file/);
    await runMachineConfig(config, {...options,
        dispatch: detail => assert.deepEqual(detail.dosFiles.get('PROG.BAS'), original)
    });
});

test('Start 386 runs the bundled BIOS as the boot slot without requiring any disk', async () => {
    const config = localAtBiosMachine();
    assert.deepEqual(config.bootOrder, ['bios']);
    const bytes = new Uint8Array(0x10000);
    await runMachineConfig(config, {
        fetcher: async ref => {
            assert.match(ref.url, /free-386-bochs-bios\.rom$/);
            return {bytes};
        },
        awaitBoot: true,
        dispatch: detail => {
            assert.equal(detail.slotId, 'bios');
            assert.equal(detail.kind, 'i80386');
            assert.equal(detail.widgets[0].name, 'AT VGA');
            assert.equal(detail.bytes, bytes);
            detail.bootCompletion.resolve();
        }
    });
});

test('ALICE requires the exact FreeDOS 1.4 boot media before fetching guest files', async () => {
    await assert.rejects(createAlicePascalMachine(new Blob()), /Choose 120m\/x86BOOT.img/);
    await assert.rejects(createAlicePascalMachine(new Blob([new Uint8Array(1228800)])), /floppy checksum differs/);
    await assert.rejects(createAlicePascalMachine(new Blob([new Uint8Array(23624258)])), /ZIP checksum differs/);
});

test('OpenGEM is an on-demand 80386 guest with linked desktop and mouse sources', async () => {
    const item = libraryMedia.find(item => item.id === 'opengem');
    assert.equal(item.machine, 'i80386');
    assert.equal(item.license, 'GPL-2.0-or-later');
    assert.match(libraryLicenseUrl(item), /OPENGEM7-RC3[/]LICENSE[.]TXT$/);
    assert.equal(item.supportSource.title, 'CuteMouse');
    await assert.rejects(item.freedosGuest(new Blob([new Uint8Array(1228800)])), /floppy checksum differs/);
});

test('8086 floppy launch reports attachment failures and retains its declared controller display', async () => {
    const geometry = {cylinders: 80, heads: 2, sectors: 9, bytesPerSector: 512};
    const config = fromMediaManifest({
        machine: 'i8086', machineConfig: 'PCXT8086',
        slots: {floppy: {url: 'local-media:floppy', geometry}},
        widgets: [{name: 'PC CGA', type: 'simplevga', source: 'video'}]
    });
    const bytes = new Uint8Array(720 * 1024);
    const opts = {fetcher: async () => ({bytes}), awaitBoot: true};
    await runMachineConfig(config, {...opts, dispatch: detail => {
        assert.equal(detail.kind, 'i8086');
        assert.equal(detail.slotId, 'floppy');
        assert.equal(detail.bytes, bytes);
        assert.deepEqual(detail.geometry, geometry);
        assert.equal(detail.widgets[0].name, 'PC CGA');
        detail.bootCompletion.resolve();
    }});
    await assert.rejects(runMachineConfig(config, {...opts, dispatch: detail =>
        detail.bootCompletion.reject(new Error('floppy controller unavailable'))}), /floppy controller unavailable/);
});

test('Zmiy requires the XT FreeDOS boot image and the local game archive', async () => {
    const item = libraryMedia.find(item => item.id === 'zmiy');
    assert.equal(item.machine, 'i8086');
    assert.equal(item.license, 'BSD-2-Clause');
    assert.match(item.guestPackage.url, /v0[.]85[.]2/);
    await assert.rejects(item.freedosGuest(new Blob([new Uint8Array(1228800)])), /720k/);
});

test('Sudoku86 supports a local AT floppy, game and PS/2 mouse driver', async () => {
    const item = libraryMedia.find(item => item.id === 'sudoku86');
    assert.equal(item.machine, 'i80386');
    assert.equal(item.license, 'BSD-2-Clause');
    assert.match(item.guestPackage.url, /v1[.]0[.]3/);
    assert.equal(item.supportSource.title, 'CuteMouse');
    assert.equal(item.guestPackage.localOnly, true);
    assert.equal(item.guestFile.required, true);
    assert.equal(item.guestFile.optionalWithDownloads, true);
    await assert.rejects(item.freedosGuest(new Blob([new Uint8Array(720 * 1024)])), /120m/);
});

test('FreeDOS guest packages verify the archive and extract only the declared members', async () => {
    const archive = new JSZip();
    archive.file('game/start.exe', Uint8Array.of(1, 2, 3));
    archive.file('game/readme.txt', 'not requested');
    const bytes = await archive.generateAsync({type: 'uint8array'});
    const file = new Blob([bytes]);
    const release = {
        title: 'Test guest 1.0', name: 'Test guest', size: file.size, sha256: await sha256Hex(bytes),
        directory: 'game', files: ['start.exe']
    };
    assert.deepEqual(await readFreedosGuestPackage(file, release), [
        {name: 'START.EXE', bytes: Uint8Array.of(1, 2, 3)}
    ]);
    assert.deepEqual(await readFreedosGuestPackage(file, {...release, directory: '', files: ['game/start.exe']}), [
        {name: 'START.EXE', bytes: Uint8Array.of(1, 2, 3)}
    ]);
    await assert.rejects(readFreedosGuestPackage(new Blob([new Uint8Array(file.size)]), release), /checksum differs/);
    await assert.rejects(readFreedosGuestPackage(file, {...release, files: ['missing.exe']}), /missing missing[.]exe/);
});

test('PDOS/86 verifies the local 360 KiB image before opening the XT and Controller', async () => {
    const item = libraryMedia.find(item => item.id === 'pdos86');
    assert.equal(item.machine, 'i8086');
    assert.equal(item.license, 'CC0-1.0');
    assert.match(libraryLicenseUrl(item), /readme[.]txt$/);
    const descriptor = item.localFloppy;
    assert.equal(descriptor.url, 'https://www.pdos.org/flop360.img');
    await assert.rejects(readLibraryFloppy(new Blob(), item), /360 KiB/);
    const bytes = new Uint8Array(360 * 1024);
    const file = new Blob([bytes]);
    await assert.rejects(readLibraryFloppy(file, item), /checksum differs/);

    const synthetic = {...descriptor, sha256: await sha256Hex(bytes)};
    const {config, fetcher} = await readLibraryFloppy(file, {...item, localFloppy: synthetic});
    assert.equal(config.machineConfig, 'PCXT8086');
    await runMachineConfig(config, {fetcher, awaitBoot: true, dispatch: detail => {
        assert.equal(detail.kind, 'i8086');
        assert.equal(detail.slotId, 'floppy');
        assert.deepEqual(detail.geometry, {cylinders: 40, heads: 2, sectors: 9, bytesPerSector: 512});
        assert.deepEqual(detail.bytes, bytes);
        assert.equal(detail.widgets[0].source, 'video');
        detail.bootCompletion.resolve();
    }});
});

test('PDOS/86 downloads pinned Media Lab bytes and prefers an explicit local override', async t => {
    const item = libraryMedia.find(entry => entry.id === 'pdos86');
    const bytes = new Uint8Array(360 * 1024);
    const local = new Blob([bytes]);
    const sample = {...item, localFloppy: {...item.localFloppy, sha256: await sha256Hex(bytes),
        bootSectorSha256: await sha256Hex(bytes.subarray(0, 512))}};
    let downloaded = bytes;
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/pdos86/flop360.img`);
        return new Response(downloaded);
    });
    const {config, fetcher} = await loadLibraryFloppy(sample);
    assert.equal(config.machineConfig, 'PCXT8086');
    assert.deepEqual((await fetcher(config.slots.floppy)).bytes, bytes);
    assert.equal(fetch.mock.callCount(), 1);
    await loadLibraryFloppy(sample, local);
    assert.equal(fetch.mock.callCount(), 1);
    downloaded = bytes.slice();
    downloaded[1000] = 42;
    await assert.rejects(loadLibraryFloppy(sample), /sha256 mismatch/);
});

test('PDOS/86 AT mounts the same verified floppy through the clock-equipped profile', async () => {
    const xt = libraryMedia.find(item => item.id === 'pdos86');
    const at = libraryMedia.find(item => item.id === 'pdos86-at');
    assert.equal(at.machine, 'i80386');
    assert.deepEqual(at.localFloppy, xt.localFloppy);
    const bytes = new Uint8Array(360 * 1024);
    const sample = {...at, localFloppy: {...at.localFloppy, sha256: await sha256Hex(bytes)}};
    const {config, fetcher} = await readLibraryFloppy(new Blob([bytes]), sample);
    assert.equal(config.machineConfig, 'freedos-vga');
    assert.equal(config.bios.kind, 'bochs-lgpl');
    await runMachineConfig(config, {fetcher, awaitBoot: true, dispatch: detail => {
        assert.equal(detail.kind, 'i80386');
        assert.equal(detail.slotId, 'floppy');
        assert.deepEqual(detail.geometry, {cylinders: 40, heads: 2, sectors: 9, bytesPerSector: 512});
        assert.deepEqual(detail.bytes, bytes);
        assert.equal(detail.widgets[0].source, 'video');
        detail.bootCompletion.resolve();
    }});
});

test('PDOS/86 reopens an edited local floppy on either profile and rejects a different boot sector', async t => {
    const fetch = t.mock.method(globalThis, 'fetch', assert.fail);
    const original = new Uint8Array(360 * 1024);
    original.set([0x55, 0xaa], 510);
    const bootSectorSha256 = await sha256Hex(original.subarray(0, 512));
    const saved = original.slice();
    saved[1000] = 42;

    for (const id of ['pdos86', 'pdos86-at']) {
        const item = libraryMedia.find(entry => entry.id === id);
        assert.equal(item.localFloppy.bootSectorSha256,
            'b923053746c439da30c1c652e89dc97440e71f8ccc22d6923fa3338b4371d039');
        const fixture = {...item, localFloppy: {...item.localFloppy, bootSectorSha256, sha256: await sha256Hex(original)}};
        const {config, fetcher} = await loadLibraryFloppy(fixture, new Blob([saved]));
        assert.equal(config.machineConfig, id === 'pdos86' ? 'PCXT8086' : 'freedos-vga');
        assert.deepEqual((await fetcher(config.slots.floppy)).bytes, saved);

        const damaged = saved.slice();
        damaged[0] ^= 0xff;
        await assert.rejects(loadLibraryFloppy(fixture, new Blob([damaged])), /boot sector differs/);
        await assert.rejects(loadLibraryFloppy(fixture, new Blob([saved.subarray(0, 512)])), /360 KiB/);
        await assert.rejects(loadLibraryFloppy(fixture, new Blob([saved]), AbortSignal.abort()), {name: 'AbortError'});
    }
    assert.equal(fetch.mock.callCount(), 0);
});

test('Berkeley Logo uses an XT with the 1.2 MB FreeDOS disk and publisher archive', async () => {
    const item = libraryMedia.find(item => item.id === 'berkeley-logo-dos');
    assert.equal(item.machine, 'i8086');
    assert.equal(item.license, 'GPL-2.0-or-later');
    assert.equal(libraryLicenseUrl(item), 'https://people.eecs.berkeley.edu/~bh/downloads/blogo.exe');
    await assert.rejects(item.freedosGuest(new Blob([new Uint8Array(720 * 1024)])), /120m/);
    await assert.rejects(item.freedosGuest(new Blob([new Uint8Array(1200 * 1024)])), /floppy checksum differs/);
});

test('Berkeley Logo opens editable 8086 source and validates it before preparing the guest', async () => {
    const item = libraryMedia.find(entry => entry.id === 'berkeley-logo-dos');
    const code = item.readGuestCode([new Blob()]);
    assert.equal(code.language, 'logo');
    assert.equal(code.machine, 'i8086');
    assert.match(code.text, /to square :side[\s\S]+cs square 60 ht/);
    for (const source of ['', 'print "café', 'x'.repeat(49 * 1024)]) {
        await assert.rejects(code.rebuild(source), /nonempty ASCII Logo/);
    }
    await assert.rejects(code.rebuild('print 42'), /120m/);
});

test('Sopwith offers the original ZIP as a local override and uses the XT 1.2 MB boot disk', async () => {
    const item = libraryMedia.find(item => item.id === 'sopwith-dos');
    assert.equal(item.machine, 'i8086');
    assert.equal(item.license, 'GPL-2.0-or-later');
    assert.equal(item.guestPackage.localOnly, true);
    assert.match(item.guestPackage.url, /original-files[/]swauth[.]zip$/);
    assert.match(item.supportSource.url, /original-files[/]gplsrc[.]zip$/);
    await assert.rejects(item.freedosGuest(new Blob([new Uint8Array(720 * 1024)])), /120m/);
});

test('386 floppy boot passes a companion hard disk and its own geometry', async () => {
    const floppy = new Uint8Array(2);
    const hdd = new Uint8Array(3);
    const floppyGeometry = {cylinders: 80, heads: 2, sectors: 15, bytesPerSector: 512};
    const hddGeometry = {cylinders: 500, heads: 8, sectors: 17};
    const config = fromMediaManifest({
        title: 'AT floppy and hard disk', machine: 'i80386', bios: {kind: 'bochs-lgpl'},
        slots: {
            floppy: {url: 'local-media:floppy', geometry: floppyGeometry},
            hdd: {url: 'local-media:hdd', geometry: hddGeometry}
        },
        bootOrder: ['floppy', 'hdd']
    });
    await runMachineConfig(config, {
        fetcher: async ({url}) => ({bytes: url.endsWith(':hdd') ? hdd : floppy}),
        awaitBoot: true,
        dispatch: detail => {
            assert.equal(detail.slotId, 'floppy');
            assert.deepEqual(detail.geometry, floppyGeometry);
            assert.deepEqual(detail.i80386HddGeometry, hddGeometry);
            assert.equal(detail.i80386Media.hdd, hdd);
            detail.bootCompletion.resolve();
        }
    });
});

test('uHex accepts the original FreeDOS package as a local override', async () => {
    const entry = libraryMedia.find(row => row.id === 'uhex-dos');
    assert.equal(entry.machine, 'i80386');
    assert.equal(entry.guestPackage.localOnly, true);
    assert.match(entry.guestPackage.url, /repositories\/1\.4\/edit\/uhex\.zip$/);
    assert.equal(entry.license, 'BSD-2-Clause');
    const {createUhexMachine} = await import('../overlay/scratch-gui/src/lib/bw-machines/uhex-dos.js');
    await assert.rejects(createUhexMachine(new Blob([]), undefined, new Blob([])), /120m\/x86BOOT/);
});

test('the local XT floppy picker mounts each supported raw geometry and rejects other sizes', async () => {
    const {readLocalXtFloppy} = await import('../overlay/scratch-gui/src/lib/bw-machines/local-floppy.js');
    for (const [size, cylinders, sectors] of [[360, 40, 9], [720, 80, 9], [1200, 80, 15], [1440, 80, 18]]) {
        const bytes = new Uint8Array(size * 1024);
        bytes[bytes.length - 1] = 42;
        const file = new Blob([bytes]);
        file.name = 'saved.img';
        const {config, fetcher} = await readLocalXtFloppy(file);
        const {detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
        assert.equal(detail.kind, 'i8086');
        assert.deepEqual(detail.geometry, {cylinders, sectors, heads: 2, bytesPerSector: 512});
        assert.deepEqual(detail.bytes, bytes);
    }
    await assert.rejects(readLocalXtFloppy(new Blob([new Uint8Array(512)])), /raw 360 KiB/);
});

test('AMB book selection accepts the authored book and rejects incomplete or oversized files', async () => {
    const {readFile} = await import('node:fs/promises');
    const {readAmbBook} = await import('../overlay/scratch-gui/src/lib/bw-machines/amb-dos.js');
    const source = await readFile(new URL('../overlay/scratch-gui/static/roms/brickwright-manual.amb', import.meta.url));
    assert.deepEqual(await readAmbBook(new Blob([source])), new Uint8Array(source));
    await assert.rejects(readAmbBook(new Blob([source.subarray(0, 25)])), /up to 64 KiB/);
    await assert.rejects(readAmbBook(new Blob([source.subarray(0, -1)])), /extends outside/);
    const noIndex = Buffer.from(source);
    noIndex.write('empty.ama', noIndex.indexOf('index.ama'), 'ascii');
    await assert.rejects(readAmbBook(new Blob([noIndex])), /requires an index/);
});

test('TinyASM is a local 8086 guest and accepts bounded ASCII source with DOS line endings', async () => {
    const {readTinyasmSource} = await import('../overlay/scratch-gui/src/lib/bw-machines/tinyasm-dos.js');
    const entry = libraryMedia.find(item => item.id === 'tinyasm-dos');
    assert.equal(entry.machine, 'i8086');
    assert.equal(entry.guestPackage.localOnly, true);
    assert.equal(entry.guestFile.accept, '.asm');
    const decode = bytes => new TextDecoder().decode(bytes);
    assert.match(decode(await readTinyasmSource()), /Hello from the XT!/);
    assert.equal(decode(await readTinyasmSource(new Blob(['org 100h\nret\r']))), 'org 100h\r\nret\r\n');
    await assert.rejects(readTinyasmSource(new Blob(['a'.repeat(16385)])), /16 KiB/);
    await assert.rejects(readTinyasmSource(new Blob([''])), /nonempty/);
    await assert.rejects(readTinyasmSource(new Blob(['\u0000'])), /ASCII/);
    await assert.rejects(readTinyasmSource(new Blob(['Grüße'])), /ASCII/);
});

test('TinyASM Code opens uploaded source and its rebuild keeps the original guest media requirements', async () => {
    const {readTinyasmCode} = await import('../overlay/scratch-gui/src/lib/bw-machines/tinyasm-dos.js');
    const code = await readTinyasmCode(undefined, undefined, new Blob(['org 0x100\r\nret']));
    assert.equal(code.language, 'asm');
    assert.equal(code.machine, 'i8086');
    assert.equal(code.text, 'org 0x100\nret\n');
    await assert.rejects(code.rebuild('org 0x100\nret'), /720k[/]x86BOOT[.]img/);
    const abort = new AbortController();
    abort.abort();
    await assert.rejects(code.rebuild(code.text, abort.signal), {name: 'AbortError'});
});

test('MikeOS accepts the pinned 1440 KiB floppy and its pinned release ZIP on the AT profile', async () => {
    const entry = libraryMedia.find(item => item.id === 'mikeos-4.7');
    assert.equal(entry.machine, 'i80386');
    assert.equal(entry.license, 'BSD-3-Clause');
    assert.match(libraryLicenseUrl(entry), /brickwright-media-lab\/[a-f0-9]{40}\/projects\/mikeos-at\/LICENSE[.]TXT$/);
    const bytes = new Uint8Array(1440 * 1024);
    bytes[512] = 42;
    const member = entry.localFloppy.archive.member;
    const zip = new JSZip();
    zip.file(member, bytes);
    const archived = await zip.generateAsync({type: 'uint8array', compression: 'DEFLATE'});
    const sample = {...entry, localFloppy: {...entry.localFloppy, sha256: await sha256Hex(bytes),
        archive: {member, size: archived.length, sha256: await sha256Hex(archived)}}};
    for (const media of [bytes, archived]) {
        const {config, fetcher} = await readLibraryFloppy(new Blob([media]), sample);
        assert.equal(config.machineConfig, 'freedos-vga');
        assert.deepEqual(config.slots.floppy.geometry, {cylinders: 80, heads: 2, sectors: 18, bytesPerSector: 512});
        assert.deepEqual(fetcher(config.slots.floppy).bytes, bytes);
    }
    await assert.rejects(readLibraryFloppy(new Blob([bytes]), entry), /boot sector differs/);
    await assert.rejects(readLibraryFloppy(new Blob([new Uint8Array(archived.length)]), sample), /ZIP checksum differs/);
});

test('MikeOS downloads the reviewed disk and uses the original media when supplied', async t => {
    const entry = libraryMedia.find(item => item.id === 'mikeos-4.7');
    const hosted = new Uint8Array(1440 * 1024);
    const original = hosted.slice();
    original[512] = 42;
    const sample = {...entry, localFloppy: {...entry.localFloppy, hostedSha256: await sha256Hex(hosted),
        sha256: await sha256Hex(original)}};
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${entry.revision}/projects/mikeos-at/mikeos-4.7-minimal.flp`);
        return new Response(hosted);
    });
    const loadBytes = async local => {
        const {config, fetcher} = await loadLibraryFloppy(sample, local);
        return fetcher(config.slots.floppy).bytes;
    };
    assert.deepEqual(await loadBytes(), hosted);
    assert.deepEqual(await loadBytes(new Blob([original])), original);
    assert.deepEqual(await loadBytes(new Blob([hosted])), hosted);
    assert.equal(fetch.mock.callCount(), 1);
    await assert.rejects(loadLibraryFloppy(entry), /sha256 mismatch/);
});

test('Floppy Bird opens the pinned publisher floppy on the functional 386 with Controller video', async t => {
    const item = libraryMedia.find(row => row.id === 'floppybird');
    const {localFloppy} = item;
    assert.equal(item.machine, 'i80386');
    assert.equal(item.license, 'MIT');
    const revision = '5c8f3d1fd6e5d8243240d49428bfad36ba95b909';
    const link = new URL(localFloppy.file);
    assert.equal(link.hostname, 'raw.githubusercontent.com');
    assert.equal(link.pathname, `/icebreaker/floppybird/${revision}/build/iso/floppybird.img`);
    assert.equal(libraryLicenseUrl(item), `https://github.com/icebreaker/floppybird/blob/${revision}/LICENSE`);
    assert.equal(localFloppy.sha256, '5db1b469e25e9eda7b8c0f666d6b655bab083c85618a9453ee72f1201cca840f');
    assert.match(localizedMedia(item, 'en').summary, /Space to start/);

    const image = new Uint8Array(1474560);
    image[510] = 0x55;
    image[511] = 0xaa;
    const fixture = {...item, localFloppy: {...localFloppy, sha256: await sha256Hex(image)}};
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, link.href);
        return new Response(image);
    });
    for (const local of [undefined, new Blob([image])]) {
        const {config, fetcher} = await loadLibraryFloppy(fixture, local);
        const result = await runMachineConfig(config, {fetcher, dispatch (detail) {
            assert.equal(detail.kind, 'i80386');
            assert.equal(detail.machinePreset, 'freedos-vga');
            assert.equal(detail.slotId, 'floppy');
            assert.equal(detail.widgets[0].source, 'video');
            assert.deepEqual(detail.bytes, image);
        }});
        assert.equal(result.mode, 'functional');
    }
    assert.equal(fetch.mock.callCount(), 1);
    await assert.rejects(loadLibraryFloppy(item), /sha256 mismatch/);
    await assert.rejects(loadLibraryFloppy(item, new Blob([image])), /checksum differs/);
});

test('MS-DOS 4.00 downloads the correct floppy and dispatches it for each machine', async t => {
    const cases = [
        {id: 'ms-dos-4.00', file: 'msdos40.img', kind: 'i8086', preset: 'PCXT8086', cylinders: 40, sectors: 9},
        {id: 'ms-dos-4.00-at', file: 'msdos40-at.img', kind: 'i80386', preset: 'freedos-vga', cylinders: 80, sectors: 18}
    ];
    for (const {id, file, kind, preset, cylinders, sectors} of cases) {
        const entry = libraryMedia.find(item => item.id === id);
        assert.equal(entry.machine, kind);
        assert.equal(entry.license, 'MIT');
        assert.equal(entry.localFloppy.file, file);
        assert.match(entry.localFloppy.sha256, /^[a-f0-9]{64}$/);
        const license = new URL(libraryLicenseUrl(entry));
        assert.equal(license.protocol, 'https:');
        assert.equal(license.pathname, `/CrispStrobe/brickwright-media-lab/${entry.revision}/projects/ms-dos-4.00/LICENSE`);
        const imageUrl = new URL(file, license).href;
        assert.equal(entry.localFloppy.url, imageUrl);
        const bytes = new Uint8Array(cylinders * 2 * sectors * 512);
        bytes[0] = cylinders;
        const fixture = {...entry, localFloppy: {...entry.localFloppy, sha256: await sha256Hex(bytes)}};
        const fetch = t.mock.method(globalThis, 'fetch', async url => {
            assert.equal(url, imageUrl);
            return new Response(bytes);
        });
        try {
            const {config, fetcher} = await loadLibraryFloppy(fixture);
            assert.deepEqual(config.slots.floppy.geometry, {cylinders, heads: 2, sectors, bytesPerSector: 512});
            assert.equal(config.widgets[0].source, 'video');
            let launched;
            await runMachineConfig(config, {fetcher, dispatch: detail => { launched = detail; }});
            assert.equal(launched.kind, kind);
            assert.equal(launched.machinePreset, preset);
            assert.equal(launched.slotId, 'floppy');
            assert.deepEqual(launched.bytes, bytes);
            assert.equal(launched.widgets[0].source, 'video');
            await loadLibraryFloppy(fixture, new Blob([bytes]));
            assert.equal(fetch.mock.callCount(), 1, 'local floppy overrides the download');
            await assert.rejects(loadLibraryFloppy(entry), /sha256 mismatch/);
        } finally {
            fetch.mock.restore();
        }
    }
});

test('MikeOS BASIC is offered on the 386 and normalizes its source to ASCII LF', async () => {
    const {mikeosBasicSource, mikeosBasicSample} = await import('../overlay/scratch-gui/src/lib/bw-machines/mikeos-basic.js');
    const {basicProfilesFor, standaloneBasicDrafts} = await import('../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js');
    const desktop = libraryMedia.find(item => item.id === 'mikeos-4.7');
    const lesson = libraryMedia.find(item => item.id === 'mikeos-basic');
    assert.equal(lesson.machine, 'i80386');
    assert.equal(lesson.localFloppy, desktop.localFloppy);
    assert.equal(desktop.codeFromFloppy, undefined);
    const profile = basicProfilesFor('i80386').find(candidate => candidate.id === lesson.id);
    assert.equal(profile?.guestLibrary, lesson.id);
    assert.equal(profile?.standalone, true);
    assert.equal(basicProfilesFor('i8086').some(candidate => candidate.id === lesson.id), false);
    assert.deepEqual(standaloneBasicDrafts({'mikeos-basic': mikeosBasicSample}), {'mikeos-basic': mikeosBasicSample});
    assert.equal(new TextDecoder().decode(mikeosBasicSource('PRINT 42\r\nEND\r\n\n')), 'PRINT 42\nEND\n');
    assert.throws(() => mikeosBasicSource('END '.repeat(2049)), /8 KiB/);
    assert.throws(() => mikeosBasicSource('   '), /nonempty/);
    assert.throws(() => mikeosBasicSource('PRINT "Grüße"'), /plain ASCII/);
    assert.throws(() => mikeosBasicSource('X'.repeat(8192)), /including its final newline/);
});

test('lDebug is a local 386 guest with the original TinyASM branch program', async () => {
    const {ldebugBranchProgram} = await import('../overlay/scratch-gui/src/lib/bw-machines/ldebug-dos.js');
    const entry = libraryMedia.find(item => item.id === 'ldebug-dos');
    assert.equal(entry.machine, 'i80386');
    assert.equal(entry.guestPackage.localOnly, true);
    const program = ldebugBranchProgram();
    assert.equal(await sha256Hex(program), 'b2beef4e2347c07849f1a2a321b7f2acbf797fc292e840cec61ff616bfb5a513');
    program[0] = 0;
    assert.equal(ldebugBranchProgram()[0], 0xb8);
});

test('MicroWeb uses a generated CGA pack with FUNSCII and admits only bounded ASCII start pages', async () => {
    const {microWebCgaPack} = await import('../overlay/scratch-gui/src/lib/bw-machines/microweb-cga.js');
    const {readMicroWebIndex} = await import('../overlay/scratch-gui/src/lib/bw-machines/microweb-dos.js');
    const entry = libraryMedia.find(item => item.id === 'microweb-dos');
    assert.equal(entry.machine, 'i8086');
    assert.equal(entry.guestPackage.localOnly, true);
    const pack = microWebCgaPack();
    const header = new DataView(pack.buffer);
    assert.equal(header.getUint16(0, true), 17);
    assert.equal(header.getUint32(2 + 16 * 12 + 8, true), pack.length);
    assert.equal(await sha256Hex(pack), 'b12138f7e0e8a6d0665bd6b65c1dee519e7060e85f859f7b5e851b1e147de7c9');
    assert.equal(new TextDecoder().decode(await readMicroWebIndex(new Blob(['<p>My page</p>\n']))), '<p>My page</p>\r\n');
    await assert.rejects(readMicroWebIndex(new Blob([''])), /nonempty/);
    await assert.rejects(readMicroWebIndex(new Blob(['x'.repeat(12 * 1024 + 1)])), /12 KiB/);
    await assert.rejects(readMicroWebIndex(new Blob(['<p>Grüße</p>'])), /ASCII HTML/);
    await assert.rejects(entry.freedosGuest(new Blob([new Uint8Array(720 * 1024)])), /120m/);
});

test('WDe is grouped under 386 and starts with its own FAT12 sample', async () => {
    const {createWdeSampleDisk, createWdeMachine} = await import('../overlay/scratch-gui/src/lib/bw-machines/wde-dos.js');
    const {readXkimFatImage} = await import('../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js');
    const item = libraryMedia.find(entry => entry.id === 'wde-dos');
    assert.equal(item.machine, 'i80386');
    assert.equal(item.license, 'GPL-2.0-only');
    assert.equal(item.guestPackage.localOnly, true);
    assert.equal(item.freedosGuest, createWdeMachine);
    await assert.rejects(createWdeMachine(new Blob()), /Choose 120m\/x86BOOT.img/);

    const image = createWdeSampleDisk();
    assert.equal(image.length, 64 * 1024);
    assert.deepEqual(image.subarray(512, 1024), image.subarray(1024, 1536));
    const [sample] = readXkimFatImage(image);
    assert.equal(sample.name, 'SAMPLE.TXT');
    assert.equal(new TextDecoder().decode(sample.bytes), 'BRICKWRIGHT FAT LAB\r\n');
    image.fill(0);
    assert.deepEqual(readXkimFatImage(createWdeSampleDisk()), [sample]);
});

test('the DOS GIF lesson requires the two pinned, user-supplied ZIPs', async () => {
    const {createGifsicleMachine, gifsicleCommand} = await import('../overlay/scratch-gui/src/lib/bw-machines/gifsicle-dos.js');
    const item = libraryMedia.find(entry => entry.id === 'gifsicle-dos');
    assert.equal(item.freedosGuest, createGifsicleMachine);
    assert.equal(item.machine, 'i80386');
    assert.equal(item.license, 'GPL-2.0-only');
    assert.equal(item.guestPackage.localOnly, true);
    assert.equal(item.guestFile.required, true);
    assert.match(gifsicleCommand, /--delay=8 ONE\.GIF --delay=24 TWO\.GIF.*--output=DEMO\.GIF$/);
    await assert.rejects(createGifsicleMachine(new Blob()), /Choose 120m\/x86BOOT.img/);
});

test('ImgEdit mounts a 24x24 sprite and can download the mouse driver', async () => {
    const {createImgEditMachine, imgEditStarterBmp} = await import('../overlay/scratch-gui/src/lib/bw-machines/imgedit-dos.js');
    const item = libraryMedia.find(entry => entry.id === 'imgedit-dos');
    assert.equal(item.machine, 'i80386');
    assert.equal(item.license, 'BSD-3-Clause');
    assert.equal(item.freedosGuest, createImgEditMachine);
    assert.equal(item.guestPackage.localOnly, true);
    assert.equal(item.guestFile.required, true);
    assert.equal(item.guestFile.optionalWithDownloads, true);
    await assert.rejects(createImgEditMachine(new Blob()), /Choose 120m\/x86BOOT.img/);

    const bmp = imgEditStarterBmp();
    const header = new DataView(bmp.buffer);
    const pixels = bmp.subarray(header.getUint32(10, true));
    assert.deepEqual([...bmp.subarray(0, 2)], [0x42, 0x4d]);
    assert.deepEqual([header.getInt32(18, true), header.getInt32(22, true), header.getUint16(28, true)], [24, 24, 8]);
    assert.equal(header.getUint32(2, true), bmp.length);
    assert.equal(pixels.length, 24 * 24);
    assert.equal(pixels.filter(index => index === 1).length, 13);
    assert.equal(pixels.filter(index => index === 0).length, 24 * 24 - 13);
});

test('TPASM publishes editable 6502 source for the DOS host and pins its input ZIP', async () => {
    const {createTpasmMachine, readTpasmCode, tpasmSample, tpasmOutput} = await import('../overlay/scratch-gui/src/lib/bw-machines/tpasm-dos.js');
    const item = libraryMedia.find(entry => entry.id === 'tpasm-dos');
    assert.equal(item.machine, 'i80386');
    assert.equal(item.license, 'GPL-2.0-only');
    assert.equal(item.freedosGuest, createTpasmMachine);
    assert.equal(item.readGuestCode([]).text, readTpasmCode().text);
    assert.equal(item.guestPackage.localOnly, true);
    const program = await readTpasmCode();
    assert.equal(program.assembler, 'tpasm');
    assert.equal(program.language, 'asm');
    assert.equal(program.text, tpasmSample);
    assert.equal(tpasmOutput, 'PROG.HEX');
    assert.match(program.text, /processor 6502\n\s+org \$0200/);
    assert.equal(item.guestFile.required, true);
    await assert.rejects(program.rebuild('é'), /plain ASCII/);
    await assert.rejects(program.rebuild('x'.repeat(16385)), /up to 16 KiB/);
    await assert.rejects(createTpasmMachine(new Blob()), /Choose 120m\/x86BOOT.img/);
});

test('DOjS opens editable JavaScript for 386 DOS and requires both release archives', async () => {
    const {createDojsMachine, readDojsCode, dojsSample} = await import('../overlay/scratch-gui/src/lib/bw-machines/dojs-dos.js');
    const item = libraryMedia.find(entry => entry.id === 'dojs-dos');
    assert.equal(item.machine, 'i80386');
    assert.equal(item.freedosGuest, createDojsMachine);
    assert.equal(item.readGuestCode([]).text, readDojsCode().text);
    assert.equal(item.guestPackage.localOnly, true);
    assert.equal(item.guestFile.required, true);
    const program = readDojsCode();
    assert.equal(program.language, 'javascript');
    assert.equal(program.interpreter, 'dojs');
    assert.equal(program.text, dojsSample);
    await assert.rejects(program.rebuild('π'), /ASCII JavaScript/);
    await assert.rejects(program.rebuild(''), /nonempty/);
    await assert.rejects(createDojsMachine(new Blob()), /Choose 120m\/x86BOOT.img/);
});

test('SQLite uses the 386 DOS profile and makes the two runtime ZIPs required and the database optional', async () => {
    const {createSqliteMachine, readSqliteCode, sqliteDatabaseName, sqliteDownload, sqliteWorksheet} = await import('../overlay/scratch-gui/src/lib/bw-machines/sqlite-dos.js');
    const entry = libraryMedia.find(item => item.id === 'sqlite-dos');
    assert.equal(entry.machine, 'i80386');
    assert.equal(entry.freedosGuest, createSqliteMachine);
    assert.equal(entry.readGuestCode([]).text, readSqliteCode().text);
    assert.equal(entry.guestPackage.url, sqliteDownload);
    assert.equal(entry.guestPackage.localOnly, true);
    assert.deepEqual(entry.guestFiles.map(({testId, required}) => [testId, Boolean(required)]), [
        ['bw-mm-sqlite-cwsdpmi', true], ['bw-mm-sqlite-djgpp', true], ['bw-mm-sqlite-db', false]
    ]);
    assert.equal(sqliteDatabaseName, 'LAB.DB');
    const worksheet = readSqliteCode();
    assert.equal(worksheet.language, 'sql');
    assert.equal(worksheet.text, sqliteWorksheet);
    await assert.rejects(worksheet.rebuild(''), /nonempty ASCII SQL/);
    await assert.rejects(worksheet.rebuild('SELECT 1; -- ' + 'x'.repeat(16 * 1024)), /up to 16 KiB/);
    await assert.rejects(createSqliteMachine(new Blob()), /Choose 120m\/x86BOOT.img/);
});

test('GrafX2 boots on the 386 with required DOS and mouse packages and an optional saved tile', async () => {
    const {createGrafx2Machine, grafx2StarterBmp} = await import('../overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js');
    const entry = libraryMedia.find(item => item.id === 'grafx2-dos');
    assert.equal(entry.machine, 'i80386');
    assert.equal(entry.license.startsWith('GPL-2.0-only'), true);
    assert.equal(entry.freedosGuest, createGrafx2Machine);
    assert.equal(entry.guestPackage.localOnly, true);
    assert.deepEqual(entry.guestFiles.map(input => Boolean(input.required)), [true, true, true, false]);
    const bmp = grafx2StarterBmp();
    const header = new DataView(bmp.buffer);
    assert.equal(header.getUint16(28, true), 8);
    assert.equal(header.getUint32(46, true), 16);
    assert.equal(header.getUint32(10, true), 54 + 16 * 4);
    assert.deepEqual([...bmp.subarray(header.getUint32(10, true))].filter(index => index === 1).length, 13);
    await assert.rejects(createGrafx2Machine(new Blob()), /Choose 120m\/x86BOOT.img/);
});

test('DeSmet C rejects unrelated stock media and unrelated saved floppies', async t => {
    const item = libraryMedia.find(entry => entry.id === 'elks-desmet-c');
    assert.equal(item.machine, 'i8086');
    assert.match(item.localFloppy.url, /\/blob\/[0-9a-f]{40}\/projects\/elks-desmet-c\/README\.md$/);
    t.mock.method(globalThis, 'fetch', () => assert.fail('DeSmet work floppies are supplied locally'));
    await assert.rejects(loadLibraryFloppy(item, null), /original ELKS 0.9.2 fd1440-fat.img/);
    const badFloppy = new Blob([new Uint8Array(1440 * 1024)]);
    await assert.rejects(loadLibraryFloppy(item, null, undefined, undefined, [badFloppy]), /hd32-fat.img/);
    const compiler = {size: 32514048, arrayBuffer: () => assert.fail('invalid boot floppy must stop preparation')};
    await assert.rejects(loadLibraryFloppy(item, null, undefined, undefined, [badFloppy, compiler]), /fd1440-fat.img checksum/);
    await assert.rejects(loadLibraryFloppy(item, badFloppy, undefined, undefined, [badFloppy]), /boot sector differs/,
        'a selected work disk overrides the original release images');
});

test('a Machines BASIC listing survives the first lazy Code mount with an older autosave', () => {
    const source = readPseudocodeImporterSource();
    const setup = codeEditorMethod(source, 'componentDidMount () {')
        .split('        // If a device is already set')[0];
    const handoff = codeEditorMethod(source, 'openLibraryCode = event => {');
    const Editor = new Function('window', 'registerEditorMenuActions', 'isDosSourceLanguage', 'LANG_LABEL', 'KIM1_PASCAL_TARGET',
        'prefetchImporterActions',
        `return class {${setup}}
${handoff};}`)(
        {addEventListener () {}}, () => () => {}, () => false, {}, KIM1_PASCAL_TARGET, () => {});
    for (const withHandoff of [true, false]) {
        const profile = {id: 'mikeos-basic', standalone: true};
        const program = {language: 'basic', machine: 'i80386', basicProfile: profile, text: 'PRINT 54\nEND\n'};
        const saved = {lang: 'basic', code: 'PRINT 42\nEND\n'};
        const pending = [];
        let ideBindings = 0;
        let microbitSourcesSynced = 0;
        const editor = Object.assign(new Editor(), {
            props: {vm: {runtime: {on () {}, ...(withHandoff && {bwLibraryCode: program})}}},
            state: {revealed: false, buffers: {basic: '', pseudocode: ''}},
            L: {restored: label => label},
            setState: update => pending.push(update),
            readAutosave: () => saved,
            codeDocumentState: doc => ({lang: doc.lang, buffers: {basic: doc.code}}),
            restoreStandaloneBasic: () => ({}),
            _publishControlsFor () {},
            onLibraryMachineSelected () {},
            onCodeDebugSlot () {},
            cancelLibraryBuild () {},
            cancelLibraryProgramRun () {},
            bindCodeStopRuntime () {},
            bindCodeIde () { ideBindings++; },
            syncCodeRunRoute () {},
            updateCompactChrome () {},
            updateMicrotronicPart () {},
            onCodeDebugSlot () {},
            syncMicrobitSensorSource () { microbitSourcesSynced++; },
            invalidateArcadeReport () {}
        });
        editor.componentDidMount();
        assert.equal(ideBindings, 1);
        assert.equal(microbitSourcesSynced, 1);
        for (const update of pending) {
            Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        }
        assert.equal(editor.props.vm.runtime.bwLibraryCode, undefined);
        assert.equal(editor.state.lang, 'basic');
        assert.equal(editor.state.buffers[withHandoff ? profile.id : 'basic'], withHandoff ? program.text : saved.code);
    }
});

test('opening DeSmet C from Arduboy retargets the document and keeps Run on the mounted guest', async () => {
    const source = readPseudocodeImporterSource();
    const methods = ['openLibraryCode = event => {', 'runLibraryProgram = async () => {', 'activeCode () {']
        .map(signature => codeEditorMethod(source, signature)).join('\n');
    const Editor = codeDocumentEditorClass(source, methods, {KIM1_PASCAL_TARGET});
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}};
    editor.state = {lang: 'c', buffers: {pseudocode: 'DEVICE arduboy\n'}};
    editor.setState = update => Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
    editor.setState(editor.authoredCodeState('c', '#include <Arduboy2.h>\n', 'arduboy'));
    assert.equal(editor.codeDevice(), 'arduboy');
    const calls = [];
    const program = {language: 'c', machine: 'i8086', text: 'int main() { return 0; }\n', rebuild () {},
        run (text, {isCurrent}) {
            assert.equal(isCurrent(), true);
            calls.push(text);
        }};
    editor.openLibraryCode({detail: program});
    assert.equal(editor.codeDocumentSnapshot().target, 'i8086');
    assert.equal(editor.codeDevice(), 'i8086');
    assert.equal(editor.activeCode(), program.text);

    const start = source.indexOf('        const compiledBasicC = ');
    const end = source.indexOf('        const ackCodeRoutes = ', start);
    assert.ok(start >= 0 && end > start);
    const profileDeclarations = source.slice(start, end);
    const profiles = new Function('codeDevice', 'profileEnvironment', 'codeLanguageRoutes', 'compiledBasicTarget',
        'crispBasicEmTargets', 'remoteToolchainsAllowed', `${profileDeclarations} return cProfiles;`);
    const cProfiles = (device = editor.codeDevice()) => profiles.call(editor, device, {}, codeLanguageRoutes,
        compiledBasicTarget, crispBasicEmTargets, () => true);
    assert.deepEqual(cProfiles(), []);
    editor.setState({buffers: {...editor.state.buffers, c: 'int main() { return 7; }\n'}});
    await editor.runLibraryProgram();
    assert.deepEqual(calls, ['int main() { return 7; }\n']);
    assert.equal(editor.state.busy, false);
    editor.setState({libraryProgram: null});
    assert.ok(cProfiles().some(profile => profile.id === 'smallerc'));
    for (const target of ['em22', 'em44']) {
        const c = `/* CrispBASIC C89 target: ${target} */\nint main() { return 7; }\n`;
        editor.setState({buffers: {...editor.state.buffers, c}});
        assert.deepEqual(cProfiles(null).map(profile => profile.id), [`ack:${target}`]);
    }
});

test('GW-BASIC opens a pinned 720 KiB PC/XT floppy with a Controller display', async t => {
    const item = libraryMedia.find(entry => entry.id === 'gwbasic-dos');
    assert.equal(item.machine, 'i8086');
    assert.match(item.revision, /^[a-f0-9]{40}$/);
    const {basicProfileFor, basicProfileCompatible, standaloneBasicDrafts} =
        await import('../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js');
    assert.equal(basicProfileFor('i8086', item.id), gwBasicProfile);
    assert.equal(basicProfileCompatible(gwBasicProfile, 'i80386'), false);
    assert.deepEqual(standaloneBasicDrafts({[item.id]: '10 PRINT 91'}), {[item.id]: '10 PRINT 91'});
    assert.equal(typeof item.codeFromFloppy, 'function');
    const manifestUrl = new URL('brickwright-media.json', libraryLicenseUrl(item));
    const bytes = new Uint8Array(720 * 1024);
    const image = {url: 'gwbasic-720.img', sha256: await sha256Hex(bytes)};
    const geometry = {cylinders: 80, heads: 2, sectors: 9, bytesPerSector: 512};
    t.mock.method(globalThis, 'fetch', async url => {
        if (String(url) === manifestUrl.href) return Response.json({
            title: item.title, machine: item.machine, license: item.license, boot: true,
            machineConfig: 'PCXT8086', slots: {floppy: image}, floppy: {geometry},
            widgets: [{name: 'screen', type: 'simplevga', source: 'video'}]
        });
        assert.equal(String(url), new URL(image.url, manifestUrl).href);
        return new Response(bytes);
    });
    const disk = await loadLibraryFloppy({...item, localFloppy: {...item.localFloppy, sha256: image.sha256}});
    const {detail} = await runMachineConfig(disk.config, {fetcher: disk.fetcher, dispatch () {}});
    assert.deepEqual(detail.bytes, bytes);
    const config = await openLibraryMedia(item);
    assert.equal(detail.kind, 'i8086');
    assert.equal(detail.slotId, 'floppy');
    assert.deepEqual(detail.geometry, geometry);
    assert.equal(detail.widgets[0].source, 'video');
    bytes[100] = 1;
    await assert.rejects(runMachineConfig(config, {dispatch () { assert.fail('Tampered disk was dispatched'); }}), /sha256 mismatch/);
});

test('Code runs the GW-BASIC profile and discards an obsolete floppy download', async () => {
    const source = readPseudocodeImporterSource();
    const methods = ['async selectBasicProfile (id) {', 'setGenOpt (patch, {quiet = false} = {}) {',
        'async runBasic () {', 'async runGuestBasic (source, profile) {', 'closeCrispBasicScreen () {']
        .map(signature => codeEditorMethod(source, signature)).join('\n');
    const calls = [];
    const config = {};
    const disk = {};
    const item = {id: gwBasicProfile.guestLibrary, codeFromFloppy (media) {
        assert.equal(media, disk);
        return {rebuild: (text, signal) => {
            assert.equal(signal.aborted, false);
            calls.push(text);
            return {config, fetcher: () => ({bytes: new Uint8Array()})};
        }};
    }};
    let finishDownload;
    const Editor = codeDocumentEditorClass(source, methods, {
        basicProfileCompatible,
        remoteMachineImagesAllowed: () => true,
        libraryMedia: [item],
        loadLibraryFloppy: (selection, local, signal) => {
            assert.equal(selection, item);
            assert.equal(local, null);
            assert.equal(signal.aborted, false);
            return new Promise(resolve => { finishDownload = () => resolve(disk); });
        },
        setCircuitView: view => calls.push(view.dock),
        runMachineConfig: async (machine, {isCurrent, signal}) => {
            assert.equal(machine, config);
            assert.equal(isCurrent(), true);
            assert.equal(signal.aborted, false);
        }
    });
    const editor = new Editor();
    editor.state = {lang: 'basic', basicProfile: 'crispbasic', basicEngine: 'crispbasic', buffers: {pseudocode: ''}};
    editor.props = {vm: {}};
    editor.L = {basicLoading: 'Loading'};
    editor.setState = (update, callback) => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        callback?.();
    };
    editor.setDevice = async (target, options) => {
        assert.equal(target, 'i8086');
        assert.deepEqual(options, {basicEditor: 'basic', basicProfile: gwBasicProfile});
        editor.state.buffers.pseudocode = 'DEVICE I8086';
        await editor.applyBasicProfile(options.basicProfile, true);
    };
    await editor.selectBasicProfile(gwBasicProfile.id);
    assert.equal(editor.state.basicProfile, 'crispbasic');
    await editor.selectBasicProfile('__all_profiles__');
    await editor.selectBasicProfile(gwBasicProfile.id);
    assert.equal(editor.selectedBasicProfile(), gwBasicProfile);
    assert.equal(editor.codeDevice(), 'i8086');
    let listing = '10 PRINT 140';
    editor.activeCode = () => listing;
    const run = editor.runBasic();
    assert.equal(editor.state.busy, true);
    finishDownload();
    await run;
    assert.deepEqual(calls, [listing, 'controller']);
    assert.equal(editor.state.busy, false);
    const obsolete = editor.runBasic();
    listing = '10 PRINT 42';
    finishDownload();
    await obsolete;
    assert.deepEqual(calls, ['10 PRINT 140', 'controller']);
    assert.equal(editor.state.busy, false);
});

test('CP/M Workbench catalog boots the shared disk shell and preserves the separate Sieve Code entry', async t => {
    const item = libraryMedia.find(entry => entry.id === 'cpm-workbench');
    assert.equal(item.machine, 'z80');
    assert.equal(item.controllerConsole, true);
    assert.equal(libraryMedia.find(entry => entry.id === 'cpm-software').code.path, 'src/sieve.c');
    const base = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/cpm-software/`;
    const bytes = Uint8Array.of(0xc9);
    const sha256 = await sha256Hex(bytes);
    t.mock.method(globalThis, 'fetch', async url => {
        if (String(url) === base + 'workbench.brickwright-media.json') return Response.json({
            title: item.title, machine: item.machine, license: item.license, boot: true,
            program: {kind: 'cpm', name: 'HELLO.COM'},
            slots: {cpmsys: {url: 'hello.com', sha256}},
            mount: {'SIEVE.COM': {url: 'sieve.com', sha256}, 'GUIDE.TXT': {url: 'guide.txt', sha256}}
        });
        assert.ok(['hello.com', 'sieve.com', 'guide.txt'].some(file => String(url) === base + file), String(url));
        return new Response(bytes);
    });

    const config = await openLibraryMedia(item);
    const {detail} = await runMachineConfig(config, {controllerConsole: item.controllerConsole, dispatch () {}});
    assert.equal(detail.profile, 'cpm-system');
    assert.equal(detail.name, 'HELLO.COM');
    assert.equal(detail.cpmLaunch, undefined);
    assert.equal(detail.machineView, 'controller');
    assert.deepEqual(Object.keys(detail.cpmFiles).sort(), ['GUIDE.TXT', 'SIEVE.COM']);
    bytes[0] = 0xff;
    await assert.rejects(runMachineConfig(config, {dispatch: assert.fail}), /sha256 mismatch/);
});

test('the CHIP-8 offline player verifies its exact bytes before reaching native Save', async t => {
    const item = libraryMedia.find(entry => entry.id === 'chip8-octo');
    assert.equal(item.machine, 'chip8');
    assert.equal(item.license, 'MIT');
    assert.match(item.revision, /^[a-f0-9]{40}$/);
    const bytes = new TextEncoder().encode('<!doctype html><title>Offline player test</title>');
    const offlinePlayer = {...item.offlinePlayer, size: bytes.length, sha256: await sha256Hex(bytes)};
    const sample = {...item, offlinePlayer};
    let responseBytes = bytes;
    const fetch = t.mock.method(globalThis, 'fetch', async url => {
        assert.equal(url, `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${item.revision}/projects/chip8-octo/pulse-panel.html`);
        return new Response(responseBytes);
    });
    const commands = [];
    const saves = [];
    const priorWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
    Object.defineProperty(globalThis, 'window', {configurable: true, value: {
        __TAURI__: {core: {invoke: async (command, args) => {
            commands.push(command);
            if (command === 'write_temp_project') return '/tmp/offline-player-test.html';
            if (command === 'save_project') saves.push(args);
            return false;
        }}}
    }});
    t.after(() => priorWindow ? Object.defineProperty(globalThis, 'window', priorWindow) : delete globalThis.window);

    await saveLibraryPlayer(sample);
    assert.deepEqual(saves, [{filename: 'pulse-panel.html', bytes: [...bytes]}]);
    assert.deepEqual(commands, ['is_mobile', 'write_temp_project', 'share_file_native', 'save_project']);

    responseBytes = bytes.slice();
    responseBytes[0] ^= 1;
    await assert.rejects(saveLibraryPlayer(sample), /sha256 mismatch/);
    responseBytes = bytes;
    await assert.rejects(saveLibraryPlayer({...sample, offlinePlayer: {...offlinePlayer, size: bytes.length + 1}}),
        new RegExp(`expected ${bytes.length + 1} bytes, got ${bytes.length}`));
    await assert.rejects(saveLibraryPlayer(sample, AbortSignal.abort()), {name: 'AbortError'});
    assert.equal(fetch.mock.callCount(), 3);
    assert.equal(saves.length, 1);
    assert.equal(commands.length, 4);
});

test('Stop aborts an edited CP/M C build before its late bytes can be decoded', async () => {
    const source = readPseudocodeImporterSource();
    const methods = ['runLibraryProgram = async () => {', '_onExplicitStopCodeRun = () => {', 'activeCode () {']
        .map(signature => codeEditorMethod(source, signature)).join('\n');
    const Editor = codeDocumentEditorClass(source, methods, {remoteToolchainsAllowed: () => true});
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}};
    editor.state = {lang: 'c', buffers: {c: 'int main() { return 7; }'},
        libraryProgram: {language: 'c', compilerTarget: 'z80-cpm', text: 'int main() { return 0; }'}};
    editor.setState = update => Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
    editor.L = {};
    editor.stopCodeRun = () => {};
    let start;
    let finish;
    const compilerStarted = new Promise(resolve => { start = resolve; });
    const compilerResult = new Promise(resolve => { finish = resolve; });
    editor.hostedCompileC = (_source, _target, _format, _lang, _extra, signal) => {
        start(signal);
        return compilerResult;
    };
    const pending = editor.runLibraryProgram();
    const signal = await Promise.race([compilerStarted, pending.then(() => assert.fail(editor.state.status))]);
    assert.equal(signal.aborted, false);
    editor._onExplicitStopCodeRun();
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.busy, false);
    finish({get base64() { assert.fail('obsolete compiler output was decoded'); }});
    await pending;
    assert.equal(editor.state.status, '');
});
