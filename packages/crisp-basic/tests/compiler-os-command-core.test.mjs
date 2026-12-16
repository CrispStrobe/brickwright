// SPDX-License-Identifier: BSD-3-Clause
// Star-command statements. Expected classifications and ON/OFF values are
// anchored to the pinned bbccli.c lookup and console interpreter
// (validation/ide-escape-20261204), not derived from this implementation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {parseCInteger, parseKeyCommand, parseOnOff, resolveOSCommand} from '../src/compiler/os-command.mjs';
import {GRAPHICS_OPERATIONS, graphicsOperation, graphicsOperationRevision} from '../src/graphics-protocol.mjs';

const wasm = source => compileSource(source, {target: 'wasm32-wasi', filename: 'esc.bas'});
// Program requests only: the shared runtime also contains the event poll.
const requests = c => [...c.slice(c.indexOf('static void cb_program(')).matchAll(/cb_platform_graphics_request\((\d+),/g)].map(m => Number(m[1]));
const refuses = (source, code, line, column, options = {target: 'wasm32-wasi'}) => assert.throws(
    () => compileSource(source, {filename: 'esc.bas', ...options}), error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(error.line, line, error.message);
        if (column !== undefined) assert.equal(error.column, column, error.message);
        return true;
    });

test('reference command lookup: binary search, dot abbreviation, RUN fallback and catalogue', () => {
    for (const [text, name] of [['ESC OFF', 'esc'], ['esc', 'esc'], ['ES. OFF', 'esc'], ['ESCOFF', 'esc'],
        ['ESC.OFF', 'esc'], ['E.', 'ega'], ['SYS 4', 'sys'], ['KEY 2 #', 'key'], ['REFRESH OFF', 'refresh'],
        ['ES OFF', 'run'], ['ESCAPE', 'esc'], ['**ESC OFF', 'run'], ['. x', 'dir'], ['TIMER 100', 'timer']])
        assert.equal(resolveOSCommand(text).name, name, text);
    for (const text of ['', '   ', '|', ' |ESC OFF']) assert.deepEqual(resolveOSCommand(text), {kind: 'empty'});
    assert.equal(resolveOSCommand('  ESC   OFF').argumentOffset, 8);
});

test('reference ON/OFF argument rule, including swallowed statement text', () => {
    for (const [argument, on] of [['', true], ['ON', true], ['OFF', false], ['off', false], ['O', true], ['OX', true],
        ['OF', false], ['0', true], ['1', false], ['FF', false], ['G', true], ['0x', true], ['0x1', false], ['-0', true],
        ['-1', false], ['\tOFF', true], ['O\t1', false], ['OFF:PRINT 5', false], ['OFF ELSE *ESC ON', false],
        ['"OFF"', true], ['00000000001', false], ['FFFFFFFF', false]])
        assert.deepEqual(parseOnOff(argument), {on}, JSON.stringify(argument));
    assert.equal(parseOnOff('123456789'), null);
});

test('operations 17 and 18 are revision 3 with one argument and no result', () => {
    assert.equal(GRAPHICS_OPERATIONS.ESCAPE, 17);
    assert.equal(GRAPHICS_OPERATIONS.SYS_FLAGS, 18);
    for (const operation of [17, 18]) assert.deepEqual(graphicsOperation(operation), {argumentsCount: 1, resultsCount: 0});
    assert.deepEqual([1, 12, 13, 16, 17, 18].map(graphicsOperationRevision), [1, 1, 2, 2, 3, 3]);
    assert.throws(() => graphicsOperation(0), RangeError);
    // Revision 5 defines 22 (SYS), 23-24 (events) and 40-42 (OS); 25-39 and 43 are undefined.
    assert.deepEqual([22, 23, 24, 40, 41, 42].map(graphicsOperationRevision), [5, 5, 5, 5, 5, 5]);
    for (const operation of [25, 39, 43]) assert.throws(() => graphicsOperation(operation), RangeError);
});

test('*ESC compiles to one ordered Escape-state request with the reference value', () => {
    const c = wasm('*ESC OFF\n*ESC ON\n*ES. 1\n*esc\n').c;
    assert.deepEqual(requests(c), [17, 17, 17, 17]);
    const result = wasm('*ESC OFF\n');
    assert.equal(result.metadata.graphicsHostABI, 1);
});

