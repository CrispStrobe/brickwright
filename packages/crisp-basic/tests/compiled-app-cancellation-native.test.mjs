// SPDX-License-Identifier: BSD-3-Clause
// Real native programs and separately linked providers exercise cooperative
// cancellation. Provider synchronization is explicit; poll counts do not stand
// in for an elapsed-time deadline or qualify renderer lifetime/restart.
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {prepareCompiledAppProject} from '../src/compiled-app-project.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';

const options = {target: 'native', numericProfile: 'binary64', allowNativeGraphics: true, nativeApp: true};
const compiler = process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc';

async function build(t, source, provider, {header, prepared, pthread = false} = {}) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-cancel-app-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const compiled = prepared ?? compileSource(source, {...options, filename: 'cancel-app.bas'});
    const program = join(directory, 'program.c'), object = join(directory, 'program.o');
    const host = join(directory, 'host.c');
    const executable = join(directory, process.platform === 'win32' ? 'app.exe' : 'app');
    await Promise.all([
        writeFile(program, compiled.c),
        writeFile(join(directory, 'crispbasic-app-host.h'), header ?? compiled.hostHeader),
        writeFile(host, provider)
    ]);
    for (const args of [
        ['-std=c99', '-O1', '-c', program, '-o', object],
        ['-std=c99', '-O1', ...(pthread ? ['-pthread'] : []), host, object, '-lm', '-o', executable]
    ]) {
        const command = resolveToolCommand(compiler, args);
        execFileSync(command.executable, command.args, {stdio: 'pipe', windowsHide: true, timeout: 30000});
    }
    return {compiled, executable, run(args = [], expectedStatus = 0) {
        const result = spawnSync(executable, args.map(String), {encoding: 'utf8', windowsHide: true, timeout: 10000,
            env: {...process.env, CRISPBASIC_GFX_REQ_FD: '-1', CRISPBASIC_GFX_RES_FD: '-1'}});
        assert.ifError(result.error);
        assert.equal(result.signal, null, result.stderr);
        assert.equal(result.status, expectedStatus, result.stderr);
        return {...result, stdout: result.stdout.replace(/\r\n/g, '\n')};
    }};
}

function provider(main = 'status = crispbasic_app_run_controlled(&host, &control);', setup = '') {
    return String.raw`
#include "crispbasic-app-host.h"
#include <assert.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
struct probe {
    unsigned polls, cancel_after, cancelled;
    unsigned writes, reads, clocks, requests, reentries;
    unsigned cancel_write, cancel_read, cancel_clock, cancel_request;
    int32_t write_status, read_override, request_status, cancel_value;
    unsigned char output[4096];
    size_t output_size;
    int mutate_tables;
    struct crispbasic_app_host *caller_host;
    struct crispbasic_app_control *caller_control;
};
static int32_t cancel_requested(void *context) {
    struct probe *p = context;
    ++p->polls;
    if (p->mutate_tables) {
        p->mutate_tables = 0;
        assert(crispbasic_app_run(p->caller_host) == -2);
        assert(crispbasic_app_run_controlled(p->caller_host, p->caller_control) == -2);
        p->reentries += 2;
        memset(p->caller_host, 0, sizeof *p->caller_host);
        memset(p->caller_control, 0, sizeof *p->caller_control);
    }
    return p->cancelled || (p->cancel_after && p->polls >= p->cancel_after) ? p->cancel_value : 0;
}
static int32_t write_byte(void *context, uint8_t byte) {
    struct probe *p = context;
    assert(!p->cancelled);
    ++p->writes;
    assert(p->output_size < sizeof p->output);
    p->output[p->output_size++] = byte;
    if (p->cancel_write) p->cancelled = 1;
    return p->write_status;
}
static int32_t read_byte(void *context) {
    struct probe *p = context;
    assert(!p->cancelled);
    ++p->reads;
    if (p->cancel_read) p->cancelled = 1;
    return p->read_override != INT32_MIN ? p->read_override : p->reads == 1 ? 'A' : 13;
}
static uint32_t time_cs(void *context) {
    struct probe *p = context;
    assert(!p->cancelled);
    ++p->clocks;
    if (p->cancel_clock) p->cancelled = 1;
    return 123;
}
static int32_t request(void *context, int32_t operation, const int32_t *args,
        int32_t count, int32_t *results, int32_t result_count) {
    struct probe *p = context;
    int32_t i;
    (void)args; (void)count;
    assert(!p->cancelled);
    ++p->requests;
    if (p->cancel_request == (unsigned)operation) p->cancelled = 1;
    for (i = 0; i < result_count; ++i) results[i] = operation == 4 ? 65 : 7;
    return operation == 21 ? 0 : p->request_status;
}
static void report(const struct probe *p, int status) {
    size_t i;
    printf("STATUS %d\nPOLLS %u\nCOUNTS %u %u %u %u\nOUTPUT ",
        status, p->polls, p->writes, p->reads, p->clocks, p->requests);
    for (i = 0; i < p->output_size; ++i) printf("%02x", (unsigned)p->output[i]);
    puts("\nAFTER");
}
int main(int argc, char **argv) {
    struct probe p;
    struct crispbasic_app_host host;
    struct crispbasic_app_control control;
    int status;
    memset(&p, 0, sizeof p);
    memset(&host, 0, sizeof host);
    memset(&control, 0, sizeof control);
    p.read_override = INT32_MIN;
    p.cancel_value = 1;
    p.caller_host = &host;
    p.caller_control = &control;
    host.abi_version = CRISPBASIC_APP_HOST_ABI_VERSION;
    host.struct_size = sizeof host;
    host.context = &p;
    host.write_byte = write_byte;
    host.read_byte = read_byte;
    host.time_cs = time_cs;
    host.request = request;
    control.abi_version = CRISPBASIC_APP_CONTROL_ABI_VERSION;
    control.struct_size = sizeof control;
    control.context = &p;
    control.cancel_requested = cancel_requested;
    (void)argc; (void)argv;
    ${setup}
    ${main}
    report(&p, status);
    return 0;
}
`;
}

