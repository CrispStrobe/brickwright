// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {slimStarterSource} from '../scripts/electron-starter-slim.mjs';
import {packSolver} from '../scripts/electron-starter-solver.mjs';
import {packageElectronStarter} from '../scripts/package-electron-starter.mjs';
import {compileSource} from '../src/compiler/index.mjs';

const root = new URL('../examples/electron-starter/', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const [{programs}, solver] = await Promise.all([read('manifest.json').then(JSON.parse), read('solver.bas')]);

for (const {id, file} of programs) {
    test(id + ' produces deterministic standalone and menu editions from one source', async () => {
        const source = await read(file);
        for (const language of ['en', 'de']) {
            for (const edition of ['dual', 'single']) {
                const slim = slimStarterSource(source, id, language, {edition});
                assert.equal(slimStarterSource(source.replace(/\r?\n/g, '\r\n'), id, language, {edition}), slim);
                assert.match(slim, /^REM SPDX-License-Identifier: BSD-3-Clause\n/);
                assert.ok(slim.length < source.length);
                if (edition === 'single') assert.doesNotMatch(slim, /FNtr\$|lang%/);
                else {
                    assert.match(slim, language === 'en' ? /^lang%=0$/m : /^lang%=1$/m);
                    assert.match(slim, /^DEF FNtr\$\(/m);
                }
                if (id === 'intro') {
                    assert.match(slim, /CHAIN @dir\$\+"menu\/"/);
                    continue;
                }
                assert.doesNotMatch(slim, /CHAIN @dir\$/);
                compileSource(slim, {filename: file, target: 'wasm32-brickwright'});
                const menu = slimStarterSource(source, id, language, {edition, menu: true});
                assert.match(menu, /IF Z%<>&454C53 ENDPROC/);
                assert.match(menu, language === 'en' ? /CHAIN @dir\$\+"intro\.bbc"/ : /CHAIN @dir\$\+"de-intro\.bbc"/);
            }
        }
    });
}

const fixture = `REM SPDX-License-Identifier: BSD-3-Clause
REM This should disappear.
lang%=0
PROCmain
END

DEF PROCmain
  LOCAL a%,lengthy%
  lengthy%=a%+1
  PRINT FNtr$("say ""hello""","sag ""hallo""");lengthy%
  PRINT "lengthy% REM GOTO FNtr$(""left"",""right"")";@dir$
ENDPROC

DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
`;

test('slim language selection preserves quotes, displayed code, @dir$ and existing short names', () => {
    const slim = slimStarterSource(fixture, 'sample', 'de');
    assert.doesNotMatch(slim, /disappear/);
    assert.match(slim, /LOCAL a%,b%\nb%=a%\+1\nPRINT "sag ""hallo""";b%/);
    assert.ok(slim.includes('PRINT "lengthy% REM GOTO FNtr$(""left"",""right"")";@dir$'));
});

test('unsupported names, references and language expressions stop generation', async () => {
    for (const extra of ['10 END', 'IF a% THEN 10', 'GOTO 10', 'PRINT EVAL(a$)', 'RESTORE 10', 'DATA banana',
        'INPUT value_name$', 'PRINT "open', 'PRINT FNtr$(word$,"Wort")', 'PRINT lang%']) {
        assert.throws(() => slimStarterSource(fixture + extra, 'sample', 'en'), /unsupported|literal/, extra);
    }
    assert.throws(() => slimStarterSource(fixture, 'sample', 'fr'), /en or de/);
    assert.throws(() => slimStarterSource(fixture, 'intro', 'de', {menu: true}), /no menu companion/);
    await assert.rejects(packageElectronStarter({edition: '../other'}), /Expected --edition/);
});

test('SOLVER storage guards reject changed bounds, extra reads and name conflicts but leave prompts alone', () => {
    for (const [before, after] of [
        ['mazeWidth%=30', 'mazeWidth%=31'], ['>999 THEN =-1', '>1000 THEN =-1'],
        ['times%>36', 'times%>37'], ['parts%>16', 'parts%>17'], ['walkHistory%(511)', 'walkHistory%(512)'],
        ['walkTop%+511', 'walkTop%+512'], ['LOCAL key$', 'LOCAL key$,memory%']
    ]) assert.throws(() => packSolver(solver.replaceAll(before, after)), /SOLVER packing/, before);
    assert.throws(() => packSolver(solver + 'PRINT maze%(1,1)\n'), /SOLVER packing/);
    const prompt = 'PRINT "maze%(1,1)=1 and walkGlyph%(1,1)"';
    assert.ok(packSolver(solver + prompt + '\n').includes(prompt));
});

test('SOLVER integer payload falls from 57,952 to 10,724 bytes without shrinking the grid', () => {
    const bytes = listing => {
        let sum = 0;
        for (const [, dims] of listing.matchAll(/^ *DIM (.*)$/gm)) {
            for (const [, bounds] of dims.matchAll(/\w+%\(([^)]+)\)/g)) {
                sum += bounds.split(',').reduce((n, limit) => n * (Number(limit) + 1), 4);
            }
        }
        return sum;
    };
    assert.equal(bytes(solver), 57952);
    assert.equal(bytes(packSolver(solver)), 10724);
    assert.equal(bytes(slimStarterSource(solver, 'solver', 'de')), 10724);
});
