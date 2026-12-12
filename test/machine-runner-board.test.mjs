import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {boardAtClockOrigin} from '../overlay/scratch-gui/src/lib/bw-debug/board-clock-origin.js';

const runnerPath = join(import.meta.dirname, '..', 'overlay', 'scratch-gui', 'src',
    'lib', 'bw-debug', 'debug-runner.js');
const source = readFileSync(runnerPath, 'utf8');

const functionBody = (name, nextMarker) => {
    const start = source.indexOf(`async function ${name}()`);
    const end = source.indexOf(nextMarker, start);
    assert.ok(start >= 0 && end > start, `${name} is missing`);
    return source.slice(start, end);
};

test('machine runners publish the real designer board they drive', () => {
    const eater = functionBody('attachEater6502', '// ── Z80 machine bench');
    const z80 = functionBody('attachZ80', '/**\n     * Should this halt');

    for (const [name, body] of [['6502', eater], ['Z80', z80]]) {
        // Through boardAtClockOrigin (af75587eb): the same board, its pin times on the circuit's clock.
        assert.match(body, /targetOpts\.board = (?:db\.board|boardAtClockOrigin\(db\.board\));/,
            `${name} target must attach the designer board`);
        assert.match(body, /board = db\.board;/,
            `${name} runner.board() must expose that same active board`);
    }
    assert.match(source, /board: \(\) => board/,
        'the shared runner board contract must remain public');
});

test('boardAtClockOrigin hands the target the designer board itself, only its clock moved', () => {
    const fresh = {timeNs: 0n, advanceTo () {}};
    assert.equal(boardAtClockOrigin(fresh), fresh, 'a board at time zero is passed as it is');
    const advanced = [];
    const lived = {
        timeNs: 500n, parts: ['led'],
        advanceTo (t) { advanced.push(t); },
        dueDeviceDeadline (t) { return t >= 520n; },
        pin () { return this; }
    };
    const view = boardAtClockOrigin(lived);
    assert.equal(view.parts, lived.parts, 'the same parts, not a copy');
    assert.equal(view.pin(), lived, 'its methods act on the designer board');
    assert.equal(view.dueDeviceDeadline(19n), false);
    assert.equal(view.dueDeviceDeadline(20n), true);
    view.advanceTo(20n);
    assert.deepEqual(advanced, [520n], 'CPU time is moved to the circuit clock');
});
