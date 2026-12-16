// SPDX-License-Identifier: BSD-3-Clause
// OS command families, OSCLI prefixes and host values (P20-C5 W5, P20-C2 W1a).
// The command model itself is anchored to the pinned bbccli.c by
// validation/ide-escape-20261204; here the run-time C port must agree with
// that model text for text, and compile-time decisions must follow
// docs/compiled-graphics-abi.md (revision 5).
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {OS_COMMANDS, OS_CONSOLE_COMMANDS, OS_COMMAND_FAMILIES, classifyOSCommand, resolveOSCommand, resolveOSCommandPrefix} from '../src/compiler/os-command.mjs';
import {osRuntime} from '../src/compiler/os-runtime.mjs';
import {GRAPHICS_OPERATIONS, graphicsArgumentByteLength, graphicsOperation, graphicsOperationRevision} from '../src/graphics-protocol.mjs';

const compile = (source, options = {}) => compileSource(source, {filename: 'os.bas', ...options});
// Program requests only: the shared runtime also contains the event poll (operation 24).
const requests = c => [...c.slice(c.indexOf('static void cb_program(')).matchAll(/cb_platform_graphics_request\((\d+),/g)].map(m => Number(m[1]));
const refuses = (source, code, line, column, options = {target: 'wasm32-wasi'}, message) => assert.throws(
    () => compile(source, options), error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(error.line, line, error.message);
        if (column !== undefined) assert.equal(error.column, column, error.message);
        if (message) assert.match(error.message, message);
        return true;
    });
const native = {target: 'native', allowFileIO: true};

test('every table name has exactly one family', () => {
    assert.deepEqual(Object.keys(OS_COMMAND_FAMILIES).sort(), [...OS_COMMANDS].sort());
    assert.deepEqual(Object.entries(OS_COMMAND_FAMILIES).filter(([, family]) => family === 'process').map(([n]) => n).sort(),
        ['bye', 'quit', 'run']);
});

test('a literal prefix decides the lookup exactly when no name extends it', () => {
    const alphabet = [' ', '.', 'a', 'd', 'e', 'f', 'l', 'n', 'o', 'r', 's', 't', 'z', '*', '/', 'X', '"', '|', '1'];
    const prefixes = new Set();
    for (const name of OS_COMMANDS) for (let i = 0; i <= name.length + 1; i++)
        for (const tail of ['', '.', ' ', 'x']) prefixes.add(name.slice(0, i) + tail), prefixes.add(name.slice(0, i).toUpperCase() + tail);
    for (const a of alphabet) for (const b of alphabet) prefixes.add(a + b);
    const suffixes = [''];
    for (const a of alphabet) { suffixes.push(a); for (const b of alphabet) suffixes.push(a + b); }
    const key = result => result.kind === 'empty' ? 'empty' : result.name;
    let decided = 0;
    for (const prefix of prefixes) {
        const result = resolveOSCommandPrefix(prefix);
        if (!result) continue;
        decided++;
        for (const suffix of suffixes) assert.equal(key(resolveOSCommand(prefix + suffix)), key(result), JSON.stringify([prefix, suffix]));
    }
    assert.ok(decided > 800, String(decided));
    for (const prefix of ['', '  ', 'f', 'FO', 'del', 'de', 'r', 'ren', 'MD', 'sp', 'spool', 'a\0b'])
        assert.equal(resolveOSCommandPrefix(prefix), null, prefix);
    for (const [prefix, name] of [['FONT ', 'font'], ['cd """', 'cd'], ['DELETE ', 'delete'], ['DEL ', 'del'],
        ['RUN ', 'run'], ['KEY ', 'key'], ['spool """', 'spool'], ['DISPLAY """', 'display'], ['gsave """', 'gsave'],
        ['RMDIR ', 'rmdir'], ['MKDIR """', 'mkdir'], ['RENAME ', 'rename'], ['UNLOCK """', 'unlock'], ['F.', 'float'],
        ['xyz', 'run'], ['DEL\rANYTHING', 'del']])
        assert.equal(resolveOSCommandPrefix(prefix)?.name, name, prefix);
    assert.deepEqual(resolveOSCommandPrefix(' |comment'), {kind: 'empty'});
});