function result(app, args = []) {
    const run = app.run(args);
    const lines = run.stdout.trimEnd().split('\n');
    assert.equal(lines.at(-1), 'AFTER', 'the native provider must regain control');
    const field = name => lines.find(line => line.startsWith(name + ' '))?.slice(name.length + 1);
    return {status: Number(field('STATUS')), polls: Number(field('POLLS')),
        counts: field('COUNTS').split(' ').map(Number), output: Buffer.from(field('OUTPUT') ?? '', 'hex'),
        stderr: run.stderr};
}

// Keep stdin open and empty, as it is while a user has not supplied a line.
// A signal is sent only after the actual provider flushes its readiness text.
function runWithOpenInput(app, args, {signalAfter} = {}) {
    return new Promise((resolve, reject) => {
        const child = spawn(app.executable, args.map(String), {stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true});
        let stdout = '', stderr = '', signalled = false, settled = false;
        const finish = (error, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            child.stdin.destroy();
            if (error) {
                child.kill('SIGKILL');
                reject(error);
            } else resolve(value);
        };
        const timer = setTimeout(() => finish(new Error(
            `console provider did not return after cancellation; stdout=${JSON.stringify(stdout)} stderr=${JSON.stringify(stderr)}`
        )), 10000);
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', chunk => {
            stdout += chunk;
            if (signalAfter && !signalled && stdout.includes(signalAfter)) {
                signalled = true;
                if (!child.kill('SIGINT')) finish(new Error('console provider exited before its SIGINT handshake'));
            }
        });
        child.stderr.on('data', chunk => { stderr += chunk; });
        child.on('error', error => finish(error));
        child.on('close', (status, signal) => {
            if (signalAfter && !signalled) finish(new Error('console provider exited without the expected stdout handshake'));
            else finish(null, {status, signal, stdout: stdout.replace(/\r\n/g, '\n'), stderr});
        });
    });
}

test('pre-cancelled app returns its distinct status without making host calls', async t => {
    const app = await build(t, 'PRINT "unreached"\nEND\n', provider(String.raw`
    status = crispbasic_app_run_controlled(&host, &control);
    assert(status == CRISPBASIC_APP_CANCELLED);
    assert(crispbasic_app_run(&host) == -2);
    assert(crispbasic_app_run_controlled(&host, &control) == -2);
`, 'p.cancelled = 1; if (argc > 1) p.cancel_value = (int32_t)strtol(argv[1], NULL, 10);'));
    for (const value of [1, -1, 17, -2147483648]) {
        const actual = result(app, [value]);
        assert.equal(actual.status, -3);
        assert.ok(actual.polls > 0);
        assert.deepEqual(actual.counts, [0, 0, 0, 0]);
        assert.equal(actual.output.length, 0);
        assert.equal(actual.stderr, '');
    }
    assert.equal(app.compiled.metadata.lifecycle, 'process-once');
});

