// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {FUNSCII} from 'bw-board/funscii-font.js';
import test from 'node:test';
import {isSpectrumBasicCompileResponse} from '../scripts/lib/spectrum-basic-response.mjs';
import {asmExamplesFor} from '../overlay/scratch-gui/src/lib/bw-asm/examples.js';
import {requestAssembly} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {asmProfileEnabled, selectedAsmEditorProfile} from '../overlay/scratch-gui/src/lib/bw-asm/editor-profiles.js';
import spectrumC from '../overlay/scratch-gui/src/lib/code-example-spectrum-c.js';
import spectrumBasic from '../overlay/scratch-gui/src/lib/code-example-spectrum-basic.js';
import {buildCrispBasicSpectrumImage, buildCrispBasicSpectrumRom, crispBasicSpectrumProfile} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {buildCompactC} from '../packages/crisp-basic/src/compiler-compact-targets.mjs';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {SPECTRUM_C_PROFILE, spectrumAssemblyMedia} from '../overlay/scratch-gui/src/lib/bw-asm/spectrum-assembly.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const models = ['zx48', 'zx128'];
const sourceExamples = asmExamplesFor('zx48');
const palette = [
    [0, 0, 0], [0, 0, 205], [205, 0, 0], [205, 0, 205],
    [0, 205, 0], [0, 205, 205], [205, 205, 0], [205, 205, 205],
    [0, 0, 0], [0, 0, 255], [255, 0, 0], [255, 0, 255],
    [0, 255, 0], [0, 255, 255], [255, 255, 0], [255, 255, 255]
];
const pixels = {
    border: [[0, 0, 2], [16, 16, 0]],
    paper: [[16, 16, 1], [271, 207, 1]],
    pinstripes: [[16, 16, 15], [17, 16, 0]],
    scanlines: [[16, 16, 0], [16, 17, 12]],
    checkerboard: [[16, 16, 2], [24, 16, 6], [16, 24, 6]],
    rainbow: palette.slice(0, 8).map((_, index) => [16, 16 + 24 * index, index]),
    glyph: [[136, 16, 0], [139, 16, 14]],
    diagonal: [[80, 16, 13], [81, 16, 0], [81, 17, 13]],
    window: [[48, 56, 6], [160, 56, 13]],
    bright: [[16, 16, 2], [16, 112, 10]],
    bars: palette.slice(0, 8).map((_, index) => [16 + 32 * index, 16, index]),
    keyboard: [[0, 0, 1]]
};

const assertColor = ({width, rgba}, x, y, color, id) => {
    const offset = (y * width + x) * 4;
    assert.deepEqual([...rgba.subarray(offset, offset + 4)], [...palette[color], 255], `${id} at (${x}, ${y})`);
};

async function runSpectrum (machine, out, observe, duration = 200_000_000, ownsRunner) {
    const {config, fetcher} = spectrumAssemblyMedia(machine, out);
    const {activated, detail} = await runMachineConfig(config, {fetcher, dispatch () {}});
    assert.equal(detail.kind, 'z80');
    assert.equal(detail.machineView, 'controller');
    assert.equal(detail.spectrum.kind, machine);
    assert.deepEqual(detail.widgets.map(({source, config}) => [source, config]), [['video', {width: 288, height: 224}]]);
    const slots = machine === 'zx48' ? ['rom'] : ['rom0', 'rom1'];
    assert.deepEqual(Object.keys(detail.spectrum.entries), slots);
    for (const bytes of Object.values(detail.spectrum.entries)) assert.equal(bytes.length, 0x4000);
    const oldWindow = globalThis.window;
    globalThis.window = new EventTarget();
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: activated.bootMedia, ownsRunner});
    try {
        await runner.start({paused: true});
        const target = window.__benchTarget;
        assert.ok(target, machine);
        assert.equal(target.debugTime().hz, machine === 'zx48' ? 3500000 : 3546900);
        target.run();
        target.runFor(duration);
        const frame = runner.video();
        assert.deepEqual([frame.width, frame.height], [288, 224], machine);
        await observe(frame, target, runner);
    } finally {
        runner.destroy();
        if (oldWindow === undefined) delete globalThis.window;
        else globalThis.window = oldWindow;
    }
}

