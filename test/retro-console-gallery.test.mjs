// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {importPackageSource} from './helpers/package-source.mjs';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {retroConsoleExamples} from '../overlay/scratch-gui/src/lib/code-example-retro-console.js';
import {runDosToolchain} from '../overlay/scratch-gui/src/lib/bw-debug/dos-toolchain-routes.js';
import {compileRiscvC} from '../overlay/scratch-gui/src/lib/bw-debug/riscv-compile.js';
import {feProgramToC} from '../overlay/scratch-gui/src/lib/bw-lang/fe-target-c.js';
import {forthProgramToC} from '../overlay/scratch-gui/src/lib/bw-lang/forth-target-c.js';
import {fetchTclProgramC} from '../overlay/scratch-gui/src/lib/bw-lang/tcl-target-c.js';
import {libraryMedia, openLibraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runCpmForth} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const live = process.env.BW_VERIFY_RETRO_CONSOLE_GALLERY === '1';
const rom = file => readFileSync(new URL(`../overlay/scratch-gui/static/roms/${file}`, import.meta.url));
const normalize = output => output.trim().replace(/\s+/g, ' ');
const expected = {
    fe: {message: 'Hello from fe', arithmetic: '14', binding: '8', branch: 'warm', countdown: '3 2 1',
        function: '36', recursion: '120', sum: '15', 'chained-test': 'medium', closure: '17',
        'sum-squares': '29', 'temperature-convert': '68'},
    tcl: {message: 'Hello from Tcl', substitution: 'My color is purple', arithmetic: '40', loop: '1 2 3 4',
        list: '3 green', branch: 'ready', dictionary: '2', procedure: '18', format: 'Reading = 7.24 V',
        accumulate: '108', sort: '3, 7, 12, 19', split: '23'},
    forth: {drop: '11', remainder: '4', compare: '1', 'bit-mask': '5', 'bit-union': '11',
        message: 'Hello from Forth', add: '15', duplicate: '81', swap: '6', emit: 'BW!',
        'signed-sum': '23', 'multiply-accumulate': '32'}
};
const byScope = (entries, language, machine) => entries.filter(example => matchesCodeExampleScope(example, {language, machine}));
const expectedFor = (language, id) => expected[language][id.slice(language.length + 1).replace(/-(stage|cpm)$/, '')];

for (const language of Object.keys(expected)) {
    test(`${language} examples are registered for the in-app DOS, i8086 and RISC-V profiles`, () => {
        const stage = byScope(retroConsoleExamples, language, 'stage');
        const riscv = byScope(retroConsoleExamples, language, 'riscv32');
        assert.equal(stage.length, 12);
        assert.equal(riscv.length, 12);
        assert.deepEqual(stage.map(example => example.source), riscv.map(example => example.source));
        for (const [machine, route] of [['stage', 'dos'], ['i8086', 'dos'], ['riscv32', 'riscv32']]) {
            assert.equal(codeLanguageRoutes(language, machine === 'stage' ? null : machine)[0].id, route);
            const catalog = byScope(examplesForCode, language, machine);
            assert.ok(new Set(catalog.map(example => example.title.en)).size >= 12);
            assert.ok(new Set(catalog.map(example => example.title.de)).size >= 12);
        }
    });

    test(`the bundled DOS ${language} interpreter runs the twelve portable lessons`, async t => {
        const tool = language === 'tcl' ? 'jim' : language;
        const toolchain = {compiler: rom(`${tool}.exe`), ...(tool === 'jim' && {support: {'JIMLIB.TCL': new TextDecoder().decode(rom('jimlib.tcl'))}})};
        const examples = byScope(retroConsoleExamples, language, 'stage');
        const check = async (source, output) => {
            const result = await runDosToolchain(tool, source, {fetchToolchain: async () => toolchain,
                maxSteps: tool === 'forth' ? 200_000_000 : 60_000_000});
            assert.equal(result.compile.terminated, true);
            assert.equal(result.compile.exitCode, 0, result.compile.screen);
            assert.equal(normalize(result.compile.screen), output);
        };
        if (language === 'forth') {
            // These independent stack exercises finish with an empty stack.
            // Run them as twelve lines to amortize zForth's software-floating-point bootstrap.
            await check(examples.map(example => example.source).join(''),
                ['zForth on DOS (8086)', ...examples.map(example => expectedFor(language, example.id))].join(' '));
        } else {
            for (const example of examples) await t.test(example.id, () => check(example.source, expectedFor(language, example.id)));
        }
    });

    test(`the hosted RISC-V ${language} runtime runs the twelve portable lessons`, {skip: !live && 'set BW_VERIFY_RETRO_CONSOLE_GALLERY=1 to run the hosted runtimes and the pinned CP/M guest'}, async t => {
        const {RiscV32Machine} = await importPackageSource('bw-board/riscv32-machine.js');
        const make = {fe: feProgramToC, forth: forthProgramToC, tcl: source => fetchTclProgramC(source, async () => new Response(rom('jimsh0.c')))}[language];
        for (const example of byScope(retroConsoleExamples, language, 'riscv32')) {
            await t.test(example.id, async () => {
                const result = await compileRiscvC({source: await make(example.source),
                    endpoint: 'https://stc-compiler.vercel.app', target: 'riscv32-gcc',
                    fetchImpl: (url, opts) => fetch(url, {...opts, signal: AbortSignal.timeout(60000)})});
                assert.ok(result.ok, `${result.reason || ''}\n${result.log || ''}`);
                const memSize = 1 << 22;
                const machine = new RiscV32Machine({memSize, resetPc: result.image.entry});
                for (const {addr, bytes} of result.image.segments) machine.load(bytes, addr);
                machine.cpu.x[2] = memSize - 4096;
                machine.run(50_000_000);
                assert.equal(machine.halted, true);
                assert.equal(machine.exitCode, 0, machine.output);
                assert.equal(normalize(machine.output), expectedFor(language, example.id));
            });
        }
    });
}