test('cancellation is checked even when an accepted program has no executable statements', async t => {
    const app = await build(t, 'REM An empty program still enters the controlled lifetime.\n',
        provider(undefined, 'p.cancelled = 1;'));
    const actual = result(app);
    assert.equal(actual.status, -3);
    assert.ok(actual.polls > 0);
    assert.deepEqual(actual.counts, [0, 0, 0, 0]);
    assert.equal(actual.output.length, 0);
    assert.equal(actual.stderr, '');
});

test('invalid control tables do not consume the first accepted invocation', async t => {
    const app = await build(t, 'PRINT "accepted"\nEND\n', provider(String.raw`
    struct crispbasic_app_control invalid;
    invalid = control; invalid.abi_version++;
    assert(crispbasic_app_run_controlled(&host, &invalid) == -1);
    invalid = control; invalid.struct_size = sizeof invalid - 1;
    assert(crispbasic_app_run_controlled(&host, &invalid) == -1);
    invalid = control; invalid.cancel_requested = NULL;
    assert(crispbasic_app_run_controlled(&host, &invalid) == -1);
    assert(crispbasic_app_run_controlled(NULL, &control) == -1);
    assert(p.polls == 0 && p.writes == 0);
    status = crispbasic_app_run_controlled(&host, &control);
    assert(crispbasic_app_run_controlled(&host, &control) == -2);
`));
    const actual = result(app);
    assert.equal(actual.status, 0);
    assert.equal(actual.output.toString('latin1'), 'accepted\r\n');
    assert.equal(actual.stderr, '');
});

test('control callback reentry fails and active dispatch owns both table snapshots', async t => {
    const app = await build(t, 'PRINT "snapshot";POINT(0,0)\nEND\n', provider(String.raw`
    status = crispbasic_app_run_controlled(&host, &control);
    assert(p.reentries == 2);
    assert(host.write_byte == NULL && control.cancel_requested == NULL);
    assert(crispbasic_app_run_controlled(&host, &control) == -2);
`, 'p.mutate_tables = 1;'));
    const actual = result(app);
    assert.equal(actual.status, 0);
    assert.ok(actual.polls > 1, 'the copied control callback remains live after caller mutation');
    assert.equal(actual.output.toString('latin1'), 'snapshot7\r\n');
    assert.equal(actual.stderr, '');
});

test('compute-only loops and recursive calls cooperatively return without any I/O', async t => {
    const fixtures = [
        ['empty WHILE', 'WHILE TRUE\nENDWHILE\n'],
        ['empty REPEAT', 'REPEAT\nUNTIL FALSE\n'],
        ['empty FOR with a distant limit', 'FOR i=0 TO 1E30 STEP 1\nNEXT\n'],
        ['GOTO', '10 GOTO 10\n'],
        ['inline IF branch', '10 IF TRUE THEN GOTO 10\n'],
        ['recursive single-expression FN', 'x%=FNrecur(0)\nEND\nDEF FNrecur(n%)=FNrecur(n%+1)\n'],
        ['recursive PROC', 'PROCrecur\nEND\nDEF PROCrecur\nPROCrecur\nENDPROC\n'],
        ['loop inside an error handler', '10 ON ERROR GOTO 30\n20 ERROR 1,"trigger"\n30 GOTO 30\n'],
        ['uncatchable cancellation', 'ON ERROR PRINT "caught":END\nREPEAT\nUNTIL FALSE\n']
    ];
    for (const [name, source] of fixtures) await t.test(name, async st => {
        const app = await build(st, source, provider(undefined, 'p.cancel_after = 80;'));
        const actual = result(app);
        assert.equal(actual.status, -3);
        assert.ok(actual.polls >= 80 && actual.polls < 1000, 'cancellation makes bounded progress');
        assert.deepEqual(actual.counts, [0, 0, 0, 0]);
        assert.equal(actual.output.length, 0);
        assert.equal(actual.stderr, '');
    });
});

