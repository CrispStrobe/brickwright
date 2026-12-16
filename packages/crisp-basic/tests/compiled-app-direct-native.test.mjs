// SPDX-License-Identifier: BSD-3-Clause
// This deterministic C provider qualifies the direct entry/callback boundary.
// It supplies no SDL window, renderer, audio device or distributable app package.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {verifyNativeCompiledExecutable} from '../src/compiler-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';

const options = {target: 'native', numericProfile: 'binary64', allowNativeGraphics: true, nativeApp: true};
const compiler = process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc';
const byteEvents = value => [...Buffer.from(value, 'latin1')].map(byte => `W ${byte}`);

function provider({input = [], main, extension = '', mutateHost = false} = {}) {
    return String.raw`
#include "crispbasic-app-host.h"
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct probe {
    unsigned char output[16384];
    size_t output_size, input_index;
    uint32_t clock;
    int32_t write_status, read_override, request_status;
    int mutate_host;
    struct crispbasic_app_host *caller_table;
};
static const int32_t input_bytes[] = {${input.length ? input.join(',') : '-1'}};

static int32_t write_byte(void *context, uint8_t byte) {
    struct probe *p = context;
    printf("W %u\n", (unsigned int)byte);
    if (p->mutate_host) {
        p->mutate_host = 0;
        printf("REENTER %d\n", crispbasic_app_run(p->caller_table));
        /* Dispatch must own a snapshot of the caller's table for this run. */
        memset(p->caller_table, 0, sizeof *p->caller_table);
    }
    if (p->write_status) return p->write_status;
    if (p->output_size == sizeof p->output) return -1;
    p->output[p->output_size++] = byte;
    return 0;
}
static int32_t read_byte(void *context) {
    struct probe *p = context;
    int32_t byte = p->read_override != INT32_MIN ? p->read_override :
        p->input_index < sizeof input_bytes / sizeof *input_bytes ? input_bytes[p->input_index++] : -1;
    printf("R %ld\n", (long)byte);
    return byte;
}
static uint32_t time_cs(void *context) {
    struct probe *p = context;
    printf("T %lu\n", (unsigned long)p->clock);
    return p->clock++;
}
static int32_t request(void *context, int32_t operation, const int32_t *args,
        int32_t count, int32_t *results, int32_t result_count) {
    struct probe *p = context;
    int32_t i;
    if (count < 0 || result_count < 0 || (count && !args) || (result_count && !results)) return 96;
    printf("Q %ld %ld %ld", (long)operation, (long)count, (long)result_count);
    for (i = 0; i < count; ++i) {
        /* WIDTH carries counted bytes, including NUL, under graphics ABI 1. */
        long value = operation == 16 ? ((const unsigned char *)(const void *)args)[i] : args[i];
        printf(" %ld", value);
    }
    putchar('\n');
    if (p->request_status && (operation == 1 || operation == 4)) return p->request_status;
    switch (operation) {
    case 1:
        if (count != 2 || result_count != 1) return 95;
        results[0] = 7; return 0;
    case 4:
        if (count != 0 || result_count != 1) return 95;
        results[0] = 65; return 0;
    case 5:
        if (count != 0 || result_count != 3) return 95;
        results[0] = 120; results[1] = 80; results[2] = 1; return 0;
    case 6: return count == 1 && result_count == 0 ? 0 : 95;
    case 7: return count == 4 && result_count == 0 ? 0 : 95;
    case 16:
        if (result_count != 1) return 95;
        results[0] = 42; return 0;
    case 21: return count == 1 && result_count == 0 ? 0 : 95;
    default: return 99;
    }
}
static void report(const struct probe *p, int status) {
    size_t i;
    printf("RETURN %d\nOUTPUT ", status);
    for (i = 0; i < p->output_size; ++i) printf("%02x", (unsigned int)p->output[i]);
    puts("\nAFTER");
}
${extension}
int main(int argc, char **argv) {
    struct probe p;
    struct crispbasic_app_host host;
    int status;
    memset(&p, 0, sizeof p);
    memset(&host, 0, sizeof host);
    p.clock = 123;
    p.read_override = INT32_MIN;
    p.mutate_host = ${mutateHost ? 1 : 0};
    p.caller_table = &host;
    if (argc > 1) p.write_status = (int32_t)strtol(argv[1], NULL, 10);
    if (argc > 2) p.read_override = (int32_t)strtol(argv[2], NULL, 10);
    if (argc > 3) p.request_status = (int32_t)strtol(argv[3], NULL, 10);
    host.abi_version = CRISPBASIC_APP_HOST_ABI_VERSION;
    host.struct_size = sizeof host;
    host.context = &p;
    host.write_byte = write_byte;
    host.read_byte = read_byte;
    host.time_cs = time_cs;
    host.request = request;
    ${main ?? 'status = crispbasic_app_run(&host);\n    report(&p, status);'}
    return 0;
}
`;
}

