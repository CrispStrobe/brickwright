// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';

const query = '10 REM explicit graphics host\n20 PRINT POINT(0,0)\n30 END\n';

test('native graphics requires a boolean opt-in and a compatible target even for console programs', () => {
    for (const allowNativeGraphics of ['false', 'true', 0, 1, null, {}, [], () => true]) {
        assert.throws(() => compileSource(query, {allowNativeGraphics}),
            {name: 'TypeError', message: 'allowNativeGraphics must be a boolean'});
    }
    for (const options of [
        ...['wasm32-wasi', 'wasm32-brickwright', 'pico', 'arduino-uno', 'esp32', 'linux-x86']
            .map(target => ({target})),
        {numericProfile: 'portable-integer'}
    ]) {
        assert.throws(() => compileSource('PRINT "text":END\n', {...options, allowNativeGraphics: true}),
            {name: 'TypeError', message: 'allowNativeGraphics requires the native target with a C99 numeric profile'});
    }
});

test('native graphics opt-in keeps ordinary compilation unchanged and preserves default source diagnostics', () => {
    assert.throws(() => compileSource(query), error => error instanceof CompileError &&
        error.code === 'unsupported-graphics-target' && error.line === 2 && error.basicLine === 20);
    const source = 'PRINT "text":END\n';
    assert.equal(compileSource(source).c, compileSource(source, {allowNativeGraphics: true}).c);
    assert.equal(compileSource(source, {allowNativeGraphics: true}).metadata.graphicsHostABI, undefined);
});

test('native graphics and file access remain independent explicit capabilities', () => {
    const file = 'f%=OPENOUT("test.bin")\nCLOSE#f%\n';
    assert.throws(() => compileSource(file + 'END\n', {allowNativeGraphics: true}),
        error => error.code === 'unsupported-file-io');
    assert.throws(() => compileSource(query, {allowFileIO: true}),
        error => error.code === 'unsupported-graphics-target');
    const compiled = compileSource(file + 'PRINT POINT(0,0)\nEND\n',
        {allowNativeGraphics: true, allowFileIO: true});
    assert.match(compiled.c, /#define CB_HAS_FILE_IO 1/);
    assert.match(compiled.c, /#define CB_GRAPHICS_HOST 1/);
    assert.equal(compiled.metadata.interpreterEmbedded, false);
    assert.equal(compiled.metadata.graphicsTransport, 'native-pipe');
});
