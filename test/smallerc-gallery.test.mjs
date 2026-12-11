// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, rm, symlink} from 'node:fs/promises';
import {readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, sep} from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {requestCBuild} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, groupCodeExamples, matchesCodeExampleScope, galleryExamplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const oracles = new Map([
    ['greeting', ['Hello from Smaller C!']], ['temperature', ['-6']],
    ['range', ['8', '21', '13']], ['fibonacci', ['0', '1', '1', '2', '3', '5', '8']],
    ['time-split', ['15', '17']], ['greatest-divisor', ['6']], ['chosen-sum', ['43']],
    ['histogram', ['2', '1', '3']], ['reverse-array', ['42', '23', '16', '15', '8', '4']],
    ['pause', ['Starting the pause.', 'Pause finished.']], ['bit-mask', ['5']], ['factorial', ['120']]
]);

async function runExample (source) {
    const built = await requestCBuild({source, device: 'i8086'});
    assert.deepEqual([built.route, built.target, built.profile, built.format, built.slotId, built.org],
        ['local', 'i8086', 'dos', 'com', 'com', 0x100]);
    // The build names the CPU its code needs; the Code tab hands it to the bench as dosVariant.
    assert.equal(built.variant, '80186');
    const bench = await createI8086DosBench({bytes: built.bytes, format: built.format, variant: built.variant});
    for (let step = 0; step < 100_000 && !bench.terminated; ++step) bench.step();
    assert.equal(bench.terminated, true);
    assert.equal(bench.exitCode, 0);
    return {screen: bench.screenText().map(line => line.trim()).filter(Boolean), cycles: bench.machine.cycles};
}

test('all twelve SmallerC gallery entries build offline and run on the 8086 DOS route', async t => {
    assert.ok(codeLanguageRoutes('c', 'i8086').some(route => route.id === 'smallerc' && route.available !== false));
    assert.ok(!codeLanguageRoutes('c', null).some(route => route.id === 'smallerc'));
    const entries = galleryExamplesForCode.filter(example => example.routes?.includes('smallerc'));
    const scope = {machine: 'i8086', language: 'c', runProfile: 'bw-run-c-8086'};
    assert.equal(entries.length, 12);
    assert.ok(entries.every(example => matchesCodeExampleScope(example, scope)));
    assert.ok(entries.every(example => !matchesCodeExampleScope(example, {...scope, machine: 'stage'})));
    assert.equal(groupCodeExamples(entries, example => example.title.en).length, 12);
    assert.equal(groupCodeExamples(entries, example => example.title.de).length, 12);

    // Match webpack's static/smallerc-wasm layout so requestCBuild invokes the
    // production compiler loader and assembler without replacing either one.
    const root = await mkdtemp(join(tmpdir(), 'bw-smallerc-gallery-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    await mkdir(join(root, 'static'));
    const dist = fileURLToPath(new URL('../overlay/scratch-gui/src/lib/smallerc-wasm/dist/', import.meta.url));
    await symlink(dist, join(root, 'static', 'smallerc-wasm'), 'dir');
    const oldDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    Object.defineProperty(globalThis, 'document', {value: {baseURI: pathToFileURL(root + sep).href}, configurable: true});
    t.after(() => {
        if (oldDocument) Object.defineProperty(globalThis, 'document', oldDocument);
        else delete globalThis.document;
    });
    t.mock.method(globalThis, 'fetch', url => assert.fail(`SmallerC requested the network: ${url}`));

    for (const {id, source} of entries) {
        const lesson = id.slice('c-smallerc-i8086-'.length);
        await t.test(lesson, async () => {
            const expected = oracles.get(lesson);
            assert.ok(expected, id);
            const result = await runExample(source);
            assert.deepEqual(result.screen, expected);
            if (lesson === 'pause') {
                const unpaused = await runExample(source.replace('bw_delay_ms(250);', 'bw_delay_ms(0);'));
                const difference = result.cycles - unpaused.cycles;
                assert.ok(difference >= 1_250_000 && difference < 1_250_500, `${difference} cycles for 250 ms at 5 MHz`);
            }
        });
    }
});

test('the Code tab hands the compiled program\'s CPU to the DOS bench', () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
    const run = source.slice(source.indexOf('out = await requestCBuild({source, device});'));
    // Up to the end of runCOn8086, not a fixed window.
    assert.match(run.slice(0, run.indexOf('\n    }\n')), /\.\.\.\(out\.variant && \{dosVariant: out\.variant\}\)/);
    // The image travels as bw-asm-rom-ready, whose handler rebuilds the media
    // detail field by field: the variant must survive that copy (it did not,
    // and every SmallerC lesson booted an 8086 that refused opcode FE).
    const panel = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx', import.meta.url), 'utf8');
    const handoff = panel.slice(panel.indexOf("slotId: slotId || 'rom', bytes: rom,"));
    // Within the media detail this handler builds (it ends at `}});`).
    assert.match(handoff.slice(0, handoff.indexOf('}});')), /dosVariant: e\.detail\.dosVariant/);
    assert.match(panel, /const \{dosArgs, dosFiles, dosVariant,/);
});
