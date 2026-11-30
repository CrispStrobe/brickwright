// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import path from 'node:path';
import test from 'node:test';
import {isEmscriptenCommand, resolveNativeTool, resolveToolCommand} from '../src/toolchain-command.mjs';

function windows(files, env = {}, cwd = 'C:\\work') {
    const known = new Set(files.map(filename => path.win32.normalize(filename).toLowerCase()));
    const present = filename => known.has(path.win32.normalize(filename).toLowerCase());
    return {platform: 'win32', cwd, env: {Path: 'C:\\tools', ...env}, isFile: present, isExecutable: present};
}

test('Windows native tool lookup resolves explicit SDK clang and linker .exe suffixes', () => {
    const options = windows(['C:\\SDK with spaces\\bin\\clang.exe', 'C:\\tools\\wasm-ld.exe']);
    assert.equal(resolveNativeTool('C:\\SDK with spaces\\bin\\clang', options), 'C:\\SDK with spaces\\bin\\clang.exe');
    assert.equal(resolveNativeTool('wasm-ld', options), 'C:\\tools\\wasm-ld.exe');
    assert.deepEqual(resolveToolCommand('C:\\SDK with spaces\\bin\\clang', ['--version'], options),
        {executable: 'C:\\SDK with spaces\\bin\\clang.exe', args: ['--version']});
});

test('Windows executable discovery respects native PATHEXT order and case-insensitive environment keys', () => {
    const options = windows(['C:\\tools\\compiler.com', 'C:\\tools\\compiler.exe'], {Pathext: '.CMD;.COM;.EXE'});
    assert.equal(resolveNativeTool('compiler', options), 'C:\\tools\\compiler.com');
    assert.equal(resolveNativeTool('compiler.EXE', options), 'C:\\tools\\compiler.EXE');
});

test('Windows native lookup keeps .exe available when PATHEXT contains only script handlers', () => {
    const options = windows(['C:\\tools\\clang.exe'], {PATHEXT: '.BAT;.CMD;.PY'});
    assert.equal(resolveNativeTool('clang', options), 'C:\\tools\\clang.exe');
});

test('quoted Windows PATH directories are paths and do not become shell command text', () => {
    const options = windows(['C:\\SDK & tools\\clang.exe'], {Path: '"C:\\SDK & tools";C:\\other'});
    assert.equal(resolveNativeTool('clang', options), 'C:\\SDK & tools\\clang.exe');
});

test('relative Windows tool paths resolve before the child changes into its staging directory', () => {
    const options = windows(['C:\\work\\sdk tools\\clang.exe']);
    assert.equal(resolveNativeTool('.\\sdk tools\\clang', options), 'C:\\work\\sdk tools\\clang.exe');
});

test('Windows emcc.bat runs its sibling Python entry point without interpreting arguments', () => {
    const options = windows(['C:\\SDK & tools\\emcc.bat', 'C:\\SDK & tools\\emcc.py', 'C:\\Python with spaces\\python.exe'],
        {EMSDK_PYTHON: 'C:\\Python with spaces\\python.exe'});
    const args = ['source & input.c', '-DNAME="quoted value"', 'literal%PATH%', 'literal!value!', '-o', 'output & result.wasm'];
    const expected = [...args];
    assert.deepEqual(resolveToolCommand('C:\\SDK & tools\\emcc.bat', args, options), {
        executable: 'C:\\Python with spaces\\python.exe', args: ['C:\\SDK & tools\\emcc.py', ...expected]
    });
    assert.deepEqual(args, expected, 'the caller argument array is preserved');
});

for (const name of ['embuilder', 'em-config']) {
    test(`Windows ${name} SDK wrappers preserve paths and argv through native Python`, () => {
        const directory = 'C:\\SDK & tools';
        const python = 'C:\\Python with spaces\\python.exe';
        const options = windows([`${directory}\\${name}.bat`, `${directory}\\${name}.cmd`,
            `${directory}\\${name}.py`, python], {Path: directory, EMSDK_PYTHON: python});
        const args = ['build & cache', 'literal%PATH%', 'literal!value!'];
        for (const command of [name, `${directory}\\${name}`, `${directory}\\${name}.bat`,
            `${directory}\\${name}.cmd`, `${directory}\\${name}.py`]) {
            assert.deepEqual(resolveToolCommand(command, args, options), {
                executable: python, args: [`${directory}\\${name}.py`, ...args]
            });
            assert.equal(isEmscriptenCommand(command), false, 'SDK utilities do not select C compiler flags');
        }
        assert.deepEqual(args, ['build & cache', 'literal%PATH%', 'literal!value!']);
    });

    test(`Windows ${name} refuses a missing requested wrapper or Python entry point`, () => {
        const options = windows([`C:\\tools\\${name}.py`, 'C:\\tools\\python.exe']);
        assert.throws(() => resolveToolCommand(`${name}.bat`, [], options), /not available beside/);
        assert.throws(() => resolveToolCommand(name, [], windows(['C:\\tools\\python.exe'])), /not available beside/);
        assert.throws(() => resolveToolCommand(`other-${name}.bat`, [], options), /Batch/);
    });
}