test('star text is literal to the end of the physical line in every statement-start position', () => {
    // The colon, ELSE and the following PRINT are command text, as in the reference.
    assert.deepEqual(requests(wasm('PRINT "a":*ESC OFF:PRINT "b"\n').c), [17]);
    assert.deepEqual(requests(wasm('IF x THEN *ESC OFF ELSE *ESC ON\n').c), [17]);
    assert.deepEqual(requests(wasm('IF x ELSE *ESC ON\n').c), [17]);
    assert.deepEqual(requests(wasm('*ESC OFF "unterminated\n').c), [17]);
    // Outside statement-start mode '*' remains multiplication.
    const product = compileSource('x%=2:y%=x% *3:PRINT y%*2\n', {target: 'native'});
    assert.deepEqual(requests(product.c), []);
});

test('blank and comment star commands are no-ops on every target, without a graphics host', () => {
    for (const target of ['native', 'wasm32-wasi'])
        assert.equal(compileSource('*|comment\n*\nPRINT 1\n', {target, filename: 'c.bas'}).metadata.graphicsHostABI, undefined);
});

test('other commands, hosts and ambiguous forms are refused with exact locations', () => {
    refuses('PRINT 1\n*TIMER 100\n', 'unsupported-graphics-target', 2, 1, {target: 'native'});
    refuses('x=1: *RUN 255\n', 'unsupported-os-command', 1, 6);
    refuses('*SYS 2147483648\n', 'unsupported-os-command', 1, 1);
    refuses('*SYS 4\n', 'unsupported-graphics-target', 1, 1, {target: 'native'});
    refuses('*ES OFF\n', 'unsupported-os-command', 1, 1); // the reference would RUN "ES OFF"
    refuses('*ESC 123456789\n', 'unsupported-os-command', 1, 1);
    refuses('*ESC OFF\n', 'unsupported-graphics-target', 1, 1, {target: 'native'});
    refuses('*ESC OFF\n', 'unsupported-graphics-target', 1, 1, {target: 'native', numericProfile: 'binary64'});
    // After a continuation marker the tokenizer is not at a statement start.
    assert.throws(() => wasm('PRINT 1:\\\n\\*ESC OFF\n'), CompileError);
    refuses('*ESC OFF \\\n\\x\n', 'unsupported-continuation', 1, 1);
    // A non-start '*' keeps the original multiplication/indirection boundary.
    // The '!' is indirection. WASM memory profile 2 now admits its syntax
    // and checks the logical address at runtime; it is not a star command.
    const indirect = 'REPEAT:UNTIL 1:!x=1\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const compiled = compileSource(indirect, {target});
        assert.equal(compiled.metadata.memoryProfile, 2);
        assert.equal(compiled.metadata.rawMemory, undefined);
        assert.equal(compiled.metadata.graphicsHostABI, undefined);
        assert.match(compiled.c.slice(compiled.c.indexOf('static void cb_program(')), /cb_wasm_word_poke\(/);
    }
    refuses(indirect, 'unsupported-memory-profile', 1, 16, {target: 'pico'});
});