async function build(t, source, harness = {}) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-direct-app-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const compiled = compileSource(source, {...options, filename: 'direct-app.bas'});
    assert.equal(typeof compiled.hostHeader, 'string', 'the provider consumes the separately emitted ABI header');
    const program = join(directory, 'program.c'), object = join(directory, 'program.o');
    const host = join(directory, 'host.c');
    const executable = join(directory, process.platform === 'win32' ? 'app.exe' : 'app');
    await Promise.all([
        writeFile(program, compiled.c),
        writeFile(join(directory, 'crispbasic-app-host.h'), compiled.hostHeader),
        writeFile(host, provider(harness))
    ]);
    for (const args of [
        ['-std=c99', '-O1', '-c', program, '-o', object],
        ['-std=c99', '-O1', host, object, '-lm', '-o', executable]
    ]) {
        const command = resolveToolCommand(compiler, args);
        execFileSync(command.executable, command.args, {stdio: 'pipe', windowsHide: true, timeout: 30000});
    }
    const artifact = verifyNativeCompiledExecutable(await readFile(executable));
    return {compiled, object, artifact, run(args = []) {
        const result = spawnSync(executable, args.map(String), {encoding: 'utf8', windowsHide: true, timeout: 5000,
            // Deliberately unusable pipe settings: this route must not select
            // the development renderer transport even when they are present.
            env: {...process.env, CRISPBASIC_GFX_REQ_FD: '-1', CRISPBASIC_GFX_RES_FD: '-1'}});
        assert.ifError(result.error);
        assert.equal(result.signal, null, result.stderr);
        assert.equal(result.status, 0, result.stderr);
        const lines = result.stdout.replace(/\r\n/g, '\n').trimEnd().split('\n');
        assert.equal(lines.at(-1), 'AFTER', 'the application must return to the native provider');
        const status = Number(lines.find(line => line.startsWith('RETURN '))?.slice(7));
        const output = Buffer.from(lines.find(line => line.startsWith('OUTPUT '))?.slice(7) ?? '', 'hex');
        const events = lines.filter(line => !/^(?:RETURN |OUTPUT |AFTER$)/.test(line));
        return {status, output, events, stderr: result.stderr};
    }};
}

test('direct app uses a separately linked C provider for ordered bytes and graphics requests', async t => {
    const app = await build(t, `PRINT "before";
p%=POINT(12,34)
VDU 0,255
k%=GET
MOUSE x%,y%,b%
w%=WIDTH("A"+CHR$0+CHR$255)
SOUND 1,-15,100,1
WAIT 3
PRINT ;p%;":";k%;":";x%;":";y%;":";b%;":";w%
END
`);
    const result = app.run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    assert.deepEqual(result.output, Buffer.from('before\0\xff7:65:120:80:1:42\r\n', 'latin1'));
    assert.deepEqual(result.events, [
        ...byteEvents('before'), 'Q 1 2 1 12 34', ...byteEvents('\0\xff'),
        'Q 4 0 1', 'Q 5 0 3', 'Q 16 3 1 65 0 255', 'Q 7 4 0 1 -15 100 1', 'Q 6 1 0 3',
        ...byteEvents('7:65:120:80:1:42\r\n')
    ]);
    assert.equal(app.compiled.metadata.interpreterEmbedded, false);
    assert.equal(app.compiled.metadata.nativeApp, true);
    assert.equal(app.compiled.metadata.entry, 'crispbasic_app_run');
    assert.equal(app.compiled.metadata.appHostABI, 1);
    assert.equal(app.compiled.metadata.graphicsTransport, 'direct-c');
    assert.equal(app.compiled.metadata.lifecycle, 'process-once');
});

