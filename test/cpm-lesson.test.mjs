// The CP/M 2.2 lesson: DRI's real CCP+BDOS + BBC BASIC (Z80), offered as a
// one-click machine in the Machine Manager. Its media is SELF-CONTAINED — the
// ROMs ship in this app (static/roms), nothing is fetched from media-lab — but
// like every lesson it is still gated by the machine-image policy axis
// (test/native-store-code-policy.test.mjs). Checks the config, its real-CP/M
// boot activation, and its bilingual strings. The live boot is covered by
// scripts/verify-cpm-system.mjs (the Machine Manager gate).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {CPM_DISK_SIZE, createCpmSystem, SYS_LEN} from 'bw-board/cpm-system.js';
import {ControllerPanel} from 'bw-board/controller.js';
import {CPM64K, Z80Machine} from 'bw-board/z80-machine.js';
import {MC6850} from 'bw-board/mc6850.js';

import {
    lessonMachines, lessonT, LESSON_STRINGS
} from '../overlay/scratch-gui/src/lib/bw-machines/lessons.js';
import {validateMachineConfig, MACHINE_KINDS} from '../overlay/scratch-gui/src/lib/bw-machines/machine-config.js';
import {activateConfig} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {runCpmCom, runCpmForth, runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {fromMediaManifest} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {cpmFileName} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-z80.js';
import {createCpmConsoleInput} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-console-input.js';
import {READY_GATED_INPUT_LIMIT} from '../overlay/scratch-gui/src/lib/bw-debug/ready-gated-input.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {readCpmDriveImage, reopenCpmDrive} from '../overlay/scratch-gui/src/lib/bw-machines/cpm-drive-image.js';

const cpmRow = (loc = 'en') => lessonMachines(loc).find(r => r.config.id === 'lesson-cpm-z80');

test('CP/M lesson: a valid, self-contained z80 cpm-system config', () => {
    const row = cpmRow();
    assert.ok(row, 'the CP/M lesson is offered');
    const {config} = row;
    assert.ok(MACHINE_KINDS.includes('z80'));
    assert.deepEqual(validateMachineConfig(config), {ok: true, errors: []});
    assert.equal(config.machine, 'z80');
    assert.equal(config.bootOrder[0], 'cpmsys', 'the cpmsys slot selects the real CP/M boot');
    assert.deepEqual(Object.keys(config.slots), ['cpmsys']);
    assert.ok(!row.coldConfig, 'no "boot from scratch" variant');
});

test('CP/M lesson: SELF-CONTAINED — every slot is a same-origin static asset', () => {
    const {config} = cpmRow();
    for (const [slot, ref] of Object.entries(config.slots)) {
        assert.ok(/^static\//.test(ref.url), `${slot} is a same-origin static asset (${ref.url}), not remote media`);
        assert.ok(!/^https?:/.test(ref.url), `${slot} is not fetched over the network`);
    }
});

test('CP/M lesson: activates into the z80 real-CP/M boot', async () => {
    const {config} = cpmRow();
    const asked = [];
    const fetcher = async ref => { asked.push(ref.url); return {bytes: new Uint8Array([0xc9]), sha256: ref.sha256}; };
    const activated = await activateConfig(config, {fetcher});
    assert.equal(activated.targetKind, 'z80', 'folds onto the z80 debug target');
    assert.equal(activated.bootMedia.slot, 'cpmsys');
    assert.equal(activated.bootMedia.name, 'BBCBASIC.COM');
    assert.equal(activated.bootMedia.profile, 'cpm-system', 'the cpmsys slot selects the real CP/M 2.2 boot path');
    assert.ok(asked.some(u => /static\/roms\/bbcbasic\.com$/.test(u)), 'BBC BASIC is the drive-A: program');
});

test('CP/M lesson waits for a successful attach and surfaces a failed one', async () => {
    const base = {
        awaitBoot: true,
        fetcher: async () => ({bytes: new Uint8Array([0xc9])})
    };
    const result = await runMachineConfig(cpmRow().config, {
        ...base,
        dispatch(detail) {
            assert.equal(detail.profile, 'cpm-system');
            detail.bootCompletion.resolve();
        }
    });
    assert.equal(result.mode, 'functional');
    await assert.rejects(runMachineConfig(cpmRow().config, {
        ...base,
        dispatch: detail => detail.bootCompletion.reject(new Error('CP/M BIOS failed'))
    }), /CP\/M BIOS failed/);
});

test('CP/M lesson: strings resolve in EN and DE with matching keys', () => {
    for (const loc of ['en', 'de']) {
        const row = cpmRow(loc);
        assert.ok(row.summary && row.summary !== 'cpm.summary', `${loc} summary resolves`);
        assert.match(row.licence, /CP\/M 2\.2/);
        assert.match(row.licence, /zlib/);
        assert.ok(row.source && /bbc-basic-z80/.test(row.source), 'source links the media-lab project');
    }
    const en = Object.keys(LESSON_STRINGS.en).filter(k => k.startsWith('cpm.')).sort();
    const de = Object.keys(LESSON_STRINGS.de).filter(k => k.startsWith('cpm.')).sort();
    assert.deepEqual(en, de, 'cpm.* keys match across locales');
    assert.ok(en.length >= 3);
    for (const k of en) {
        assert.notEqual(lessonT('en', k), k, `${k} resolves in EN`);
        assert.notEqual(lessonT('de', k), k, `${k} resolves in DE`);
    }
});

test('the CP/M VDP lesson has its own BIOS preset and routes the real boot to Controller', async () => {
    const row = lessonMachines('en').find(entry => entry.config.id === 'lesson-cpm-z80-vdp');
    assert.deepEqual(validateMachineConfig(row.config), {ok: true, errors: []});
    assert.deepEqual(row.config.slots, cpmRow().config.slots);
    await runMachineConfig(row.config, {
        awaitBoot: true,
        fetcher: async () => ({bytes: new Uint8Array([0xc9])}),
        dispatch(detail) {
            assert.equal(detail.profile, 'cpm-system');
            assert.equal(detail.machinePreset, 'CPM64K_TMS9918');
            assert.equal(detail.machineView, 'controller');
            assert.equal(detail.widgets[0].source, 'video');
            detail.bootCompletion.resolve();
        }
    });
});


const shippedRom = name => readFileSync(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));

function stepUntil(system, condition, message) {
    for (let step = 0; step < 1_000_000; step++) {
        if (condition()) return;
        system.step();
    }
    assert.fail(message);
}

for (const vdp of [false, true]) {
    const biosName = vdp ? 'cpm-bios-vdp.bin' : 'cpm-bios.bin';
    test(`${biosName} leaves a working public BIOS vector after cold and warm boots`, () => {
        const bios = shippedRom(biosName);
        const config = vdp ? {...CPM64K, ports: [...CPM64K.ports, {kind: 'vdp', name: 'vdp1', at: 0x98}]} : CPM64K;
        const system = createCpmSystem({ccpBdos: shippedRom('cpm22-64k.bin'), bios,
            files: {'REBOOT.COM': Uint8Array.of(0xc3, 0x00, 0x00)}, Z80Machine, CPM64K: config});
        const word = (bytes, offset) => bytes[offset] | (bytes[offset + 1] << 8);
        const conin = word(bios, 10);
        const idle = () => system.cpu.pc === conin && system.consoleIdle();
        stepUntil(system, idle, 'cold boot must reach the console');
        assert.equal(word(system.machine.mem, 1), 0xfa03);
        system.sendText('REBOOT\r');
        stepUntil(system, () => system.cpu.pc === 0x0100, 'CP/M must load REBOOT.COM');
        stepUntil(system, () => system.cpu.pc === 0xfa03, 'JP 0 must reach the WBOOT jump-table entry');
        stepUntil(system, idle, 'warm boot must return to the console');
        assert.equal(word(system.machine.mem, 1), 0xfa03);
    });
}


test('the CP/M disk preserves supplied BBC BASIC and fetches the built-in only as a fallback', async () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');
    const start = source.indexOf('            const files = {...bootMedia.cpmFiles};');
    const end = source.indexOf('            targetOpts.cpmSystem =', start);
    assert.ok(start >= 0 && end > start);
    const install = new Function('bootMedia', 'fetchRom', 'resolveMediaImage', 'cpmFileName',
        `return (async () => { ${source.slice(start, end)} return files; })();`);
    const program = Uint8Array.of(0xc3, 0, 0);
    const builtIn = Uint8Array.of(0xc9);
    const calls = [];
    const build = media => install(media, async path => {
        calls.push(path);
        assert.equal(path, 'static/roms/bbcbasic.com');
        return builtIn;
    }, async media => ({bytes: media.bytes}), cpmFileName);

    const mounts = {'BBCBASIC.COM': program, 'NOTES.TXT': Uint8Array.of(0x41)};
    assert.deepEqual(await build({cpmFiles: mounts, name: 'START.COM', bytes: program}),
        {...mounts, 'START.COM': program});
    assert.deepEqual(calls, [], 'an explicit mount prevents the fallback download');
    assert.deepEqual(await build({name: 'BBCBASIC.COM', bytes: program}), {'BBCBASIC.COM': program});
    assert.deepEqual(calls, [], 'the primary slot already supplies BBC BASIC');
    assert.deepEqual(await build({name: 'START.COM', bytes: program}),
        {'BBCBASIC.COM': builtIn, 'START.COM': program});
    assert.equal(calls.length, 1);
});

