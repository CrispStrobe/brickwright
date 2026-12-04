// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {withBasicLineMarkers} from '../overlay/scratch-gui/src/lib/basic-source-lines.js';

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