test('text-only direct app delivers PRINT bytes through its provider', async t => {
    const app = await build(t, 'PRINT "hello";CHR$0;CHR$255\nEND\n');
    const result = app.run();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.output, Buffer.from('hello\0\xff\r\n', 'latin1'));
    assert.deepEqual(result.events, byteEvents('hello\0\xff\r\n'));
});

test('direct INPUT consumes counted bytes separately from the graphical GET request', async t => {
    const app = await build(t, 'INPUT LINE "" s$\nPRINT ;LEN s$;":";ASC MID$(s$,2,1);":";ASC RIGHT$(s$,1);":";GET\nEND\n',
        {input: [65, 0, 255, 13]});
    const result = app.run();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(result.output, Buffer.from('\r\n3:0:255:65\r\n'));
    assert.deepEqual(result.events, ['R 65', 'R 0', 'R 255', 'R 13', ...byteEvents('\r\n3:0:255:'),
        'Q 4 0 1', ...byteEvents('65\r\n')]);
});

test('direct TIME and initial RND seed use the provider clock', async t => {
    // RND(0) observes the existing seed without advancing it. With a seed
    // below 65536 its exact fractional value is seed / 65536.
    const app = await build(t, 'PRINT ;TIME\nTIME=1000\nPRINT ;TIME\nPRINT ;RND(0)*65536\nPRINT ;RND(0)*65536\nEND\n');
    const result = app.run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.toString('latin1'), '123\r\n1001\r\n126\r\n126\r\n');
    assert.deepEqual(result.events, ['T 123', ...byteEvents('123\r\n'), 'T 124', 'T 125',
        ...byteEvents('1001\r\n'), 'T 126', ...byteEvents('126\r\n126\r\n')]);
});

test('direct entry rejects incomplete hosts before execution without consuming its only run', async t => {
    const app = await build(t, 'PRINT "once"\nEND\n', {main: String.raw`
    struct crispbasic_app_host invalid;
    printf("NULL %d\n", crispbasic_app_run(NULL));
    invalid = host; invalid.abi_version++;
    printf("ABI %d\n", crispbasic_app_run(&invalid));
    invalid = host; invalid.struct_size = sizeof invalid - 1;
    printf("SIZE %d\n", crispbasic_app_run(&invalid));
    invalid = host; invalid.write_byte = NULL;
    printf("WRITE %d\n", crispbasic_app_run(&invalid));
    invalid = host; invalid.read_byte = NULL;
    printf("READ %d\n", crispbasic_app_run(&invalid));
    invalid = host; invalid.time_cs = NULL;
    printf("CLOCK %d\n", crispbasic_app_run(&invalid));
    invalid = host; invalid.request = NULL;
    printf("REQUEST %d\n", crispbasic_app_run(&invalid));
    status = crispbasic_app_run(&host);
    printf("REPEAT %d\n", crispbasic_app_run(&host));
    report(&p, status);`});
    const result = app.run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.toString('latin1'), 'once\r\n');
    assert.deepEqual(result.events, ['NULL -1', 'ABI -1', 'SIZE -1', 'WRITE -1', 'READ -1', 'CLOCK -1', 'REQUEST -1',
        ...byteEvents('once\r\n'), 'REPEAT -2']);
});