test('an explicit CP/M system mounts companion files and opens at the command prompt', async () => {
    const configWith = mount => fromMediaManifest({title: 'CP/M disk', machine: 'z80',
        slots: {cpmsys: 'bbcbasic.com', com: 'other.com'}, program: {kind: 'cpm', name: 'BBCBASIC.COM'},
        mount}, {baseUrl: 'static/programs'});
    const basic = Uint8Array.of(0xc9);
    const notes = Uint8Array.of(0x41);
    const fetched = [];
    const fetcher = async ref => {
        fetched.push(ref.url);
        return {bytes: ref.url.endsWith('/bbcbasic.com') ? basic : notes};
    };
    const {detail} = await runMachineConfig(configWith({'notes.txt': 'readme.txt?version=2'}), {
        dispatch () {}, fetcher
    });
    assert.deepEqual(fetched, ['static/programs/bbcbasic.com', 'static/programs/readme.txt?version=2']);
    assert.equal(detail.profile, 'cpm-system');
    assert.equal(detail.cpmLaunch, undefined);
    assert.deepEqual(detail.cpmFiles, {'NOTES.TXT': notes});

    await assert.rejects(runMachineConfig(configWith({'bbcbasic.com': 'other.com'}), {
        fetcher, dispatch: () => assert.fail('an ambiguous disk must never reach the debugger')
    }), /Conflicting CP\/M disk files named BBCBASIC\.COM/);
});

