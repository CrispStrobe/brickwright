// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createCodeIdeSession} from '../overlay/scratch-gui/src/lib/code-ide-session.js';
import {codeIdeRouteSummary} from '../overlay/scratch-gui/src/lib/code-ide-routes.js';
import {codeProfileLanguages} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

const gui = createRequire(process.env.BW_INTEGRATED_ROOT ?
    pathToFileURL(resolve(process.env.BW_INTEGRATED_ROOT, 'package.json')) :
    new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = gui('react'), {create, act} = gui('react-test-renderer');
const code = gui('@babel/core').transformSync(readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/code-ide-toolbar.jsx', import.meta.url), 'utf8'), {
    filename: 'code-ide-toolbar.jsx', babelrc: false, configFile: false,
    presets: [gui.resolve('@babel/preset-react')],
    plugins: [gui.resolve('@babel/plugin-transform-modules-commonjs')]
}).code;
const module = {exports: {}};
new Function('require', 'module', 'exports', code)(gui, module, module.exports);
const {CodeIdeEditMenuItems, CodeIdeEditTools, CodeIdeTargets} = module.exports, Debug = module.exports.default;
// Code renders these in three places: the top bar, the Debugger pane and the info popover.
const Toolbar = props => React.createElement(React.Fragment, null, React.createElement(CodeIdeEditTools, props),
    React.createElement(Debug, props), React.createElement(CodeIdeTargets, props));
const words = node => typeof node === 'string' ? node : (node?.children || []).map(words).join(' ');

function fixture (properties = {}) {
    const calls = [];
    let renderer;
    let props = {locale: 'en', snapshot: createCodeIdeSession().read(), connected: false, canAttach: false,
        summary: codeIdeRouteSummary('basic'), editorReady: true, readOnly: false,
        onAttach: () => calls.push('attach'), onCommand: command => calls.push(command),
        onInspect: () => calls.push('inspect'), onOpenDebugger: () => calls.push('debugger'),
        onEditorCommand: command => calls.push(command), onHostStop: () => calls.push('host-stop'),
        onStepKind: kind => calls.push(`kind:${kind}`), ...properties};
    const update = patch => {
        props = {...props, ...patch};
        act(() => {
            const element = React.createElement(Toolbar, props);
            if (renderer) renderer.update(element);
            else renderer = create(element);
        });
    };
    update({});
    const find = id => renderer.root.findByProps({'data-testid': `bw-code-ide-${id}`});
    return {calls, update, find, root: () => renderer.root,
        close: () => act(() => renderer.unmount())};
}

test('without a session no debug row is shown while source editing commands remain available', () => {
    const f = fixture({cursor: {line: 12, column: 7, selectedChars: 4, lines: 20}});
    try {
        assert.equal(f.root().findAllByProps({'data-testid': 'bw-code-ide'}).length, 0);
        for (const id of ['find', 'replace', 'goto']) assert.equal(f.find(id).findAllByType('svg').length, 1, `${id} is an icon`);
        for (const id of ['find', 'replace', 'goto']) assert.equal(f.find(id).props.disabled, false, id);
        assert.equal(words(f.find('cursor')), 'L12 C7 · 4');
        assert.match(f.find('cursor').props['aria-label'], /Line 12, Column 7, 4 selected/);
        f.find('find').props.onClick(); f.find('replace').props.onClick(); f.find('goto').props.onClick();
        assert.deepEqual(f.calls, ['find', 'replace', 'go-to-line']);
        f.update({readOnly: true});
        assert.equal(f.find('replace').props.disabled, true);
        assert.equal(f.find('find').props.disabled, false);
        f.update({editorReady: false});
        for (const id of ['find', 'replace', 'goto']) assert.equal(f.find(id).props.disabled, true, id);
    } finally { f.close(); }
});

