// Compiler doubles below prove wrapper and HTTP behavior only. They are not
// ACK binaries, source-language proofs or emulator execution evidence.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, mkdir, writeFile, readFile, readdir, rm, access} from 'node:fs/promises';
import {request} from 'node:http';
import {tmpdir} from 'node:os';
import {join, basename} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {compileResponse, LIMITS, normalizeRequest, parseAckErrors, ackEnv} from '../lib/compile-ack.js';
import {compilePascalToCom} from '../lib/compile-pascal.js';
import {createCompileServer} from '../server.js';
import {createHandler} from '../api/compile.js';

const MOCK = `import {appendFileSync, readFileSync, writeFileSync, symlinkSync} from 'node:fs';
import {spawn, spawnSync} from 'node:child_process';
const args = process.argv.slice(2);
const source = args.at(-1);
const output = args[args.indexOf('-o') + 1];
const input = readFileSync(source, 'utf8');
appendFileSync(process.env.MOCK_LOG, JSON.stringify({args, source, output, input, cwd: process.cwd()}) + '\\n');
if (input === 'compile-error') { process.stderr.write('"prog.c", line 7: syntax error\\n'); process.exit(1); }
if (input === 'missing') process.exit(0);
if (input === 'empty') { writeFileSync(output, Buffer.alloc(0)); process.exit(0); }
if (input === 'large') { writeFileSync(output, Buffer.alloc(0xff01)); process.exit(0); }
if (input === 'symlink') { symlinkSync(process.env.MOCK_LOG, output); process.exit(0); }
if (input === 'fifo') { process.exit(spawnSync('mkfifo', [output]).status ?? 1); }
if (input === 'diagnostic-overflow') { process.stderr.write('x'.repeat(100000)); setInterval(() => {}, 1000); }
else if (input === 'signal') process.kill(process.pid, 'SIGTERM');
else if (input === 'hang' || input === 'descendant') {
  if (input === 'descendant') {
    const child = spawn(process.execPath, ['-e', 'setTimeout(() => require("fs").writeFileSync(process.env.MOCK_LATE, "alive"), 2400); setInterval(() => {}, 1000)'], {stdio: 'inherit'});
    writeFileSync(process.env.MOCK_CHILD, String(child.pid));
  }
  setInterval(() => {}, 1000);
} else {
  writeFileSync(output, Buffer.from([0xcd, 0x20, 0x42]));
  if (input === 'warning') process.stderr.write('a retained warning\\n');
}
`;

