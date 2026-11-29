// SPDX-License-Identifier: BSD-3-Clause
// Exercise the actual public-UI helper against a controlled locator boundary.
// The fixture models the closed Info popup and retained notices; it does not
// stand in for the mandatory complete-editor authoring scenarios.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'acorn';
import {waitForBlocksLoaded} from '../scripts/lib-code-actions.mjs';

function fixture ({status = 'Blocks loaded.', history = [], open = false,
    missingCurrent = false, blockedInfo = false, onStatusWait} = {}) {
    let shown = open;
    const events = [];
    const current = {testId: 'bw-code-status', text: status};
    const close = {role: 'button', name: 'Close Code help', click: () => { shown = false; }};
    const panel = {testId: 'bw-code-info-popover', children: [
        ...history.map(text => ({text})), ...(missingCurrent ? [] : [current]), close
    ]};
    const info = {testId: 'bw-code-info', role: 'button', disabled: blockedInfo,
        click: () => { shown = !shown; }};
    const root = {children: [info, panel]};
    const descendants = node => [node, ...(node.children || []).flatMap(descendants)];
    for (const parent of descendants(root)) {
        for (const child of parent.children || []) child.parent = parent;
    }
    const visible = node => Boolean(node) && (node !== panel || shown) &&
        (!node.parent || visible(node.parent));
    const locator = (select, label) => ({
        async isVisible () { return select().some(visible); },
        async click () {
            const found = select();
            assert.equal(found.length, 1, 'a public control must resolve uniquely');
            assert.ok(visible(found[0]) && !found[0].disabled, 'the public control must be actionable');
            assert.equal(typeof found[0].click, 'function');
            events.push({operation: 'click', target: label});
            found[0].click();
        },
        async waitFor (options) {
            events.push({operation: 'waitFor', target: label, options});
            if (label === 'bw-code-status') onStatusWait?.({current, shown});
            const found = select();
            assert.equal(found.length, 1, 'the exact current status must resolve uniquely');
            assert.ok(visible(found[0]), 'the observed status must be visible');
        },
        getByTestId (id) {
            return locator(() => select().flatMap(descendants).filter(node => node.testId === id), id);
        },
        getByRole (role, {name, exact}) {
            assert.equal(exact, true, 'use the actual exact public Close control');
            return locator(() => select().flatMap(descendants).filter(node =>
                node.role === role && node.name === name), name);
        },
        filter ({hasText}) {
            return locator(() => select().filter(node => hasText.test(node.text || '')), label);
        }
    });
    const page = locator(() => [root], 'page');
    // This generic text query is also used by the local before-fix replay of
    // the original driver expression. It obeys the same visibility boundary.
    page.getByText = (text, {exact}) => {
        assert.equal(exact, true);
        return locator(() => descendants(root).filter(node => node.text === text), text);
    };
    return {page, events, current, isOpen: () => shown};
}

test('closed Info is opened, the latest completion is observed, and the public Close control restores it', async () => {
    const f = fixture();
    await waitForBlocksLoaded(f.page, {timeout: 60000});
    assert.equal(f.current.text, 'Blocks loaded.');
    assert.equal(f.isOpen(), false);
    assert.deepEqual(f.events.filter(event => event.operation === 'click').map(event => event.target),
        ['bw-code-info', 'Close Code help']);
});

test('an already-open Info popup remains open until the exact completion is read', async () => {
    const f = fixture({open: true});
    await waitForBlocksLoaded(f.page);
    assert.equal(f.isOpen(), false);
    assert.deepEqual(f.events.filter(event => event.operation === 'click').map(event => event.target),
        ['Close Code help']);
});

test('a later current notice is observed while Info is open', async () => {
    const f = fixture({status: 'Loading...', onStatusWait: ({current, shown}) => {
        assert.equal(shown, true);
        assert.equal(current.text, 'Loading...');
        current.text = 'Blocks loaded.';
    }});
    await waitForBlocksLoaded(f.page);
    assert.equal(f.current.text, 'Blocks loaded.');
    assert.equal(f.isOpen(), false);
});