test('both Spectrum machine pickers offer twelve shared standalone ROMs and no Z80 bench programs', () => {
    assert.equal(sourceExamples.length, 12);
    assert.equal(new Set(sourceExamples.map(example => example.label)).size, 12);
    assert.equal(new Set(sourceExamples.map(example => example.source)).size, 12);
    assert.deepEqual(asmExamplesFor('zx128'), sourceExamples);
    assert.ok(asmExamplesFor('z80').every(example => !sourceExamples.includes(example)));
    const bench = selectedAsmEditorProfile('z80');
    for (const machine of models) {
        const profile = selectedAsmEditorProfile(machine);
        const other = models.find(candidate => candidate !== machine);
        assert.equal(profile.device, machine);
        assert.equal(asmProfileEnabled(profile, machine), true);
        assert.equal(asmProfileEnabled(profile, machine, {remote: false}), false);
        assert.equal(asmProfileEnabled(profile, other), false);
        assert.equal(asmProfileEnabled(bench, machine), false);
        assert.equal(asmProfileEnabled(bench, machine, {override: true}), true);
    }
});

test('machine loader runs the reset ROM on both Spectrum ULA models without stock ROMs', async () => {
    const bytes = Uint8Array.of(0xf3, 0x3e, 0x02, 0xd3, 0xfe, 0x76); // DI; LD A,2; OUT (FE),A; HALT
    for (const machine of models) {
        await runSpectrum(machine, {bytes}, frame => assertColor(frame, 0, 0, 2, machine));
    }
    assert.throws(() => spectrumAssemblyMedia('z80', {bytes}), /Choose a ZX Spectrum model/);
    assert.throws(() => spectrumAssemblyMedia('zx48', {bytes: Uint8Array.of(0xff, 0x76)}), /0x0000/);
    const overrun = new Uint8Array(0x4001).fill(0xff);
    overrun.set(bytes);
    overrun[0x4000] = 0x76;
    assert.throws(() => spectrumAssemblyMedia('zx48', {bytes: overrun}), /0x0000–0x3FFF/);
});

test('the Spectrum keyboard callback stops accepting input when its controller is replaced', async () => {
    let owned = true;
    await runSpectrum('zx48', {bytes: Uint8Array.of(0xf3, 0x76)}, (_frame, _target, runner) => {
        const setKeys = runner.setSpectrumKeys;
        assert.equal(setKeys(['z']), true);
        owned = false;
        assert.equal(setKeys(['x']), false);
    }, undefined, () => owned);
});

test('the hosted assembler and shipping Spectrum runner execute all twelve sources on both models',
    {skip: process.env.BW_TEST_SPECTRUM_ASSEMBLER !== '1' ? 'set BW_TEST_SPECTRUM_ASSEMBLER=1 for the hosted toolchain' : false},
    async () => verifyGallery(sourceExamples, 'spectrum-', async (source, id) => {
        const out = await requestAssembly({source, device: 'zx48'}, {
            hostedFetch: (url, options) => fetch(url, {...options, signal: AbortSignal.timeout(20000)})
        });
        assert.equal(out.target, 'z80', id);
        assert.equal(out.route, 'hosted', id);
        return out;
    }));

async function verifyGallery (examples, idPrefix, compile) {
    const frameHashes = new Map(models.map(machine => [machine, new Set()]));
    for (const {id, source} of examples) {
        const out = await compile(source, id);
        const name = id.slice(idPrefix.length);
        for (const machine of models) {
            await runSpectrum(machine, out, (frame, target, runner) => {
                for (const [x, y, color] of pixels[name]) assertColor(frame, x, y, color, id);
                frameHashes.get(machine).add(createHash('sha256').update(frame.rgba).digest('hex'));
                if (name !== 'keyboard') return;
                assert.equal(runner.setSpectrumKeys(['z']), true);
                target.runFor(500_000);
                assertColor(runner.video(), 0, 0, 6, id + ' pressed');
                assert.equal(runner.setSpectrumKeys([]), true);
                target.runFor(500_000);
                assertColor(runner.video(), 0, 0, 1, id + ' released');
            });
        }
    }
    for (const machine of models) assert.equal(frameHashes.get(machine).size, 12, machine);
}

test('Spectrum C galleries are scoped to the Spectrum ROM profile on both machines', () => {
    assert.equal(spectrumC.length, 12);
    assert.equal(new Set(spectrumC.map(example => example.source)).size, 12);
    for (const machine of models) {
        const routes = codeLanguageRoutes('c', machine);
        assert.ok(routes.some(route => route.id === SPECTRUM_C_PROFILE && route.available));
        assert.ok(routes.every(route => route.id !== 'sdcc-z80'));
        assert.equal(codeLanguageRoutes('c', machine, {remoteToolchains: false})
            .find(route => route.id === SPECTRUM_C_PROFILE).available, false);
        assert.ok(spectrumC.every(example => examplesForCode.includes(example) &&
            matchesCodeExampleScope(example, {machine, language: 'c', runProfile: 'bw-run-c-spectrum'}) &&
            !matchesCodeExampleScope(example, {machine: 'z80', language: 'c', runProfile: 'bw-run-c-z80'})));
    }
});

