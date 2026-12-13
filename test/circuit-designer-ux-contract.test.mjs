import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {scopeAfter} from './helpers/js-scope.mjs';
import {normalizeDeviceId} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {recordDiagnostic} from '../overlay/scratch-gui/src/lib/bw-diagnostic-log.js';

const root = resolve(new URL('..', import.meta.url).pathname);
const read = file => readFileSync(resolve(root, file), 'utf8');
const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const requireBabel = createRequire(requireGui.resolve('@babel/core'));
const {parse} = requireBabel('@babel/parser');
const parseSource = source => parse(source, {sourceType: 'module', plugins: ['jsx']});
const classMethod = (source, className, name) => {
    const owner = parseSource(source).program.body.find(node =>
        node.type === 'ClassDeclaration' && node.id.name === className);
    const method = owner?.body.body.find(node => node.type === 'ClassMethod' && node.key.name === name);
    assert.ok(method, `actual ${className}.${name} method exists`);
    return method;
};
const executableMethod = (source, className, name, globals) => {
    const method = classMethod(source, className, name);
    const args = method.params.map(param => source.slice(param.start, param.end)).join(', ');
    return new Function(...Object.keys(globals),
        `return function (${args}) ${source.slice(method.body.start, method.body.end)};`)(...Object.values(globals));
};
function* nodes (node) {
    if (!node || typeof node !== 'object') return;
    if (node.type) yield node;
    for (const child of Object.values(node)) yield* nodes(child);
}
const {t: designerText} = await import(new URL('../node_modules/bw-circuit-ui/src/i18n/strings.js', import.meta.url));

test('a gallery error is visible and dismissible while the Circuit Designer is open', () => {
    const source = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    const render = classMethod(source, 'CircuitTab', 'render');
    const branch = [...nodes(render.body)].find(node => node.type === 'ConditionalExpression' &&
        node.consequent.type === 'JSXElement' && node.consequent.openingElement.name.property?.name === 'ExampleNotice');
    assert.ok(branch, 'the Designer render includes the example notice');
    const {transformSync} = requireGui('@babel/core');
    const code = transformSync(`return (${source.slice(branch.start, branch.end)});`, {babelrc: false,
        configFile: false, parserOpts: {allowReturnOutsideFunction: true},
        presets: [[requireGui.resolve('@babel/preset-react'), {runtime: 'classic'}]]}).code;
    const renderNotice = new Function('React', 'panels', 'panel', 'examplesError', code);
    const React = {createElement: (type, props) => ({type, props})};
    const panels = {ExampleNotice () {}};
    const host = {props: {locale: 'en'}, setState (state) { this.state = state; }};
    const message = 'Could not attach the example firmware.';
    assert.equal(renderNotice.call(host, React, panels, 'warnings', message), null);
    assert.equal(renderNotice.call(host, React, panels, 'designer', null), null);
    const notice = renderNotice.call(host, React, panels, 'designer', message);
    assert.equal(notice.type, panels.ExampleNotice);
    assert.equal(notice.props.message, message);
    notice.props.onDismiss();
    assert.deepEqual(host.state, {examplesError: null});
});

test('Circuit Designer has a view toggle (realistic / schematic) and a mode attribute', () => {
    const source = read('node_modules/bw-circuit-ui/src/components/CircuitDesigner.jsx');
    assert.match(source, /data-circuit-view-toggle/);
    assert.match(source, /data-sim-mode/);
    assert.match(source, /Realistic view/);
    assert.match(source, /Schematic view/);
});

test('the production circuit host injects the device model accessor the designer consumes', () => {
    const host = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    const contract = read('node_modules/bw-circuit-ui/src/engine.js');
    assert.match(contract, /_engine\.getDevice/,
        'the vendored designer no longer consumes getDevice; update this host-contract gate');
    assert.match(host, /const getCircuitDevice = kind => kind === 'stc_mcu' \? null : engine\.getDevice\(kind\)/,
        'the legacy STC surface must retain its larger sidecar terminal set');
    assert.match(host, /getDevice:\s*getCircuitDevice/,
        'without getDevice, registered PS\/2 and VGA parts collapse to generic MCU state in the built app');
});

