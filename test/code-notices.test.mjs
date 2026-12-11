import {recordDiagnostic} from '../overlay/scratch-gui/src/lib/bw-diagnostic-log.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {exampleControllerNames, installControllerLayout, serializeControllerPanel} from '../overlay/scratch-gui/src/lib/controller-inputs.js';

import {collectCodeNotices} from '../overlay/scratch-gui/src/components/tw-pseudocode/code-notices.js';
import {usesScratchStage} from '../overlay/scratch-gui/src/components/tw-pseudocode/code-example-view.js';

const editor = () => {
    let state = {codeNotices: [], codeNoticeId: 0, status: '', conversionReport: null};
    return (patch, visible = true) => {
        state = {...state, ...patch};
        state = {...state, ...collectCodeNotices(state, visible)};
        return state.codeNotices;
    };
};

test('one operation can deliver an unread status and report without counting busy progress', () => {
    const update = editor();
    const report = {direction: 'Pseudocode → Blocks', preserved: true};
    assert.deepEqual(update({busy: true, status: 'Compiling…'}), []);
    const rows = update({busy: false, status: 'Blocks loaded.', conversionReport: report});
    assert.deepEqual(rows, [
        {id: 2, report, unread: true},
        {id: 1, status: 'Blocks loaded.', offer: undefined, unread: true}
    ]);
    assert.deepEqual(update({}), rows);
});

test('opening help marks the notices read; new notices count after closing', () => {
    const update = editor();
    update({status: 'A warning'});
    assert.equal(update({showInfo: true}, false)[0].unread, true);
    assert.equal(update({}, true)[0].unread, false);
    assert.equal(update({status: 'Visible while open'})[0].unread, false);
    const rows = update({showInfo: false, status: 'New warning'});
    assert.deepEqual(rows.map(row => row.unread), [true, false, false]);
});

test('generated BASIC warnings become notices only in the BASIC editor', () => {
    const update = editor();
    const basicWarnings = ['BASIC serialized concurrent scripts'];
    assert.deepEqual(update({lang: 'pseudocode', basicWarnings}), []);
    assert.deepEqual(update({showInfo: true}), []);
    const [warning] = update({lang: 'basic', showInfo: false});
    assert.equal(warning.warning, basicWarnings[0]);
    assert.deepEqual(update({lang: 'pseudocode', showInfo: true}), [warning]);
    const [read] = update({lang: 'basic', showInfo: true});
    assert.deepEqual(read, {...warning, unread: false});
    assert.deepEqual(update({lang: 'pseudocode'}), [read]);
    assert.deepEqual(update({lang: 'basic'}), [read]);
});

test('dismissal and clearing do not re-add old operations; a repeated later result earns a new ID', () => {
    const update = editor();
    const report = {direction: 'Python → Blocks', preserved: false};
    const [reportRow, statusRow] = update({status: 'Conversion failed.', conversionReport: report});
    assert.deepEqual(update({codeNotices: [statusRow]}), [statusRow]);
    assert.deepEqual(update({codeNotices: []}), []);
    assert.deepEqual(update({busy: true}), []);
    assert.deepEqual(update({busy: false}), []);
    update({status: '', conversionReport: null});
    const [again] = update({status: '', conversionReport: {...report}});
    assert.ok(again.id > reportRow.id);
    assert.equal(again.unread, true);
});

test('a repeated completion becomes current ahead of an intervening error without losing history', () => {
    const update = editor();
    const [first] = update({status: 'Blocks loaded.'});
    assert.deepEqual(update({busy: true, status: 'Compiling…'}), [first]);
    const [failed] = update({busy: false, status: 'Error: conversion failed.'});
    const rows = update({status: 'Blocks loaded.'});
    assert.deepEqual(rows.map(row => row.status),
        ['Blocks loaded.', 'Error: conversion failed.', 'Blocks loaded.']);
    assert.ok(rows[0].id > failed.id && failed.id > first.id);
    assert.equal(rows[0].unread, true);
    assert.deepEqual(rows.slice(1), [failed, first], 'earlier notice identities and bytes remain intact');
    assert.deepEqual(update({}), rows, 'rendering again does not duplicate the completion');
});

test('a later identical completion earns a fresh ID while reads and dismissal do not republish it', () => {
    const update = editor();
    const [first] = update({status: 'Blocks loaded.'});
    assert.deepEqual(update({busy: true, status: 'Compiling…'}), [first]);
    const rows = update({busy: false, status: 'Blocks loaded.'});
    assert.equal(rows.length, 2);
    assert.ok(rows[0].id > first.id);
    assert.equal(rows[0].status, first.status);
    assert.deepEqual(rows[1], first);
    const read = update({showInfo: true});
    assert.deepEqual(read.map(row => row.unread), [false, false]);
    assert.deepEqual(update({}), read);
    assert.deepEqual(update({codeNotices: []}), []);
    assert.deepEqual(update({showInfo: false}), []);
    assert.deepEqual(update({busy: true}), []);
    assert.deepEqual(update({busy: false}), []);
});

