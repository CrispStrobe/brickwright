import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

// The menu bar's Undo and the History list reach the Circuit editor through
// circuit-tab's undo surface, which presses the Designer's own buttons. Since
// bw-circuit-ui#170 those are icons in a [data-circuit-history] group; matching
// them by '↶' text found nothing, so Undo looked enabled and did nothing.
const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');
const start = source.indexOf('    _findHistoryButton = symbol => {');
const end = source.indexOf('    _findUndoButton = ');
assert.ok(start > 0 && end > start, 'lookup found in circuit-tab.jsx');
const find = new Function('return ' + source.slice(start, end).trim().replace(/^_findHistoryButton = symbol => \{/, 'function (symbol) {'))();

const button = (text) => ({textContent: text, clicks: 0, click () { this.clicks++; }});
const boxOf = ({pair = [], loose = []}) => ({current: {querySelectorAll: selector =>
    selector === '[data-circuit-history] button' ? pair : [...pair, ...loose]}});

test('icon buttons in the history group are found: undo first, redo second', () => {
    const undo = button(''), redo = button('');
    const host = {_boxRef: boxOf({pair: [undo, redo], loose: [button('Delete')]})};
    assert.equal(find.call(host, '↶'), undo);
    assert.equal(find.call(host, '↷'), redo);
});

test('an older designer with ↶ / ↷ text buttons still works', () => {
    const undo = button('↶'), redo = button('↷');
    const host = {_boxRef: boxOf({loose: [button('x'), undo, redo]})};
    assert.equal(find.call(host, '↶'), undo);
    assert.equal(find.call(host, '↷'), redo);
});

test('no designer mounted means no button', () => {
    assert.equal(find.call({_boxRef: {current: null}}, '↶'), null);
    assert.equal(find.call({_boxRef: boxOf({})}, '↶'), null);
});