test('CP/M refuses conflicting files that resolve to the same disk name before dispatch', async () => {
    const configWith = mount => fromMediaManifest({title: 'CP/M disk', machine: 'z80',
        slots: {com: 'lab-demo.com'}, program: {kind: 'cpm'}, mount}, {baseUrl: 'static/programs'});
    const run = mount => runMachineConfig(configWith(mount), {
        fetcher: async ref => ({bytes: Uint8Array.of(ref.url.endsWith('/lab-demo.com') ? 0xc9 : 0x41)}),
        dispatch: () => assert.fail('an ambiguous disk must never reach the debugger')
    });

    await assert.rejects(run({'Notes.txt': 'lab-demo.com', 'NOTES.TXT': 'other.txt'}),
        /Conflicting CP\/M disk files named NOTES\.TXT/);
    await assert.rejects(run({'LABDEMO.COM': 'different.com'}),
        /Conflicting CP\/M disk files named LABDEMO\.COM/);
});

test('CP/M keeps byte-identical aliases and separate files with distinct extensions', async () => {
    const config = fromMediaManifest({title: 'CP/M disk', machine: 'z80',
        slots: {com: 'lab-demo.com'}, program: {kind: 'cpm'},
        mount: {'Notes.txt': 'readme.txt', 'NOTES.TXT': 'copy.txt', 'LABDEMO.COM': 'lab-demo.com', 'LABDEMO.DAT': 'data.txt'}
    }, {baseUrl: 'static/programs'});
    const {detail} = await runMachineConfig(config, {dispatch () {}, fetcher: async ref => ({
        bytes: Uint8Array.of(ref.url.endsWith('/lab-demo.com') ? 0xc9 : 0x41)
    })});
    assert.equal(detail.cpmLaunch, 'LABDEMO');
    assert.deepEqual(detail.cpmFiles, {'NOTES.TXT': Uint8Array.of(0x41), 'LABDEMO.COM': Uint8Array.of(0xc9),
        'LABDEMO.DAT': Uint8Array.of(0x41)});
});

