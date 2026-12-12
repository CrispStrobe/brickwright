// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import {starterSource} from '../../scripts/electron-starter-locale.mjs';
import {slimStarterSource} from '../../scripts/electron-starter-slim.mjs';
import {packSolver} from '../../scripts/electron-starter-solver.mjs';

const root = new URL('../../examples/electron-starter/', import.meta.url);
const read = id => readFile(new URL(id + '.bas', root), 'utf8');
export const journeys = {
    keyboard: 'LL9S\x89\rHFQ', sketch: 'WQ', piano: 'A?xQ', dodgems: 'TJILFBVNQ', biorhythms: 'Q\r',
    clock: '12\r34\r56\r2Q', gomoku: 'TVH Q', message: ' Q', patterns: '34Q',
    marslander: 'EMFGRQ', bugzap: 'TMJJJ Q', island: '3BQ', planets: 'PQ', bye: 'N Q',
    greeter: 'CHRIS\rQ', rivergame: 'CQ', turtle: 'F 3:R 90:F 5\rQ\r', solver: '\rbig 1\rlab\r rule best\rstep\rq\r'
};

export async function run(make, source, input = '') {
    const session = make();
    try {
        const result = await session.run(source, {input, timeoutMs: 60000, maxOutputBytes: 16 << 20});
        assert.equal(result.status, 'completed', JSON.stringify(result.error));
        return Buffer.from(result.output);
    } finally {
        await session.dispose();
    }
}

// Use the same seed, flash phase and wave position for output comparisons.
// The distributed listings and full SDL tests use the real clock.
function timed(source) {
    return source.replace(/"(?:[^"\n]|"")*"|\bTIME\b/g, item => item === 'TIME' ? '17' : item);
}