test('Z80 Forth gallery declares the CP/M guest and includes only portable CP/M recipes', () => {
    assert.equal(codeLanguageRoutes('forth', 'z80')[0].id, 'forth-cpm');
    const recipes = byScope(examplesForCode, 'forth', 'z80');
    assert.equal(recipes.length, 12);
    assert.ok(recipes.every(example => example.routes.includes('forth-cpm') && expectedFor('forth', example.id)));
});

test('the pinned CP/M Forth interpreter runs all twelve gallery files through the real CP/M guest', {skip: !live && 'set BW_VERIFY_RETRO_CONSOLE_GALLERY=1 to run the hosted runtimes and the pinned CP/M guest'}, async t => {
    const {createCpmSystem} = await importPackageSource('bw-board/cpm-system.js');
    const {CPM64K, Z80Machine} = await importPackageSource('bw-board/z80-machine.js');
    const config = await openLibraryMedia(libraryMedia.find(item => item.id === 'forth-cpm'));
    const ccpBdos = rom('cpm22-64k.bin');
    const bios = rom('cpm-bios.bin');
    const conin = bios[10] | bios[11] << 8;
    let compilerBytes;
    for (const example of byScope(retroConsoleExamples, 'forth', 'z80')) {
        await t.test(example.id, async () => {
            let media;
            const fetcher = compilerBytes && (async () => ({bytes: compilerBytes}));
            await runCpmForth(config, example.source, {...(fetcher && {fetcher}), dispatch: detail => { media = detail; }});
            compilerBytes ??= media.bytes;
            let output = '';
            const system = createCpmSystem({ccpBdos, bios, Z80Machine, CPM64K,
                files: {...media.cpmFiles, 'FORTH.COM': media.bytes}, onSerial: byte => { output += String.fromCharCode(byte); }});
            const idle = () => system.cpu.pc === conin && system.consoleIdle();
            function stepUntil (done) {
                for (let steps = 0; steps < 16_000_000 && !done(); steps++) system.step();
                assert.ok(done(), output);
            }
            stepUntil(idle);
            output = '';
            system.sendText(`${media.cpmLaunch}\r`);
            stepUntil(() => system.cpu.pc === 0x0100);
            stepUntil(idle);
            assert.deepEqual(output.split(/\r?\n/).map(normalize).filter(line => line && line !== 'FORTH' && line !== 'A>'),
                [expectedFor('forth', example.id)]);
        });
    }
});