test('settings admit only the default state; other values follow the reference or are refused', () => {
    for (const [name, argument, action] of [['hex', '32', 'noop'], ['hex', '0x20', 'noop'], ['hex', '040', 'noop'],
        ['hex', '64', 'refuse'], ['hex', '7', 'run'], ['hex', '', 'run'], ['hex', '2147483648', 'refuse'],
        ['float', '40', 'noop'], ['float', '64', 'refuse'], ['float', '80', 'refuse'], ['float', '32', 'refuse'],
        ['float', '41', 'run'], ['lowercase', 'OFF', 'lowercase'], ['lowercase', 'off', 'lowercase'], ['lowercase', '', 'lowercase'],
        ['lowercase', 'ON', 'lowercase'], ['lowercase', '123456789', 'refuse'], ['tv', '255', 'noop'],
        ['run', 'x', 'run'], ['bye', '', 'refuse'], ['quit', '', 'refuse'], ['type', 'x', 'refuse'], ['font', 'x', 'run'], ['cd', 'x', 'run']])
        assert.equal(classifyOSCommand(name, argument).action, action, `${name} ${argument}`);
    // bbccli.c onoff(): an optional O, then %x; zero (or no digits) is ON.
    for (const [argument, on] of [['OFF', false], ['off', false], ['', true], ['ON', true], ['O', true], ['1', false], ['0', true]])
        assert.equal(classifyOSCommand('lowercase', argument).on, on, argument);
    assert.equal(classifyOSCommand('hex', undefined).action, 'run');
});

test('revision 5 host operations 40-42 have exact shapes', () => {
    assert.equal(GRAPHICS_OPERATIONS.OS_COMMAND, 40);
    assert.equal(GRAPHICS_OPERATIONS.HOST_TEXT, 41);
    assert.equal(GRAPHICS_OPERATIONS.HOST_DIRECTORY, 42);
    assert.deepEqual(graphicsOperation(40), {argumentsCount: null, resultsCount: 1, argumentType: 'bytes', maxArguments: 65536});
    assert.deepEqual(graphicsOperation(41), {argumentsCount: 2, resultsCount: 3});
    assert.deepEqual(graphicsOperation(42), {argumentsCount: null, resultsCount: 1, argumentType: 'bytes', maxArguments: 4096});
    assert.deepEqual([40, 41, 42].map(graphicsOperationRevision), [5, 5, 5]);
    assert.equal(graphicsArgumentByteLength(40, 65536), 65536);
    assert.throws(() => graphicsArgumentByteLength(42, 4097), RangeError);
    for (const operation of [39, 43]) assert.throws(() => graphicsOperation(operation), RangeError);
});

test('revision 6 wide host text preserves the revision 5 request', () => {
    assert.equal(GRAPHICS_OPERATIONS.HOST_TEXT_WIDE, 54);
    assert.equal(graphicsOperationRevision(54), 6);
    assert.equal(graphicsOperationRevision(41), 5);
    assert.deepEqual(graphicsOperation(54), {argumentsCount: 2, resultsCount: 16});
});

