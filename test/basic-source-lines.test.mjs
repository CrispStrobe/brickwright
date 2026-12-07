// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {EM_C_LINE_BASE, withBasicLineMarkers} from '../overlay/scratch-gui/src/lib/basic-source-lines.js';

test('statement lines carry their BASIC line; other lines keep their C line', () => {
    const c = [
        '#include <limits.h>',                  // 1
        '#define TWO(x) \\',                    // 2
        '    ((x) * 2)',                        // 3
        'static void cb_program(void) {',       // 4
        '    {',                                // 5
        '        cb_line = 7UL;',               // 6
        '        t = TWO(t);',                  // 7
        '        {',                            // 8
        '            cb_line = 9UL;',           // 9
        '            print(t);',                // 10
        '        }',                            // 11
        '        after();',                     // 12
        '    }',                                // 13
        '}'                                     // 14
    ].join('\n');
    const lines = withBasicLineMarkers(c, {basicPath: '/work/p.bas', cPath: '/work/main.c'}).split('\n');
    const before = text => lines[lines.indexOf(text) - 1];
    assert.equal(lines[0], '#include <limits.h>', 'preprocessor lines are untouched');
    assert.equal(before('    ((x) * 2)'), '#define TWO(x) \\', 'a continued macro is never interrupted');
    assert.equal(before('static void cb_program(void) {'), '#line 4 "/work/main.c"');
    assert.equal(before('        t = TWO(t);'), '#line 7 "/work/p.bas"');
    assert.equal(before('            print(t);'), '#line 9 "/work/p.bas"', 'a nested statement takes over');
    assert.equal(before('        after();'), '#line 7 "/work/p.bas"', 'closing the nested block returns to its parent');
    assert.equal(before('}'), '#line 14 "/work/main.c"');
    // Removing the directives restores the generated program exactly.
    assert.equal(lines.filter(line => !/^#line /.test(line)).join('\n'), c);
});

test('C without BASIC statement markers is refused', () => {
    assert.throws(() => withBasicLineMarkers('int main(void) { return 0; }'), /no BASIC statement markers/);
});

test('further statements of one line are numbered by stride and decoded back to the line', async () => {
    const {STATEMENT_STRIDE} = await import('../overlay/scratch-gui/src/lib/basic-source-lines.js');
    const {sdccSourceDebugInfo} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
    const c = ['static void p(void) {', '    {', '        cb_line = 3UL;', '        a();', '    }',
        '    {', '        cb_line = 3UL;', '        b();', '    }', '}'].join('\n');
    const lines = withBasicLineMarkers(c, {basicPath: '/work/p.bas'}).split('\n');
    assert.equal(lines[lines.indexOf('        a();') - 1], '#line 3 "/work/p.bas"');
    assert.equal(lines[lines.indexOf('        b();') - 1], `#line ${3 + STATEMENT_STRIDE} "/work/p.bas"`);
    const asm = [
        '                                    1 ;\t/work/p.bas:3: A = 1 : B = 2',
        '      000040 12 00 50         [24]  2 \tlcall\t_a',
        `                                    3 ;\t/work/p.bas:${3 + STATEMENT_STRIDE}: ERROR: no line number`,
        '      000043 12 00 60         [24]  4 \tlcall\t_b'].join('\n');
    const info = sdccSourceDebugInfo({asm}, {source: {id: 'b', digest: 'd'}, imageText: '', authoredFile: 'p.bas',
        statementStride: STATEMENT_STRIDE});
    assert.deepEqual(info.resolveLine(3).sites.map(site => site.start), [0x40, 0x43]);
    assert.deepEqual(info.lines, [3]);
});

test('for em_int, every statement keeps its editor line and generated C lines sit above the BASIC range', () => {
    const c = ['static void cb_program(void) {', '    {', '        cb_line = 3UL;', '        a = 1;', '    }',
        '    {', '        cb_line = 3UL;', '        print(a);', '    }', '}'].join('\n');
    const lines = withBasicLineMarkers(c, {basicPath: 'p.bas', cPath: 'main.c', stride: 0, cLineBase: EM_C_LINE_BASE})
        .split('\n');
    const before = text => lines[lines.indexOf(text) - 1];
    assert.equal(before('        a = 1;'), '#line 3 "p.bas"');
    assert.equal(before('        print(a);'), '#line 3 "p.bas"', 'the second statement of a line is not strided');
    assert.equal(before('static void cb_program(void) {'), `#line ${EM_C_LINE_BASE + 1} "main.c"`);
    assert.equal(lines.filter(line => !/^#line /.test(line)).join('\n'), c);
});