test('cancellation after a host callback wins over success, Escape and provider failure', async t => {
    const fixtures = [
        {name: 'write succeeds', source: 'PRINT "visible"\n', setup: 'p.cancel_write = 1;', output: 'v', counts: [1, 0, 0, 0]},
        {name: 'write fails', source: 'PRINT "visible"\n', setup: 'p.cancel_write = 1; p.write_status = 255;', output: 'v', counts: [1, 0, 0, 0]},
        {name: 'input wakes with failure', source: 'INPUT LINE "" s$\n', setup: 'p.cancel_read = 1; p.read_override = -2;', counts: [0, 1, 0, 0]},
        {name: 'clock returns', source: 'x%=TIME\n', setup: 'p.cancel_clock = 1;', counts: [0, 0, 1, 0]},
        {name: 'GET succeeds', source: 'x%=GET\n', setup: 'p.cancel_request = 4;', counts: [0, 0, 0, 2]},
        {name: 'GET reports Escape', source: 'x%=GET\n', setup: 'p.cancel_request = 4; p.request_status = 17;', counts: [0, 0, 0, 2]},
        {name: 'WAIT fails', source: 'WAIT 2147483647\n', setup: 'p.cancel_request = 6; p.request_status = 255;', counts: [0, 0, 0, 2]}
    ];
    for (const fixture of fixtures) await t.test(fixture.name, async st => {
        const source = 'ON ERROR PRINT "caught":END\n' + fixture.source + 'PRINT "unreached"\nEND\n';
        const app = await build(st, source, provider(undefined, fixture.setup));
        const actual = result(app);
        assert.equal(actual.status, -3);
        assert.deepEqual(actual.counts, fixture.counts);
        assert.equal(actual.output.toString('latin1'), fixture.output ?? '');
        assert.equal(actual.stderr, '');
    });
});

test('ordinary completion, QUIT and trappable errors agree with the unchanged entry', async t => {
    const main = String.raw`
    if (argc > 1 && argv[1][0] == '1') status = crispbasic_app_run_controlled(&host, NULL);
    else if (argc > 1 && argv[1][0] == '2') status = crispbasic_app_run_controlled(&host, &control);
    else status = crispbasic_app_run(&host);
`;
    const fixtures = [
        {source: 'PRINT "same";CHR$0;CHR$255\n', output: Buffer.from('same\0\xff\r\n', 'latin1'), status: 0},
        {source: 'PRINT "quit";\nQUIT 263\n', output: Buffer.from('quit'), status: 7},
        {source: 'ON ERROR PRINT ;ERR;":";REPORT$:END\nk%=GET\n', setup: 'p.request_status = 17;', output: Buffer.from('17:Escape\r\n'), status: 0},
        {source: 'ON ERROR PRINT ;ERR;":";REPORT$:END\np%=POINT(0,0)\n', setup: 'p.request_status = 255;', output: Buffer.from('255:application host graphics request failed\r\n'), status: 0},
        {source: 'ERROR 1,"ordinary failure"\n', output: Buffer.alloc(0), status: 1, error: /BASIC line 1: error 1: ordinary failure/},
        {source: 'FOR i%=0 TO 1 STEP 0\nNEXT\n', output: Buffer.alloc(0), status: 1, error: /BASIC line 1: STEP cannot be zero/}
    ];
    for (const fixture of fixtures) await t.test(fixture.source.split('\n')[0], async st => {
        const app = await build(st, fixture.source, provider(main, fixture.setup));
        const baseline = result(app);
        assert.equal(baseline.polls, 0);
        assert.equal(baseline.status, fixture.status);
        assert.deepEqual(baseline.output, fixture.output);
        if (fixture.error) assert.match(baseline.stderr, fixture.error);
        else assert.equal(baseline.stderr, '');
        for (const mode of [1, 2]) {
            const actual = result(app, [mode]);
            assert.deepEqual({...actual, polls: 0}, {...baseline, polls: 0});
            if (mode === 1) assert.equal(actual.polls, 0);
            else assert.ok(actual.polls > 0);
        }
    });
});

// Freeze the pre-control ABI layout instead of deriving it from the new
// production header. A provider built with the old header must still link/run.
const legacyHeader = String.raw`
#include <stddef.h>
#include <stdint.h>
#define CRISPBASIC_APP_HOST_ABI_VERSION 1u
struct crispbasic_app_host {
    uint32_t abi_version;
    size_t struct_size;
    void *context;
    int32_t (*write_byte)(void *, uint8_t);
    int32_t (*read_byte)(void *);
    uint32_t (*time_cs)(void *);
    int32_t (*request)(void *, int32_t, const int32_t *, int32_t, int32_t *, int32_t);
};
int crispbasic_app_run(const struct crispbasic_app_host *);
`;

