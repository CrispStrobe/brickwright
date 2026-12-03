// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Worker as NodeWorker} from 'node:worker_threads';
import {createAck8052Bench} from '../overlay/scratch-gui/static/emu8052/bench.mjs';
import createCore from '../overlay/scratch-gui/static/emu8052/core.mjs';
import {ackInAppRoutes, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ACK_8052_DEVICE, runAck8052Worker} from '../overlay/scratch-gui/src/lib/bw-lang/ack-8052.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const languages = ['c', 'pascal', 'modula2', 'ack-basic'];
const routeFor = language => ackRouteFor(language, ACK_8052_DEVICE, 'mcs51');

test('8052 engine assets and source patch match their pinned hashes', async () => {
    const directory = new URL('../overlay/scratch-gui/static/emu8052/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL('provenance.json', directory), 'utf8'));
    const digest = async url => createHash('sha256').update(await readFile(url)).digest('hex');
    assert.equal(await digest(new URL('../' + manifest.patch, import.meta.url)), manifest.patchSha256);
    for (const [file, hash] of Object.entries(manifest.sha256)) {
        assert.equal(await digest(new URL(file, directory)), hash);
    }
});

test('generic 8052 exposes 32 KiB XDATA with the standard UART mode', async () => {
    const core = await createCore();
    core._emu_init_8052_console();
    core._emu_set_xdata(0x7fff, 123);
    core._emu_set_xdata(0x8000, 123);
    assert.equal(core._emu_get_xdata(0x7fff), 123);
    assert.equal(core._emu_get_xdata(0x8000), 0);
});

for (const language of languages) {
    test(`generic 8052 executes the ACK ${language} gallery example at both optimization levels`, async () => {
        const route = routeFor(language);
        assert.equal(codeLanguageRoutes(language, ACK_8052_DEVICE).filter(row => row.id === 'ack:mcs51').length, 1);
        assert.ok(!codeLanguageRoutes(language, null).some(row => row.id === 'ack:mcs51'));
        const matching = examplesForCode.filter(example => example.routes?.includes('ack:mcs51') &&
            matchesCodeExampleScope(example, {machine: ACK_8052_DEVICE, language}));
        assert.equal(matching.length, language === 'c' ? 12 : 1);
        assert.equal(matching[0].runProfile, 'bw-ack-run');
        for (const optimize of [0, 1]) {
            const artifact = await compileAck(matching[0].source, route, {loadCompiler: loadAckCompiler, optimize,
                fetcher: () => assert.fail('8052 compiles offline')});
            const bench = await createAck8052Bench(artifact);
            let output = '';
            let status = null;
            for (let slice = 0; slice < 1200 && status === null; slice++) {
                const result = bench.runSlice();
                output += new TextDecoder().decode(result.bytes);
                status = result.status;
            }
            assert.equal(output.trim(), '8052 UART 42');
            assert.equal(status, 0, output);
        }
    });
}

async function runCProgram (source, optimize) {
    const image = await compileAck(source, routeFor('c'), {loadCompiler: loadAckCompiler, optimize});
    const bench = await createAck8052Bench(image);
    let output = '';
    let status = null;
    const decoder = new TextDecoder();
    for (let slice = 0; slice < 1200 && status === null; slice++) {
        const result = bench.runSlice();
        output += decoder.decode(result.bytes);
        status = result.status;
    }
    assert.equal(status, 0, `ACK -O${optimize}: ${output}`);
    return output.trim();
}

test('generic 8052 preserves 32-bit integer carries and fractional arithmetic', async () => {
    const source = `#include <stdio.h>
volatile unsigned long left = 0x1234ffffUL, right = 2UL;
volatile float scale = 1.5F, offset = 0.25F;

int main(void) {
    unsigned long sum = left + right;
    float result = scale * offset + offset;
    if (sum != 0x12350001UL || result != 0.625F) return 1;
    puts("8052 wide arithmetic");
    return 0;
}`;
    for (const optimize of [0, 1]) {
        assert.equal(await runCProgram(source, optimize), '8052 wide arithmetic');
    }
});

test('generic 8052 copies initialized local arrays with partial words', async () => {
    const source = `#include <stdio.h>
int main(void) {
    volatile char before = 31;
    volatile char short_text[] = "ab";
    volatile char bytes[] = {1, 2, 3, 4, 5};
    volatile char padded[7] = "xyz";
    volatile char after = 37;

    if (before != 31 || after != 37) return 1;
    if (short_text[0] != 'a' || short_text[1] != 'b' || short_text[2] != 0) return 2;
    if (bytes[0] != 1 || bytes[3] != 4 || bytes[4] != 5) return 3;
    if (padded[2] != 'z' || padded[3] != 0 || padded[6] != 0) return 4;
    puts("8052 initialized arrays");
    return 0;
}`;
    for (const optimize of [0, 1]) {
        assert.equal(await runCProgram(source, optimize), '8052 initialized arrays');
    }
});

test('generic 8052 returns through repeated calls with the correct accumulator', async () => {
    const calls = '    value = increment(value);\n'.repeat(128);
    const source = `#include <stdio.h>
volatile unsigned int seed = 64U;
unsigned int increment(unsigned int value) { return value + 1U; }

int main(void) {
    unsigned int value = seed;
${calls}    if (value != 192U) return 1;
    puts("8052 calls 192");
    return 0;
}`;
    for (const optimize of [0, 1]) {
        assert.equal(await runCProgram(source, optimize), '8052 calls 192');
    }
});

test('generic 8052 preserves caller locals across sibling calls and recursion', async () => {
    const source = `#include <stdio.h>
volatile int seed = 3;

static int child(int n) {
    volatile int words[3];
    words[0] = n;
    words[1] = n + 1;
    words[2] = n + 2;
    return words[0] + words[1] + words[2];
}

static int total(int n) {
    volatile int kept[2];
    int rest;
    if (!n) return 0;
    kept[0] = n * 10;
    kept[1] = child(n);
    rest = total(n - 1);
    return rest + kept[0] + kept[1];
}

int main(void) {
    volatile int kept[2];
    kept[0] = total(seed);
    kept[1] = total(seed + 1);
    if (kept[0] != 87 || kept[1] != 142) return 1;
    puts("8052 frames 87 142");
    return 0;
}`;
    for (const optimize of [0, 1]) {
        assert.equal(await runCProgram(source, optimize), '8052 frames 87 142');
    }
});

test('8052 rejects wrong machine selection and malformed firmware', () => {
    assert.equal(ackRouteFor('c', 'stc89c52rc', 'mcs51'), null);
    assert.ok(!ackInAppRoutes('c').some(route => route.platform === 'mcs51'));
    assert.throws(() => runAck8052Worker(new TextEncoder().encode(':010000000092\n:00000001FF\n')), /checksum/);
});

test('8052 separates the ACK exit status from UART text', async () => {
    const {createCompiler} = await loadAckCompiler();
    const compiler = createCompiler();
    try {
        const {artifact} = await compiler.compile({language: 'c', target: 'mcs51',
            files: {'exit.c': '#include <stdio.h>\n#include <stdlib.h>\nint main(void) { puts("Exiting"); exit(7); }'},
            entrypoints: ['exit.c'], output: 'exit.ihx', optimize: 1});
        const bench = await createAck8052Bench(artifact);
        let output = '';
        for (let slice = 0; slice < 1200; slice++) {
            const result = bench.runSlice();
            output += new TextDecoder().decode(result.bytes);
            if (result.status !== null) {
                assert.equal(result.status, 7);
                assert.equal(output.trim(), 'Exiting');
                return;
            }
        }
        assert.fail('ACK did not send its exit byte.');
    } finally { compiler.dispose(); }
});

test('the 8052 worker streams UART bytes, reports status and terminates on Abort', async t => {
    const source = '#include <stdio.h>\nint main(void) { puts("worker"); return 17; }';
    const bytes = await compileAck(source, routeFor('c'), {loadCompiler: loadAckCompiler});
    const gui = new URL('../overlay/scratch-gui/', import.meta.url);
    const workers = [];
    class BrowserWorker {
        constructor (url, options) {
            assert.equal(url.href, new URL('static/emu8052/worker.mjs', gui).href);
            assert.equal(options.type, 'module');
            const bootstrap = `
                import {parentPort, workerData} from 'node:worker_threads';
                globalThis.addEventListener = (name, listener) => parentPort.once(name, data => listener({data}));
                globalThis.postMessage = (data, transfer) => parentPort.postMessage(data, transfer);
                globalThis.close = () => parentPort.close();
                await import(workerData);
            `;
            this.worker = new NodeWorker(new URL(`data:text/javascript,${encodeURIComponent(bootstrap)}`), {workerData: url.href});
            this.worker.on('message', data => this.onmessage?.({data}));
            this.worker.on('error', error => this.onerror?.(error));
            workers.push(this);
        }
        postMessage (data, transfer) { this.worker.postMessage(data, transfer); }
        terminate () {
            this.stopped = true;
            return this.worker.terminate();
        }
    }
    for (const [name, value] of Object.entries({document: {baseURI: gui.href}, Worker: BrowserWorker})) {
        const previous = Object.getOwnPropertyDescriptor(globalThis, name);
        Object.defineProperty(globalThis, name, {value, configurable: true});
        t.after(() => {
            if (previous) Object.defineProperty(globalThis, name, previous);
            else delete globalThis[name];
        });
    }
    const chunks = [];
    assert.equal(await runAck8052Worker(bytes, {onOutput: chunk => chunks.push(chunk)}), 17);
    assert.equal(Buffer.concat(chunks).toString().trim(), 'worker');
    assert.equal(workers[0].stopped, true);

    const abort = new AbortController();
    const pending = runAck8052Worker(bytes, {signal: abort.signal, onOutput: () => assert.fail('aborted UART')});
    abort.abort();
    await assert.rejects(pending, {name: 'AbortError'});
    assert.equal(workers[1].stopped, true);

    const cancelWithZero = new AbortController();
    const canceled = runAck8052Worker(bytes, {signal: cancelWithZero.signal});
    cancelWithZero.abort(0);
    await assert.rejects(canceled, reason => reason === 0);
    assert.equal(workers[2].stopped, true);

    await assert.rejects(runAck8052Worker(bytes, {onOutput: () => { throw null; }}),
        reason => reason === null);
    assert.equal(workers[3].stopped, true);
});
