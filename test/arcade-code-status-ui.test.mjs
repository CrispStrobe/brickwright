// SPDX-License-Identifier: BSD-3-Clause
// Exercise the actual public-UI helper against a controlled locator boundary.
// The fixture models the closed Info popup and retained notices; it does not
// stand in for the mandatory complete-editor authoring scenarios.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parse} from 'acorn';
import {waitForArcadeImport, waitForBlocksLoaded, waitForProjectRead, dismissConversionReport} from '../scripts/lib-code-actions.mjs';
import {collectCodeNotices} from '../overlay/scratch-gui/src/components/tw-pseudocode/code-notices.js';

function fixture ({status = 'Blocks loaded.', history = [], open = false,
    operationStatus = status, missingCurrent = false, blockedInfo = false, onStatusWait} = {}) {
    let shown = open;
    const events = [];
    const current = {testId: 'bw-code-status', text: status};
    const operation = {status: operationStatus};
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
            if (label === 'bw-code-status') onStatusWait?.({current, shown, operation});
            const found = select();
            assert.equal(found.length, 1, 'the exact current status must resolve uniquely');
            assert.ok(visible(found[0]), 'the observed status must be visible');
        },
        async innerText () {
            const found = select();
            assert.equal(found.length, 1, 'the read status must resolve uniquely');
            assert.ok(visible(found[0]), 'the read status must remain visible');
            return found[0].text;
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
    page.locator = selector => {
        const match = /^body:has\(\[data-testid="bw-code-editor"\]\[data-code-operation-status=(.+)\]\)$/.exec(selector);
        assert.ok(match, 'the completion scope must observe the public live operation attribute');
        const expected = JSON.parse(match[1]);
        return locator(() => operation.status === expected ? [root] : [], 'live-operation');
    };
    // This generic text query is also used by the local before-fix replay of
    // the original driver expression. It obeys the same visibility boundary.
    page.getByText = (text, {exact}) => {
        assert.equal(exact, true);
        return locator(() => descendants(root).filter(node => node.text === text), text);
    };
    return {page, events, current, operation, isOpen: () => shown};
}

test('closed Info is opened, the latest completion is observed, and the public Close control restores it', async () => {
    const f = fixture();
    await waitForBlocksLoaded(f.page, {timeout: 60000});
    assert.equal(f.current.text, 'Blocks loaded.');
    assert.equal(f.isOpen(), false);
    assert.deepEqual(f.events.filter(event => event.operation === 'click').map(event => event.target),
        ['bw-code-info', 'Close Code help']);
});

test('Arcade import reads the visible latest notice, keeps its deadline, and closes Code Help', async () => {
    const status = 'Imported the Arcade game "New game" from new-game.mkcd: 1 sprite(s), 2 costume(s).';
    const options = {timeout: 60000};
    const f = fixture({status, history: ['Imported the Arcade game "Old game" from old-game.mkcd.']});
    assert.equal(await waitForArcadeImport(f.page, /Imported the Arcade game.*new-game\.mkcd/, options), status);
    assert.deepEqual(f.events.filter(event => event.operation === 'click').map(event => event.target),
        ['bw-code-info', 'Close Code help']);
    const wait = f.events.find(event => event.operation === 'waitFor' && event.target === 'bw-code-status');
    assert.equal(wait.options, options);
    assert.equal(f.isOpen(), false);
});

test('a historical Arcade file notice cannot satisfy an import observation', async () => {
    const f = fixture({status: 'Unable to import this project.', open: true,
        history: ['Imported the Arcade game "Old game" from old-game.mkcd.']});
    await assert.rejects(waitForArcadeImport(f.page, /Imported the Arcade game/), assert.AssertionError);
    assert.equal(f.isOpen(), true);
});

test('an already-open Info popup remains open until the exact completion is read', async () => {
    const f = fixture({open: true});
    await waitForBlocksLoaded(f.page);
    assert.equal(f.isOpen(), false);
    assert.deepEqual(f.events.filter(event => event.operation === 'click').map(event => event.target),
        ['Close Code help']);
});