for (const [url, declaredName] of [
    ['lab-demo.com', undefined],
    ['lab_demo.com?version=2#program', undefined],
    ['release.bin?version=2', 'LAB~DEMO.COM']
]) {
    test(`an imported CP/M program launches the same file that is mounted (${url})`, async () => {
        const manifest = {title: 'CP/M demo', machine: 'z80', slots: {com: url},
            program: {kind: 'cpm', name: declaredName}, mount: {'NOTES.TXT': 'notes.txt'}};
        const config = fromMediaManifest(manifest, {baseUrl: 'static/programs'});
        const com = Uint8Array.of(0xc3, 0x00, 0x00);
        const {detail} = await runMachineConfig(config, {dispatch () {}, fetcher: async ref => ({
            bytes: ref.url.endsWith('/notes.txt') ? Uint8Array.of(0x41) : com
        })});
        assert.equal(detail.profile, 'cpm-system');
        const mounted = cpmFileName(detail.name);
        assert.equal(mounted, detail.cpmLaunch + '.COM');
        assert.equal(mounted, 'LABDEMO.COM');
        assert.deepEqual(detail.cpmFiles['NOTES.TXT'], Uint8Array.of(0x41));

        const bios = shippedRom('cpm-bios.bin');
        const system = createCpmSystem({ccpBdos: shippedRom('cpm22-64k.bin'), bios, Z80Machine, CPM64K,
            files: {...detail.cpmFiles, [mounted]: detail.bytes}});
        const conin = bios[10] | bios[11] << 8;
        const idle = () => system.cpu.pc === conin && system.consoleIdle();
        stepUntil(system, idle, 'the CP/M command prompt must be ready');
        system.sendText(detail.cpmLaunch + '\r');
        stepUntil(system, () => system.cpu.pc === 0x0100, 'CCP must execute the mounted program');
        stepUntil(system, idle, 'the program must return to the command prompt');
    });
}

