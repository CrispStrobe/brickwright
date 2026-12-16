// SPDX-License-Identifier: BSD-3-Clause
// Differential tests execute the pinned keyboard algorithms in a small C
// harness. The separate SDL app suite exercises event pumping/worker lifetime.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {splitPkgConfigFlags} from '../scripts/compiled-app-sdl-build.mjs';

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

function flags(name, pkgArgument) {
    if (!process.env[name]) return splitPkgConfigFlags(run(process.env.PKG_CONFIG || 'pkg-config', [pkgArgument, 'sdl2']));
    const value = JSON.parse(process.env[name]);
    assert.ok(Array.isArray(value) && value.every(item => typeof item === 'string' && !item.includes('\0')),
        `${name} must be a JSON string array`);
    return value;
}

function between(source, begin, end) {
    const start = source.indexOf(begin);
    assert.ok(start >= 0 && source.indexOf(begin, start + begin.length) < 0, `one pinned ${begin} marker`);
    const finish = source.indexOf(end, start + begin.length);
    assert.ok(finish > start, `pinned ${end} closing marker`);
    return source.slice(start + begin.length, finish);
}

test('SDL input maps match pinned key handlers and preserve bounded owned queues', {
    skip: !required && 'Set CRISPBASIC_REQUIRE_APP_SDL=1 with the Linux x64 SDL2 development dependencies',
    timeout: 120000
}, () => {
    const parent = join(root, '.build/native-sdl-qualification/compiled-app-sdl-input-map');
    mkdirSync(parent, {recursive: true});
    rmSync(join(parent, 'qualification.json'), {force: true});
    assert.equal(process.platform, 'linux'); assert.equal(process.arch, 'x64');
    assert.equal(Boolean(process.env.CRISPBASIC_APP_SDL_CFLAGS), Boolean(process.env.CRISPBASIC_APP_SDL_LIBS),
        'Override SDL compiler and linker flags together');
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
    const mos = pinned('src/bbcmos.c'), sdl = pinned('src/bbcsdl.c'), license = pinned('licence.txt');
    const table = 'static unsigned char xkey[] = {' + between(mos, 'static unsigned char xkey[] = {', '\n} ;') + '\n};';
    const held = 'int oskey (int wait)\n{' + between(mos, 'int oskey (int wait)\n{', '\n}\n') + '\n}';
    const keydown = between(sdl, 'case SDL_KEYDOWN:', 'if (c) putkey (c)');
    const oracle = `/* Altered test extraction from BBCSDL ${lock.commit}.\n${license}\n*/
#pragma GCC diagnostic push
#pragma GCC diagnostic ignored "-Wimplicit-fallthrough"
#pragma GCC diagnostic ignored "-Wsign-compare"
#define ESCDIS 2
#define ESCFLG 4
static void CaptureScreen(void) { }
static int reference_key(const SDL_KeyboardEvent *key) {
    SDL_Event ev; ev.key = *key; int c; unsigned flags = 0;
${keydown}
    return c;
}
static Uint8 reference_keys[SDL_NUM_SCANCODES];
static Uint32 reference_buttons;
static const Uint8 *reference_keyboard_state(int *count) {
    if (count) *count = SDL_NUM_SCANCODES;
    return reference_keys;
}
static Uint32 reference_mouse_state(int *x, int *y) {
    if (x) *x = 0;
    if (y) *y = 0;
    return reference_buttons;
}
static int rdkey(unsigned char *key) { (void)key; return 0; }
static void trap(void) { }
#define SDL_GetKeyboardState reference_keyboard_state
#define SDL_GetMouseState reference_mouse_state
${table}
${held}
#undef SDL_GetKeyboardState
#undef SDL_GetMouseState
#pragma GCC diagnostic pop
`;
    const harness = `#include <assert.h>\n#include <stdio.h>\n#include <string.h>\n` +
        `#include ${JSON.stringify(join(root, 'sdl/app/input.c'))}\n` + oracle + String.raw`
static SDL_Event key_event(Uint32 type, SDL_Scancode scancode, SDL_Keycode key, Uint16 modifiers) {
    SDL_Event event; SDL_zero(event); event.type = type; event.key.windowID = 7;
    event.key.keysym.scancode = scancode; event.key.keysym.sym = key; event.key.keysym.mod = modifiers;
    return event;
}
static void text_byte(struct cb_sdl_input *input, unsigned char byte) {
    SDL_Event event; SDL_zero(event); event.type = SDL_TEXTINPUT; event.text.windowID = 7;
    event.text.text[0] = (char)byte;
    cb_sdl_input_event(input, &event, 7);
}
int main(void) {
    assert(SDL_Init(SDL_INIT_VIDEO | SDL_INIT_EVENTS) == 0);
    assert(SDL_GetKeyFromScancode(SDL_SCANCODE_A) == SDLK_a);
    const Uint16 mods[] = {0, KMOD_LSHIFT, KMOD_RSHIFT, KMOD_CTRL, KMOD_ALT, KMOD_GUI, KMOD_NUM,
        KMOD_SHIFT | KMOD_CTRL, KMOD_CTRL | KMOD_ALT, KMOD_CTRL | KMOD_GUI,
        KMOD_SHIFT | KMOD_CTRL | KMOD_ALT | KMOD_GUI | KMOD_NUM};
    unsigned key_cases = 0, held_cases = 0;
    for (int scan = 0; scan < SDL_NUM_SCANCODES; ++scan) {
        for (unsigned m = 0; m < sizeof mods / sizeof *mods; ++m) {
            SDL_Event event = key_event(SDL_KEYDOWN, scan, SDL_GetKeyFromScancode(scan), mods[m]);
            int expected = reference_key(&event.key), actual = key_byte(&event.key);
            if (actual != expected) {
                fprintf(stderr, "key scan=%d mod=%u got=%d want=%d\n", scan, mods[m], actual, expected);
                return 1;
            }
            ++key_cases;
        }
    }
    struct cb_sdl_input input;
    cb_sdl_input_init(&input);
    for (int scan = 0; scan < SDL_NUM_SCANCODES; ++scan) {
        memset(input.held, 0, sizeof input.held); memset(reference_keys, 0, sizeof reference_keys);
        input.held[scan] = reference_keys[scan] = 1;
        for (int query = -1; query >= -255; --query) {
            assert(cb_sdl_input_held(&input, query) == oskey(query));
            ++held_cases;
        }
    }
    for (unsigned buttons = 0; buttons < 8; ++buttons) {
        input.mouse_buttons = reference_buttons = buttons;
        for (int query = -10; query >= -12; --query) {
            assert(cb_sdl_input_held(&input, query) == oskey(query));
            ++held_cases;
        }
    }
    /* Fill, reject newest input, drain partially, wrap and preserve every
     * surviving byte in order. All production writes use public events. */
    cb_sdl_input_init(&input);
    for (unsigned i = 0; i < 255; ++i) text_byte(&input, (unsigned char)(i % 254 + 1));
    text_byte(&input, 'Z');
    for (unsigned i = 0; i < 200; ++i) assert(cb_sdl_input_get(&input) == (int)(i % 254 + 1));
    for (unsigned i = 0; i < 200; ++i) text_byte(&input, (unsigned char)(254 - i));
    text_byte(&input, 'Y');
    for (unsigned i = 200; i < 255; ++i) assert(cb_sdl_input_get(&input) == (int)(i % 254 + 1));
    for (unsigned i = 0; i < 200; ++i) assert(cb_sdl_input_get(&input) == (int)(254 - i));
    assert(cb_sdl_input_get(&input) == -1);
    /* TEXTINPUT is counted defensively but otherwise preserves bytes. */
    SDL_Event event; SDL_zero(event); event.type = SDL_TEXTINPUT; event.text.windowID = 7;
    memcpy(event.text.text, "A\303\244\342\202\254", 7);
    cb_sdl_input_event(&input, &event, 7);
    const unsigned char expected_text[] = {'A', 195, 164, 226, 130, 172};
    for (unsigned i = 0; i < sizeof expected_text; ++i) assert(cb_sdl_input_get(&input) == expected_text[i]);
    assert(cb_sdl_input_get(&input) == -1);
    memset(event.text.text, 'Q', sizeof event.text.text);
    cb_sdl_input_event(&input, &event, 7);
    for (unsigned i = 0; i < sizeof event.text.text; ++i) assert(cb_sdl_input_get(&input) == 'Q');
    assert(cb_sdl_input_get(&input) == -1);
    /* Owner filtering and focus loss cannot corrupt another window's state. */
    event = key_event(SDL_KEYDOWN, SDL_SCANCODE_A, SDLK_a, 0);
    cb_sdl_input_event(&input, &event, 7);
    assert(cb_sdl_input_held(&input, -66) == -1);
    assert(cb_sdl_input_get(&input) == -1); /* ordinary printable keydown */
    event.type = SDL_KEYUP; event.key.windowID = 8;
    cb_sdl_input_event(&input, &event, 7);
    assert(cb_sdl_input_held(&input, -66) == -1);
    SDL_zero(event); event.type = SDL_TEXTINPUT; event.text.windowID = 8;
    event.text.text[0] = 'N'; cb_sdl_input_event(&input, &event, 7);
    assert(cb_sdl_input_get(&input) == -1);
    SDL_zero(event); event.type = SDL_MOUSEBUTTONDOWN; event.button.windowID = 7;
    event.button.button = SDL_BUTTON_LEFT; cb_sdl_input_event(&input, &event, 7);
    assert(cb_sdl_input_held(&input, -10) == -1);
    text_byte(&input, 'P');
    SDL_zero(event); event.type = SDL_WINDOWEVENT; event.window.windowID = 8;
    event.window.event = SDL_WINDOWEVENT_FOCUS_LOST; cb_sdl_input_event(&input, &event, 7);
    assert(cb_sdl_input_held(&input, -66) == -1);
    event.window.windowID = 7; cb_sdl_input_event(&input, &event, 7);
    assert(cb_sdl_input_held(&input, -66) == 0 && cb_sdl_input_held(&input, -10) == 0);
    assert(cb_sdl_input_get(&input) == 'P'); /* focus reset preserves queued text */
    text_byte(&input, 'X');
    event = key_event(SDL_KEYDOWN, SDL_SCANCODE_ESCAPE, SDLK_ESCAPE, 0);
    cb_sdl_input_event(&input, &event, 7);
    assert(cb_sdl_input_held(&input, -113) == -1);
    assert(cb_sdl_input_take_escape(&input) == 1);
    assert(cb_sdl_input_get(&input) == -1);
    assert(cb_sdl_input_take_escape(&input) == 0);
    printf("{\"keyCases\":%u,\"heldCases\":%u,\"queueAndEvents\":true}\n", key_cases, held_cases);
    SDL_Quit();
    return 0;
}
`;
    const output = mkdtempSync(join(parent, 'run-')), filename = join(output, 'input-map.c'), executable = join(output, 'input-map');
    writeFileSync(filename, harness);
    writeFileSync(join(output, 'BBCSDL-LICENSE.txt'), license);
    const cflags = flags('CRISPBASIC_APP_SDL_CFLAGS', '--cflags'), libs = flags('CRISPBASIC_APP_SDL_LIBS', '--libs');
    const cc = process.env.CC || 'cc';
    const compiler = run(cc, ['--version']).split(/\r?\n/)[0];
    const args = ['-std=c99', '-O1', '-Wall', '-Wextra', '-Werror',
        ...cflags, filename, ...libs, '-o', executable];
    run(cc, args);
    const stdout = run(executable, []), result = JSON.parse(stdout);
    assert.equal(result.keyCases, 512 * 11);
    assert.equal(result.heldCases, 512 * 255 + 8 * 3);
    assert.equal(result.queueAndEvents, true);
    writeFileSync(join(output, 'stdout.json'), stdout);
    writeFileSync(join(parent, 'qualification.json'), JSON.stringify({schemaVersion: 1,
        kind: 'crispbasic-sdl-keyboard-mapping', passed: true,
        scope: 'Pinned C keyboard algorithm comparison and provider queue boundaries; no physical input evidence',
        upstreamCommit: lock.commit, sourceInputs: inputs, compiler,
        providerInputs: ['sdl/app/input.c', 'sdl/app/input.h', 'tests/compiled-app-sdl-input-map.test.mjs'].map(path =>
            ({path, sha256: digest(readFileSync(join(root, path)))})),
        directory: relative(root, output), harnessSha256: digest(harness),
        executableSha256: digest(readFileSync(executable)), command: {cc, args}, result
    }, null, 2) + '\n');
});