test('Scratch example routing uses visible Stage behavior even in nested blocks', () => {
    const project = (...opcodes) => ({
        targets: [{isStage: true, blocks: Object.fromEntries(opcodes.map((opcode, i) => [i, {opcode}]))}]
    });
    assert.equal(usesScratchStage(project('event_whenflagclicked', 'data_setvariableto', 'operator_add')), false);
    assert.equal(usesScratchStage(project('event_whenflagclicked', 'control_forever', 'motion_movesteps')), true);
    assert.equal(usesScratchStage(project('looks_say')), true);
    assert.equal(usesScratchStage(project('sensing_askandwait')), true);
    assert.equal(usesScratchStage({...project(), monitors: [{visible: true}]}), true);
    assert.equal(usesScratchStage({...project(), monitors: [{visible: false}]}), false);
});

// runStagePseudocode restores example Controller layouts and docks Arcade
// consoles; it reads the importer's own Arcade predicate.
const arcadeConsole = importer => new Function(`return ${
    importer.match(/^const hasArcadeConsole = (.*);$/m)[1]}`)();

test('running Pseudocode reveals Scratch and starts only the applied draft', async () => {
    const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const method = codeEditorMethod(importer, 'async runStagePseudocode () {');
    const order = [];
    const Editor = new Function('setCircuitView', 'recordDiagnostic', 'hasArcadeConsole', 'serializeControllerPanel', 'exampleControllerNames', 'installControllerLayout',
        `return class { ${method} }`)(view => order.push(view), recordDiagnostic, arcadeConsole(importer), serializeControllerPanel, exampleControllerNames, installControllerLayout);
    const editor = new Editor();
    editor.state = {};
    editor.activeCode = () => 'WHEN flag clicked:';
    editor.currentDevice = () => null;
    editor.codeDocumentSnapshot = () => ({});
    editor.ensurePseudocodeMachine = async () => true;
    editor.setState = () => assert.fail('run reported an unexpected error');
    editor.props = {vm: {
        runtime: {},
        start: () => order.push('start'),
        greenFlag: () => order.push('green-flag')
    }};
    editor.compile = async options => {
        assert.deepEqual(options, {strict: true, scratchExample: true});
        return {isCurrent: () => true};
    };
    await editor.runStagePseudocode();
    assert.deepEqual(order, [{fullWidth: false, dock: 'top'}, 'start', 'green-flag']);

    order.length = 0;
    let checks = 0;
    editor.compile = async () => ({isCurrent: () => ++checks === 1});
    await editor.runStagePseudocode();
    // A launch superseded after compiling neither starts nor moves the view.
    assert.deepEqual(order, []);
});

test('wired Pseudocode delegates the applied source once when the Debugger owns the view', async () => {
    const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const method = codeEditorMethod(importer, 'async runStagePseudocode () {');
    const order = [];
    let debuggerAccepts = true;
    const window = new EventTarget();
    const Editor = new Function('setCircuitView', 'recordDiagnostic', 'window', 'hasArcadeConsole', 'serializeControllerPanel', 'exampleControllerNames', 'installControllerLayout',
        `return class { ${method} }`)(() => assert.fail('wired run changed the view'), recordDiagnostic, window,
        arcadeConsole(importer), serializeControllerPanel, exampleControllerNames, installControllerLayout);
    const editor = Object.assign(new Editor(), {
        state: {},
        activeCode: () => 'DEVICE STC89C52RC',
        currentDevice: () => 'stc89c52rc',
        codeDocumentSnapshot: () => ({}),
        ensurePseudocodeMachine: async () => true,
        setState: () => assert.fail('run reported an unexpected error'),
        compile: async () => ({stc: {device: 'stc89c52rc'}, isCurrent: () => true}),
        props: {vm: {runtime: {}, start: () => order.push('vm'), greenFlag: () => order.push('flag')}}
    });
    window.addEventListener('bw-run-project-in-debugger', event => {
        if (!debuggerAccepts) return;
        assert.equal(event.detail.vm, editor.props.vm);
        assert.equal(event.detail.isCurrent(), true);
        event.preventDefault();
        order.push('debugger');
        event.detail.complete(true);
    });
    window.addEventListener('bw-green-flag', event => {
        assert.equal(event.detail.runMachine, false);
        order.push('arm-circuit');
    });
    await editor.runStagePseudocode();
    assert.deepEqual(order.splice(0), ['debugger']);
    debuggerAccepts = false;
    await editor.runStagePseudocode();
    assert.deepEqual(order, ['vm', 'arm-circuit', 'flag']);
});

test('BASIC generation warnings create a dismissible unread notice without replacing status', () => {
    const update = editor();
    const warning = 'DEVICE ARDUINO-UNO pin operations emitted as REM stubs';
    const rows = update({lang: 'basic', basicWarnings: [warning]});
    assert.deepEqual(rows, [{id: 1, warning, unread: true}]);
    assert.deepEqual(update({basicWarnings: [warning]}), rows);
    assert.deepEqual(update({showInfo: true}), [{id: 1, warning, unread: false}]);
    assert.deepEqual(update({codeNotices: []}), []);
});