test('Code COM runs the edited program through real CP/M and paints the Controller VDP', async () => {
    const config = lessonMachines('en').find(entry => entry.config.id === 'lesson-cpm-z80-vdp').config;
    // BDOS function 9 prints the dollar-terminated text through the VDP BIOS.
    const compiled = Uint8Array.of(0x0e, 9, 0x11, 9, 1, 0xcd, 5, 0, 0xc9, ...Buffer.from('EDITED CPM$'));
    const {detail} = await runCpmCom(config, compiled, {dispatch () {}, fetcher: assert.fail});
    assert.equal(detail.profile, 'cpm-system');
    assert.equal(detail.machineView, 'controller');
    const bios = shippedRom('cpm-bios-vdp.bin');
    const machineConfig = {...CPM64K, ports: [...CPM64K.ports, {kind: 'vdp', name: 'vdp1', at: 0x98}]};
    const system = createCpmSystem({ccpBdos: shippedRom('cpm22-64k.bin'), bios,
        files: {[cpmFileName(detail.name)]: detail.bytes}, Z80Machine, CPM64K: machineConfig});
    const conin = bios[10] | bios[11] << 8;
    const idle = () => system.cpu.pc === conin && system.consoleIdle();
    stepUntil(system, idle, 'the CP/M command prompt must be ready');

    const vdp = system.machine.chips.vdp1;
    const panel = new ControllerPanel();
    const {createMachineVideoMirror} = await import('../overlay/scratch-gui/src/lib/bw-machines/video-mirror.js');
    const mirror = createMachineVideoMirror({panel, widget: detail.widgets[0], videoFn: () => vdp.videoFrame(),
        schedule: () => 1, cancel () {}});
    mirror.start();
    try {
        assert.equal(mirror.tick(), true);
        const initial = mirror.widget.state.rgba;
        system.sendText(detail.cpmLaunch + '\r');
        stepUntil(system, () => system.cpu.pc === 0x0100, 'CP/M must load the edited file');
        stepUntil(system, idle, 'the edited program must return to the command prompt');
        assert.match(Buffer.from(vdp.vram.subarray(vdp.nameBase, vdp.nameBase + 960)).toString('ascii'), /EDITED CPM/);
        stepUntil(system, () => mirror.tick(), 'Controller must receive the new VDP pixels');
        assert.equal(mirror.widget.state.rgba.length, 256 * 192 * 4);
        assert.notDeepEqual(mirror.widget.state.rgba, initial);
    } finally { mirror.stop(); }
});

test('Code Forth replaces the declared CP/M worksheet and routes its console to Controller', async () => {
    const config = fromMediaManifest({
        title: 'zForth', machine: 'z80', program: {kind: 'cpm'},
        slots: {com: 'FORTH.COM'}, mount: {'PROG.FTH': 'samples/demo.fth'}
    }, {baseUrl: 'https://example.test/'});
    const calls = [];
    let detail;
    await runCpmForth(config, ': double-it 2 * ;\r\n21 double-it . cr\r', {
        controllerConsole: true,
        fetcher: ref => {
            calls.push(ref.url);
            return {bytes: Uint8Array.of(0xc9)};
        },
        dispatch: media => { detail = media; }
    });
    assert.deepEqual(calls, ['https://example.test/FORTH.COM']);
    assert.equal(detail.cpmLaunch, 'FORTH');
    assert.equal(detail.machineView, 'controller');
    assert.equal(new TextDecoder().decode(detail.cpmFiles['PROG.FTH']), ': double-it 2 * ;\n21 double-it . cr\n');
    assert.equal(config.provenance.cpmMount['PROG.FTH'].url, 'https://example.test/samples/demo.fth');

    assert.throws(() => runCpmForth(config, '21\u001a .'), /ASCII source/);
    assert.throws(() => runCpmForth(config, '\n' + 'x'.repeat(128)), /line 2 exceeds 127 bytes/);
    assert.throws(() => runCpmForth(cpmRow().config, '21 .'), /does not declare/);
});