test('a later current notice is observed while Info is open', async () => {
    const f = fixture({status: 'Loading...', onStatusWait: ({current, shown, operation}) => {
        assert.equal(shown, true);
        assert.equal(current.text, 'Loading...');
        current.text = 'Blocks loaded.';
        operation.status = 'Blocks loaded.';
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

// Exercise the numeric driver's actual dismissal assertions. Importing the
// whole driver would start its server and official compiler journey; this
// balanced AST block retains the real helper call and every dismissal assertion.
const numericSource = readFileSync(new URL('../scripts/verify-arcade-numeric-authoring-gui.mjs', import.meta.url), 'utf8');
const numericAst = parse(numericSource, {ecmaVersion: 'latest', sourceType: 'module'});
const dismissalBlock = nodes(numericAst).find(node => node.type === 'BlockStatement' && node.body.some(statement =>
    statement.type === 'VariableDeclaration' && statement.declarations.some(declaration => declaration.id.name === 'dismissal')));
assert.ok(dismissalBlock, 'the numeric journey must retain its dismissal proof');
const runDriverDismissal = new Function('page', 'panel', 'dismissConversionReport', 'assert', 'report',
    'return (async () => {' + numericSource.slice(dismissalBlock.start + 1, dismissalBlock.end - 1) +
    '; return dismissal; })();');

/** A controlled public DOM/locator boundary, including stable node identity.
 * The real helper supplies every DOM read and click; this fixture only controls
 * how the public dismissal commits. It is not a complete-editor browser pass.
 */
function dismissalFixture ({history = true, duplicateText = false, commit = 'selected', delayed = false} = {}) {
    let root;
    const element = (tagName, attributes = {}, text = '') => ({
        tagName, attributes, text, children: [], parentElement: null,
        get isConnected () { return this === root || Boolean(this.parentElement?.isConnected); },
        get textContent () { return this.text + this.children.map(child => child.textContent).join(''); },
        hasAttribute (name) { return Object.hasOwn(this.attributes, name); },
        matches (selector) {
            if (selector === 'details') return this.tagName === 'details';
            if (selector === '[data-code-notice]') return this.hasAttribute('data-code-notice');
            const testId = /^\[data-testid="([^"]+)"\]$/.exec(selector);
            assert.ok(testId, 'the snapshot must use only the expected public selectors');
            return this.attributes['data-testid'] === testId[1];
        },
        closest (selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) || null; },
        querySelector (selector) {
            for (const child of this.children) {
                if (child.matches(selector)) return child;
                const found = child.querySelector(selector);
                if (found) return found;
            }
            return null;
        }
    });
    const append = (parent, child) => { parent.children.push(child); child.parentElement = parent; return child; };
    const remove = node => {
        node.parentElement.children.splice(node.parentElement.children.indexOf(node), 1);
        node.parentElement = null;
    };
    root = element('main');
    const container = append(root, element('section'));
    append(container, element('div', {}, 'Notices'));
    const reportRow = text => {
        const row = append(container, element('div', {'data-code-notice': ''}));
        const report = append(row, element('details', {}, text));
        const button = append(row, element('button', {}, '×'));
        return {row, report, button};
    };
    const selected = reportRow('Conversion report: Blocks → Arcade export');
    const retained = [];
    if (history) {
        retained.push(append(container, element('div', {'data-code-notice': ''}, 'Blocks loaded.')));
        retained.push(reportRow(duplicateText ? selected.report.textContent : 'Conversion report: Pseudocode → Blocks').row);
        retained.push(reportRow('Conversion report: Blocks → Code').row);
    }
    const promote = () => {
        const reports = container.children.flatMap(row => row.children.filter(node => node.tagName === 'details'));
        for (const report of reports) {
            delete report.attributes['data-testid'];
            delete report.parentElement.children.at(-1).attributes['data-testid'];
        }
        const current = commit === 'wrong-promotion' && !selected.report.isConnected ? reports.at(-1) : reports[0];
        if (current) {
            current.attributes['data-testid'] = 'bw-conversion-report';
            current.parentElement.children.at(-1).attributes['data-testid'] = 'bw-dismiss-conversion-report';
        }
    };
    promote();
    const apply = () => {
        if (commit === 'none') return;
        if (commit === 'older') remove(retained[1]);
        else if (commit === 'clear-all' || retained.length === 0) remove(container);
        else {
            remove(selected.row);
            if (commit === 'lose-older') remove(retained[1]);
            if (commit === 'rewrite-older') retained[1].children[0].text = 'Changed historical report';
        }
        if (container.isConnected) promote();
    };
    const events = [];
    let snapshot, pending = false, disposed = 0;
    const handle = {
        async evaluate (read) { return read(snapshot); },
        async dispose () { disposed++; }
    };
    const panel = {
        async evaluateHandle (read) {
            events.push('snapshot');
            snapshot = read(container.querySelector('[data-testid="bw-conversion-report"]'));
            return handle;
        },
        async count () {
            return Number(container.isConnected && Boolean(container.querySelector('[data-testid="bw-conversion-report"]')));
        }
    };
    const page = {
        getByTestId (id) {
            assert.equal(id, 'bw-dismiss-conversion-report');
            return {async click () {
                assert.equal(container.querySelector('[data-testid="bw-dismiss-conversion-report"]'), selected.button);
                events.push('public-dismiss');
                if (delayed) pending = true;
                else apply();
            }};
        },
        async waitForFunction (...args) {
            assert.equal(args.length, 2, 'retain the existing Playwright default deadline without an override');
            const [read, actualHandle] = args;
            assert.equal(actualHandle, handle, 'the wait must retain the captured report identity');
            const initial = read(snapshot);
            events.push(initial ? 'detached' : 'attached');
            if (pending) { pending = false; apply(); }
            assert.equal(read(snapshot), true, 'the selected report must actually detach');
        }
    };
    return {page, panel, selected, retained, events, disposed: () => disposed};
}

async function exerciseDismissal (fixture) {
    const report = {refusalReporting: {}};
    const result = await runDriverDismissal(fixture.page, fixture.panel, dismissConversionReport, assert, report);
    assert.equal(report.refusalReporting.dismissal, result);
    return result;
}

test('dismissing the inspected report preserves and promotes older notice nodes', async () => {
    const f = dismissalFixture();
    const result = await exerciseDismissal(f);
    assert.equal(result.selectedReportCount, 0);
    assert.equal(await f.panel.count(), 1, 'the latest-report locator now observes retained history');
    assert.ok(f.retained.every(node => node.isConnected));
    assert.deepEqual(f.events, ['snapshot', 'public-dismiss', 'detached']);
    assert.equal(f.disposed(), 1);
});

test('a report with identical historical text is dismissed by element identity', async () => {
    const f = dismissalFixture({duplicateText: true});
    await exerciseDismissal(f);
    assert.equal(await f.panel.count(), 1);
    assert.equal(f.retained[1].children[0].textContent, f.selected.report.textContent);
});

test('a delayed render is awaited under the unchanged default deadline', async () => {
    const f = dismissalFixture({delayed: true});
    await exerciseDismissal(f);
    assert.deepEqual(f.events, ['snapshot', 'public-dismiss', 'attached']);
    assert.equal(f.disposed(), 1);
});

test('dismissing the sole report unmounts the empty notice history', async () => {
    const f = dismissalFixture({history: false});
    const result = await exerciseDismissal(f);
    assert.equal(result.historyConnected, false);
    assert.equal(result.remainingNoticeCount, 0);
    assert.equal(await f.panel.count(), 0);
    assert.equal(f.selected.row.parentElement.children.includes(f.selected.row), true,
        'the detached section still owns its DOM descendants; they are not live notice rows');
});

for (const commit of ['none', 'older', 'clear-all', 'lose-older', 'rewrite-older', 'wrong-promotion']) {
    test('the actual numeric dismissal proof refuses ' + commit, async () => {
        const f = dismissalFixture({commit});
        await assert.rejects(exerciseDismissal(f), {code: 'ERR_ASSERTION'});
        assert.equal(f.disposed(), 1, 'the captured DOM handle is released on refusal');
    });
}

const projectReadStatus = 'Read the current project into all languages. Edit any of them, then “To blocks”.';
const completionOperations = [
    {name: 'To blocks', helper: waitForBlocksLoaded, complete: 'Blocks loaded.', progress: 'Compiling…'},
    {name: 'From blocks', helper: waitForProjectRead, complete: projectReadStatus, progress: 'Reading…'}
];

test('From blocks opens Info, observes the exact current completion and uses the public Close control', async () => {
    const f = fixture({status: projectReadStatus});
    await waitForProjectRead(f.page);
    assert.equal(f.isOpen(), false);
    assert.deepEqual(f.events.filter(event => event.operation === 'click').map(event => event.target),
        ['bw-code-info', 'Close Code help']);
});

test('From blocks does not toggle an already-open Info popup before reading completion', async () => {
    const f = fixture({status: projectReadStatus, open: true});
    await waitForProjectRead(f.page);
    assert.equal(f.isOpen(), false);
    assert.deepEqual(f.events.filter(event => event.operation === 'click').map(event => event.target),
        ['Close Code help']);
});

test('From blocks waits for the live operation and visible notice to complete together', async () => {
    const f = fixture({status: projectReadStatus, operationStatus: 'Reading…',
        onStatusWait: ({current, shown, operation}) => {
            assert.equal(shown, true);
            assert.equal(operation.status, 'Reading…');
            operation.status = projectReadStatus;
            current.text = projectReadStatus;
        }});
    await waitForProjectRead(f.page);
    assert.equal(f.isOpen(), false);
});

test('From blocks refuses partial completion text and unsupported-diagnostic results', async () => {
    for (const status of ['Read the current project into all languages.',
        projectReadStatus + ' Extra text', 'Read into all languages — 1 unsupported diagnostic(s) retained in Code.']) {
        const f = fixture({status});
        await assert.rejects(waitForProjectRead(f.page), {code: 'ERR_ASSERTION'});
        assert.equal(f.isOpen(), true);
    }
});

for (const operation of completionOperations) {
    test(operation.name + ': actual collector retains old success during repeated pending operations, which must not pass', async () => {
        let state = {busy: false, status: '', conversionReport: null, showInfo: false,
            codeNotices: [], codeNoticeId: 0, noticedStatus: '', noticedReport: null};
        const update = patch => {
            state = {...state, ...patch};
            state = {...state, ...collectCodeNotices(state, true)};
        };
        const currentFixture = () => fixture({status: state.codeNotices.find(notice => notice.status)?.status,
            operationStatus: state.status, history: state.codeNotices.filter(notice => notice.status).slice(1).map(notice => notice.status)});
        update({status: operation.complete});
        let priorId = state.codeNotices[0].id;
        for (let repeat = 0; repeat < 2; repeat++) {
            update({busy: true, status: operation.progress});
            assert.equal(state.codeNotices.find(notice => notice.status).id, priorId);
            assert.equal(state.codeNotices.find(notice => notice.status).status, operation.complete);
            await assert.rejects(operation.helper(currentFixture().page), {code: 'ERR_ASSERTION'});
            update({status: 'Error: conversion failed.'});
            assert.equal(state.codeNotices.find(notice => notice.status).status, operation.complete,
                'busy errors are not yet historical notices either');
            await assert.rejects(operation.helper(currentFixture().page), {code: 'ERR_ASSERTION'});
            update({busy: false});
            assert.equal(state.codeNotices.find(notice => notice.status).status, 'Error: conversion failed.');
            await assert.rejects(operation.helper(currentFixture().page), {code: 'ERR_ASSERTION'});
            update({status: operation.complete});
            assert.ok(state.codeNotices[0].id > priorId, 'completion publishes a new notice identity');
            priorId = state.codeNotices[0].id;
            const completed = currentFixture();
            await operation.helper(completed.page);
            assert.equal(completed.isOpen(), false);
        }
    });

    test(operation.name + ': a visible old success cannot replace an absent, pending or failed live status', async () => {
        for (const operationStatus of [null, '', operation.progress, 'Error: conversion failed.', operation.complete + ' Extra text']) {
            const f = fixture({status: operation.complete, operationStatus});
            await assert.rejects(operation.helper(f.page), {code: 'ERR_ASSERTION'});
            assert.equal(f.isOpen(), true);
            assert.equal(f.events.some(event => event.target === 'Close Code help'), false);
        }
    });

    test(operation.name + ': a completed live status still requires the matching visible current notice', async () => {
        for (const entry of [{missingCurrent: true}, {status: ''}, {status: operation.progress},
            {status: 'Error: conversion failed.'}, {status: operation.complete + ' Extra text'}]) {
            const f = fixture({status: operation.complete, operationStatus: operation.complete,
                history: [operation.complete], ...entry});
            await assert.rejects(operation.helper(f.page), {code: 'ERR_ASSERTION'});
            assert.equal(f.isOpen(), true);
        }
    });

    test(operation.name + ': live freshness and visible completion share the original single deadline', async () => {
        for (const options of [undefined, {timeout: 60000}]) {
            const f = fixture({status: operation.complete});
            await operation.helper(f.page, options);
            const waits = f.events.filter(event => event.operation === 'waitFor' && event.target === 'bw-code-status');
            assert.equal(waits.length, 1);
            assert.equal(waits[0].options, options);
        }
    });
}

test('owned-image has exactly two From blocks completion waits with unchanged default and journey deadlines', () => {
    const source = readFileSync(new URL('../scripts/verify-arcade-owned-image-authoring-browser.mjs', import.meta.url), 'utf8');
    const ast = parse(source, {ecmaVersion: 'latest', sourceType: 'module'});
    const waits = nodes(ast).filter(node => node.type === 'CallExpression' && node.callee.name === 'waitForProjectRead');
    assert.equal(waits.length, 2);
    for (const wait of waits) {
        assert.equal(wait.arguments.length, 1, 'retain the previous default wait deadline');
        assert.equal(wait.arguments[0].name, 'page');
    }
    assert.equal(nodes(ast).filter(node => node.type === 'CallExpression' && node.callee.property?.name === 'getByText' &&
        node.arguments[0]?.value === 'Read the current project into all languages.').length, 0);
    assert.equal(nodes(ast).filter(node => node.type === 'CallExpression' && node.callee.name === 'setTimeout' &&
        node.arguments[1]?.value === 180000).length, 1, 'the whole owned-image journey stays bounded to 180 seconds');
});

test('Arcade and artwork probes read current completion through Code Help', () => {
    const probes = [
        ['arcade-animation-resource', 4],
        ['arcade-background', 1],
        ['arcade-buffer', 1],
        ['arcade-camera', 1, 30000],
        ['arcade-friction', 1, 30000],
        ['arcade-multi-physics', 1, 30000],
        ['arcade-physics-engine', 1, 30000],
        ['arcade-scaling', 1, 30000],
        ['arcade-scenes', 1, 30000],
        ['arcade-viewport', 1, 30000],
        ['code-artwork', 1]
    ];
    for (const [probe, count, timeout] of probes) {
        const source = readFileSync(new URL(`../scripts/verify-${probe}-browser.mjs`, import.meta.url), 'utf8');
        assert.doesNotMatch(source, /Read the current project into all languages/, probe);
        const ast = parse(source, {ecmaVersion: 'latest', sourceType: 'module'});
        const waits = nodes(ast).filter(node => node.type === 'CallExpression' && node.callee.name === 'waitForProjectRead');
        assert.equal(waits.length, count, probe);
        for (const wait of waits) {
            assert.equal(wait.arguments[0].name, 'page', probe);
            const options = wait.arguments[1];
            assert.equal(options?.properties.find(option => option.key.name === 'timeout')?.value.value, timeout, probe);
        }
    }
});

test('Arcade import probes use the public notice and completion helpers', () => {
    const probes = [
        ['arcade-animation-resource-browser', 4, 1],
        ['arcade-button-registration-browser', 1, 1],
        ['arcade-callback-completion-browser', 2, 2],
        ['arcade-carnival-browser', 1, 1],
        ['arcade-forever-registration-browser', 1, 1],
        ['arcade-info-registration-browser', 1, 1],
        ['arcade-instance-registration-browser', 1, 1],
        ['arcade-legacy-layout', 1, 0],
        ['arcade-parallel-registration-browser', 1, 1],
        ['arcade-rotation-browser', 27, 7],
        ['arcade-sprite-registration-browser', 1, 1],
        ['arcade-tile-identity', 1, 0],
        ['arcade-tilemap-painter', 2, 0],
        ['arcade-update-registration-browser', 1, 1],
        ['makecode-assets-roundtrip', 1, 1]
    ];
    for (const [probe, imports, conversions] of probes) {
        const source = readFileSync(new URL(`../scripts/verify-${probe}.mjs`, import.meta.url), 'utf8');
        assert.doesNotMatch(source, /getByText\(\s*(?:\/Imported the Arcade game|'Blocks loaded\.')/, probe);
        const ast = parse(source, {ecmaVersion: 'latest', sourceType: 'module'});
        const calls = nodes(ast).filter(node => node.type === 'CallExpression');
        const importWaits = calls.filter(node => node.callee.name === 'waitForArcadeImport');
        assert.equal(importWaits.length, imports, probe);
        assert.equal(calls.filter(node => node.callee.name === 'waitForBlocksLoaded').length, conversions, probe);
        for (const wait of importWaits) {
            // A wait names either the success notice or a refused import's own error notice.
            assert.match(wait.arguments[1].regex.pattern, /^\^?(?:Imported the Arcade game|Could not read )/, probe);
        }
    }
});