test('direct app refuses callback reentry and snapshots the caller host table', async t => {
    const app = await build(t, 'PRINT "AB";\nPRINT ;POINT(0,0)\nEND\n', {mutateHost: true});
    const result = app.run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.toString('latin1'), 'AB7\r\n');
    assert.deepEqual(result.events, ['W 65', 'REENTER -2', 'W 66', 'Q 1 2 1 0 0', ...byteEvents('7\r\n')]);
});

test('END, QUIT, fatal errors and natural return leave the native provider alive', async t => {
    for (const fixture of [
        {name: 'natural return', source: 'PRINT "return"\n', output: 'return\r\n', status: 0},
        {name: 'END inside a procedure', source: 'PROCfinish\nPRINT "unreached"\nEND\nDEF PROCfinish\nPRINT "end";\nEND\nENDPROC\n', output: 'end', status: 0},
        {name: 'QUIT status narrowed to a byte', source: 'PRINT "quit";\nQUIT 263\nPRINT "unreached"\n', output: 'quit', status: 7},
        {name: 'fatal BASIC error', source: 'PRINT "error";\nERROR 1,"direct host test"\nPRINT "unreached"\n', output: 'error', status: 1,
            error: /BASIC line 2: error 1: direct host test/}
    ]) {
        await t.test(fixture.name, async st => {
            const app = await build(st, fixture.source, {main: String.raw`
    status = crispbasic_app_run(&host);
    printf("REPEAT %d\n", crispbasic_app_run(&host));
    report(&p, status);`});
            const result = app.run();
            assert.equal(result.status, fixture.status, result.stderr);
            assert.equal(result.output.toString('latin1'), fixture.output);
            assert.equal(result.events.at(-1), 'REPEAT -2');
            if (fixture.error) assert.match(result.stderr, fixture.error);
            else assert.equal(result.stderr, '');
        });
    }
});

test('invalid byte callbacks fail without using standard input or output as a fallback', async t => {
    const outputApp = await build(t, 'PRINT "unreached"\nEND\n');
    for (const status of [-1, 1, 17, 256]) {
        const result = outputApp.run([status]);
        assert.equal(result.status, 1, `write_byte status ${status}`);
        assert.equal(result.output.length, 0);
        assert.deepEqual(result.events, ['W 117']);
        assert.match(result.stderr, /BASIC line 1:/);
    }
    const inputApp = await build(t, 'INPUT LINE "" s$\nPRINT "unreached"\nEND\n');
    for (const status of [-2, -3, 256, 2147483647]) {
        const result = inputApp.run([0, status]);
        assert.equal(result.status, 1, `read_byte status ${status}`);
        assert.equal(result.output.length, 0);
        assert.deepEqual(result.events, [`R ${status}`]);
        assert.match(result.stderr, /BASIC line 1:/);
    }
    const eof = inputApp.run([0, -1]);
    assert.equal(eof.status, 1);
    assert.match(eof.stderr, /end of input/);
});

test('direct requests distinguish provider failures from trappable Escape', async t => {
    const app = await build(t, 'PRINT ;POINT(0,0)\nEND\n');
    for (const status of [-1, 1, 2, 256, 2147483647]) {
        const result = app.run([0, -2147483648, status]);
        assert.equal(result.status, 1, `request status ${status}`);
        assert.equal(result.output.length, 0);
        assert.deepEqual(result.events, ['Q 1 2 1 0 0']);
        assert.match(result.stderr, /BASIC line 1:.*request failed/);
    }
    const escape = await build(t, 'ON ERROR PRINT ;ERR;":";REPORT$:END\nk%=GET\nPRINT "unreached"\nEND\n');
    const result = escape.run([0, -2147483648, 17]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.toString('latin1'), '17:Escape\r\n');
    assert.equal(result.stderr, '');
    assert.deepEqual(result.events, ['Q 21 1 0 1', 'Q 4 0 1', ...byteEvents('17:Escape\r\n')]);
});