test('part editor uses focused, native numeric controls', () => {
    const editor = read('node_modules/bw-circuit-ui/src/components/InlineEditor.jsx');
    assert.match(editor, /data-inline-editor/);
    assert.match(editor, /firstInput\.current\?\.focus/);
    assert.match(editor, /type=\{typeof v === 'number' \? 'number' : 'text'\}/);
    assert.match(editor, /background: '#ffffff'/);
});

test('light circuit theme does not override toggle paint', () => {
    const theme = read('node_modules/bw-circuit-ui/src/components/circuit-theme.css');
    assert.doesNotMatch(theme, /data-bw-circuit-theme="light"\]\s*button\)[\s\S]*background:\s*#ffffff\s*!important/);
    assert.match(theme, /Buttons own their active\/inactive colors inline/);
});

test('Circuit Designer side selectors expose toggle and divider', () => {
    const designer = read('node_modules/bw-circuit-ui/src/components/CircuitDesigner.jsx');
    assert.match(designer, /data-selectors-toggle/);
    assert.match(designer, /data-selectors-panel/);
    assert.match(designer, /data-selector-divider/);
    assert.match(designer, /data-parts-selector/);
    const ast = parseSource(designer);
    const examplesImport = ast.program.body.find(node => node.type === 'ImportDeclaration' &&
        node.specifiers.some(specifier => specifier.imported?.name === 'ExamplesBrowser'));
    assert.equal(examplesImport?.source.value, './ExamplesBrowser.jsx');
    const examplesName = examplesImport.specifiers.find(specifier => specifier.imported?.name === 'ExamplesBrowser').local.name;
    assert.ok([...nodes(ast)].some(node => node.type === 'JSXOpeningElement' && node.name.name === examplesName),
        'the designer must mount its imported examples selector');
    assert.match(read('node_modules/bw-circuit-ui/src/components/ExamplesBrowser.jsx'), /data-examples-selector/);
});

test('Circuit Designer keeps simulation and debugger controls in the instruments column', () => {
    const source = read('node_modules/bw-circuit-ui/src/components/CircuitDesigner.jsx');
    assert.match(source, /data-instruments-column/);
    assert.match(source, /data-instruments-scroll/);
    assert.match(source, /data-instruments-scroll[^\n]*overflowY: 'auto'/);
    assert.match(source, /data-debugger-panel/);
    assert.match(source, /data-simulation-controls/);
    assert.match(source, /data-scope-module/);
    assert.match(source, /data-no-code-indicator/);
    // The two dock buttons' tooltips follow the designer's language. verify-circuit-ux.mjs
    // finds them by their ENGLISH title, so the English must stay exactly this.
    const dockTitles = {
        debuggerToInstrumentsTitle: {en: 'Move debugger back to instruments', de: 'Debugger zurück zu den Messgeräten verschieben'},
        debuggerToRightTitle: {en: 'Move debugger to full-size right pane', de: 'Debugger in den großen rechten Bereich verschieben'}
    };
    for (const [key, byLang] of Object.entries(dockTitles)) {
        for (const [lang, text] of Object.entries(byLang)) assert.equal(designerText(key, lang), text, `${key} in ${lang}`);
        assert.ok(source.includes(`title={t('${key}', lang)}`), `${key} is looked up per language`);
    }
    assert.match(source, /onDebugDockChange\('top'\)/);
    assert.match(source, /onDebugDockChange\('right'\)/);
    // Ordinary examples open on the canvas. A docked debugger or an explicit
    // example preference can open the instruments after the load succeeds.
    assert.match(source, /useState\(!!debuggerOn\)/,
        'fresh workspaces preserve bench space unless a debugger is docked');
    assert.match(source, /if \(!loaded\) return;\s*(?:\/\/[^\n]*\n\s*)*setRightOpen\(debuggerOnRef\.current \|\| circuitData\.openInstruments === true\)/,
        'accepted examples only open the instruments for a docked debugger or an explicit preference');
    // SAME BLOCK, not the same LINE. The old assertion pinned the exact
    // one-line spelling, so inserting any statement into the block -- which the
    // React update-source work does routinely -- split the line and turned this
    // red while the behaviour was untouched. Species 1 running BACKWARDS: a
    // source-text match tracking spelling rather than behaviour, producing a
    // false failure instead of a false pass. `\{?[^}]*?` accepts the braced and
    // unbraced forms and allows inserted statements, while forbidding a closing
    // brace between condition and effect -- so the effect must still be INSIDE
    // the condition, which is the actual claim.
    assert.match(source, /if \(debuggerOn\)\s*\{?[^}]*?setRightOpen\(true\)/,
        'a docked debugger must reveal instruments automatically');
});

