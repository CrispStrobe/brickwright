// SPDX-License-Identifier: BSD-3-Clause
// The authored-MicroPython trace keeps the editor's line numbers. Its serial
// protocol is executed here with CPython's sys.settrace, which has the same
// line-event semantics as the settrace-enabled simulator firmware, including
// the rule that the frame installing the tracer is not traced itself.
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {withAuthoredTrace} from '../overlay/scratch-gui/src/lib/micropython-source-trace.js';

const creator = readFileSync(new URL('../overlay/scratch-gui/src/lib/sb3-creator.js', import.meta.url), 'utf8');
const start = creator.indexOf('const BW_JSON_PY = [');
const jsonHelper = Function(`return ${creator.slice(start + 'const BW_JSON_PY = '.length, creator.indexOf('];', start) + 1)}`)();
const python = ['python3', 'python'].find(name => spawnSync(name, ['--version']).status === 0);
const skip = python ? false : 'no CPython on this host to execute the trace protocol';

const run = (source, breakpoints, input) => {
    const {code} = withAuthoredTrace(source, {breakpoints, jsonHelper});
    const result = spawnSync(python, ['-c', code], {input, encoding: 'utf8', timeout: 20000});
    assert.equal(result.status, 0, result.stderr);
    return result.stdout.split('\n').filter(Boolean);
};

test('the editor text runs verbatim and is traced with its own line numbers', () => {
    const traced = withAuthoredTrace('a = 1\nprint(a)\n', {breakpoints: [2, 0, 9, 2], jsonHelper});
    assert.equal(traced.offset, 0);
    assert.deepEqual(traced.breakpoints, [2], 'out-of-range and duplicate lines are dropped');
    assert.match(traced.code, /_bw_src = "a = 1\\nprint\(a\)\\n"\nexec\(_bw_src, _bw_g\)\n$/);
    assert.throws(() => withAuthoredTrace('x', {jsonHelper: []}), /JSON helper/);
    // The module's own serializer is the generated-program debugger's, verbatim.
    assert.deepEqual(withAuthoredTrace('x').code, withAuthoredTrace('x', {jsonHelper}).code);
});

test('top-level and function lines stop with user variables and the call chain', {skip}, () => {
    const program = 'n = 0\ndef bump(x):\n    y = x + 1\n    return y\nwhile n < 2:\n    n = bump(n)\nprint("done", n)\n';
    const lines = run(program, [3, 5], 'c\nc\nc\nc\nc\nc\n');
    const markers = lines.filter(line => line.startsWith('\x1e')).map(line => line.slice(1));
    assert.deepEqual(markers.filter(line => line.startsWith('L')).map(line => Number(line.slice(1))),
        [1, 2, 5, 6, 3, 4, 5, 6, 3, 4, 5, 7], 'only the editor\'s lines, in execution order');
    const dumps = markers.filter(line => line.startsWith('V')).map(line => JSON.parse(line.slice(1)));
    assert.deepEqual(dumps[0], {n: 0}, 'a top-level stop shows plain user values, not builtins or functions');
    assert.equal(dumps.some(dump => Object.keys(dump).some(key => key.startsWith('_'))), false);
    assert.ok(dumps.some(dump => dump.x === 0), 'a stop inside bump() shows its local');
    assert.ok(markers.some(line => line.startsWith('K') && JSON.parse(line.slice(1))[0] === 'bump'));
    assert.equal(lines.at(-1), 'done 2');
});

test('step halts on the next traced line, including a one-line loop revisit', {skip}, () => {
    const lines = run('i = 0\nwhile i < 2: i += 1\nprint(i)\n', [1], 's\ns\ns\nc\n');
    const halts = [];
    let last = null;
    for (const line of lines) {
        if (line.startsWith('\x1eL')) last = Number(line.slice(2));
        if (line.startsWith('\x1eV')) halts.push(last);
    }
    // Line 2 is reported on entry and again on the loop's backward jump.
    // CPython 3.12+ may report the one-line loop's header and body as two
    // events on line 2, so the count of line-2 stops varies by interpreter;
    // the revisit itself must still stop.
    assert.equal(halts[0], 1);
    const rest = halts.slice(1);
    assert.ok(rest.filter(line => line === 2).length >= 2, `a one-line loop revisit stops again: ${halts}`);
    assert.ok(rest.every(line => line === 2 || line === 3), `steps stay on authored lines: ${halts}`);
    assert.ok(rest.indexOf(3) === -1 || rest.slice(rest.indexOf(3)).every(line => line === 3));
    assert.equal(lines.at(-1), '2');
});

