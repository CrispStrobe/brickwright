// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-target-catalog.mjs';

const targets = ['wasm32-wasi', 'wasm32-brickwright'];
const features = [
    'PRINT POINT(1,2);TINT(3,4)', 'PRINT GET;GET$;INKEY-1;INKEY$(0)',
    'PRINT POS;VPOS', 'PRINT GET(1,2);GET$(3,4)', 'PRINT WIDTH("hello")',
    'MOUSE x%,y%,b%', 'MOUSE ON', 'MOUSE ON 2', 'MOUSE OFF', 'MOUSE TO 1,2',
    'WAIT', 'WAIT 1', 'SOUND 1,-15,100,10', 'SOUND OFF',
    'ENVELOPE 1,1,1,1,1,1,1,1,1,1,1,1,1,1'
];

for (const target of targets) test(`${target} accepts the complete interactive graphics surface`, () => {
    const result = compileSource(features.join('\n') + '\nEND\n', {target});
    assert.equal(result.metadata.graphicsHostABI, 1);
    assert.equal(result.metadata.independentImplementation, true);
    assert.equal(result.metadata.interpreterEmbedded, false);
    assert.match(result.c, /#define CB_GRAPHICS_HOST 1/);
});

test('all other compiler targets retain an explicit mapped interactive graphics boundary', () => {
    for (const target of listCompilerTargets().filter(entry => !targets.includes(entry.id))) {
        for (const statement of features) {
            assert.throws(() => compileSource(`10 REM header\n200 ${statement}\n300 END\n`,
                {target: target.id, filename: 'graphics-boundary.bas'}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.code, 'unsupported-graphics-target', target.id + ': ' + statement);
                assert.equal(error.filename, 'graphics-boundary.bas');
                assert.equal(error.line, 2);
                assert.equal(error.basicLine, 200);
                return true;
            });
        }
    }
});

test('console-only source does not opt into the graphics ABI', () => {
    for (const target of targets) {
        const result = compileSource('PRINT "hello"\nEND\n', {target});
        assert.equal(result.metadata.graphicsHostABI, undefined);
        assert.doesNotMatch(result.c, /#define CB_GRAPHICS_HOST 1/);
    }
});

test('graphics expression types participate in function discovery and string boundaries', () => {
    const source = 'PRINT FNkey$+"!";LEN(FNread$);FNpixel;FNcol;FNrow;FNch$+"?";FNw\nEND\n' +
        'DEF FNkey$=GET$\nDEF FNread$=INKEY$(0)\nDEF FNpixel=POINT(2,4)\n' +
        'DEF FNcol=POS\nDEF FNrow=VPOS\nDEF FNch$=GET$(1,2)\nDEF FNw=WIDTH("abc")\n';
    assert.equal(compileSource(source, {target: targets[0]}).metadata.procedures, 7);
});

test('revision-2 graphics text queries emit exact ABI operations 13-16 and preserve console WIDTH', () => {
    const result = compileSource('PRINT POS;VPOS;GET(1,2);GET$(3,4);WIDTH("hi")\nEND\n', {target: targets[0]});
    assert.match(result.c, /cb_platform_graphics_request\(13, NULL, 0,/);
    assert.match(result.c, /cb_platform_graphics_request\(14, NULL, 0,/);
    assert.match(result.c, /cb_platform_graphics_request\(15, cb_graphics_args_/);
    assert.match(result.c, /cb_platform_graphics_request\(16, \(const int32_t \*\)\(const void \*\)/);
    assert.match(result.c, /65536u/);
    const consoleOnly = compileSource('POSx = 1 : VPOS1 = 2 : PRINT WIDTH;POSx;VPOS1\nEND\n', {target: targets[0]});
    assert.equal(consoleOnly.metadata.graphicsHostABI, undefined);
});

test('malformed graphics forms remain explicit compile errors', () => {
    for (const statement of [
        'PRINT POINT(1)', 'PRINT TINT(1,2,3)', 'PRINT INKEY()',
        'PRINT GET(1)', 'PRINT GET$(1,2,3)', 'PRINT WIDTH()', 'PRINT WIDTH("a","b")',
        'WAIT 1,2', 'SOUND 1,2,3', 'SOUND 1,2,3,4,5',
        'ENVELOPE 1,2', 'MOUSE x%,y%', 'MOUSE x%,y%,b%,time%',
        'MOUSE a$,y%,b%', 'MOUSE ON 1,2', 'MOUSE OFF 1', 'MOUSE TO 1'
    ]) assert.throws(() => compileSource(statement + '\nEND\n', {target: targets[0]}), CompileError, statement);
    for (const statement of ['PRINT GET$#1', 'PRINT GET#1']) {
        assert.throws(() => compileSource(statement + '\nEND\n', {target: targets[0]}),
            error => error instanceof CompileError && error.code === 'unsupported-graphics-form');
    }
});
