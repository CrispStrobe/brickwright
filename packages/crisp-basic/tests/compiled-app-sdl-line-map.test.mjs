// SPDX-License-Identifier: BSD-3-Clause
// Execute the hash-locked BBCSDL editor as an independent byte-level oracle.
// Device/event/renderer execution is covered by the separate SDL app suite.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const required = process.env.CRISPBASIC_REQUIRE_APP_SDL === '1';
const digest = value => createHash('sha256').update(value).digest('hex');

function run(command, args, options = {}) {
    const result = spawnSync(command, args, {cwd: root, encoding: 'utf8',
        timeout: 60000, maxBuffer: 8 << 20, ...options});
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr?.toString());
    assert.equal(result.status, 0, `${command}: ${result.stderr?.toString() || result.stdout?.toString()}`);
    return result.stdout;
}

function between(source, begin, end) {
    const start = source.indexOf(begin);
    assert.ok(start >= 0 && source.indexOf(begin, start + begin.length) < 0, `one pinned ${begin} marker`);
    const finish = source.indexOf(end, start + begin.length);
    assert.ok(finish > start, `pinned ${end} closing marker`);
    return source.slice(start + begin.length, finish);
}

test('bounded SDL line editing matches pinned osline bytes and editing under sanitizers', {
    skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the pinned BBCSDL sources', timeout: 120000
}, () => {
    const parent = join(root, '.build/native-sdl-qualification/compiled-app-sdl-line-map');
    mkdirSync(parent, {recursive: true});
    rmSync(join(parent, 'qualification.json'), {force: true});
    const lock = JSON.parse(readFileSync(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
    const upstream = resolve(process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
    const inputs = [];
    const pinned = path => {
        const entry = lock.files.find(file => file.path === path);
        assert.ok(entry, `locked source identity for ${path}`);
        const bytes = existsSync(join(upstream, '.git')) ? run('git', ['-C', upstream, 'show', `${lock.commit}:${path}`], {encoding: null}) :
            readFileSync(join(upstream, path));
        assert.equal(digest(bytes), entry.sha256, `raw pinned ${path} bytes`);
        inputs.push({path, sha256: digest(bytes)});
        return bytes.toString('utf8');
    };
    const mos = pinned('src/bbcmos.c'), vdu = pinned('src/bbcvdu.c');
    const header = pinned('include/bbcsdl.h'), license = pinned('licence.txt');
    const defines = (source, names) => names.map(name => {
        const match = new RegExp(`^#define\\s+${name}\\s+[^\\n]+`, 'm').exec(source);
        assert.ok(match, `pinned ${name} value`);
        return match[0];
    }).join('\n');
    const flags = defines(header, ['BIT0', 'BIT7', 'IOFLAG', 'UTF8', 'EVT_VDU']);
    const keys = defines(vdu, ['INSERT_KEY', 'CARET_LEFT', 'CARET_RIGHT', 'CARET_UP', 'CARET_DOWN', 'COPY_KEY', 'CANCEL_COPY']);
    const lengths = 'static int vdulen[] = {' + between(mos, 'static int vdulen[] = {', '} ;') + '};';
    const output = 'static void reference_oswrch(unsigned char vdu)\n{' +
        between(mos, 'void oswrch (unsigned char vdu)\n{', '\n}\n') + '\n}';
    const copy = 'static int copkey_ (int *xy, int al)\n{' +
        between(vdu, 'int copkey_ (int *xy, int al)\n{', '\n}\n') + '\n}';
    const line = 'static void osline (char *buffer)\n{' +
        between(mos, 'void osline (char *buffer)\n{', '\n}\n') + '\n}';
    const harness = `/* Altered test extraction from BBCSDL ${lock.commit}.\n${license}\n*/
#include <assert.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "line-input.h"
${flags}
${keys}
${lengths}
static unsigned char vflags;
static union { uint32_t aligned[3]; unsigned char bytes[12]; } vdu_storage;
#define vduq (vdu_storage.bytes)
#define queue (vduq[10])
static unsigned char optval;
static void *spchan;
static void osbput(void *channel, unsigned char byte) { (void)channel; (void)byte; abort(); }
static int SDL_RWwrite(void *channel, const void *bytes, int width, int length) {
    (void)channel; (void)bytes; (void)width; (void)length; abort();
}
static void BBC_RWclose(void *channel) { (void)channel; abort(); }
static void pushev(int code, void *first, void *second) { (void)code; (void)first; (void)second; }
static void getcsr(int *x, int *y) { (void)x; (void)y; }
${output}
static unsigned char trace[262144], expected_trace[262144];
static size_t trace_length;
static void oswrch(unsigned char byte) {
    assert(trace_length < sizeof trace); trace[trace_length++] = byte;
    reference_oswrch(byte);
}
static int textx, texty;
static unsigned char cmcflg;
static void blob(void) { abort(); }
static void swap(int *xy) { (void)xy; abort(); }
static int getch(int x, int y) { (void)x; (void)y; abort(); }
static void mcsr(int flags_) { (void)flags_; abort(); }
static int gcsr(void) { abort(); }
static void vducurs(void) { }
${copy}
static int copykey(int *cc, int key) { return copkey_(cc, key); }
static char sclflg;
static int charx, chary;
static int SDL_HasClipboardText(void) { return 0; }
static char *SDL_GetClipboardText(void) { abort(); }
static char *keystr[1];
static unsigned char *keyptr;
static const unsigned char *key_bytes;
static size_t key_position, key_length;
static unsigned char osrdch(void) { assert(key_position < key_length); return key_bytes[key_position++]; }
${line}
` + String.raw`
static int fail_after = -1, bad_flags, bad_insert;
static int write_byte(void *context, uint8_t byte) {
    (void)context;
    if (fail_after >= 0 && (int)trace_length == fail_after) return 1;
    oswrch(byte); return 0;
}
static int get_flags(void *context) {
    (void)context;
    if (bad_flags) return bad_flags;
    return ((vflags & UTF8) ? CB_SDL_LINE_UTF8 : 0) |
        ((vflags & IOFLAG) ? CB_SDL_LINE_OVERTYPE : 0) |
        (queue ? CB_SDL_LINE_VDU_PENDING : 0);
}
static int insert(void *context) {
    (void)context; int cc = -1;
    if (bad_insert) return -1;
    (void)copkey_(&cc, INSERT_KEY); return 0;
}
static const struct cb_sdl_line_ops ops = {NULL, write_byte, get_flags, insert};
static void reset(unsigned flags_) {
    vflags = flags_; memset(&vdu_storage, 0, sizeof vdu_storage); trace_length = 0;
    fail_after = -1; bad_flags = bad_insert = 0;
}
static unsigned comparisons, bytes_compared, rejected, io_failures;
static void compare(const unsigned char *bytes, size_t count, unsigned flags_) {
    char expected[256] = {0};
    struct cb_sdl_line_input actual;
    unsigned char result[256]; size_t length = 0, expected_length = 0;
    reset(flags_); key_bytes = bytes; key_position = 0; key_length = count;
    osline(expected);
    assert(key_position == key_length);
    size_t output_length = trace_length;
    unsigned final_flags = vflags, pending = queue;
    memcpy(expected_trace, trace, output_length);
    while (expected_length < sizeof expected && expected[expected_length] != 13) ++expected_length;
    assert(expected_length < sizeof expected); ++expected_length;
    reset(flags_); cb_sdl_line_input_init(&actual);
    for (size_t i = 0; i < count; ++i) {
        assert(cb_sdl_line_input_read(&actual) == -1);
        int status = cb_sdl_line_input_feed(&actual, bytes[i], &ops);
        assert(status == (i + 1 == count ? CB_SDL_LINE_READY : CB_SDL_LINE_PENDING));
    }
    while (actual.ready) {
        assert(length < sizeof result);
        int byte = cb_sdl_line_input_read(&actual);
        assert(byte >= 0 && byte <= 255); result[length++] = byte;
    }
    if (length != expected_length || memcmp(result, expected, length) ||
            trace_length != output_length || memcmp(trace, expected_trace, output_length) ||
            vflags != final_flags || queue != pending) {
        fprintf(stderr, "mismatch case=%u flags=%u keys=", comparisons, flags_);
        for (size_t i = 0; i < count; ++i) fprintf(stderr, "%02x ", bytes[i]);
        fprintf(stderr, "\nactual length=%zu expected=%zu output=%zu expected_output=%zu\n",
            length, expected_length, trace_length, output_length);
        for (size_t i = 0; i < trace_length && i < output_length; ++i)
            if (trace[i] != expected_trace[i]) {
                fprintf(stderr, "first echo mismatch byte=%zu actual=%u expected=%u\n",
                    i, trace[i], expected_trace[i]); break;
            }
        abort();
    }
    assert(cb_sdl_line_input_read(&actual) == -1);
    assert(actual.end == 0 && actual.position == 0 && actual.failure == 0);
    ++comparisons; bytes_compared += (unsigned)output_length;
}
static uint32_t random_state = UINT32_C(0x7d80c327);
static uint32_t next_random(void) {
    random_state ^= random_state << 13;
    random_state ^= random_state >> 17;
    random_state ^= random_state << 5;
    return random_state;
}
int main(void) {
    static const unsigned char edit[] = {0, 8, 127, 21, 130, 131, 134, 135, 136, 137, 140, 141, 10};
    static const unsigned char text[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz,\"0123456789";
    unsigned char keys_[1024];
    for (unsigned flags_ = 0; flags_ <= IOFLAG; ++flags_) {
        const unsigned char empty[] = {13}; compare(empty, sizeof empty, flags_);
        for (unsigned key = 0; key < sizeof edit; ++key) {
            const unsigned char alone[] = {edit[key], edit[key], 13};
            compare(alone, sizeof alone, flags_);
        }
        for (unsigned length = 253; length <= 260; ++length) {
            memset(keys_, 'A', length); keys_[length] = 13;
            compare(keys_, length + 1, flags_);
            const unsigned char middle[] = {130, 'B', 137, 135, 131, 8, 'C', 13};
            memcpy(keys_ + length, middle, sizeof middle);
            compare(keys_, length + sizeof middle, flags_);
        }
        for (unsigned trial = 0; trial < 4096; ++trial) {
            unsigned length = next_random() % 192;
            for (unsigned i = 0; i < length; ++i) {
                uint32_t r = next_random();
                keys_[i] = r & 1 ? edit[(r >> 1) % sizeof edit] : text[(r >> 1) % (sizeof text - 1)];
            }
            keys_[length] = 13;
            compare(keys_, length + 1, flags_);
        }
    }
    /* Whole UTF-8 characters are kept together in the input sequence; edit
     * operations can move/delete them. Raw extended key aliases retain the
     * upstream contract, so these continuations avoid its editing-key range. */
    static const unsigned char utf8[] = {0xA4, 0xB6, 0xBC};
    for (unsigned overtype = 0; overtype <= IOFLAG; ++overtype) {
        for (unsigned trial = 0; trial < 2048; ++trial) {
            unsigned n = 0, length = next_random() % 64;
            for (unsigned i = 0; i < length; ++i) {
                uint32_t r = next_random();
                if (r % 3 == 0) { keys_[n++] = 0xC3; keys_[n++] = utf8[(r >> 2) % sizeof utf8]; }
                else keys_[n++] = r & 1 ? edit[(r >> 1) % sizeof edit] : 'a' + r % 26;
            }
            keys_[n++] = 13;
            compare(keys_, n, UTF8 | overtype);
        }
    }
    /* Malformed continuation bytes have no safe reference execution (its
     * backwards pointer scan can cross buffer start). The owned editor must
     * remain bounded, terminate, and never expose an uncommitted prefix. */
    const unsigned char malformed[][8] = {
        {0xBC, 'a', 8, 130, 135, 131, 21, 13},
        {0xBC, 0xBC, 'a', 130, 137, 127, 21, 13},
        {0xC3, 0xBC, 0xBC, 0xBC, 130, 135, 21, 13}
    };
    for (unsigned i = 0; i < sizeof malformed / sizeof *malformed; ++i) {
        struct cb_sdl_line_input actual;
        reset(UTF8); cb_sdl_line_input_init(&actual);
        for (unsigned j = 0; j < sizeof malformed[i]; ++j)
            assert(cb_sdl_line_input_feed(&actual, malformed[i][j], &ops) >= 0);
        unsigned drained = 0;
        while (actual.ready) { assert(cb_sdl_line_input_read(&actual) >= 0); assert(++drained <= 256); }
        ++rejected;
    }
    static const unsigned char unsupported[] = {9, 22, 138, 139, 155};
    for (unsigned i = 0; i < sizeof unsupported; ++i) {
        struct cb_sdl_line_input actual;
        reset(0); cb_sdl_line_input_init(&actual);
        assert(cb_sdl_line_input_feed(&actual, 'A', &ops) == 0);
        size_t before = trace_length;
        assert(cb_sdl_line_input_feed(&actual, unsupported[i], &ops) == CB_SDL_LINE_UNSUPPORTED);
        assert(trace_length == before && cb_sdl_line_input_read(&actual) == -1);
        assert(cb_sdl_line_input_feed(&actual, 13, &ops) == CB_SDL_LINE_UNSUPPORTED);
        ++rejected;
    }
    for (int stop = 0; stop < 21; ++stop) {
        struct cb_sdl_line_input actual;
        reset(0); fail_after = stop; cb_sdl_line_input_init(&actual);
        assert(cb_sdl_line_input_feed(&actual, 'A', &ops) == CB_SDL_LINE_IO_ERROR);
        assert(cb_sdl_line_input_read(&actual) == -1 && trace_length == (size_t)stop);
        assert(cb_sdl_line_input_feed(&actual, 13, &ops) == CB_SDL_LINE_IO_ERROR);
        cb_sdl_line_input_init(&actual); fail_after = -1;
        assert(cb_sdl_line_input_feed(&actual, 13, &ops) == CB_SDL_LINE_READY);
        assert(cb_sdl_line_input_read(&actual) == 13);
        ++io_failures;
    }
    for (int bad = 0; bad < 3; ++bad) {
        struct cb_sdl_line_input actual;
        reset(0); cb_sdl_line_input_init(&actual);
        if (bad == 0) bad_flags = -1;
        else if (bad == 1) bad_flags = 8;
        else bad_insert = 1;
        assert(cb_sdl_line_input_feed(&actual, 134, &ops) == CB_SDL_LINE_IO_ERROR);
        assert(cb_sdl_line_input_read(&actual) == -1); ++io_failures;
    }
    printf("{\"comparisons\":%u,\"echoBytes\":%u,\"boundedOrUnsupported\":%u,\"ioFailures\":%u}\n",
        comparisons, bytes_compared, rejected, io_failures);
    return 0;
}
`;
    const directory = mkdtempSync(join(parent, 'run-'));
    const filename = join(directory, 'line-map.c'), executable = join(directory, 'line-map');
    writeFileSync(filename, harness);
    const cc = process.env.CC || 'cc', compiler = run(cc, ['--version']).split(/\r?\n/)[0];
    const args = ['-std=c99', '-O1', '-Wall', '-Wextra', '-Werror', '-UNDEBUG',
        '-fsanitize=address,undefined', '-fno-sanitize-recover=undefined', '-fno-omit-frame-pointer', '-fno-pie', '-no-pie',
        '-I', join(root, 'sdl/app'), filename, join(root, 'sdl/app/line-input.c'), '-o', executable];
    run(cc, args);
    const stdout = run(executable, [], {env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0:abort_on_error=1:symbolize=0'}});
    const result = JSON.parse(stdout);
    assert.equal(result.comparisons, 12348);
    assert.ok(result.echoBytes > 10_000_000);
    assert.equal(result.boundedOrUnsupported, 8);
    assert.equal(result.ioFailures, 24);
    writeFileSync(join(directory, 'stdout.json'), stdout);
    writeFileSync(join(parent, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-sdl-line-editing', passed: true,
        scope: 'Pinned osline/copkey/VDU byte-framing comparison under ASan and UBSan; no device/window execution',
        upstreamCommit: lock.commit, sourceInputs: inputs, compiler,
        providerInputs: ['sdl/app/line-input.c', 'sdl/app/line-input.h', 'tests/compiled-app-sdl-line-map.test.mjs'].map(path =>
            ({path, sha256: digest(readFileSync(join(root, path)))})),
        directory: relative(root, directory), harnessSha256: digest(harness),
        executableSha256: digest(readFileSync(executable)), command: {cc, args}, result
    }, null, 2) + '\n');
});