export async function checkSlimPrograms(engine, make, {sound = true} = {}) {
    const {programs} = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'));
    const ids = programs.map(({id}) => id).filter(id => id !== 'intro');
    assert.deepEqual(ids.sort(), Object.keys(journeys).sort());
    const sources = await Promise.all(ids.map(read));
    for (const [i, id] of ids.entries()) {
        const original = sources[i];
        if (!sound && /\bSOUND\b/.test(original)) continue;
        for (const language of ['en', 'de']) {
            test(`${engine} ${id} ${language} emits the same bytes in both slim editions`, async () => {
                const baseline = await run(make, timed(starterSource(original, id, language)), journeys[id]);
                assert.ok(baseline.length > 50);
                for (const edition of ['dual', 'single']) {
                    const slim = slimStarterSource(original, id, language, {edition});
                    const actual = await run(make, timed(slim), journeys[id]);
                    if (!actual.equals(baseline)) {
                        const index = baseline.findIndex((byte, j) => actual[j] !== byte);
                        assert.fail(`${edition} output differs from readable at byte ${index < 0 ? baseline.length : index}`);
                    }
                }
            });
        }
    }

    const original = sources[ids.indexOf('solver')];
    const packed = packSolver(original);
    async function compare(body, expected) {
        // Exercise the same BASIC procedures with both representations.
        const invoke = (listing, statements) => {
            const start = listing.search(/^DEF PROCmain\b/m);
            assert.ok(start > 0);
            return run(make, 'lang%=0\n' + statements + '\nEND\n' + listing.slice(start));
        };
        const baseline = await invoke(original, body.replaceAll('FNwall(', 'maze%('));
        if (expected) assert.deepEqual(baseline.toString('latin1').trim().split(/\r?\n/), expected);
        assert.deepEqual(await invoke(packed, body), baseline);
    }

    test(engine + ' packed SOLVER fills 576 instructions, undoes 512 changes and bounds arguments', async () => {
        const command = 'FOR I=1 TO 36:' + Array(8).fill('PU:PD').join(':') + ':NEXT';
        await compare(`
PROCmazeInit:PROCmazeKey(CHR$(13))
PROCwalkCommand("${command}")
PRINT STR$(walkSize%);",";STR$(walkCount%);",";STR$(walkPen%)
FOR z%=1 TO 512
  PROCwalkUndo
  IF ABS(walkPen%)<>1-z% MOD 2 PRINT "wrong pen state"
NEXT
PRINT STR$(walkCount%)
PROCwalkCommand("BIG 0")
PROCwalkCommand("F 999")
PRINT STR$(walkValid%);",";STR$(walkY%);",";STR$(walkBlocked%)
PROCwalkCommand("F 999+1")
PRINT STR$(walkValid%)
`, ['576,512,-1', '0', '-1,20,-1', '0']);
    });

    test(engine + ' packed SOLVER edits the grid, protects the border and searches all 600 cells', async () => {
        await compare(`
PROCmazeBig(0)
FOR bx%=0 TO 31
  FOR by%=0 TO 21
    edge%=ABS(bx%=0 OR bx%=31 OR by%=0 OR by%=21)
    IF FNwall(bx%,by%)<>edge% PRINT "wrong edge"
    IF edge%=0 THEN
      mazeCursorX%=bx%:mazeCursorY%=by%
      PROCmazeKey(" ")
      IF FNmazeEndpoint(bx%,by%) THEN
        IF FNwall(bx%,by%)<>0 PRINT "bad endpoint"
      ELSE
        IF FNwall(bx%,by%)<>1 PRINT "wrong wall"
      ENDIF
      PROCmazeKey(" ")
      IF FNwall(bx%,by%)<>0 PRINT "wrong clear"
    ENDIF
  NEXT
NEXT
PROCmazeSearchStart
WHILE mazeSearch%=0:PROCmazeSearchStep:ENDWHILE
PRINT STR$(mazeVisited%);",";STR$(mazeTail%);",";STR$(mazeLength%)
`, ['600,600,49']);
    });

    test(engine + ' packed SOLVER retains routes and all 24 robot scores for every maze', async () => {
        await compare(`
PROCmazeInit:PROCmazeKey(CHR$(13))
FOR layout%=1 TO 11
  IF layout%<8 THEN PROCwalkCommand("MAZE "+STR$(layout%)) ELSE PROCwalkCommand("BIG "+STR$(layout%-8))
  PROCrobotCompare
  PRINT STR$(mazePreset%);",";STR$(walkBest%);",";STR$(robotSolved%);",";STR$(robotOptimal%)
  FOR bot%=0 TO 23:PRINT robotOrders$(bot%);robotScores%(bot%):NEXT
  PROCwalkCommand("RULE RFLB"):PROCwalkCommand("GO")
  WHILE robotRunning% AND walkSteps%<=2400:PROCrobotStep:ENDWHILE
  PRINT walkNotice$;walkSteps%;walkCount%
NEXT
`);
    });

    test(engine + ' packed SOLVER preserves byte glyphs, repeat visits and diagonal undo across searches', async () => {
        // An inspectable wrapper around the shared state, with no duplicate movement logic.
        const body = `
PROCmazeBig(0):PROCmazeKey(CHR$(13)):PROCwalkCommand("FREE")
PROCwalkCommand("PAINT "+CHR$(255)+":R 45:F 1:R 180:F 1:F 1")
PROCmazeSearchStart
WHILE mazeSearch%=0:PROCmazeSearchStep:ENDWHILE
PRINT glyph%;",";walkPaint%(1,1);",";walkMark%;",";walkHeading%
WHILE walkCount%>0
  PROCwalkUndo
  PRINT glyph%;",";walkPaint%(1,1);",";walkMark%;",";walkHeading%
ENDWHILE
`;
        const version = async (listing, glyph) => run(make, 'lang%=0\n' + body.replaceAll('glyph%', glyph) +
            '\nEND\n' + listing.slice(listing.search(/^DEF PROCmain\b/m)));
        const baseline = await version(original, 'walkGlyph%(1,1)');
        assert.match(baseline.toString('latin1'), /255/);
        assert.deepEqual(await version(packed, '(memory%(1,1) DIV 8192-1)'), baseline);
    });
}