test('actual language and machine summaries render human labels and preserve route availability', () => {
    const f = fixture();
    try {
        for (const {id: language} of codeProfileLanguages) {
            for (const locale of ['en', 'de-DE']) {
                const lang = locale === 'en' ? 'en' : 'de';
                const summary = codeIdeRouteSummary(language, null, {remoteImages: false, remoteToolchains: false});
                f.update({summary, locale});
                const heading = f.find('targets').findAllByType('summary')[0];
                assert.ok(words(heading).includes(summary.languageLabel), language);
                assert.ok(words(heading).includes(summary.deviceLabel[lang]), language);
                for (const route of summary.routes) {
                    const row = f.root().findByProps({'data-route-id': route.id});
                    const label = typeof route.label === 'string' ? route.label : route.label[lang];
                    assert.ok(words(row).includes(label), `${language}/${route.id}: route label`);
                    for (const field of ['compiler', 'output', 'execution']) assert.ok(words(row).includes(route[field][lang]), field);
                    if (!route.available) assert.match(words(row), lang === 'en' ? /Unavailable/ : /Nicht verfügbar/);
                }
            }
        }
        const summary = codeIdeRouteSummary('pascal', 'z80');
        f.update({summary, locale: 'en'});
        assert.match(words(f.find('targets').findAllByType('summary')[0]), /Z80 bench/);
        const native = f.root().findByProps({'data-route-id': 'ack:cpm'});
        assert.match(words(native), /WASM compiler.*\.COM target program.*machine simulator/);
    } finally { f.close(); }
});

test('catalog-only compiler targets and generated WASM-target source are not rendered as runnable firmware', () => {
    const f = fixture({summary: codeIdeRouteSummary('pascal')});
    try {
        // STC89 Pascal now runs from Code (#2284); Linux MIPS is still catalog-only.
        const mips = f.root().findByProps({'data-target-id': 'linuxmips'});
        assert.match(words(mips), /Not yet connected to Code/);
        assert.match(words(mips), /no integrated Run route/);
        assert.equal(mips.findAllByType('button').length, 0);
        f.update({summary: codeIdeRouteSummary('basic')});
        for (const id of ['wasm32-wasi', 'wasm32-brickwright']) {
            const row = f.root().findByProps({'data-target-id': id});
            assert.match(words(row), /Source export/);
            assert.match(words(row), /C99 source/);
            assert.match(words(row), /Build with the target toolchain/);
            assert.equal(row.findAllByType('button').length, 0);
        }
    } finally { f.close(); }
});

test('capability-driven step selection dispatches the actual supported command through one session', async () => {
    const session = createCodeIdeSession(), calls = [], route = {};
    let state = {phase: 'paused', session: {}, capabilities: {steps: ['block', 'insn', 'over', 'out']}};
    const handle = session.register({target: 'z80', route, controls: {pause: true, continue: true, stop: true},
        read: () => state, execute: command => {
            calls.push(command);
            state = {...state, phase: command === 'continue' ? 'running' : command === 'stop' ? 'idle' : 'paused'};
        }});
    let f;
    f = fixture({snapshot: session.read(), connected: true,
        onCommand: async command => {
            const result = await session.command(handle.generation, command, route);
            assert.equal(result.accepted, true);
            f.update({snapshot: session.read()});
        }, onStepKind: stepKind => f.update({stepKind})});
    try {
        assert.equal(f.find('pause').props.disabled, true);
        assert.equal(f.find('continue').props.disabled, false);
        assert.deepEqual(f.find('step-kind').findAllByType('option').map(option => option.props.value), ['block', 'insn']);
        assert.match(f.find('step').props['aria-label'], /Block/);
        f.find('step-kind').props.onChange({target: {value: 'insn'}});
        assert.match(f.find('step').props['aria-label'], /Instruction/);
        await f.find('step').props.onClick();
        await f.find('over').props.onClick();
        await f.find('out').props.onClick();
        assert.deepEqual(calls, ['step:insn', 'step:over', 'step:out']);
        await f.find('continue').props.onClick();
        assert.equal(f.find('pause').props.disabled, false);
        assert.equal(f.find('step').props.disabled, true);
        assert.match(words(f.find('state')), /z80.*Running/);
        assert.doesNotMatch(String(f.find('state').props.title), /Source line/);
    } finally { f.close(); }
});

test('host execution owns Stop while an unrelated machine remains explicitly detached', () => {
    const session = createCodeIdeSession();
    session.register({target: 'another machine', route: {}, controls: {pause: true, continue: true, stop: true},
        read: () => ({phase: 'paused', session: {}, capabilities: {steps: ['line']}}), execute () {}});
    const f = fixture({snapshot: session.read(), hostRunLabel: 'Python console', hostCanStop: true});
    try {
        for (const id of ['pause', 'continue', 'step', 'inspect']) assert.equal(f.find(id).props.disabled, true);
        assert.equal(f.find('stop').props.disabled, false);
        f.find('stop').props.onClick();
        assert.deepEqual(f.calls, ['host-stop']);
        assert.match(words(f.find('state')), /Python console/);
        f.update({hostRunLabel: 'Classic JavaScript', hostCanStop: false});
        assert.equal(f.find('stop').props.disabled, true, 'a label cannot invent a cancellation owner');
        assert.equal(f.find('step').props.disabled, true);
        f.update({hostRunLabel: null, canAttach: true});
        assert.match(String(f.find('state').props.title), /Another machine session/);
        f.find('attach').props.onClick();
        assert.deepEqual(f.calls, ['host-stop', 'attach']);
    } finally { f.close(); }
});