test('oscilloscope exposes real scale, edge trigger, and time-cursor controls', () => {
    const scope = read('node_modules/bw-circuit-ui/src/components/ScopePanel.jsx');
    const tools = read('node_modules/bw-circuit-ui/src/model/scope-tools.js');
    assert.match(scope, /voltsPerDiv/);
    assert.match(scope, /triggerMode/);
    assert.match(scope, /triggerLevel/);
    assert.match(scope, /Cursor A/);
    assert.match(scope, /cursorDeltaSeconds/);
    assert.match(tools, /findTriggerIndex/);
    assert.match(tools, /triggeredWindowStart/);
});

test('debugger selection is not disabled merely because the Circuit tab is active', () => {
    const source = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    // Execute the declarations inside the actual render method. The controller
    // dock shares CP1's debugger; other device docks retain their own column.
    const host = parseSource(source).program.body.find(node => node.type === 'ClassDeclaration' && node.id.name === 'CircuitTab');
    const render = host?.body.body.find(node => node.key?.name === 'render');
    assert.ok(render, 'actual Circuit tab render method');
    const declarations = ['cp1ControllerDock', 'dock'].map(name => {
        const declaration = render.body.body.find(node => node.type === 'VariableDeclaration' &&
            node.declarations.some(binding => binding.id.name === name));
        assert.ok(declaration, `actual render declaration ${name}`);
        return source.slice(declaration.start, declaration.end);
    }).join('\n');
    const makeChooseDock = new Function('CIRCUIT_DOCKS', 'window', `return function () { ${declarations}\nreturn dock; };`);
    for (const machine of [undefined, {kind: 'cp1'}, {kind: 'other'}]) {
        const chooseDock = makeChooseDock(new Set(['top', 'right', 'off', 'solo']), {__bwMachineExtracted: machine});
        for (const [input, expected] of [['solo', 'top'], ['top', 'top'], ['right', 'right'],
            ['off', 'off'], ['controller', machine?.kind === 'cp1' ? 'top' : 'off'], ['microbit', 'off']]) {
            assert.equal(chooseDock.call({state: {debugDock: input}}), expected, `${input}, machine=${machine?.kind}`);
        }
    }
    assert.match(source, /debuggerOn=\{!debuggerDock && dock === 'top'\}/);
    // The panel now renders through ONE portal into a persistent host node;
    // the instruments slot ADOPTS that node when dock is 'top' (HostMount).
    assert.match(source, /debuggerPanel=\{!debuggerDock && dock === 'top' \? <HostMount host=\{this\._ensureDebugHost\(\)\} \/> : null\}/);
});

