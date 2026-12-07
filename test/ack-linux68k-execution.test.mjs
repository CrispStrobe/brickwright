// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {Worker as NodeWorker} from 'node:worker_threads';
import {runLinux68kWorker} from '../overlay/scratch-gui/src/lib/bw-lang/musashi.js';
import {ackInAppRoutes, ackRouteAvailable, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runLinux68k} from '../overlay/scratch-gui/static/musashi/linux68k.mjs';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack-frontends.js';

const loadCompiler = () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs');
const programs = {
    c: '#include <stdio.h>\nint main(void) { puts("68000"); return 0; }',
    pascal: "program verify(output); begin writeln('68000') end.",
    modula2: "MODULE Verify; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString('68000'); WriteLn END Verify.",
    'ack-basic': '10 PRINT "68000"\n20 END\n'
};

test('Musashi package verifies against the fork manifest', async () => {
    const base = new URL('../overlay/scratch-gui/static/musashi/', import.meta.url);
    const manifest = JSON.parse(await readFile(new URL('manifest.json', base)));
    assert.equal(manifest.source, '3434b29b120820b7e953ba71a66b505e4055455e');
    assert.ok(manifest.files['SoftFloat-3e-LICENSE.txt']);
    for (const [file, info] of Object.entries(manifest.files)) {
        const bytes = await readFile(new URL(file, base));
        assert.equal(bytes.length, info.bytes, file);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), info.sha256, file);
    }
});

for (const language of ['fortran', 'occam', 'algol68']) {
    test(`${language} Linux 68K gallery runs its original smoke lessons at both optimization levels`, async () => {
        const route = ackInAppRoutes(language).find(item => item.platform === 'linux68k');
        const lessons = examples.filter(item => item.language === language && item.routes.includes('ack:linux68k'));
        assert.equal(lessons.length, 12);
        const smoke = lessons.filter(lesson => /retro-console-(greeting|calculation)$/.test(lesson.id));
        assert.equal(smoke.length, 2);
        assert.equal(ackRouteAvailable(language, 'i8086', 'linux68k'), false);
        for (const lesson of smoke) {
            assert.equal(lesson.machine, null);
            assert.equal(lesson.runProfile, 'bw-ack-in-app-linux68k-run');
            for (const optimize of [0, 1]) {
                const bytes = await compileAck(lesson.source.trimEnd(), route, {loadCompiler, optimize});
                const {stdout, stderr, exitCode} = await runLinux68k(bytes);
                const text = lesson.id.endsWith('-greeting') ? 'HELLO\n' : '14\n';
                assert.deepEqual({stdout, stderr, exitCode}, {stderr: '', exitCode: 0,
                    stdout: language === 'algol68' ?
                        `STARTING ...\n${text}\n ... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION\n` : text});
            }
        }
    });
}

test('Linux 68K guest cannot open files through the console runner', async () => {
    const route = ackInAppRoutes('c').find(item => item.platform === 'linux68k');
    const source = `#include <fcntl.h>
#include <stdio.h>
int main(void) {
    if (open("guest-test.txt", O_RDONLY) != -1) return 7;
    puts("guest open denied");
    return 0;
}`;
    const bytes = await compileAck(source, route, {loadCompiler});
    const {stdout, stderr, exitCode} = await runLinux68k(bytes);
    assert.deepEqual({stdout, stderr, exitCode}, {stdout: 'guest open denied\n', stderr: '', exitCode: 0});
});

test('each ACK Linux 68K profile compiles and executes with the packaged tools', async t => {
    for (const [language, source] of Object.entries(programs)) {
        await t.test(language, async () => {
            const route = ackInAppRoutes(language).find(item => item.platform === 'linux68k');
            assert.ok(route);
            assert.equal(ackRouteAvailable(language, 'i8086', 'linux68k'), false);
            const bytes = await compileAck(source, route, {loadCompiler});
            const result = await runLinux68k(bytes);
            assert.equal(result.exitCode, 0);
            assert.equal(result.stderr, '');
            assert.equal(result.stdout, '68000\n');
        });
    }
});

test('Linux 68K checks the compiler artifact architecture and never sends source to a hosted compiler', async () => {
    const route = ackInAppRoutes('c').find(item => item.platform === 'linux68k');
    await assert.rejects(compileAck('int main(void) { return 0; }', route, {
        url: 'https://compiler.example',
        fetcher: () => assert.fail('the app must compile this route offline')
    }), /unavailable/);
    const artifact = new Uint8Array(52);
    artifact.set([0x7f, 0x45, 0x4c, 0x46, 1, 2, 1]);
    artifact.set([0, 2, 0, 3], 16);
    const loadCompiler = async () => ({
        createCompiler: () => ({
            compile: async ({language, output, target}) => ({language, filename: output, target, artifact}),
            dispose () {}
        })
    });
    await assert.rejects(compileAck('int main(void) { return 0; }', route, {loadCompiler}), /invalid Linux 68K ELF/);
});

test('the production Linux 68K worker completes and terminates on Abort', async t => {
    const route = ackInAppRoutes('c').find(item => item.platform === 'linux68k');
    const bytes = await compileAck(programs.c, route, {loadCompiler});
    const strictRoute = ackInAppRoutes('c').find(item => item.platform === 'linux68000');
    const strictBytes = await compileAck(programs.c, strictRoute, {loadCompiler});
    const gui = new URL('../overlay/scratch-gui/', import.meta.url);
    const workers = [];
    class BrowserWorker {
        constructor (url, options) {
            assert.equal(url.href, new URL('static/musashi/linux-worker.mjs', gui).href);
            assert.equal(options.type, 'module');
            const bootstrap = `
                import {parentPort, workerData} from 'node:worker_threads';
                globalThis.self = {postMessage: data => parentPort.postMessage(data)};
                await import(workerData);
                parentPort.on('message', data => self.onmessage({data}));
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
    const size = bytes.length;
    const {stdout, stderr, exitCode} = await runLinux68kWorker(bytes);
    assert.deepEqual({stdout, stderr, exitCode}, {stdout: '68000\n', stderr: '', exitCode: 0});
    assert.equal(bytes.length, size);
    assert.equal(workers[0].stopped, true);

    const abort = new AbortController();
    const pending = runLinux68kWorker(bytes, {signal: abort.signal});
    abort.abort();
    await assert.rejects(pending, {name: 'AbortError'});
    assert.equal(workers[1].stopped, true);

    const cancelWithNull = new AbortController();
    const canceled = runLinux68kWorker(bytes, {signal: cancelWithNull.signal});
    cancelWithNull.abort(null);
    await assert.rejects(canceled, reason => reason === null);
    assert.equal(workers[2].stopped, true);

    const strict = await runLinux68kWorker(strictBytes, {cpu: strictRoute.linuxCpu});
    assert.deepEqual({stdout: strict.stdout, stderr: strict.stderr, exitCode: strict.exitCode},
        {stdout: '68000\n', stderr: '', exitCode: 0});
    assert.equal(workers[3].stopped, true);
});