async function compileSpectrumC (code, id) {
    const response = await fetch('https://stc-compiler.vercel.app/compile', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({code, target: 'z80', format: 'bin', language: 'c'}),
        signal: AbortSignal.timeout(20000)
    });
    const result = await response.json();
    assert.ok(response.ok && result.success, `${id}: ${result.error || result.log || response.status}`);
    assert.equal(result.toolchain, 'sdcc-z80');
    assert.equal(result.origin, 0);
    const bytes = Buffer.from(result.base64, 'base64');
    assert.equal(bytes.length, 0x8000);
    assert.equal(bytes[0], 0xc3, `${id}: expected JP at reset`);
    return {bytes};
}

const skipC = process.env.BW_TEST_SPECTRUM_C !== '1' ? 'set BW_TEST_SPECTRUM_C=1 for hosted SDCC' : false;
test('hosted SDCC C programs draw twelve distinct frames and read the Spectrum keyboard', {skip: skipC}, async () => {
    await verifyGallery(spectrumC, 'c-spectrum-', compileSpectrumC);
});

test('hosted SDCC crt0 initializes target RAM for initialized and BSS variables', {skip: skipC}, async () => {
    const out = await compileSpectrumC(`
        __sfr __at (0xfe) ula;
        volatile unsigned char number = 2;
        volatile unsigned char zero;
        void main(void) {
            ula = number + zero;
            for (;;) { __asm halt __endasm; }
        }`, 'initialized and BSS globals');
    for (const machine of models) {
        await runSpectrum(machine, out, frame => assertColor(frame, 0, 0, 2, machine));
    }
});


const spectrumCompilerModule = async () => ({compileSource});
const spectrumCompilerBase = 'https://unused.invalid/';

test('Spectrum BASIC exposes twelve compatible lessons per model and respects toolchain policy', () => {
    for (const machine of models) {
        const profile = crispBasicSpectrumProfile(machine);
        const routes = codeLanguageRoutes('basic', machine);
        assert.equal(routes.find(route => route.id === profile).available, true);
        assert.equal(codeLanguageRoutes('basic', machine, {remoteToolchains: false})
            .find(route => route.id === profile).available, false);
        assert.ok(!routes.some(route => route.kind === 'browser'));
        const lessons = examplesForCode.filter(example => matchesCodeExampleScope(example,
            {machine, language: 'basic', basicProfile: profile}));
        assert.equal(lessons.length, 12);
        assert.equal(new Set(lessons.map(example => example.source)).size, 12);
        for (const lesson of lessons) {
            assert.match(compileSource(lesson.source, {target: 'zx-spectrum-rom'}).c, /cb_zx_screen/, lesson.id);
        }
    }
});

test('Spectrum BASIC rejects incompatible or oversized hosted images', async () => {
    const compile = async () => ({toolchain: 'sdcc-z80', origin: 0, base64: 'wwoAABCABlEA'});
    const options = {source: 'PRINT "HI"', device: 'zx48', loadCompiler: spectrumCompilerModule,
        baseURL: spectrumCompilerBase};
    await assert.rejects(buildCrispBasicSpectrumRom({...options, compile}), /16 KiB Spectrum ROM/);
    const image = Buffer.alloc(32768, 0xff);
    image.set([0xc3, 0x03, 0x00, 0x76]);
    image[0x4000] = 0x76;
    const output = () => ({toolchain: 'sdcc-z80', origin: 0, base64: image.toString('base64')});
    await assert.rejects(buildCrispBasicSpectrumRom({...options, compile: output}), /16 KiB Spectrum ROM/);
    image[0x4000] = 0xff;
    assert.equal((await buildCrispBasicSpectrumRom({...options, compile: output})).length, 0x4000);
});