test('historical success cannot satisfy a pending, failed or merely similar current status', async () => {
    for (const status of ['', 'Loading...', 'Conversion failed.', 'Blocks loaded. Extra text', 'Old: Blocks loaded.']) {
        const f = fixture({status, history: ['Blocks loaded.']});
        await assert.rejects(waitForBlocksLoaded(f.page), {code: 'ERR_ASSERTION'}, status);
        assert.equal(f.isOpen(), true, 'a failed observation keeps the diagnostic popup available');
        assert.equal(f.events.some(event => event.target === 'Close Code help'), false);
    }
});

test('a missing current notice cannot be replaced by a retained historical success', async () => {
    const f = fixture({missingCurrent: true, history: ['Blocks loaded.']});
    await assert.rejects(waitForBlocksLoaded(f.page), {code: 'ERR_ASSERTION'});
    assert.equal(f.isOpen(), true);
});

test('a blocked public Info control refuses completion even when its hidden status is successful', async () => {
    const f = fixture({blockedInfo: true});
    await assert.rejects(waitForBlocksLoaded(f.page), {code: 'ERR_ASSERTION'});
    assert.equal(f.isOpen(), false);
});

test('the existing explicit 60-second or Playwright-default status deadline is passed through unchanged', async () => {
    for (const options of [undefined, {timeout: 60000}]) {
        const f = fixture();
        await waitForBlocksLoaded(f.page, options);
        const waits = f.events.filter(event => event.operation === 'waitFor' && event.target === 'bw-code-status');
        assert.equal(waits.length, 1);
        assert.equal(waits[0].options, options);
    }
});

const drivers = new Map([
    ['verify-arcade-numeric-authoring-gui.mjs', [null, 60000, 60000, 60000, 60000]],
    ['verify-arcade-event-authoring-gui.mjs', [null, 60000]],
    ['verify-arcade-live-font-authoring-gui.mjs', [null, 60000]],
    ['verify-arcade-controller-repeat-authoring-gui.mjs', [null, 60000]],
    ['verify-arcade-owned-image-authoring-browser.mjs', [60000]]
]);
const nodes = node => !node || typeof node !== 'object' ? [] : [node,
    ...Object.values(node).flatMap(value => Array.isArray(value) ? value.flatMap(nodes) : nodes(value))];
for (const [name, deadlines] of drivers) {
    test(name + ': every original status wait uses the public helper with its unchanged deadline', () => {
        const source = readFileSync(new URL('../scripts/' + name, import.meta.url), 'utf8');
        const ast = parse(source, {ecmaVersion: 'latest', sourceType: 'module'});
        const calls = nodes(ast).filter(node => node.type === 'AwaitExpression' &&
            node.argument?.type === 'CallExpression' && node.argument.callee.name === 'waitForBlocksLoaded');
        assert.equal(calls.length, deadlines.length);
        assert.deepEqual(calls.map(node => {
            const args = node.argument.arguments;
            assert.equal(args[0]?.type, 'Identifier');
            assert.equal(args[0]?.name, 'page');
            if (args.length === 1) return null;
            assert.equal(args.length, 2);
            assert.equal(args[1].type, 'ObjectExpression');
            assert.equal(args[1].properties.length, 1);
            const timeout = args[1].properties[0];
            assert.equal(timeout.key.name, 'timeout');
            assert.equal(timeout.value.type, 'Literal');
            return timeout.value.value;
        }), deadlines);
        const hiddenStatusReads = nodes(ast).filter(node => node.type === 'CallExpression' &&
            node.callee.type === 'MemberExpression' && node.callee.property.name === 'getByText' &&
            node.arguments[0]?.value === 'Blocks loaded.');
        assert.equal(hiddenStatusReads.length, 0, 'no remaining closed-popup status text query');
    });
}