test('runtime line stepping names the missing authored-source map instead of implying source correlation', () => {
    const session = createCodeIdeSession();
    session.register({target: 'runtime', read: () => ({phase: 'paused', session: {}, capabilities: {steps: ['line']}}), execute () {}});
    const f = fixture({snapshot: session.read(), connected: true});
    try {
        assert.equal(f.find('step').props['aria-label'], 'Step · Line');
        assert.match(String(f.find('state').props.title), /no location map for the authored source/);
        assert.equal(session.read().line, null);
        f.update({locale: 'de'});
        assert.equal(f.find('step').props['aria-label'], 'Schritt · Zeile');
        assert.match(String(f.find('state').props.title), /keine Zuordnung zum eingegebenen Quelltext/);
        const source = {};
        session.register({target: 'mapped runtime', source,
            read: () => ({phase: 'paused', session: {}, capabilities: {steps: ['line']}, location: {source, line: 2}}), execute () {}});
        f.update({snapshot: session.read(), locale: 'en'});
        assert.equal(String(f.find('state').props.title), 'Line');
        assert.equal(session.read().line, 2);
    } finally { f.close(); }
});

test('paused inspection names the C function and where each local lives', async () => {
    const session = createCodeIdeSession();
    const state = {phase: 'paused', session: {}, capabilities: {steps: ['insn']}};
    const handle = session.register({target: 'mcs51', controls: {continue: true}, read: () => state,
        execute: () => {},
        inspect: () => ({registers: {pc: 0xbb}, variables: [], locals: {function: 'main', variables: [
            {name: 'acc', home: 'registers', value: -5, where: 'R6:R7'},
            {name: 'big', home: 'memory', value: -70000, where: 'iram 0xB'},
            {name: 'sum', home: 'none', value: null, where: null}], frames: [
            {function: 'main', line: 15, elided: true, variables: [{name: 'i', home: 'registers', value: null},
                {name: 'marker', home: 'memory', value: -3},
                {name: 'acc', home: 'registers', value: -2, where: 'R6:R7', saved: true}]}]}})});
    let f;
    f = fixture({snapshot: session.read(), connected: true, onInspect: async () => {
        f.update({inspection: (await session.inspect(handle.generation)).value});
    }});
    try {
        await f.find('inspect').props.onClick();
        const table = words(f.root().findByProps({'data-testid': 'bw-code-ide-locals'}));
        assert.match(table, /Locals in\s+main\s*\(\)/);
        assert.match(table, /acc -5 R6:R7/);
        assert.match(table, /big -70000 iram 0xB/);
        assert.match(table, /sum optimised away/);
        assert.match(words(f.find('inspection')), /exact only while the compiler keeps it live/);
        const callers = words(f.root().findByProps({'data-testid': 'bw-code-ide-callers'}));
        assert.match(callers, /main\s*\(\)\s*\(\s*tail calls in between left no frame\s*\)\s*15/);
        assert.match(callers, /i = in registers \(not saved for this call\), marker = -3, acc = -2 \(saved from R6:R7\)/);
    } finally { f.close(); }
});

test('paused inspection renders bounded registers and values without inventing unavailable data', async () => {
    const session = createCodeIdeSession();
    let state = {phase: 'paused', session: {}, capabilities: {steps: ['insn']}};
    const handle = session.register({target: 'z80', controls: {continue: true}, read: () => state,
        execute: () => { state = {...state, phase: 'running'}; },
        inspect: () => ({registers: {pc: 256, flags: 4}, variables: [{name: 'counter', value: 42},
            {name: 'large', value: 'x'.repeat(1000)}, {name: 'object', value: {integer: 3n}}]})});
    let f;
    f = fixture({snapshot: session.read(), connected: true, onInspect: async () => {
        const result = await session.inspect(handle.generation);
        assert.equal(result.accepted, true);
        f.update({inspection: result.value});
    }});
    try {
        assert.equal(f.find('inspect').props.disabled, false);
        await f.find('inspect').props.onClick();
        assert.match(words(f.find('inspection')), /pc.*256 \(0x100\)/);
        assert.match(words(f.find('inspection')), /counter.*42 \(0x2A\)/);
        assert.ok(!words(f.find('inspection')).includes('x'.repeat(513)));
        assert.match(words(f.find('inspection')), /"integer":"3"/);
        await session.command(handle.generation, 'continue');
        f.update({snapshot: session.read(), inspection: null});
        assert.equal(f.find('inspect').props.disabled, true);
        assert.equal(f.root().findAllByProps({'data-testid': 'bw-code-ide-inspection'}).length, 0);
    } finally { f.close(); }
});