test('the original ABI 1 header remains binary-compatible with newly emitted programs', async t => {
    const app = await build(t, 'PRINT "old provider"\nEND\n', String.raw`
#include "crispbasic-app-host.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>
static unsigned char output[128];
static size_t length;
static int32_t put(void *context, uint8_t byte) { (void)context; assert(length < sizeof output); output[length++] = byte; return 0; }
static int32_t get(void *context) { (void)context; return -1; }
static uint32_t clock_cs(void *context) { (void)context; return 0; }
static int32_t request(void *context, int32_t op, const int32_t *args, int32_t n, int32_t *out, int32_t m) {
    (void)context; (void)op; (void)args; (void)n; (void)out; (void)m; return 1;
}
int main(void) {
    struct crispbasic_app_host host;
    host.abi_version = CRISPBASIC_APP_HOST_ABI_VERSION;
    host.struct_size = sizeof host;
    host.context = NULL;
    host.write_byte = put;
    host.read_byte = get;
    host.time_cs = clock_cs;
    host.request = request;
    assert(crispbasic_app_run(&host) == 0);
    assert(crispbasic_app_run(&host) == -2);
    assert(length == sizeof "old provider\r\n" - 1);
    assert(memcmp(output, "old provider\r\n", length) == 0);
    puts("old ABI returned");
    return 0;
}
`, {header: legacyHeader});
    const actual = app.run();
    assert.equal(actual.stdout, 'old ABI returned\n');
    assert.equal(actual.stderr, '');
});

const blockingProvider = String.raw`
#define _POSIX_C_SOURCE 200809L
#include "crispbasic-app-host.h"
#include <assert.h>
#include <pthread.h>
#include <stdio.h>
#include <time.h>
struct state {
    pthread_mutex_t mutex;
    pthread_cond_t changed;
    int blocked, cancelled, callback_active, callback_returned, done, status;
    unsigned writes;
};
static struct timespec deadline(void) {
    struct timespec time;
    assert(clock_gettime(CLOCK_REALTIME, &time) == 0);
    time.tv_sec += 3;
    return time;
}
static int32_t cancelled(void *context) {
    struct state *s = context;
    int result;
    assert(pthread_mutex_lock(&s->mutex) == 0);
    result = s->cancelled;
    assert(pthread_mutex_unlock(&s->mutex) == 0);
    return result;
}
static void blocked_wait(struct state *s) {
    const struct timespec until = deadline();
    assert(pthread_mutex_lock(&s->mutex) == 0);
    assert(!s->cancelled && !s->callback_active);
    s->blocked = s->callback_active = 1;
    assert(pthread_cond_broadcast(&s->changed) == 0);
    while (!s->cancelled) assert(pthread_cond_timedwait(&s->changed, &s->mutex, &until) == 0);
    s->callback_active = 0;
    s->callback_returned = 1;
    assert(pthread_mutex_unlock(&s->mutex) == 0);
}
static int32_t put(void *context, uint8_t byte) {
    struct state *s = context;
    (void)byte;
    ++s->writes;
    return 0;
}
static int32_t get(void *context) { blocked_wait(context); return -2; }
static uint32_t clock_cs(void *context) { (void)context; return 0; }
static int32_t request(void *context, int32_t op, const int32_t *args, int32_t n, int32_t *out, int32_t m) {
    (void)args; (void)n; (void)out; (void)m;
    if (op == 21) return 0;
    assert(op == 4 || op == 6);
    blocked_wait(context);
    return 17;
}
static void *worker(void *context) {
    struct state *s = context;
    struct crispbasic_app_host host = {
        CRISPBASIC_APP_HOST_ABI_VERSION, sizeof host, s, put, get, clock_cs, request
    };
    struct crispbasic_app_control control = {
        CRISPBASIC_APP_CONTROL_ABI_VERSION, sizeof control, s, cancelled
    };
    const int status = crispbasic_app_run_controlled(&host, &control);
    assert(status == CRISPBASIC_APP_CANCELLED);
    assert(crispbasic_app_run(&host) == -2);
    assert(pthread_mutex_lock(&s->mutex) == 0);
    s->status = status;
    s->done = 1;
    assert(pthread_cond_broadcast(&s->changed) == 0);
    assert(pthread_mutex_unlock(&s->mutex) == 0);
    return NULL;
}
int main(void) {
    struct state s = {PTHREAD_MUTEX_INITIALIZER, PTHREAD_COND_INITIALIZER, 0, 0, 0, 0, 0, 0, 0};
    pthread_t thread;
    struct timespec until = deadline();
    assert(pthread_create(&thread, NULL, worker, &s) == 0);
    assert(pthread_mutex_lock(&s.mutex) == 0);
    while (!s.blocked) assert(pthread_cond_timedwait(&s.changed, &s.mutex, &until) == 0);
    assert(s.callback_active && !s.done);
    s.cancelled = 1;
    assert(pthread_cond_broadcast(&s.changed) == 0);
    until = deadline();
    while (!s.done) assert(pthread_cond_timedwait(&s.changed, &s.mutex, &until) == 0);
    assert(pthread_mutex_unlock(&s.mutex) == 0);
    assert(pthread_join(thread, NULL) == 0);
    assert(s.callback_returned && !s.callback_active && s.writes == 0 && s.status == CRISPBASIC_APP_CANCELLED);
    assert(pthread_cond_destroy(&s.changed) == 0);
    assert(pthread_mutex_destroy(&s.mutex) == 0);
    puts("cancelled blocked callback; worker joined");
    return 0;
}
`;