test('bare emcc searches PATH for the Python entry point on Windows', () => {
    const options = windows(['C:\\tools\\emcc.py', 'C:\\tools\\python3.exe']);
    assert.deepEqual(resolveToolCommand('emcc', ['--version'], options),
        {executable: 'C:\\tools\\python3.exe', args: ['C:\\tools\\emcc.py', '--version']});
});

test('explicit Windows emcc.py and configured PYTHON retain the complete paths', () => {
    const options = windows(['C:\\SDK\\emcc.py', 'C:\\Python & tools\\python.exe'], {PYTHON: 'C:\\Python & tools\\python.exe'});
    assert.deepEqual(resolveToolCommand('C:/SDK/emcc.py', ['-c', 'a.c'], options),
        {executable: 'C:\\Python & tools\\python.exe', args: ['C:\\SDK\\emcc.py', '-c', 'a.c']});
});

test('Windows emcc.cmd is only a locator for the sibling Python source', () => {
    const options = windows(['C:\\tools\\emcc.cmd', 'C:\\tools\\emcc.py', 'C:\\tools\\python.exe']);
    assert.deepEqual(resolveToolCommand('emcc.cmd', [], options),
        {executable: 'C:\\tools\\python.exe', args: ['C:\\tools\\emcc.py']});
});

test('Windows Python launcher fallback selects Python 3 explicitly', () => {
    const options = windows(['C:\\tools\\emcc.py', 'C:\\tools\\py.exe']);
    assert.deepEqual(resolveToolCommand('emcc', ['--version'], options),
        {executable: 'C:\\tools\\py.exe', args: ['-3', 'C:\\tools\\emcc.py', '--version']});
});

test('an explicit unavailable EMSDK_PYTHON is diagnosed instead of silently choosing another interpreter', () => {
    const options = windows(['C:\\tools\\emcc.py', 'C:\\tools\\python.exe'], {EMSDK_PYTHON: 'C:\\missing\\python.exe'});
    assert.throws(() => resolveToolCommand('emcc', [], options), /not available/);
});

test('missing Emscripten entry point or explicitly named wrapper is diagnosed before spawn', () => {
    assert.throws(() => resolveToolCommand('emcc', [], windows(['C:\\tools\\python.exe'])), /emcc.py/);
    assert.throws(() => resolveToolCommand('emcc.bat', [], windows(['C:\\tools\\emcc.py', 'C:\\tools\\python.exe'])), /emcc.py/);
    assert.throws(() => resolveToolCommand('emcc', [], windows(['C:\\tools\\emcc.py'])), /Python 3/);
});

test('arbitrary Windows batch and Python tools never enable shell execution', () => {
    const options = windows(['C:\\tools\\compiler.bat', 'C:\\tools\\compiler.py']);
    for (const command of ['compiler.bat', 'compiler.cmd', 'compiler.py', 'C:\\tools\\other-emcc.bat'])
        assert.throws(() => resolveToolCommand(command, [], options), /Batch|native Windows/);
});

test('explicit emcc.exe remains a native launcher while retaining Emscripten flag recognition', () => {
    const options = windows(['C:\\tools\\emcc.exe']);
    assert.deepEqual(resolveToolCommand('emcc.exe', ['--version'], options),
        {executable: 'C:\\tools\\emcc.exe', args: ['--version']});
    for (const value of ['emcc', 'EMCC.BAT', 'C:\\SDK\\emcc.py', '/opt/sdk/emcc', 'emcc.exe'])
        assert.equal(isEmscriptenCommand(value), true, value);
    for (const value of ['clang', 'other-emcc.bat', 'emcc.py extra', 'emcc.py.exe', null])
        assert.equal(isEmscriptenCommand(value), false, String(value));
});

test('POSIX compiler commands preserve argv and normalize explicit relative paths', () => {
    const options = {platform: 'linux', cwd: '/checkout', env: {PATH: '/tools'}};
    assert.deepEqual(resolveToolCommand('emcc', ['input & source.c', '-o', 'result.wasm'], options),
        {executable: 'emcc', args: ['input & source.c', '-o', 'result.wasm']});
    assert.deepEqual(resolveToolCommand('./sdk/emcc', ['--version'], options),
        {executable: '/checkout/sdk/emcc', args: ['--version']});
});

test('POSIX linker lookup requires an executable file and returns its absolute path', () => {
    const options = {platform: 'linux', cwd: '/checkout', env: {PATH: '/first:/second'},
        isExecutable: filename => filename === '/second/wasm-ld'};
    assert.equal(resolveNativeTool('wasm-ld', options), '/second/wasm-ld');
    assert.throws(() => resolveNativeTool('missing', options), /not available/);
});

test('tool command contracts reject malformed executable and argument values', () => {
    const options = {platform: 'linux', cwd: '/checkout'};
    for (const value of ['', null, 2, 'emcc\0other'])
        assert.throws(() => resolveToolCommand(value, [], options), TypeError);
    for (const args of ['--version', ['a', 1], ['a\0b']])
        assert.throws(() => resolveToolCommand('emcc', args, options), TypeError);
});
