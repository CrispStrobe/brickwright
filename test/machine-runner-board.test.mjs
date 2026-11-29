import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {boardAtClockOrigin} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';

const runnerPath = join(import.meta.dirname, '..', 'overlay', 'scratch-gui', 'src',
    'lib', 'bw-debug', 'debug-runner.js');
const source = readFileSync(runnerPath, 'utf8');

const functionBody = name => scopeAfter(source, `async function ${name}()`);

function assertBoardAttachment (name, body) {
    const kind = name === '6502' ? 'eater6502' : 'z80';
    assert.ok(body.includes(`createDebugTarget('${kind}', targetOpts)`),
        `${name}: the actual target factory consumes these board options`);
    const marker = 'if (db.board)';
    const at = body.indexOf(marker);
    assert.ok(at >= 0 && body.indexOf(marker, at + 1) === -1, `${name}: one actual designer-board attachment`);
    const block = balancedFrom(body, at + marker.length, '{', '}', `${name} board attachment`);
    const bind = new Function('db', 'boardAtClockOrigin',
        `let board = null; const targetOpts = {}; if (db.board) ${block}; return {board, targetOpts};`);
    const events = [], parts = [];
    const original = {timeNs: 300n, parts,
        advanceTo(time) {assert.equal(this, original); events.push(['time', time]);},
        setPin(pin, value) {assert.equal(this, original); events.push(['pin', pin, value]);}};
    const attached = bind({board: original}, boardAtClockOrigin);
    assert.equal(attached.board, original, `${name}: runner publishes the exact designer board`);
    assert.equal(attached.targetOpts.board.parts, parts, `${name}: target sees the same circuit parts`);
    attached.targetOpts.board.advanceTo(10n);
    attached.targetOpts.board.setPin('led', 1);
    assert.deepEqual(events, [['time', name === '6502' ? 310n : 10n], ['pin', 'led', 1]],
        `${name}: target forwards time and pins to the real board at its required clock origin`);
    if (name === 'Z80') assert.equal(attached.targetOpts.board, original);
    assert.deepEqual(bind({board: null}, boardAtClockOrigin), {board: null, targetOpts: {}});
};

test('machine runners publish the real designer board they drive', () => {
    const eater = functionBody('attachEater6502');
    const z80 = functionBody('attachZ80');

    for (const [name, body] of [['6502', eater], ['Z80', z80]]) {
        assertBoardAttachment(name, body);
    }
    assert.match(source, /board: \(\) => board/,
        'the shared runner board contract must remain public');
});

test('the actual attachment blocks reject clock bypass and detached board publications', () => {
    const eater = functionBody('attachEater6502');
    const bypass = eater.replace('boardAtClockOrigin(db.board)', 'db.board');
    assert.notEqual(bypass, eater);
    assert.throws(() => assertBoardAttachment('6502', bypass), /required clock origin/);
    for (const [name, method] of [['6502', 'attachEater6502'], ['Z80', 'attachZ80']]) {
        const body = functionBody(method);
        for (const [before, after] of [
            [`createDebugTarget('${name === '6502' ? 'eater6502' : 'z80'}', targetOpts)`,
                `createDebugTarget('${name === '6502' ? 'eater6502' : 'z80'}', {})`],
            ['            board = db.board;', '            board = {};'],
            [name === '6502' ? 'targetOpts.board = boardAtClockOrigin(db.board);' : 'targetOpts.board = db.board;',
                'targetOpts.board = {parts: [], advanceTo() {}, setPin() {}};']
        ]) {
            const changed = body.replace(before, after);
            assert.notEqual(changed, body);
            assert.throws(() => assertBoardAttachment(name, changed), /actual target factory|exact designer board|same circuit parts/);
        }
    }
});