async function fixture (t) {
    const root = await mkdtemp(join(tmpdir(), 'ack-service-test-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const work = join(root, 'work');
    await mkdir(work);
    const tool = join(root, 'mock-ack.mjs');
    await writeFile(tool, `#!${process.execPath}\n${MOCK}`, {mode: 0o755});
    const log = join(root, 'invocations.jsonl');
    const opts = {tempRoot: work, timeoutMs: 3000,
        env: {...process.env, ACK_BIN: tool, MOCK_LOG: log,
            MOCK_LATE: join(root, 'late'), MOCK_CHILD: join(root, 'child.pid')}};
    return {root, work, log, opts,
        calls: async () => (await readFile(log, 'utf8')).trim().split('\n').map(line => JSON.parse(line))};
}

test('all twelve profiles select exact lowercase suffix, flags and ABI (mock compiler)', async t => {
    const f = await fixture(t);
    const suffixes = {c: '.c', pascal: '.pas', modula2: '.mod', basic: '.bas'};
    for (const platform of ['msdos86', 'cpm', 'z80bench']) {
        for (const [language, suffix] of Object.entries(suffixes)) {
            const source = `source for ${language}; $(this is source, not a shell command)`;
            const {status, body} = await compileResponse({source, language, platform}, f.opts);
            assert.equal(status, 200);
            assert.equal(body.success, true);
            assert.equal(body.language, language);
            assert.equal(body.platform, platform);
            assert.equal(body.cpu, platform === 'msdos86' ? 'i8086' : 'i8080');
            assert.equal(body.abi, platform === 'msdos86' ? 'dos' : platform);
            assert.equal(body.stage, 'compile');
            assert.equal(body.executionVerified, false);
            assert.equal(body.format, platform === 'z80bench' ? 'bin' : 'com');
            assert.deepEqual(Buffer.from(body.base64, 'base64'), Buffer.from([0xcd, 0x20, 0x42]));
            assert.equal(body.bytes, 3);
            const call = (await f.calls()).at(-1);
            assert.equal(call.input, source);
            assert.equal(basename(call.source), `prog${suffix}`);
            assert.equal(basename(call.output), platform === 'z80bench' ? 'prog.bin' : 'prog.com');
            assert.deepEqual(call.args, [`-m${platform}`, ...(language === 'c' ? ['-ansi'] : []), '-O', '-o', call.output, call.source]);
            await assert.rejects(access(call.cwd));
        }
    }
    assert.equal((await f.calls()).length, 12);
    assert.deepEqual(await readdir(f.work), []);
});

test('legacy direct API and all source aliases retain Pascal/DOS', async t => {
    const f = await fixture(t);
    for (const input of ['legacy', {source: 'legacy'}, {pascal: 'legacy'}, {code: 'legacy'}, {src: 'legacy'},
        {source: null, pascal: 'legacy'}, {source: 'legacy', code: 'legacy'}]) {
        const {status, body} = await compileResponse(input, f.opts);
        assert.equal(status, 200);
        assert.equal(body.success, true);
        assert.equal(body.language, 'pascal');
        assert.equal(body.platform, 'msdos86');
    }
    const direct = await compilePascalToCom('legacy', {...f.opts, optimize: false});
    assert.equal(direct.ok, true);
    assert.ok(direct.com instanceof Uint8Array);
    assert.equal((await f.calls()).at(-1).args.includes('-O'), false);
    assert.deepEqual(await compilePascalToCom('  ', f.opts),
        {ok: false, stderr: 'there is no Pascal to compile', code: null});
});

test('invalid requests never spawn or create a workspace', async t => {
    const f = await fixture(t);
    const invalid = [null, [], {}, {source: 1}, {source: ' '}, {source: '\0'},
        {source: 'x', language: 'C'}, {source: 'x', language: null},
        {source: 'x', language: '../c'}, {source: 'x', platform: 'pc86'},
        {source: 'x', platform: ['cpm']}, {source: 'x', platform: '-mmsdos86'},
        {source: 'x', options: ['-i']}, {source: 'x', target: 'cpm'},
        {source: 'x', code: 'different'}, {code: 'x', language: 'c'},
        {pascal: 'x', platform: 'cpm'}];
    for (const request of invalid) {
        const response = await compileResponse(request, f.opts);
        assert.equal(response.status, 400, JSON.stringify(request));
        assert.equal(response.body.success, false);
    }
    const tooBig = await compileResponse({source: 'é'.repeat(LIMITS.sourceBytes / 2 + 1)}, f.opts);
    assert.equal(tooBig.status, 413, 'source limit counts UTF-8 bytes');
    await assert.rejects(access(f.log));
    assert.deepEqual(await readdir(f.work), []);
});

test('compiler rejection is a learner error; warnings and line diagnostics survive', async t => {
    const f = await fixture(t);
    const rejected = await compileResponse({source: 'compile-error', language: 'c'}, f.opts);
    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.success, false);
    assert.deepEqual(rejected.body.errors, [{line: 7, message: 'syntax error'}]);
    assert.equal(rejected.body.base64, undefined);
    const warning = await compileResponse('warning', f.opts);
    assert.deepEqual(warning.body.warnings, ['a retained warning']);
    assert.deepEqual(await readdir(f.work), []);
    assert.deepEqual(parseAckErrors('PROG.PAS, 27: close error\nprog.c:3: bad token\nLINE 6:bad BASIC'),
        [{line: 27, message: 'close error'}, {line: 3, message: 'bad token'}, {line: 6, message: 'bad BASIC'}]);
});

test('no artifact, empty/oversized/symlink output and abnormal exit are infrastructure failures', async t => {
    const f = await fixture(t);
    for (const source of ['missing', 'empty', 'large', 'symlink', 'signal']) {
        const response = await compileResponse(source, f.opts);
        assert.equal(response.status, 500, source);
        assert.equal(response.body.success, false);
        assert.equal(response.body.base64, undefined);
        assert.deepEqual(await readdir(f.work), []);
    }
    const absent = await compileResponse('x', {...f.opts, env: {...f.opts.env, ACK_BIN: join(f.root, 'absent')}});
    assert.equal(absent.status, 500);
    assert.match(absent.body.error, /cannot run ACK/);
    assert.deepEqual(await readdir(f.work), []);
});

test('diagnostic limit stops the compiler and cleans its workspace', async t => {
    const f = await fixture(t);
    const response = await compileResponse('diagnostic-overflow', {...f.opts, diagnosticBytes: 4096});
    assert.equal(response.status, 500);
    assert.match(response.body.error, /diagnostics exceeded 4096 bytes/);
    assert.ok(JSON.stringify(response.body).length < 1000);
    assert.deepEqual(await readdir(f.work), []);
});

test('FIFO artifact refusal stays bounded after the compiler exits', {skip: process.platform === 'win32'}, async t => {
    const probe = spawnSync('mkfifo', ['--help'], {stdio: 'ignore', timeout: 1000});
    if (probe.error?.code === 'ENOENT') return t.skip('mkfifo is unavailable');
    assert.ifError(probe.error);
    const f = await fixture(t);
    const env = {...f.opts.env, MOCK_WORK: f.work};
    delete env.NODE_TEST_CONTEXT;
    const script = `const {compileResponse} = await import(process.argv[1]);
        console.log(JSON.stringify(await compileResponse('fifo', {
            tempRoot: process.env.MOCK_WORK, env: process.env
        })));`;
    // Isolate this case: if O_NONBLOCK regresses, the outer timeout kills the
    // blocked open and the test fails instead of hanging the whole test suite.
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', script,
        new URL('../lib/compile-ack.js', import.meta.url).href], {
        env, encoding: 'utf8', timeout: 3000
    });
    assert.equal(child.signal, null, 'FIFO open must not wait for a writer');
    assert.equal(child.status, 0, child.stderr);
    const response = JSON.parse(child.stdout);
    assert.equal(response.status, 500);
    assert.match(response.body.error, /nonempty COM file/);
    assert.equal((await f.calls()).length, 1);
    assert.deepEqual(await readdir(f.work), []);
});