test('a VDP CP/M drive saved by the guest reopens and runs a file from its restored directory', async () => {
    const ccpBdos = shippedRom('cpm22-64k.bin');
    const bios = shippedRom('cpm-bios-vdp.bin');
    const machineConfig = {...CPM64K, ports: [...CPM64K.ports, {kind: 'vdp', name: 'vdp1', at: 0x98}]};
    const hardware = {ccpBdos, bios, Z80Machine, CPM64K: machineConfig};
    const conin = bios[10] | bios[11] << 8;
    const waitForPrompt = system => stepUntil(system,
        () => system.cpu.pc === conin && system.consoleIdle(), 'CP/M command prompt');
    const first = createCpmSystem(hardware);
    waitForPrompt(first);
    const com = Uint8Array.of(0x0e, 9, 0x11, 9, 1, 0xcd, 5, 0, 0xc9, ...Buffer.from('RESTORED DISK$'));
    first.machine.mem.set(com, 0x100);
    first.sendText('SAVE 1 PROBE.COM\r');
    waitForPrompt(first);

    const saved = new File([first.disk], 'cpm-drive-a.img');
    const second = await reopenCpmDrive(saved, {
        read: file => readCpmDriveImage(file, CPM_DISK_SIZE, ccpBdos.subarray(0, SYS_LEN)),
        isCurrent: () => true,
        detail: {kind: 'z80', profile: 'cpm-system', machinePreset: 'CPM64K_TMS9918', cpmLaunch: 'OLD'},
        boot: detail => {
            assert.equal(detail.cpmDiskImage, true);
            assert.equal(detail.cpmLaunch, null);
            return createCpmSystem({...hardware, diskImage: detail.bytes});
        }
    });
    waitForPrompt(second);
    second.sendText('PROBE\r');
    stepUntil(second, () => second.cpu.pc === 0x100, 'CP/M runs the saved file');
    waitForPrompt(second);
    const vdp = second.machine.chips.vdp1;
    assert.match(Buffer.from(vdp.vram.subarray(vdp.nameBase, vdp.nameBase + 960)).toString('ascii'), /RESTORED DISK/);
});

test('BBC BASIC receives consecutive pasted program lines through the paced CP/M VDP console', () => {
    const config = {...CPM64K, ports: [...CPM64K.ports, {kind: 'vdp', name: 'vdp1', at: 0x98}]};
    const bios = shippedRom('cpm-bios-vdp.bin');
    const system = createCpmSystem({ccpBdos: shippedRom('cpm22-64k.bin'), bios,
        files: {'BBCBASIC.COM': shippedRom('bbcbasic.com')}, Z80Machine, CPM64K: config});
    const vdp = system.machine.chips.vdp1;
    const screen = () => Buffer.from(vdp.vram.subarray(vdp.nameBase, vdp.nameBase + 960)).toString('ascii');
    const conin = bios[10] | bios[11] << 8;
    stepUntil(system, () => system.cpu.pc === conin && system.consoleIdle(), 'CP/M command prompt');
    const input = createCpmConsoleInput(system.machine.chips.acia1, system.sendKey);
    const wait = (ready, description) => {
        for (let frame = 0; frame < 110; frame++) {
            for (let step = 0; step < 10000; step++) system.step();
            if (ready()) return;
            input.flush();
        }
        assert.fail(`${description}: ${screen()}`);
    };
    assert.equal(input.send('BBCBASIC\r'), true);
    wait(() => /BBC BASIC[\s\S]*>/i.test(screen()), 'BBC BASIC prompt');
    assert.equal(input.send('10 PRINT 6*7\r\n20 END\nRUN\r'), true);
    wait(() => /42/.test(screen()), 'result of the pasted listing');
    assert.match(screen(), />20 END/);
    assert.match(screen(), />RUN/);
});

function cpmKeyboard(limit) {
    const acia = new MC6850();
    const input = createCpmConsoleInput(acia, byte => acia.rxPush(byte), limit);
    const drain = () => {
        const bytes = [];
        while (acia.rdrf) {
            assert.equal(acia.overrun, false);
            bytes.push(acia.read(1));
            input.flush();
        }
        return bytes;
    };
    return {acia, drain, input};
}