test("debugger-only pane: dock 'solo' portals just the DebugPanel while coding", () => {
    const source = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    const header = read('overlay/scratch-gui/src/components/stage-header/stage-header.jsx');
    const settings = read('overlay/scratch-gui/src/components/menu-bar/settings-menu.jsx');
    // Execute the actual pane predicate, including CAD's temporary need for
    // the Designer. Do not infer scope from a former controller-helper name.
    const render = classMethod(source, 'CircuitTab', 'render');
    const soloPredicate = render.body.body.flatMap(node => node.declarations || [])
        .find(node => node.id.name === 'debuggerDock')?.init;
    assert.ok(soloPredicate, 'the debugger-only pane has a shared predicate');
    const solo = render.body.body.flatMap(node => node.declarations || [])
        .find(node => node.id.name === 'soloPane')?.init;
    assert.ok(solo, 'one shared right-pane debugger slot');
    assert.equal([...nodes(solo)].filter(child =>
        child.type === 'JSXAttribute' && child.name.name === 'data-debugger-solo-pane').length, 1);
    const loading = render.body.body.find(node => node.type === 'IfStatement' &&
        node.test.type === 'UnaryExpression' && node.test.operator === '!' && node.test.argument.name === 'Designer');
    assert.ok(loading && solo.start < loading.start, 'the solo pane precedes the Designer chunk gate');
    assert.match(source, /if \(debuggerDock && !Designer\) \{[\s\S]*?renderDebugPanel\(true\)/);
    assert.match(source, /if \(debuggerDock\) return \[designerSlot, soloPane, designerPortal, panelPortal\]/);
    const chooseSolo = new Function(`return function (portalOn) {
        return ${source.slice(soloPredicate.start, soloPredicate.end)};
    };`)();
    for (const debugDock of ['solo', 'right', 'top', 'controller', 'off']) {
        for (const portal of [false, true]) for (const cadCircuitRequested of [false, true]) {
            const actual = chooseSolo.call({state: {debugDock, cadCircuitRequested}}, portal);
            assert.equal(actual, ['solo', 'right'].includes(debugDock) && portal && !cadCircuitRequested,
                `${debugDock}, portal=${portal}, CAD=${cadCircuitRequested}`);
        }
    }
    // Fresh declarations reach the pane: "To blocks" announces via
    // PROJECT_CHANGED and the tab re-reads runtime.stc.
    assert.match(source, /runtime\.on\('PROJECT_CHANGED', this\.handleProjectChanged\)/);
    assert.match(source, /runtime\.removeListener\('PROJECT_CHANGED', this\.handleProjectChanged\)/);
    // The stage header offers the fourth view; Settings offers the dock value.
    // The button docks RIGHT (full panel in the right pane on both tabs);
    // 'solo' on the Circuit tab fell back to the tiny instruments dock.
    assert.match(header, /dock: 'right'/);
    assert.match(header, /debuggerFull/);
    assert.match(settings, /\{value: 'solo', label: t\('gui\.workspace\.fullPane', 'Full pane'\)\}/);
});

test('the Code-first preset keeps both editor tabs and their labels aligned', () => {
    const source = read('overlay/scratch-gui/src/components/gui/gui.jsx');
    assert.match(source, /const codeTabIndex = codeFirst \? 0 : CODE_TAB_INDEX;/);
    assert.match(source, /const blocksTabIndex = codeFirst \? CODE_TAB_INDEX : 0;/);
    assert.match(source, /renderProgramTab\(codeFirst\)/);
    assert.match(source, /renderProgramTab\(!codeFirst\)/);
    assert.match(source, /codeFirst \? renderCodePane\(activeTabIndex === codeTabIndex\) : renderBlocksPane\(\)/);
    assert.match(source, /codeFirst \? renderBlocksPane\(\) : renderCodePane\(activeTabIndex === codeTabIndex\)/);
});

test('Green Flag and Red Flag reach Circuit Designer even without MCU code', () => {
    const source = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    const controls = read('overlay/scratch-gui/src/containers/controls.jsx');
    assert.match(source, /addEventListener\('bw-green-flag', this\._greenFlagHandler\)/);
    assert.match(source, /addEventListener\('bw-stop-all', this\._stopAllHandler\)/);
    assert.match(source, /runToken/);
    assert.match(source, /stopToken/);
    // The start event goes out BEFORE the VM starts, synchronously: the designer
    // clears its board on it, and the program's first write must follow the clear
    // (task B7; scripts/verify-green-flag-first-write.mjs is the browser gate).
    for (const codeInFirstTab of [false, true]) for (const activeTabIndex of [0, 1, 3]) for (const isStarted of [false, true]) {
        const calls = [], timers = [], events = [];
        let admit = true;
        const window = {
            dispatchEvent (event) { events.push(event); calls.push(event.type); return admit; },
            setTimeout (callback, delay) { assert.equal(delay, 0); timers.push(callback); }
        };
        const host = {props: {activeTabIndex, codeInFirstTab, isStarted, vm: {runtime: {},
            start: () => calls.push('vm-start'), greenFlag: () => calls.push('vm-green-flag'),
            stopAll: () => calls.push('vm-stop')}}};
        const green = executableMethod(controls, 'Controls', 'handleGreenFlagClick', {window, CustomEvent, recordDiagnostic});
        const red = executableMethod(controls, 'Controls', 'handleStopAllClick', {window, CustomEvent, recordDiagnostic});
        const click = {shiftKey: false, preventDefault () {}};
        green.call(host, click);
        assert.deepEqual(calls, ['bw-run-active-code', ...(!isStarted ? ['vm-start'] : []), 'bw-green-flag', 'vm-green-flag']);
        const inBlocks = activeTabIndex === (codeInFirstTab ? 3 : 0);
        assert.equal(events[0].detail.editor, inBlocks ? 'blocks' : null);
        assert.equal(events.find(event => event.type === 'bw-green-flag').detail.runMachine, !inBlocks);
        assert.equal(timers.length, 0, 'the board clear is synchronous and precedes the first VM write');
        calls.length = 0;
        red.call(host, click);
        assert.deepEqual(calls, ['vm-stop', 'bw-stop-all'], 'Stop reaches the Circuit in the same turn after the VM stops');
        assert.equal(timers.length, 0);
        calls.length = 0;
        admit = false;
        green.call(host, click);
        assert.deepEqual(calls, ['bw-run-active-code'], 'an owning Code action cancels the ordinary VM run');
    }
    // vm.greenFlag() emits PROJECT_STOP_ALL then PROJECT_START: the VM's own stop
    // is held and dropped when a start follows, or the designer ends in build mode.
    assert.match(source, /runtime\.on\('PROJECT_STOP_ALL', this\.handleVmStopAll\)/);
    assert.match(source, /runtime\.on\('PROJECT_START', this\.handleVmProjectStart\)/);
    assert.match(source, /handleVmProjectStart \(\) \{\s*this\._vmStopPending = false;/);
});

test('an explicit Circuit Stop consumes its VM notification without a second pin release', async () => {
    const source = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    const window = new EventTarget();
    let releases = 0;
    const globals = {window, CustomEvent, releaseCircuitProgramPins: () => { releases++; }};
    const host = {state: {}, props: {}, setState: update => Object.assign(host.state, update(host.state))};
    for (const name of ['handleProjectStop', 'handleProjectStart', 'handleSimulationStop',
        'handleVmStopAll', 'handleVmProjectStart']) {
        host[name] = executableMethod(source, 'CircuitTab', name, globals);
    }
    host.props.vm = {stopAll: () => host.handleVmStopAll()};
    window.addEventListener('bw-stop-all', () => host.handleProjectStop());

    host.props.vm.stopAll();
    window.dispatchEvent(new CustomEvent('bw-stop-all'));
    assert.equal(releases, 1);
    await Promise.resolve();
    assert.equal(releases, 1);
    assert.equal(host.state.stopToken, 1);

    host.handleSimulationStop();
    await Promise.resolve();
    assert.equal(releases, 2);
    assert.equal(host.state.stopToken, 2);

    host.handleVmStopAll();
    host.handleVmProjectStart();
    await Promise.resolve();
    assert.equal(host.state.runToken, 1);
    assert.equal(host.state.stopToken, 2);

    host.handleVmStopAll();
    await Promise.resolve();
    assert.equal(host.state.stopToken, 3);
    assert.equal(releases, 3);
});

test('SIM starts the same MCU program path as Green Flag', () => {
    const tab = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    const designer = read('node_modules/bw-circuit-ui/src/components/CircuitDesigner.jsx');
    const ast = parseSource(tab);
    const callbacks = [...nodes(ast)].filter(node => node.type === 'JSXAttribute' &&
        node.name.name === 'onSimulationStart');
    assert.equal(callbacks.length, 1, 'the real Designer mount has one SIM callback');
    const callback = callbacks[0].value?.expression;
    assert.equal(callback?.object?.type, 'ThisExpression');
    assert.equal(callback?.property?.name, 'handleSimulationStart');
    const drives = [...nodes(ast)].find(node => node.type === 'VariableDeclarator' && node.id.name === 'stcDrives');
    assert.ok(drives, 'actual pin/part capability predicate');
    const stcDrives = new Function(`return (${tab.slice(drives.init.start, drives.init.end)});`)();
    const body = scopeAfter(tab, `${callback.property.name} () {`);
    class Event { constructor (type) { this.type = type; } }
    for (const [name, overrides, expected] of [
        ['declared pins', {}, ['start', 'bw-green-flag', 'vm-green-flag']],
        ['declared parts', {stc: {parts: [{kind: 'led'}]}}, ['start', 'bw-green-flag', 'vm-green-flag']],
        ['catalog program', {circuitData: {fileOnly: true, catalogProgramDevice: 'stc15w408as'}},
            ['start', 'bw-green-flag', 'vm-green-flag']],
        ['file-only circuit', {circuitData: {fileOnly: true}}, ['project-start']],
        ['wrong catalog device', {circuitData: {fileOnly: true, catalogProgramDevice: 'atmega328p'}}, ['project-start']],
        ['coupled board', {coupled: true}, ['project-start']],
        ['booted machine', {machineBooted: true}, ['project-start']],
        ['no MCU declarations', {stc: {}}, ['project-start']],
        ['microbit simulator', {device: 'microbit'}, ['project-start']],
        ['Calliope simulator', {device: 'calliopemini'}, ['project-start']],
        ['no VM', {noVm: true}, ['project-start']]
    ]) {
        const calls = [];
        const run = new Function('stcDrives', 'normalizeDeviceId', 'window', 'CustomEvent',
            `return function () ${body};`)(stcDrives, normalizeDeviceId,
            {dispatchEvent: event => calls.push(event.type)}, Event);
        const vm = {runtime: {bwDeviceId: overrides.device || 'stc15w408as'},
            start: () => calls.push('start'), greenFlag: () => calls.push('vm-green-flag')};
        run.call({props: {vm: overrides.noVm ? null : vm}, _coupledBoard: overrides.coupled,
            state: {stc: {pins: ['P1.0']}, circuitData: {}, machineBooted: false, ...overrides},
            handleProjectStart: () => calls.push('project-start')});
        // With a VM and no coupled board, SIM first offers the run to the Code
        // editor (bw-run-active-code, 9009fdab3); unclaimed, it continues.
        const offered = !overrides.noVm && !overrides.coupled;
        assert.deepEqual(calls, offered ? ['bw-run-active-code', ...expected] : expected, name);
    }
    {
        // An editor that claims the run (cancels the event) owns it: nothing else starts.
        const calls = [];
        const run = new Function('stcDrives', 'normalizeDeviceId', 'window', 'CustomEvent',
            `return function () ${body};`)(stcDrives, normalizeDeviceId,
            {dispatchEvent: event => { calls.push(event.type); return event.type !== 'bw-run-active-code'; }}, Event);
        const vm = {runtime: {bwDeviceId: 'stc15w408as'},
            start: () => calls.push('start'), greenFlag: () => calls.push('vm-green-flag')};
        run.call({props: {vm}, state: {stc: {pins: ['P1.0']}, circuitData: {}, machineBooted: false},
            handleProjectStart: () => calls.push('project-start')});
        assert.deepEqual(calls, ['bw-run-active-code'], 'claimed by the Code editor');
    }
    // SAME BLOCK, not the same LINE. The old assertion pinned the exact
    // one-line spelling, so inserting any statement into the block -- which the
    // React update-source work does routinely -- split the line and turned this
    // red while the behaviour was untouched. Species 1 running BACKWARDS: a
    // source-text match tracking spelling rather than behaviour, producing a
    // false failure instead of a false pass. `\{?[^}]*?` accepts the braced and
    // unbraced forms and allows inserted statements, while forbidding a closing
    // brace between condition and effect -- so the effect must still be INSIDE
    // the condition, which is the actual claim.
    assert.match(designer, /if \(onSimulationStart\)\s*\{?[^}]*?onSimulationStart\(\)/);
});

test('example loading publishes its localized name as the project title', () => {
    const source = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
    assert.match(source, /setProjectTitle/);
    assert.match(source, /onSetProjectTitle\(title\)/);
});

test('lesson drawer leaves right-pane controls unobstructed', () => {
    const source = read('overlay/scratch-gui/src/components/gui/guided-lessons.css');
    assert.match(source, /\.drawer \{[^}]*left: 10px/);
    assert.doesNotMatch(source, /\.drawer \{[^}]*right: 10px/);
});

test('main tab row retains the right-pane toggle', () => {
    const gui = read('overlay/scratch-gui/src/components/gui/gui.jsx');
    assert.match(gui, /data-right-pane-toggle/);
    assert.match(gui, /Show right panel|Hide right panel/);
    assert.match(gui, /stagePaneVisible \? '›' : '‹'/);
    assert.match(gui, /localStorage\.getItem\('bw-right-pane-hidden'\) === '0'/,
        'a fresh workspace keeps the optional right pane minimized');
    assert.match(gui, /detail\.value === 'right'[\s\S]*setStagePaneVisible\(true\)/,
        'an explicitly right-docked debugger opens the pane that contains it');
});

test('Settings exposes an app-internal hard reload without clearing project storage', () => {
    const menu = read('overlay/scratch-gui/src/components/menu-bar/settings-menu.jsx');
    const reload = read('overlay/scratch-gui/src/lib/hard-reload.js');
    assert.match(menu, /Reload BrickWright/);
    assert.match(menu, /hardReload\(\{resetCode: true\}\)/);
    assert.match(reload, /CODE_AUTOSAVE_KEY = 'bw-code-autosave'/);
    assert.match(reload, /if \(resetCode\) \{[\s\S]*localStorage\.removeItem\(CODE_AUTOSAVE_KEY\)/);
    assert.match(reload, /caches\.keys\(\)/);
    assert.match(reload, /getRegistrations\(\)/);
    assert.match(reload, /bw-hard-reload/);
    assert.doesNotMatch(reload, /localStorage\.clear/);
});

test('the full-screen exit control clears the menu bar band instead of hiding inside it', () => {
    const header = read('overlay/scratch-gui/src/components/stage-header/stage-header.jsx');
    // Measured on the built app in WebKit at an iPad viewport: with top:8 this row
    // occupied y 13..47 while the menu bar occupied y 0..48 — a total overlap. It
    // still WON the stacking (z 5100 vs 491, and elementFromPoint at its centre
    // returned the button), so the bug was never paint order and raising z-index
    // would have fixed nothing. After the offset the row measures y 61..95 and no
    // longer intersects the menu bar. Pin the offset, not the z-index.
    assert.match(header, /top: 'calc\(env\(safe-area-inset-top, 0px\) \+ 56px\)'/,
        'the full-screen control row must clear the 48px menu bar (3rem) plus a gap, ' +
        'or it lands inside the top bar where the iOS status bar can also cover it');
    assert.match(header, /right: 'calc\(env\(safe-area-inset-right, 0px\) \+ 8px\)'/,
        'the row must respect the right safe-area inset');
    // The stacking it already had must not be traded away for the offset.
    assert.match(header, /zIndex: 5100/);
});