test('timeout kills the POSIX process group before workspace cleanup', {skip: process.platform === 'win32'}, async t => {
    const f = await fixture(t);
    const promise = compileResponse('descendant', {...f.opts, timeoutMs: 1500});
    const response = await promise;
    assert.equal(response.status, 500);
    assert.match(response.body.error, /timed out after 1500 ms/);
    await access(f.opts.env.MOCK_CHILD); // The test really launched a descendant.
    assert.deepEqual(await readdir(f.work), []);
    await delay(2500);
    await assert.rejects(access(f.opts.env.MOCK_LATE), 'a surviving descendant would write this marker');
});

test('environment selection and request normalization retain explicit defaults', () => {
    assert.equal(ackEnv({ACKDIR: '/x'}).ackBin, '/x/bin/ack');
    assert.equal(ackEnv({ACKDIR: '/x', ACK_BIN: '/y/ack'}).ackBin, '/y/ack');
    assert.equal(normalizeRequest('x').platform, 'msdos86');
    assert.deepEqual(parseAckErrors(''), [{message: 'compilation failed'}]);
});

test('mandatory real-compiler mode cannot turn a missing toolchain into skips', async t => {
    const f = await fixture(t);
    const absent = join(f.root, 'absent-ack');
    const env = {...process.env, ACK_REQUIRE_REAL: '1', ACK_BIN: absent, ACKDIR: f.root, TMPDIR: f.work};
    // A nested Node test process must own its runner rather than inherit the
    // outer worker's private serialization context.
    delete env.NODE_TEST_CONTEXT;
    const result = spawnSync(process.execPath,
        ['--test', fileURLToPath(new URL('./compile-real.test.mjs', import.meta.url))], {
            env, encoding: 'utf8', timeout: 10000
        });
    assert.notEqual(result.status, 0);
    assert.equal(result.signal, null, 'the child suite failed normally, not by timeout');
    assert.equal(result.stdout.includes('real ACK not configured'), false);
    assert.match(result.stdout, /cannot run ACK|ENOENT/);
});

async function functionCall (handler, body, method = 'POST') {
    const result = {headers: {}};
    const res = {
        setHeader: (key, value) => { result.headers[key] = value; },
        status: status => { result.status = status; return res; },
        json: value => { result.body = value; },
        end: () => { result.body = null; }
    };
    await handler({method, headers: {}, body}, res);
    return result;
}