test('BASIC traps provider failure and explicit ON ERROR OFF prevents recursive recovery', async t => {
    const recoverable = await build(t, 'ON ERROR PRINT ;ERR;":";REPORT$:END\np%=POINT(0,0)\nPRINT "unreached"\nEND\n');
    const recovered = recoverable.run([0, -2147483648, 2]);
    assert.equal(recovered.status, 0, recovered.stderr);
    assert.equal(recovered.stderr, '');
    assert.equal(recovered.output.toString('latin1'), '255:application host graphics request failed\r\n');
    assert.deepEqual(recovered.events, ['Q 21 1 0 1', 'Q 1 2 1 0 0',
        ...byteEvents('255:application host graphics request failed\r\n')]);

    const failingHandler = await build(t, 'ON ERROR ON ERROR OFF:PRINT "handler":END\nERROR 1,"trigger"\nPRINT "unreached"\nEND\n');
    // Global BBC handlers remain active until explicitly disabled. Recovery
    // must disable its handler before an output callback that could fail.
    // The existing 5-second process timeout also guards against regressions
    // that recursively retry the failed recovery or hang in error delivery.
    const failed = failingHandler.run([1]);
    assert.equal(failed.status, 1, failed.stderr);
    assert.equal(failed.output.length, 0);
    assert.match(failed.stderr, /application host rejected an output byte/);
    assert.deepEqual(failed.events, ['W 104']);
});

test('direct program object exports its entry without main, interpreter or renderer-pipe imports', {
    skip: process.platform === 'win32' && 'Object-symbol inspection is qualified with the POSIX nm utility'
}, async t => {
    const app = await build(t, 'PRINT "native";POINT(0,0)\nEND\n');
    // The linked image has already passed format and architecture checks.
    // Select its ELF backend directly to avoid loading unrelated BFD plugins
    // from the runner. Other hosts retain their native nm invocation.
    const bfdTarget = process.platform === 'linux' && app.artifact.format === 'elf64' && app.artifact.byteOrder === 'LE'
        ? {x64: 'elf64-x86-64', arm64: 'elf64-littleaarch64'}[app.artifact.architecture] : undefined;
    const args = [...(bfdTarget ? ['--target=' + bfdTarget] : []), app.object];
    let symbols;
    try { symbols = execFileSync('nm', args, {encoding: 'utf8', timeout: 10000}); }
    catch (error) {
        t.diagnostic('nm symbol inspection: ' + JSON.stringify({args, compiler, artifact: app.artifact,
            objectBytes: await readFile(app.object).then(bytes => bytes.length, () => null)}));
        throw error;
    }
    assert.match(symbols, /\bT _?crispbasic_app_run\s*$/m);
    assert.doesNotMatch(symbols, /\b[TU] _?(?:main|exit|system|popen|dlopen|fork|execve|read|write|pipe|mmap|getenv)\s*$/m);
    assert.doesNotMatch(symbols, /crispbasic_sdl_|bbmain|bbeval|bbexec|lexan|tokit/);
    assert.equal(app.compiled.metadata.interpreterEmbedded, false);
    assert.equal(app.run().output.toString('latin1'), 'native7\r\n');
});

const statusInputProvider = String.raw`
static int input_cancelled;
static struct crispbasic_app_input *caller_input;
static int32_t status_input(void *context, int32_t *byte) {
    struct probe *p = context;
    int32_t value = read_byte(context);
    if (caller_input) {
        printf("REENTER_INPUT %d\n", crispbasic_app_run_with_input(p->caller_table, NULL, caller_input));
        memset(caller_input, 0, sizeof *caller_input);
        caller_input = NULL;
    }
    /* A provider may set a shared cancellation flag while a read is active. */
    if (p->write_status == 77) { p->write_status = 0; input_cancelled = 1; }
    if (p->request_status) return p->request_status;
    if (value == -1) return -1;
    *byte = value;
    return 0;
}
static int32_t input_cancel(void *context) { (void)context; return input_cancelled; }
`;
const inputEntry = String.raw`
    struct crispbasic_app_input input = {CRISPBASIC_APP_INPUT_ABI_VERSION, sizeof input, &p, status_input};
    struct crispbasic_app_control control = {CRISPBASIC_APP_CONTROL_ABI_VERSION, sizeof control, &p, input_cancel};
    status = crispbasic_app_run_with_input(&host, &control, &input);
    report(&p, status);
`;