test('*DIR uses the program\'s COUNT and WIDTH on native and managed WASM', () => {
    // A WASM graphics host and a native program without file I/O are refused;
    // the static and the run-time spellings resolve the same name.
    refuses('*DIR\n', 'unsupported-os-command', 1, 1);
    refuses('PRINT\nOSCLI "dir x"\n', 'unsupported-os-command', 2, 1);
    refuses('*DIR\n', 'unsupported-os-command', 1, 1, {target: 'native'});
    refuses('*. x\n', 'unsupported-os-command', 1, 1, {target: 'native', allowNativeGraphics: true});
    for (const options of [{target: 'native'}, {target: 'native', allowNativeGraphics: true}, {target: 'wasm32-wasi'}, {target: 'wasm32-brickwright'}]) {
        const {c} = compileSource('*DIR\nOSCLI "dir *.*"\n', {allowFileIO: true, filename: 'd.bas', ...options});
        assert.match(c, /static void cb_os_dir\(/);
        // The listing is printed by the program itself: no host OSCLI request.
        assert.ok(!requests(c).includes(40), JSON.stringify(requests(c)));
    }
});

test('native graphics opt-in admits *ESC', () => {
    const result = compileSource('*ESC OFF\n', {target: 'native', allowNativeGraphics: true, filename: 'n.bas'});
    assert.deepEqual(requests(result.c), [17]);
    assert.equal(result.metadata.graphicsTransport, 'native-pipe');
});

test('browser Run admits the two structured SDLIDE launch forms', () => {
    const launch = runtime => `OSCLI "RUN """ + @lib$ + "${runtime}"" """ + file$ + """ " + flags$ + ";"\n`;
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {target, allowFileIO: true};
        for (const runtime of ['../bbcsdl', '..\\bbcwrun6.exe']) {
            const result = compileSource(launch(runtime), options);
            assert.equal(result.metadata.graphicsRevision, 16);
            assert.match(result.c.slice(result.c.indexOf('static void cb_program(')), /cb_web_run\(/);
        }
        refuses(launch('../other'), 'unsupported-os-command', 1, 1, options);
        refuses(launch('../bbcsdl'), 'unsupported-os-command', 1, 1, {target});
    }
});

test('C %i reading for *SYS: bases, signs, stops and the char-sized flag byte', () => {
    for (const [argument, value] of [['4', 4], ['', 0], ['x', 0], ['0x10', 16], ['0X1f', 31], ['010', 8], ['08', 0],
        ['09', 0], ['0x', 0], ['-1', -1], ['+7', 7], ['-', 0], ['  12 34', 12], ['\t3', 3], ['2147483647', 2147483647],
        ['-2147483647', -2147483647], ['4:PRINT', 4]])
        assert.deepEqual(parseCInteger(argument), {value}, JSON.stringify(argument));
    for (const argument of ['2147483648', '-2147483648', '0x80000000', '99999999999']) assert.equal(parseCInteger(argument), null);
    const c = wasm('*SYS 4\n*SYS -1\n*SYS 0x104\n').c;
    assert.deepEqual(requests(c), [18, 18, 18]);
});

test('@flags% reads the host word through operation 19; other system variables are refused by name', () => {
    assert.deepEqual(graphicsOperation(19), {argumentsCount: 0, resultsCount: 1});
    const c = wasm('F%=@flags%\nIF F% AND &40000000 ELSE *ESC ON\nPRINT ;(@flags% >> 8) AND 255\n').c;
    assert.deepEqual(requests(c), [19, 17, 19]);
    refuses('PRINT @flags%\n', 'unsupported-graphics-target', 1, 7, {target: 'native'});
    refuses('x%=@vdu%\n', 'unsupported-system-variable', 1, 4);
    refuses('@vdu.hf% = 1\n', 'unsupported-system-variable', 1, 12);
    refuses('@flags% = 0\n', 'unsupported-system-variable', 1, 1);
    refuses('PRINT @hwnd%\n', 'unsupported-system-variable', 1, 7);
    // @% is still the ordinary format variable, and quoted @ is text.
    assert.deepEqual(requests(wasm('@%=10\nPRINT "@flags%"\n').c), []);
});

test('*KEY sends its key number and reference-parsed bytes as operation 20', () => {
    for (const [argument, key, bytes] of [['2 #', 2, [35]], ['2', 2, []], ['24 "a|"b" x', 24, [97, 34, 98]],
        ['3 |!A|M|?||x', 3, [193, 13, 127, 124, 120]], ['4 |@x', 4, [0, 120]], ['5 """a"', 5, [97]], ['6 #:PRINT', 6, [35, 58, 80, 82, 73, 78, 84]]])
        assert.deepEqual(parseKeyCommand(argument), {key, bytes}, argument);
    for (const [argument, error] of [['25 x', 'bad-key'], ['0', 'bad-key'], ['x', 'bad-key'], ['6 ""', 'bad-string'],
        ['2 "abc', 'bad-string'], ['2 |', 'escape-past-end'], ['2 x|!', 'escape-past-end']])
        assert.deepEqual(parseKeyCommand(argument), {error}, argument);
    const c = wasm('*KEY 2 #\n*KEY 2\n').c;
    assert.deepEqual(requests(c), [20, 20]);
    assert.match(c, /static const unsigned char cb_graphics_bytes_\d*\[2\] = \{2, 35\};/);
    assert.match(c, /static const unsigned char cb_graphics_bytes_\d*\[1\] = \{2\};/);
    refuses('*KEY 25 x\n', 'unsupported-os-command', 1, 1);
    refuses('*KEY 6 ""\n', 'unsupported-os-command', 1, 1);
    refuses('*KEY 2 #\n', 'unsupported-graphics-target', 1, 1, {target: 'native'});
    assert.deepEqual(graphicsOperation(20), {argumentsCount: null, resultsCount: 0, argumentType: 'bytes', maxArguments: 1024});
});