test('Node and function adapters agree on success, learner errors and malformed requests', async t => {
    const f = await fixture(t);
    const server = createCompileServer(f.opts);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => { server.closeAllConnections?.(); server.close(resolve); }));
    const url = `http://127.0.0.1:${server.address().port}/compile`;
    const handler = createHandler(f.opts);
    const bodies = [
        JSON.stringify({source: 'x', language: 'c', platform: 'cpm'}),
        JSON.stringify({pascal: 'legacy'}), JSON.stringify({source: 'compile-error'}),
        '{broken', 'null', '[]', '"not an object"', '{}',
        JSON.stringify({source: 42}), JSON.stringify({source: 'x', platform: 'unknown'}),
        JSON.stringify({source: 'x', language: 'c; touch /tmp/no'}),
        JSON.stringify({source: 'é'.repeat(LIMITS.sourceBytes / 2 + 1)})
    ];
    for (const raw of bodies) {
        const node = await fetch(url, {method: 'POST', headers: {'content-type': 'application/json', connection: 'close'}, body: raw});
        const nodeBody = await node.json();
        const fn = await functionCall(handler, Buffer.from(raw));
        assert.equal(node.status, fn.status);
        assert.deepEqual(nodeBody, fn.body);
        // Function hosts commonly provide already-parsed JSON.
        try {
            const parsed = JSON.parse(raw);
            const host = await functionCall(handler, parsed);
            assert.equal(host.status, fn.status);
            assert.deepEqual(host.body, fn.body);
        } catch (error) {
            if (!(error instanceof SyntaxError)) throw error;
        }
    }
    // The HTTP server can send 413 as soon as it sees the declared length.
    // Read that response without racing a large upload against socket closure.
    const oversized = Buffer.from(JSON.stringify({source: 'x'.repeat(LIMITS.bodyBytes)}));
    const earlyRejection = await new Promise((resolve, reject) => {
        const req = request(url, {method: 'POST', headers: {'content-type': 'application/json',
            'content-length': oversized.length, connection: 'close'}}, async res => {
            try {
                const chunks = [];
                for await (const chunk of res) chunks.push(chunk);
                resolve({status: res.statusCode, body: JSON.parse(Buffer.concat(chunks).toString('utf8'))});
            } catch (error) { reject(error); }
        });
        req.on('error', reject);
        req.end();
    });
    const functionRejection = await functionCall(handler, oversized);
    assert.equal(earlyRejection.status, 413);
    assert.equal(earlyRejection.status, functionRejection.status);
    assert.deepEqual(earlyRejection.body, functionRejection.body);

    const options = await functionCall(handler, undefined, 'OPTIONS');
    assert.equal(options.status, 204);
    assert.equal(options.body, null);
    assert.equal((await functionCall(handler, {}, 'PUT')).status, 405);
    const health = await fetch(url.replace('/compile', '/health'));
    const fnHealth = await functionCall(handler, undefined, 'GET');
    assert.deepEqual(await health.json(), fnHealth.body);
    assert.equal(fnHealth.body.stage, 'configuration');
    assert.equal(fnHealth.body.executionVerified, false);
});

test('double-encoded JSON strings never reach ACK through either adapter', async t => {
    const f = await fixture(t);
    const server = createCompileServer(f.opts);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(() => new Promise(resolve => { server.closeAllConnections?.(); server.close(resolve); }));
    const url = `http://127.0.0.1:${server.address().port}/compile`;
    const handler = createHandler(f.opts);
    const objectShapedString = JSON.stringify({source: 'x', language: 'c', platform: 'cpm'});
    const raw = JSON.stringify(objectShapedString);
    const node = await fetch(url, {
        method: 'POST', headers: {'content-type': 'application/json', connection: 'close'}, body: raw
    });
    const nodeBody = await node.json();
    assert.equal(node.status, 400);
    assert.equal(nodeBody.success, false);
    for (const body of [Buffer.from(raw), JSON.parse(raw)]) {
        const fn = await functionCall(handler, body);
        assert.equal(fn.status, node.status);
        assert.deepEqual(fn.body, nodeBody);
    }
    await assert.rejects(access(f.log), 'malformed bodies must not invoke the compiler');
    assert.deepEqual(await readdir(f.work), []);
});
