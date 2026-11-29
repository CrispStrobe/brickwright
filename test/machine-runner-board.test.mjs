import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
import {boardAtClockOrigin} from '../overlay/scratch-gui/src/lib/bw-debug/board-clock-origin.js';

const runnerPath = join(import.meta.dirname, '..', 'overlay', 'scratch-gui', 'src',
    'lib', 'bw-debug', 'debug-runner.js');
const source = readFileSync(runnerPath, 'utf8');

const routes = [
    {name: '6502', signature: 'attachEater6502()', kind: 'eater6502'},
    {name: 'Z80', signature: 'attachZ80()', kind: 'z80'},
    {name: '8086', signature: 'attachI8086(requestedVariant)', kind: 'i8086'}
];
const functionBody = route => scopeAfter(source, `async function ${route.signature}`);
const clockImport = "import {boardAtClockOrigin} from './board-clock-origin.js';";
const assertClockSource = text => assert.equal(text.split(clockImport).length, 2,
    'the actual runner imports the same clock wrapper exercised by this gate');

function assertBoardAttachment ({name, kind}, body) {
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
    assert.deepEqual(events, [['time', 310n], ['pin', 'led', 1]],
        `${name}: target forwards time and pins to the real board at its required clock origin`);
    assert.notEqual(attached.targetOpts.board, original, `${name}: advanced clocks require the translating facade`);
    assert.deepEqual(bind({board: null}, boardAtClockOrigin), {board: null, targetOpts: {}});
};

test('machine runners publish the real designer board they drive', () => {
    assertClockSource(source);
    for (const route of routes) {
        assertBoardAttachment(route, functionBody(route));
    }
    assert.match(source, /board: \(\) => board/,
        'the shared runner board contract must remain public');
});

test('the actual attachment blocks reject clock bypass and detached board publications', () => {
    assert.throws(() => assertClockSource(source.replace(clockImport,
        "import {boardAtClockOrigin} from './other-clock.js';")), /actual runner imports the same clock wrapper/);
    for (const route of routes) {
        const body = functionBody(route);
        const bypass = body.replace('boardAtClockOrigin(db.board)', 'db.board');
        assert.notEqual(bypass, body);
        assert.throws(() => assertBoardAttachment(route, bypass), /required clock origin/);
        for (const [before, after] of [
            [`createDebugTarget('${route.kind}', targetOpts)`, `createDebugTarget('${route.kind}', {})`],
            ['            board = db.board;', '            board = {};'],
            ['targetOpts.board = boardAtClockOrigin(db.board);',
                'targetOpts.board = {parts: [], advanceTo() {}, setPin() {}};']
        ]) {
            const changed = body.replace(before, after);
            assert.notEqual(changed, body);
            assert.throws(() => assertBoardAttachment(route, changed), /actual target factory|exact designer board|same circuit parts/);
        }
    }
});