test('star commands compile by family on each route', () => {
    // Defaults are no-ops on every target and need no host.
    for (const target of ['native', 'wasm32-wasi']) {
        const result = compile('*HEX 32\n*FLOAT 40\n*lowercase off\n*TV 255,1\nPRINT 1\n', {target});
        assert.equal(result.metadata.graphicsHostABI, undefined);
        assert.doesNotMatch(result.c, /cb_os_command/);
    }
    // Host commands need the graphics host; the literal text reaches the dispatcher.
    const host = compile('*REFRESH OFF\n*FONT Arial,12\n*TEMPO 69\n*VOICE 0,0\n*STEREO 1,0\n*FX 15\n*TIMER 100\n*OSK ON\n*SPOOL\n', {target: 'wasm32-wasi'});
    assert.equal(host.metadata.graphicsHostABI, 1);
    assert.equal([...host.c.matchAll(/cb_os_command_bytes\(cb_os_text_/g)].length, 9);
    assert.match(host.c, /static const unsigned char cb_os_text_\d*\[11\] = \{82, 69, 70, 82, 69, 83, 72, 32, 79, 70, 70\};/);
    refuses('*REFRESH\n', 'unsupported-graphics-target', 1, 1, {target: 'native'});
    // Files: native needs file I/O; WASM forwards to its graphics host.
    assert.equal(compile('*MKDIR d\n*CD d\n*DEL x\n*RENAME a b\n*UNLOCK x\n*RMDIR d\n', native).metadata.graphicsHostABI, undefined);
    refuses('*CD x\n', 'unsupported-os-command', 1, 1, {target: 'native'}, /needs hosted file I\/O/);
    assert.equal(compile('*CD x\n', {target: 'wasm32-wasi'}).metadata.graphicsHostABI, 1);
    // Refused by name, including the RUN fallback and non-default settings.
    // *RUN and the RUN fallback (P20-C5): the reference's system() on the
    // native target with hosted file I/O; refused elsewhere by name.
    for (const source of ['*RUN x\n', '*ES OFF\n']) {
        assert.match(compile(source, native).c, /cb_os_command_bytes/);
        refuses(source, 'unsupported-os-command', 1, 1, {target: 'native'}, /RUN launches a host process; enable file I\/O/);
        refuses(source, 'unsupported-os-command', 1, 1, {target: 'wasm32-wasi'}, /RUN launches a host process; only the native target/);
    }
    for (const [source, message] of [
        ['*HEX 64\n', /\*HEX 64/], ['*FLOAT 64\n', /\*FLOAT 64/], ['*QUIT\n', /QUIT ends/],
        ['*TYPE x\n', /TYPE prints/], ['*COPY a b\n', /COPY/], ['*BYE\n', /BYE/]])
        refuses(source, 'unsupported-os-command', 1, 1, native, message);
    // *DIR (here abbreviated) needs a file-enabled compiler target.
    assert.match(compile('*. \n', native).c, /cb_os_dir\(p\)/);
    refuses('*. \n', 'unsupported-os-command', 1, 1, {target: 'wasm32-wasi'}, /DIR prints a directory listing/);
    // *FONTX is the font command with argument X, as in the reference.
    assert.equal(resolveOSCommand('FONTX').name, 'font');
});

test('OSCLI: literal strings are static, decided prefixes are checked, computed strings dispatch at run time', () => {
    // A literal is exactly a star command, including *KEY's own operation.
    assert.deepEqual(requests(compile('OSCLI "ESC OFF"\nOSCLI "KEY1 CHAIN ""x""|M"\n', {target: 'wasm32-wasi'}).c), [17, 20]);
    assert.doesNotMatch(compile('OSCLI "HEX 32"\nOSCLI "|x"\n', {target: 'native'}).c, /cb_os_command/);
    assert.match(compile('OSCLI "RUN lp"\n', native).c, /cb_os_command_bytes/);
    refuses('OSCLI "RUN lp"\n', 'unsupported-os-command', 1, 1, {target: 'wasm32-wasi'});
    // The literal prefix decides the command; the run-time text is the rest.
    const font = compile('OSCLI "FONT " + f$\n', {target: 'wasm32-wasi'});
    assert.equal(font.metadata.graphicsHostABI, 1);
    assert.match(font.c, /cb_os_command\(/);
    refuses('x$="x":OSCLI "RUN lp -c """ + x$ + """"\n', 'unsupported-os-command', 1, 8, {target: 'native'}, /RUN/);
    refuses('OSCLI "del """ + f$ + """"\n', 'unsupported-os-command', 1, 1, {target: 'native'}, /file I\/O/);
    assert.equal(compile('OSCLI "del """ + f$ + """"\n', native).metadata.graphicsHostABI, undefined);
    refuses('OSCLI "FONT " + f$\n', 'unsupported-graphics-target', 1, 1, native);
    // A dynamic *KEY or *ESC text runs in the graphics host through operation 40.
    assert.equal(compile('OSCLI "KEY " + STR$i% + " x"\n', {target: 'wasm32-wasi'}).metadata.graphicsHostABI, 1);
    // An undecidable string compiles anywhere; the dispatcher decides when it runs.
    for (const source of ['OSCLI c$\n', 'OSCLI "D" + c$\n', 'OSCLI " " + c$\n'])
        assert.equal(compile(source, {target: 'native'}).metadata.graphicsHostABI, undefined, source);
});

test('host values: native programs compute them, other targets read the graphics host', () => {
    const nativeResult = compile('PRINT @platform%;@lib$;@dir$;@tmp$;@cmd$\n', {target: 'native'});
    assert.equal(nativeResult.metadata.graphicsHostABI, undefined);
    assert.match(nativeResult.c, /int main\(int argc, char \*\*argv\) \{ cb_os_argc = argc; cb_os_argv = argv;/);
    assert.doesNotMatch(nativeResult.c, /cb_host_startup\(\); cb_program/);
    // @usr$ is created at start-up, as the reference does.
    assert.match(compile('PRINT @usr$\n', {target: 'native'}).c, /cb_host_startup\(\); cb_program/);
    const wasm = compile('PRINT @lib$\n', {target: 'wasm32-wasi'});
    assert.equal(wasm.metadata.graphicsHostABI, 1);
    assert.match(wasm.c, /cb_host_string\(1\)/);
    assert.match(compile('IF (@platform% AND &F) >= 3 THEN PRINT\n', {target: 'native'}).c, /cb_host_platform\(\)/);
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {c, metadata} = compileSource('X%%=@fn%(14)\n', {target});
        assert.match(c, /static const unsigned char cb_fn_entries\[2\]/);
        assert.equal(metadata.rawMemory, undefined);
    }
    refuses('@lib$="x"\n', 'unsupported-system-variable', 1, 1, {target: 'native'});
    refuses('PRINT @LIB$\n', 'unsupported-system-variable', 1, 7, {target: 'native'});
    refuses('PRINT @lib$\n', 'unsupported-graphics-target', 1, 7, {target: 'arduino-nano', numericProfile: 'binary64'});
});

// The C dispatcher's lookup is a port of the JavaScript model; compile the
// exact runtime text and compare every classification.
for (const [label, table, define] of [['graphics host (BBCSDL table)', OS_COMMANDS, '#define CB_GRAPHICS_HOST 1\n'],
    ['console (bbccos table)', OS_CONSOLE_COMMANDS, '']])
test(`the run-time C lookup selects the same command and argument as the model: ${label}`, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-os-lookup-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const start = osRuntime.indexOf('static const char *const cb_os_names');
    const end = osRuntime.indexOf('static void cb_os_error');
    assert.ok(start > 0 && end > start);
    const harness = `${define}#include <stdio.h>
#include <stdlib.h>
#include <string.h>
static void *cb_allocate(size_t n) { void *p = malloc(n ? n : 1); if (!p) abort(); return p; }
${osRuntime.slice(start, end)}
int main(void) {
    static unsigned char line[70000];
    size_t n, arg;
    while (fgets((char *)line, sizeof line - 2, stdin)) {
        n = strlen((char *)line);
        if (n && line[n - 1] == '\\n') n--;
        line[n] = 13; line[n + 1] = 0;
        int index = cb_os_lookup(line, &arg);
        if (index < 0) printf("empty\\n"); else printf("%s %lu\\n", cb_os_names[index], (unsigned long)arg);
    }
    return 0;
}
`;
    await writeFile(join(directory, 'lookup.c'), harness);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-O1', join(directory, 'lookup.c'), '-o', join(directory, 'lookup')],
        {encoding: 'utf8', timeout: 60000});
    assert.equal(built.status, 0, built.stderr);
    const texts = new Set(['', '   ', '|', ' |x', '.', '. x', '*', '**ESC', '/run', 'x', 'ES OFF', 'ESC.OFF', '  font  a,1',
        'E.', 'd.', 'de.', 'del.x', 'D.', 'dir', 'Z', '~', 'ESCAPE', 'refresh', 'Refresh On', 'SPOOL', 'tv', 'voicex',
        'mdz', 'MDZ x', 'E. x', 'n. x', 'o.', 'g. x', 'sc.', 'fontx', 'sysx']);
    for (const name of OS_COMMANDS) for (let i = 0; i <= name.length; i++) {
        const head = name.slice(0, i);
        for (const tail of ['', '.', '. a', ' a', 'x', '.x', 'Z', '1']) {
            texts.add(head + tail); texts.add(head.toUpperCase() + tail); texts.add('  ' + head + tail);
        }
    }
    const list = [...texts];
    const run = spawnSync(join(directory, 'lookup'), [], {input: list.join('\n') + '\n', encoding: 'latin1', timeout: 60000});
    assert.equal(run.status, 0, run.stderr);
    const lines = run.stdout.split('\n').slice(0, -1);
    assert.equal(lines.length, list.length);
    list.forEach((text, i) => {
        const model = resolveOSCommand(text, table);
        assert.equal(lines[i], model.kind === 'empty' ? 'empty' : `${model.name} ${model.argumentOffset}`, JSON.stringify(text));
    });
});

test('the console table agrees with the BBCSDL table whenever BBCSDL selects a console name', () => {
    // Compile-time decisions use the BBCSDL table. A program without the
    // graphics host resolves commands with the console table at run time;
    // the two differ only where BBCSDL selects an SDL-only name or falls back
    // to RUN, which the compiler refuses or routes to the graphics host.
    const letters = 'abcdefghijklmnopqrstuvwxyz.', texts = [''];
    for (let length = 1; length <= 3; length++)
        for (const text of [...texts]) if (text.length === length - 1) for (const c of letters) texts.push(text + c);
    for (const name of OS_COMMANDS) texts.push(name, name + 'x', name + '.', name + ' a');
    assert.equal(OS_CONSOLE_COMMANDS.length, 42);
    let differing = 0;
    for (const text of texts) {
        const sdl = resolveOSCommand(text), console = resolveOSCommand(text, OS_CONSOLE_COMMANDS);
        if (sdl.kind === 'command' && sdl.name !== 'run' && OS_CONSOLE_COMMANDS.includes(sdl.name))
            assert.deepEqual(console, sdl, JSON.stringify(text));
        else if (JSON.stringify(console) !== JSON.stringify(sdl)) differing++;
    }
    assert.ok(differing > 0);
});