for (const [label, interrupt, byte] of [
    ['Ctrl+C', 0x03, 0x03], ['Escape', 0x1b, 0x1b],
    ['text Ctrl+C', '\x03', 0x03], ['text Escape', '\x1b', 0x1b]
]) {
    test(`CP/M ${label} cancels a full paste without overwriting the ACIA byte`, () => {
        const {drain, input} = cpmKeyboard(4);
        assert.equal(input.send('A'), true);
        assert.equal(input.send('BCDE'), true);
        assert.equal(input.send(interrupt), true);
        assert.deepEqual(drain(), [0x41, byte]);
    });
}

test('repeated CP/M interruptions replace the pending interrupt', () => {
    const {drain, input} = cpmKeyboard(1);
    assert.equal(input.send('A'), true);
    assert.equal(input.send(0x03), true);
    assert.equal(input.send(0x1b), true);
    assert.deepEqual(drain(), [0x41, 0x1b]);
});

test('unsupported CP/M input and non-ASCII text cannot leak bytes into the guest', () => {
    const {drain, input} = cpmKeyboard();
    const unsupported = {toString() { assert.fail('User objects must not be coerced'); }};
    for (const data of [NaN, Infinity, -1, 256, 1.5, null, undefined, [65], true, unsupported, 'Aé', 'A🚀', 'A\ud800']) {
        assert.equal(input.send(data), false);
    }
    assert.equal(input.send(255), true, 'explicit raw bytes still work');
    assert.equal(input.send(0), true);
    assert.deepEqual(drain(), [255, 0]);
});

test('CP/M counts normalized bytes and refuses overflowing writes whole', () => {
    const {drain, input} = cpmKeyboard(4);
    assert.equal(input.send('A'), true);
    assert.equal(input.send('B\r\n\n'), true);
    assert.equal(input.send('XY'), false);
    assert.equal(input.send('\r\n'), true);
    assert.deepEqual(drain(), [0x41, 0x42, 0x0d, 0x0d, 0x0d]);
});

test('CP/M input refuses a VDP machine without a usable ACIA', () => {
    const input = createCpmConsoleInput(undefined, () => assert.fail('No UART accepts the byte'));
    assert.equal(input.send('DIR\r'), false);
    assert.equal(input.send(0x03), false);
    assert.equal(input.flush(), 0);
});

test('CP/M Stop drops pending input and an idle or destroyed runner refuses retained screen callbacks', async t => {
    const roms = new Map(['cpm22-64k.bin', 'cpm-bios-vdp.bin', 'bbcbasic.com']
        .map(name => [`http://localhost/static/roms/${name}`, shippedRom(name)]));
    const fetchRom = t.mock.method(globalThis, 'fetch', async url => {
        assert.ok(roms.has(url), `Unexpected CP/M ROM request: ${url}`);
        return new Response(roms.get(url));
    });
    const document = globalThis.document;
    globalThis.document = {baseURI: 'http://localhost/'};
    const runner = createDebugRunner({targetKind: 'z80',
        bootMedia: {profile: 'cpm-system', machinePreset: 'CPM64K_TMS9918'}});
    try {
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        const send = runner.sendSerial;
        const fullPaste = 'X'.repeat(READY_GATED_INPUT_LIMIT);
        assert.equal(send('X'), true, 'deliver the first byte to the ACIA');
        assert.equal(send(fullPaste), true);
        assert.equal(send('X'), false, 'the pending queue is full');
        await runner.start({paused: true});
        assert.equal(send('X'), false, 'resuming a paused machine preserves its input');
        runner.stop();
        assert.equal(runner.state().phase, 'idle');
        assert.equal(send('OLD'), false);
        await runner.start({paused: true});
        assert.equal(send(fullPaste), true, 'the old paste released all its queue capacity');
        runner.destroy();
        assert.equal(send('OLD'), false);
        assert.deepEqual(new Set(fetchRom.mock.calls.map(call => call.arguments[0])), new Set(roms.keys()),
            'every fetch uses its complete shipped ROM URL, including optional BBC BASIC');
    } finally {
        runner.destroy();
        if (document === undefined) delete globalThis.document;
        else globalThis.document = document;
    }
});