test('optional status input preserves binary bytes, EOF and callback failure while old input keeps its ABI', async t => {
    const app = await build(t, 'INPUT LINE "" s$\nPRINT ;LEN s$;":";ASC MID$(s$,2,1);":";ASC RIGHT$(s$,1)\nEND\n',
        {extension: statusInputProvider, main: inputEntry, input: [65, 0, 255, 13]});
    const valid = app.run();
    assert.equal(valid.status, 0, valid.stderr);
    assert.equal(valid.output.toString('latin1'), '\r\n3:0:255\r\n');
    const eof = app.run([0, -1]);
    assert.equal(eof.status, 1);
    assert.match(eof.stderr, /end of input/);
    for (const [byte, status] of [[256, 0], [-2, 0], [65, 255], [65, -2]]) {
        const failed = app.run([0, byte, status]);
        assert.equal(failed.status, 1, failed.stderr);
        assert.match(failed.stderr, /application host byte input failed/);
    }
    const legacy = await build(t, 'ON ERROR PRINT ;ERR;":";REPORT$:END\nINPUT LINE "" s$\nEND\n');
    const failed = legacy.run([0, -17]);
    assert.equal(failed.output.toString('latin1'), '255:application host byte input failed\r\n');
});

test('optional input reports catchable Escape and cancellation wins over Escape, EOF and failure', async t => {
    const source = 'ON ERROR PRINT ;ERR;":";REPORT$:END\nINPUT LINE "" s$\nPRINT "unreached"\nEND\n';
    const app = await build(t, source, {extension: statusInputProvider, main: inputEntry});
    const escaped = app.run([0, 65, 17]);
    assert.equal(escaped.status, 0, escaped.stderr);
    assert.equal(escaped.output.toString('latin1'), '17:Escape\r\n');
    for (const [byte, status] of [[65, 0], [-1, 0], [65, 17], [65, 255]]) {
        const cancelled = app.run([77, byte, status]);
        assert.equal(cancelled.status, -3, cancelled.stderr);
        assert.equal(cancelled.output.length, 0);
    }
    const unhandled = await build(t, 'INPUT LINE "" s$\nEND\n', {extension: statusInputProvider, main: inputEntry});
    const failed = unhandled.run([0, 65, 17]);
    assert.equal(failed.status, 1);
    assert.match(failed.stderr, /Escape/);
});

test('invalid optional input tables preserve the first run and active dispatch owns its copied table', async t => {
    const main = String.raw`
    struct crispbasic_app_input input = {CRISPBASIC_APP_INPUT_ABI_VERSION, sizeof input, &p, status_input};
    struct crispbasic_app_input invalid = input;
    invalid.abi_version = 0;
    printf("INVALID_INPUT %d\n", crispbasic_app_run_with_input(&host, NULL, &invalid));
    invalid = input; invalid.struct_size = sizeof input - 1;
    printf("INVALID_INPUT %d\n", crispbasic_app_run_with_input(&host, NULL, &invalid));
    invalid = input; invalid.read_byte = NULL;
    printf("INVALID_INPUT %d\n", crispbasic_app_run_with_input(&host, NULL, &invalid));
    caller_input = &input;
    status = crispbasic_app_run_with_input(&host, NULL, &input);
    printf("REPEAT_INPUT %d\n", crispbasic_app_run_with_input(&host, NULL, &input));
    report(&p, status);
`;
    const app = await build(t, 'INPUT LINE "" s$\nPRINT s$\nEND\n',
        {extension: statusInputProvider, main, input: [79, 75, 13]});
    const result = app.run();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.output.toString('latin1'), '\r\nOK\r\n');
    assert.equal(result.events.filter(event => event === 'INVALID_INPUT -1').length, 3);
    assert.ok(result.events.includes('REENTER_INPUT -2'));
    assert.ok(result.events.includes('REPEAT_INPUT -2'));
});