test('a provider wakes blocked input/graphics callbacks and joins before destroying its state', {
    skip: process.platform === 'win32' && 'This deterministic thread fixture uses POSIX pthreads'
}, async t => {
    for (const statement of ['INPUT LINE "" s$', 'k%=GET', 'WAIT 2147483647']) await t.test(statement, async st => {
        const app = await build(st, `ON ERROR PRINT "caught":END\n${statement}\nPRINT "unreached"\nEND\n`,
            blockingProvider, {pthread: true});
        const actual = app.run();
        assert.equal(actual.stdout, 'cancelled blocked callback; worker joined\n');
        assert.equal(actual.stderr, '');
    });
});

test('the documented application and console provider cancel after their configured deadline', {
    skip: process.platform === 'win32' && 'The console example uses POSIX signal and input APIs'
}, async t => {
    const example = new URL('../examples/compiler/compiled-app-cancel.json', import.meta.url);
    const [prepared, host] = await Promise.all([
        prepareCompiledAppProject(fileURLToPath(example), {host: 'direct-c-v1'}),
        readFile(new URL('../examples/compiler/app-cancel-host.c', import.meta.url), 'utf8')
    ]);
    const app = await build(t, null, host, {prepared});
    const actual = app.run([100], 130);
    assert.equal(actual.stdout, 'Running a compiled loop; the host deadline or Ctrl-C stops it.\n');
    assert.equal(actual.stderr, 'Compiled application cancelled (deadline).\n');
});

test('the real console provider handles SIGINT and a deadline while stdin stays open and empty', {
    skip: process.platform === 'win32' && 'The console example uses POSIX signal and input APIs'
}, async t => {
    const example = new URL('../examples/compiler/compiled-app-cancel.json', import.meta.url);
    const [prepared, host] = await Promise.all([
        prepareCompiledAppProject(fileURLToPath(example), {host: 'direct-c-v1'}),
        readFile(new URL('../examples/compiler/app-cancel-host.c', import.meta.url), 'utf8')
    ]);
    const compute = await build(t, null, host, {prepared});
    const ready = 'Running a compiled loop; the host deadline or Ctrl-C stops it.';
    const interruptedCompute = await runWithOpenInput(compute, [60000], {signalAfter: ready + '\r\n'});
    assert.deepEqual(interruptedCompute, {status: 130, signal: null, stdout: ready + '\n',
        stderr: 'Compiled application cancelled (SIGINT).\n'});

    // This prompt has no newline. Seeing it proves read_byte flushed output
    // and entered the input wait; there is no earlier line-buffer flush.
    const input = await build(t, 'ON ERROR PRINT "caught":END\nINPUT LINE "READY" s$\nPRINT "unreached"\nEND\n', host);
    const interruptedInput = await runWithOpenInput(input, [60000], {signalAfter: 'READY'});
    assert.deepEqual(interruptedInput, {status: 130, signal: null, stdout: 'READY',
        stderr: 'Compiled application cancelled (SIGINT).\n'});
    const expiredInput = await runWithOpenInput(input, [100]);
    assert.deepEqual(expiredInput, {status: 130, signal: null, stdout: 'READY',
        stderr: 'Compiled application cancelled (deadline).\n'});
});
