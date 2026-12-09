// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ackActionPrefix, ackDiskImage, ackMachineConfig, ackRouteAvailable, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ackWasmLanguagesByTarget} from '../overlay/scratch-gui/src/lib/bw-lang/ack-packaged-profiles.js';
import {PDP11_DEVICE, readPdp11Disk, stagePdp11Program} from '../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {compilerMatrix} from '../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js';
import {examplesForCode, matchesCodeExampleScope, galleryExamplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {ACK_EM_MODELS, executeAckEm} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';
import createEmInterpreter from '../overlay/scratch-gui/static/ack-em22/stage-em-int.mjs';
import {executeEmvm} from '../overlay/scratch-gui/static/ack-emvm/runtime.mjs';
import {runV7} from '../overlay/scratch-gui/static/pdp11/v7.mjs';
import {runLinux68k} from '../overlay/scratch-gui/static/musashi/linux68k.mjs';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {createFreedosGuest, readFreedosGuestPackage} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-guest.js';
import {guestWebMedia} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {getCompilerCapabilities as getCircuitCompilerCapabilities} from
    '../overlay/scratch-gui/static/ack-circuit/compiler.mjs';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {importPackageSource} from './helpers/package-source.mjs';

const classic = ['c', 'pascal', 'modula2', 'ack-basic'];
const expected = new Map([
    ['greeting', 'Hello, Brickwright!'], ['rectangle-area', '42'], ['count-up', '1|2|3|4|5'],
    ['count-down', '5|4|3|2|1|Go!'], ['choose-message', 'Level complete'], ['sum', '15'],
    ['squares', '1|4|9|16|25'], ['coordinates', '11|12|13|21|22|23'], ['powers-of-two', '1|2|4|8|16|32'],
    ['swap', '25|14'], ['minutes-and-seconds', '12|34'], ['cube-function', '64'],
    ['retro-console-greeting', 'HELLO'], ['retro-console-calculation', '14'], ['retro-console-rectangle', '42'],
    ['retro-console-count-up', '1|2|3|4|5'], ['retro-console-count-down', '5|4|3|2|1|Go!'],
    ['retro-console-branch', 'YES'], ['retro-console-sum', '15'], ['retro-console-squares-table', '1|4|9|16|25'],
    ['retro-console-coordinates', '11|12|13|21|22|23'], ['retro-console-powers', '1|2|4|8|16|32'],
    ['retro-console-swap', '25|14'], ['retro-console-minutes', '12|34']
]);

const staticAssets = new URL('../overlay/scratch-gui/static/', import.meta.url);
const emBinary = await readFile(new URL('ack-em22/stage-em-int.wasm', staticAssets));
const emvm = await WebAssembly.compile(await readFile(new URL('ack-emvm/emvm.wasm', staticAssets)));
const diskPath = process.env.BW_PDP11_V7_DISK;
const disk = diskPath ? await readPdp11Disk(new Blob([await readFile(diskPath)])) : null;

const run = async (route, image) => {
    const {platform} = route;
    if (platform === 'pdpv7') {
        const {exitCode, stdout} = await runV7(stagePdp11Program(disk, image), 'bwrun');
        return {status: exitCode, stdout};
    }
    if (route.format === 'elf') {
        const {exitCode, stderr, stdout} = await runLinux68k(image, {cpu: route.linuxCpu});
        assert.equal(stderr, '');
        return {status: exitCode, stdout};
    }
    if (platform === 'pc86') {
        const {detail} = await runMachineConfig(ackMachineConfig(route), {
            fetcher: () => ({bytes: ackDiskImage(image)}), dispatch: () => {}
        });
        assert.equal(detail.slotId, 'disk');
        const guest = await createI8086DosBench({bytes: detail.bytes, variant: '8086', format: 'disk'});
        let lines;
        for (let batch = 0; batch < 300; batch++) {
            for (let step = 0; step < 1024; step++) guest.step();
            lines = guest.screenText().map(line => line.trim()).filter(Boolean);
            if (lines.at(-1) === 'Halted.') break;
        }
        assert.equal(lines[0], 'ACKBOOT');
        assert.equal(lines[2], 'Running.');
        assert.equal(lines.pop(), 'Halted.');
        return {status: 'halted', stdout: lines.slice(3).join('\n')};
    }
    const chunks = [];
    const collect = chunk => chunks.push(chunk);
    const status = platform === 'emvm' ? await executeEmvm(emvm, image, collect) :
        await executeAckEm(createEmInterpreter, emBinary, image, platform, collect);
    return {status, stdout: Buffer.concat(chunks).toString()};
};

const linux68000Languages = ['c', 'pascal', 'modula2'];

test('Linux 68000 profiles and gallery follow the bundled compiler capabilities', async () => {
    const target = 'linux68000';
    const {getCompilerCapabilities} = await loadAckCompiler();
    const [codeCaps, circuitCaps] = await Promise.all([
        getCompilerCapabilities({baseURL: ackWasmBundle}),
        getCircuitCompilerCapabilities({baseURL: ackWasmBundle})
    ]);
    assert.deepEqual(circuitCaps, codeCaps, 'Code and Circuit accept the same installed ACK package');
    const rows = compilerMatrix.filter(row => row.execution === 'Linux Motorola 68000 console');
    assert.equal(rows.length, linux68000Languages.length);
    assert.ok(rows.every(row => row.machine === 'None / In-app' && row.requirement === 'Packaged ACK WASM compiler'));
    const matrixLabels = {c: 'ACK C', pascal: 'ACK Pascal', modula2: 'ACK Modula-2'};
    for (const language of [...classic, 'fortran', 'occam', 'algol68', 'ack-em22', 'ack-em44']) {
        const supported = linux68000Languages.includes(language) &&
            (ackWasmLanguagesByTarget[target]?.includes(language) ?? false);
        assert.equal(ackRouteAvailable(language, null, target), supported, language);
        assert.equal(ackRouteAvailable(language, 'pybadge', target), false, language);
        assert.equal(codeLanguageRoutes(language, null).some(route => route.id === `ack:${target}`), supported, language);
        assert.equal(rows.find(row => row.label === matrixLabels[language])?.available() ?? false, supported, language);
        const examples = galleryExamplesForCode.filter(example => example.routes?.includes(`ack:${target}`) &&
            matchesCodeExampleScope(example, {machine: 'stage', language}));
        assert.equal(examples.length, supported ? 12 : 0, language);
    }
});

const platforms = [...Object.keys(ACK_EM_MODELS), 'emvm', 'pdpv7', 'linux68k', 'linux68000', 'pc86'];
for (const platform of platforms) {
    const machine = {pdpv7: PDP11_DEVICE, pc86: 'i8086'}[platform] || 'stage';
    const languages = platform === 'linux68000' ?
        linux68000Languages.filter(language => ackRouteAvailable(language, null, platform)) :
        ['emvm', 'pdpv7', 'pc86'].includes(platform) ? classic :
        [...classic, 'fortran', 'occam', ...(platform === 'em22' ? [] : ['algol68'])];
    for (const language of languages) {
        test(`${platform} ${language} gallery listings run to completion with expected output`, {
            skip: platform === 'pdpv7' && !disk && 'Set BW_PDP11_V7_DISK to the original unix_v7_rl.dsk'
        }, async t => {
            const route = ackRouteFor(language, machine === 'stage' ? null : machine, platform);
            assert.ok(route);
            const profile = `${ackActionPrefix(route, machine === 'stage' ? null : machine)}-run`;
            const prefix = {linux68k: `${language}-ack-in-app-linux68k-`,
                linux68000: `${language}-ack-in-app-linux68000-`, pc86: `${language}-ack-i8086-pc86-`,
                pdpv7: `${language}-ack-`}[platform] || `${language}-ack-in-app-check-${platform}-`;
            // The classic twelve lessons use this profile’s original interpreter. The standalone
            // Pascal provider has its own full-EM44 execution and gallery checks.
            const examples = galleryExamplesForCode.filter(example => !example.pascalProvider && example.routes?.includes(`ack:${platform}`) &&
                matchesCodeExampleScope(example, {machine, language}));
            assert.equal(examples.length, 12);
            assert.equal(new Set(examples.map(example => example.title.en)).size, 12);
            assert.ok(examples.every(example => example.runProfile === profile && example.id.startsWith(prefix)));
            if (platform === 'pc86') {
                const stage = galleryExamplesForCode.filter(example => example.routes?.includes('ack:pc86') &&
                    matchesCodeExampleScope(example, {machine: 'stage', language}));
                assert.deepEqual(stage.map(example => example.source), examples.map(example => example.source));
                assert.ok(stage.every(example => example.runProfile === 'bw-ack-in-app-pc86-run'));
            }
            for (const example of examples) {
                const key = example.id.slice(prefix.length);
                // The backend smoke tests already run the original platform-specific listing at -O0 and -O1.
                if (key === 'console' || key === 'check-v7-console') continue;
                await t.test(key, async () => {
                    const oracle = expected.get(key);
                    assert.ok(oracle, example.id);
                    const bytes = await compileAck(example.source, route, {loadCompiler: loadAckCompiler,
                        fetcher: () => assert.fail('expected packaged ACK')});
                    const result = await run(route, bytes);
                    const lines = result.stdout.trim().split(/\r?\n/).map(line => line.trim());
                    if (language === 'algol68') {
                        assert.equal(lines.shift(), 'STARTING ...');
                        assert.equal(lines.pop(), '... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION');
                        assert.equal(lines.pop(), '');
                    }
                    const visible = lines.join('|');
                    assert.deepEqual([result.status, visible], [platform === 'pc86' ? 'halted' : 0, oracle]);
                });
            }
        });
    }
}

// Boot actual FreeDOS and CWSDPMI once per language. Redirect each listing to
// its own floppy file so all output survives the 25-row VGA console.
const mediaDir = process.env.BW_ACK_FREEDOS_MEDIA;
const dosAssets = async () => {
    const [diskBytes, extenderBytes, bios, vgaRom] = await Promise.all([
        readFile(`${mediaDir}/freedos-1200.img`), readFile(`${mediaDir}/cwsdpmi.zip`),
        readFile(new URL('roms/free-386-bochs-bios.rom', staticAssets)),
        readFile(new URL('roms/free-386-vgabios-lgpl.bin', staticAssets))
    ]);
    const extender = await readFreedosGuestPackage(new Blob([extenderBytes]), {
        ...guestWebMedia.cwsdpmi, name: 'CWSDPMI', title: 'FreeDOS CWSDPMI',
        files: ['BIN/CWSDPMI.EXE', 'DOC/CWSDPMI/COPYING.CWS']
    });
    return {floppy: new Blob([diskBytes]), extender, bios, vgaRom};
};

for (const language of [...classic, 'fortran', 'occam']) {
    test(`msdos386 ${language} gallery lists twelve scoped in-app and 386 examples`, () => {
        const matching = machine => galleryExamplesForCode.filter(example => example.routes?.includes('ack:msdos386') &&
            matchesCodeExampleScope(example, {machine, language}));
        const stage = matching('stage');
        const board = matching('i80386');
        assert.equal(board.length, 12);
        assert.equal(new Set(board.map(example => example.title.en)).size, 12);
        assert.deepEqual(stage.map(example => example.source), board.map(example => example.source));
        assert.ok(stage.every(example => example.runProfile === 'bw-ack-in-app-msdos386-run'));
        assert.ok(board.every(example => example.runProfile === 'bw-ack-run'));
    });

    test(`msdos386 ${language} gallery runs every listing under FreeDOS and CWSDPMI`, {
        skip: !mediaDir && 'Set BW_ACK_FREEDOS_MEDIA to the pinned FreeDOS and CWSDPMI files'
    }, async () => {
        const assets = await dosAssets();
        const route = ackRouteFor(language, 'i80386', 'msdos386');
        const examples = galleryExamplesForCode.filter(example => example.routes?.includes('ack:msdos386') &&
            matchesCodeExampleScope(example, {machine: 'i80386', language}));
        const programs = [];
        for (const [index, example] of examples.entries()) {
            const bytes = await compileAck(example.source, route, {loadCompiler: loadAckCompiler,
                fetcher: () => assert.fail('expected packaged ACK')});
            const prefix = `${language}-ack-i80386-msdos386-`;
            assert.ok(example.id.startsWith(prefix), example.id);
            const oracle = expected.get(example.id.slice(prefix.length));
            assert.ok(oracle, example.id);
            programs.push({name: `ACK${index}`, bytes, oracle, id: example.id});
        }
        assert.equal(programs.length, 12);
        const {config, fetcher} = await createFreedosGuest(assets.floppy, {
            title: 'ACK FreeDOS gallery qualification',
            readFiles: () => [...assets.extender, ...programs.map(program => ({
                name: `${program.name}.EXE`, bytes: program.bytes
            }))],
            startup: ['CWSDPMI -p -s-', ...programs.flatMap(({name}) => [
                `${name}.EXE > ${name}.TXT`, `IF ERRORLEVEL 1 ECHO FAILED >> ${name}.TXT`
            ]), 'ECHO BW-ACK-GALLERY-DONE']
        });
        const {detail} = await runMachineConfig(config, {fetcher, dispatch: () => {}});
        assert.equal(detail.machinePreset, 'freedos-vga');
        const {createDebugTarget, applyMedia} = await importPackageSource('bw-board/index.js');
        const result = await createDebugTarget('i80386', {profile: detail.machinePreset, rejectUnsupportedX87: true});
        const {machine} = result.adapter;
        const applied = applyMedia({kind: 'i80386', adapter: result.adapter, machine}, {
            bios: assets.bios, 'vga-rom': assets.vgaRom, floppy: detail.bytes
        });
        assert.deepEqual(applied.errors, []);
        machine.reset();
        let screen = '';
        for (let batch = 0; batch < 900; batch++) {
            for (let step = 0; step < 20000; step++) machine.step();
            const vga = result.target.readMem('mem', 0xb8000, 4000);
            screen = String.fromCharCode(...vga.filter((_, offset) => offset % 2 === 0));
            if (screen.includes('BW-ACK-GALLERY-DONE')) break;
        }
        assert.match(screen, /BW-ACK-GALLERY-DONE/);
        const output = new Map(readDosFloppyFiles(result.adapter.captureFloppy()).map(({name, bytes}) =>
            [name, new TextDecoder().decode(bytes).trim().split(/\r?\n/).map(line => line.trim()).join('|')]));
        for (const {name, oracle, id} of programs) assert.equal(output.get(`${name}.TXT`), oracle, id);
    });
}