test('a stop in a generated program shows that exact text, its block and stop reason', () => {
    const session = createCodeIdeSession();
    const source = 'micropython-generated:fnv1a:x';
    const program = ['import microbit', 'count = 0', 'while True:', '    count += 1', '    sleep(10)', 'end = 1'].join('\n');
    session.register({target: 'microbit-generated-python', source, sourceKind: 'generated', sourceText: program,
        read: () => ({phase: 'paused', session: {}, capabilities: {steps: ['line']},
            location: {source, line: 4},
            sourceDebug: {source: {id: source}, steps: [], lines: [4], breakpoints: [],
                stop: {id: 3, reason: 'step', block: 'blk-7'}}}),
        execute () {}});
    const f = fixture({snapshot: session.read(), connected: true});
    try {
        const figure = f.find('generated-stop');
        assert.match(words(figure).replace(/\s+/g, ' '), /generated program \(not your Code text\) ?: Ln 4 · step · block blk-7/);
        const lines = figure.findAll(node => node.type === 'span').map(words);
        assert.deepEqual(lines.map(line => line.trim().split(/\s+/)[0]), ['2', '3', '4', '5', '6']);
        const current = figure.findAll(node => node.type === 'span' && node.props['data-current']);
        assert.equal(current.length, 1);
        assert.match(words(current[0]), /count \+= 1/);
        // An authored source never gets this excerpt.
        f.update({snapshot: {...session.read(), sourceText: null}});
        assert.equal(f.root().findAll(node => node.props?.['data-testid'] === 'bw-code-ide-generated-stop').length, 0);
    } finally { f.close(); }
});

test('a CP1 session offers its teaching-command step first and the 8049 instruction beside it', () => {
    const session = createCodeIdeSession();
    session.register({target: 'cp1', read: () => ({phase: 'paused', session: {}, capabilities: {steps: ['insn', 'cp1']}}), execute () {}});
    const f = fixture({snapshot: session.read(), connected: true});
    try {
        assert.deepEqual(f.find('step-kind').findAllByType('option').map(option => words(option)), ['CP1 command', 'Instruction']);
        assert.equal(f.find('step').props['aria-label'], 'Step · CP1 command');
        f.update({locale: 'de'});
        assert.equal(f.find('step').props['aria-label'], 'Schritt · CP1-Befehl');
    } finally { f.close(); }
});

test('a narrow bar keeps the cursor and moves Find, Replace and Go to line into the ⋯ menu', () => {
    const calls = [];
    let bar, menu;
    act(() => {
        bar = create(React.createElement(CodeIdeEditTools, {locale: 'de', commands: false, editorReady: true,
            cursor: {line: 3, column: 9, selectedChars: 0}, onEditorCommand: command => calls.push(command)}));
        menu = create(React.createElement(CodeIdeEditMenuItems, {locale: 'de', editorReady: true, readOnly: true,
            onEditorCommand: command => calls.push(command), onDone: () => calls.push('close')}));
    });
    try {
        for (const id of ['find', 'replace', 'goto']) {
            assert.equal(bar.root.findAllByProps({'data-testid': `bw-code-ide-${id}`}).length, 0, `${id} left the bar`);
        }
        assert.equal(words(bar.root.findByProps({'data-testid': 'bw-code-ide-cursor'})), 'L3 C9');
        const item = id => menu.root.findByProps({'data-testid': `bw-code-ide-${id}-menu`});
        assert.deepEqual(['find', 'replace', 'goto'].map(id => words(item(id)).trim()), ['Suchen', 'Ersetzen', 'Gehe zu Zeile']);
        assert.equal(item('replace').props.disabled, true, 'a read-only editor offers no Replace');
        item('find').props.onClick();
        item('goto').props.onClick();
        assert.deepEqual(calls, ['close', 'find', 'close', 'go-to-line']);
    } finally {
        act(() => { bar.unmount(); menu.unmount(); });
    }
});