test('Debug on a typed MicroPython document traces the editor text, not regenerated blocks', async () => {
    const {codeDocumentEditorClass, codeEditorMethod} = await import('./helpers/code-document-editor.mjs');
    const {sourceDigest} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
    const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
    const methods = ['async flashMicrobitSimDebug () {', 'async flashMicrobitSimDebugAuthored () {', 'typedMicrobitPython () {',
        "codeSourceDebugIdentity (text = this.activeCode(), lang = 'c') {"].map(signature => codeEditorMethod(importer, signature)).join('\n');
    const {usesMicrobitPythonSimulator} = await import('../overlay/scratch-gui/src/lib/python-code-profiles.js');
    const Editor = codeDocumentEditorClass(importer, methods, {sourceDigest, usesMicrobitPythonSimulator});
    const editor = new Editor();
    const typed = 'from microbit import *\nn = 0\nwhile True:\n    n += 1\n';
    const flashes = [];
    Object.assign(editor, {
        props: {vm: {runtime: {}}}, L: {stError: message => message}, codeDevice: () => 'microbit',
        activeCode: () => editor.state.buffers[editor.state.lang],
        state: {busy: false, lang: 'micropython', codeDocument: {lang: 'micropython'}, debugLevel: 'block',
            buffers: {micropython: typed}, ideBreakpoints: [4]},
        setState: patch => Object.assign(editor.state, typeof patch === 'function' ? patch(editor.state) : patch),
        beginCodeBuild: () => ({current: () => true, finish: () => true}),
        lib: async () => ({BW_JSON_PY: jsonHelper,
            default: class { generateMicroPython () { throw new Error('blocks were regenerated'); } }}),
        publishMicrobitFlash: request => flashes.push(request)
    });
    await editor.flashMicrobitSimDebug();
    assert.equal(flashes.length, 1, editor.state.status);
    const [flash] = flashes;
    assert.equal(flash.trace, true);
    assert.ok(flash.code.endsWith(`_bw_src = ${JSON.stringify(typed)}\nexec(_bw_src, _bw_g)\n`), 'the editor text runs verbatim');
    assert.match(flash.code, /_bw_bl = set\(\(4,\)\)/, 'the gutter breakpoint is a traced editor line');
    assert.equal(flash.authoredSource.id, `micropython-source:${sourceDigest(typed)}`);
    assert.deepEqual(Object.keys(flash.lineMap).map(Number), [1, 2, 3, 4, 5]);
    // The Python tab on a micro:bit is typed text too; its identity is per language.
    flashes.length = 0;
    Object.assign(editor.state, {lang: 'python', codeDocument: {lang: 'python'}, buffers: {python: typed}});
    await editor.flashMicrobitSimDebug();
    assert.equal(flashes[0].authoredSource.id, `python-source:${sourceDigest(typed)}`);
});

test('breakpoints changed while paused take effect at once', {skip}, () => {
    // Paused at line 1 (breakpoint); replace the set with line 3, continue:
    // the next halt is line 3, not line 1 again.
    const lines = run('i = 0\nwhile i < 3:\n    i += 1\nprint(i)\n', [1], '\x1eb3\nc\nc\nc\nc\n');
    const halts = [];
    let last = null;
    for (const line of lines) {
        if (line.startsWith('\x1eL')) last = Number(line.slice(2));
        if (line.startsWith('\x1eV')) halts.push(last);
    }
    assert.deepEqual(halts, [1, 3, 3, 3]);
    assert.equal(lines.at(-1), '3');
});

test('a breakpoint command still applies if the serial link drops the \\x1e marker', {skip}, () => {
    const lines = run('i = 0\nwhile i < 3:\n    i += 1\nprint(i)\n', [1], 'b3\nc\nc\nc\nc\n');
    const halts = [];
    let last = null;
    for (const line of lines) {
        if (line.startsWith('\x1eL')) last = Number(line.slice(2));
        if (line.startsWith('\x1eV')) halts.push(last);
    }
    assert.deepEqual(halts, [1, 3, 3, 3]);
});