const spectrumBasicOutput = {
    greeting: ['HELLO, SPECTRUM!'],
    count: ['1', '2', '3', '4', '5'],
    countdown: ['5', '4', '3', '2', '1', 'GO!'],
    rectangle: ['AREA = 48'],
    table: Array.from({length: 10}, (_, i) => `${i + 1} X 7 = ${(i + 1) * 7}`),
    'even-odd': ['ODD', 'EVEN', 'ODD', 'EVEN', 'ODD', 'EVEN'],
    triangle: Array.from({length: 6}, (_, i) => '*'.repeat(i + 1)),
    sum: ['SUM = 55'],
    remainder: ['QUOTIENT = 7', 'REMAINDER = 2'],
    factorial: ['5! = 120'],
    squares: Array.from({length: 6}, (_, i) => `${i + 1} SQUARED = ${(i + 1) ** 2}`),
    array: ['LARGEST = 31']
};

function assertSpectrumText ({rgba, width}, expected, id) {
    for (const [row, line] of expected.entries()) {
        for (const [column, char] of Array.from(line.padEnd(32)).entries()) {
            const glyph = char.charCodeAt(0) * 8;
            for (let scan = 0; scan < 8; scan++) {
                let pixels = 0;
                for (let bit = 0; bit < 8; bit++) {
                    const offset = ((16 + row * 8 + scan) * width + 16 + column * 8 + bit) * 4;
                    if (rgba[offset] === 255) pixels |= 1 << bit;
                }
                assert.equal(pixels, FUNSCII[glyph + scan], `${id} row ${row + 1}, column ${column + 1}`);
            }
        }
    }
}

const sdcc = process.env.SDCC || 'sdcc';
test('every Spectrum BASIC lesson renders its expected text on both models',
    {skip: spawnSync(sdcc, ['--version']).status !== 0 && 'SDCC unavailable'}, async t => {
        const directory = await mkdtemp(join(tmpdir(), 'bw-spectrum-basic-'));
        t.after(() => rm(directory, {force: true, recursive: true}));
        for (const lesson of spectrumBasic.filter(example => example.machine === 'zx48')) {
            const sourcePath = join(directory, lesson.id + '.c');
            const output = join(directory, lesson.id + '.bin');
            const rom = await buildCrispBasicSpectrumRom({source: lesson.source, device: 'zx48',
                loadCompiler: spectrumCompilerModule, baseURL: spectrumCompilerBase,
                compile: async (code, target, format, language) => {
                    assert.deepEqual([target, format, language], ['z80', 'bin', 'c']);
                    await writeFile(sourcePath, code);
                    await buildCompactC({sourcePath, target: 'zx-spectrum-rom', output, cc: sdcc});
                    return {toolchain: 'sdcc-z80', origin: 0, base64: (await readFile(output)).toString('base64')};
                }});
            const expected = spectrumBasicOutput[lesson.id.replace('basic-zx48-', '')];
            assert.ok(expected, lesson.id);
            for (const machine of models) {
                await runSpectrum(machine, {bytes: rom}, frame => assertSpectrumText(frame, expected, `${machine} ${lesson.id}`),
                    2_000_000_000);
            }
        }
    });

test('the Spectrum production probe identifies a line-mapped BASIC compiler response', async () => {
    const endpoint = 'https://stc-compiler.vercel.app/compile';
    const response = (body, {url = endpoint, method = 'POST'} = {}) => ({
        url: () => url, request: () => ({method: () => method, postDataJSON: () => body})
    });
    for (const device of ['zx48', 'zx128']) {
        await buildCrispBasicSpectrumImage({
            source: 'PRINT "HELLO, SPECTRUM!"', device, lines: true,
            loadCompiler: spectrumCompilerModule, baseURL: spectrumCompilerBase,
            compile: async (code, target, format, language, options) => {
                const body = {code, target, format, language, ...options};
                assert.match(code, /^#line 1 "main\.c"\n/);
                assert.equal(code.startsWith('/* CrispBASIC C89 target: zx-spectrum-rom */'), false);
                assert.equal(isSpectrumBasicCompileResponse(response(body)), true);
                for (const [field, value] of [
                    ['code', 'int main(void) { return 0; }'], ['lines', false],
                    ['target', 'i8086'], ['format', 'hex'], ['language', 'asm']
                ]) assert.equal(isSpectrumBasicCompileResponse(response({...body, [field]: value})), false);
                assert.equal(isSpectrumBasicCompileResponse(response(body, {method: 'GET'})), false);
                assert.equal(isSpectrumBasicCompileResponse(response(body, {url: 'https://example.test/compile'})), false);
                const image = Uint8Array.of(0xc3, 0x03, 0x00, 0x76);
                return {toolchain: 'sdcc-z80', origin: 0, base64: Buffer.from(image).toString('base64')};
            }
        });
    }
});
