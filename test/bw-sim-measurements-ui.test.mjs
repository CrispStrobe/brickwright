// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import * as schema from '../overlay/scratch-gui/src/lib/bw-sim/measurements/schema.js';
import * as readings from '../overlay/scratch-gui/src/lib/bw-sim/measurements/readings.js';
import * as targetContext from '../overlay/scratch-gui/src/lib/bw-sim/measurements/target-context.js';
import * as history from '../overlay/scratch-gui/src/lib/bw-sim/measurements/history.js';
import * as experiments from '../overlay/scratch-gui/src/lib/bw-sim/measurements/experiments.js';
import * as inspection from '../overlay/scratch-gui/src/lib/bw-sim/measurements/inspection.js';
import * as recording from '../overlay/scratch-gui/src/lib/bw-sim/measurements/recording.js';
import * as controlPairs from '../overlay/scratch-gui/src/lib/bw-sim/measurements/control-pairs.js';
import * as rolePresets from '../overlay/scratch-gui/src/lib/bw-sim/measurements/role-presets.js';

const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = requireGui('react'), {renderToStaticMarkup} = requireGui('react-dom/server'), babel = requireGui('@babel/core');
const loadJSX = name => {
    const source = readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${name}`, import.meta.url), 'utf8');
    const code = babel.transformSync(source, {filename: name, babelrc: false, configFile: false,
        presets: [requireGui.resolve('@babel/preset-react')], plugins: [requireGui.resolve('@babel/plugin-transform-modules-commonjs')]}).code;
    const module = {exports: {}};
    new Function('require', 'module', 'exports', code)(name => name.endsWith('/measurements/schema.js') ? schema :
        name.endsWith('/measurements/readings.js') ? readings : name.endsWith('/measurements/target-context.js') ? targetContext :
            name.endsWith('/measurements/history.js') ? history : name.endsWith('/measurements/recording.js') ? recording :
                name.endsWith('/measurements/experiments.js') ? experiments : name.endsWith('/measurements/inspection.js') ? inspection :
                name.endsWith('/measurements/control-pairs.js') ? controlPairs : name.endsWith('/measurements/role-presets.js') ? rolePresets :
                ['./sim-lab-measurement-plot.jsx', './sim-lab-measurement-recorder.jsx', './sim-lab-physics-inspector.jsx',
                    './sim-lab-control-pair.jsx', './sim-lab-measurement-precision.jsx'].includes(name) ? loadJSX(name.slice(2)) : requireGui(name), module, module.exports);
    return module.exports;
};
const Panel = loadJSX('sim-lab-measurements.jsx').default;
const props = {locale: 'en', definitions: [{id: 'span', kind: 'distance', label: 'Axle span', targets: ['a', 'b'], visible: true}],
    rows: [{id: 'span', available: true, value: 36.2, unit: 'mm', source: 'part-origins'}],
    parts: [{id: 'a', label: 'Axle'}, {id: 'b', label: 'Wheel'}], mechanism: {joints: [], couplings: []},
    shown: false, replaying: false, onChange () {}, onShown () {}, onPresets () {}, onClose () {}};

test('measurement panel names targets, units, controls and provenance in English and German', () => {
    for (const locale of ['en', 'de']) {
        const html = renderToStaticMarkup(React.createElement(Panel, {...props, locale}));
        assert.match(html, /36.2 mm/); assert.match(html, /Axle span/);
        assert.match(html, /a · Axle/); assert.match(html, /b · Wheel/);
        assert.match(html, locale === 'en' ? /Part origins/ : /Teilursprünge/);
        assert.match(html, /bw-sim-lab-measurement-add/);
    }
});

test('pose replay hides current values and reports missing targets without fabricated zeroes', () => {
    const replay = renderToStaticMarkup(React.createElement(Panel, {...props, replaying: true}));
    assert.doesNotMatch(replay, /36.2 mm/); assert.match(replay, /hidden during pose replay/);
    const missing = renderToStaticMarkup(React.createElement(Panel, {...props, rows: [{id: 'span', available: false, reason: 'missing-target'}]}));
    assert.match(missing, /Target missing from model/); assert.doesNotMatch(missing, /0.0 mm/);
});

test('missing joint or rope choices cannot submit a measurement; labels are escaped', () => {
    const panel = new Panel(props);
    panel.state = {...panel.state, kind: 'tension'};
    assert.match(renderToStaticMarkup(panel.render()), /type="submit" disabled=""/);
    const html = renderToStaticMarkup(React.createElement(Panel, {...props, definitions: [{...props.definitions[0], label: '<script>bad</script>'}]}));
    assert.doesNotMatch(html, /<script>/); assert.match(html, /&lt;script&gt;/);
});


test('joint choices and stored rows describe their connected assembly parts', () => {
    const mechanism = {bodies: [{id: 'body', parts: ['wheel-axle']}], joints: [{id: 'j0', type: 'hinge', body1: 'world', body2: 'body'}], couplings: []};
    const panel = new Panel({...props, mechanism, definitions: [{id: 'turn', kind: 'jointAngle', label: 'Wheel', joint: 'j0', binding: 'legacy', visible: true}],
        rows: [{id: 'turn', available: true, value: 45, unit: '°', source: 'jolt-joint'}]});
    panel.state = {...panel.state, kind: 'jointAngle'};
    const html = renderToStaticMarkup(panel.render());
    assert.match(html, /Ground ↔ wheel-axle/); assert.doesNotMatch(html, /j0 · j0/);
});

test('model mass needs no part target and identifies its exclusion of scenery in both languages', () => {
    for (const locale of ['en', 'de']) {
        const panel = new Panel({...props, locale, definitions: [{id: 'total', kind: 'modelMass', label: 'modelMass', visible: true}],
            rows: [{id: 'total', available: true, value: 232.5, unit: 'g', source: 'configured-model-mass'}]});
        panel.state = {...panel.state, kind: 'modelMass'};
        const html = renderToStaticMarkup(panel.render());
        assert.match(html, /232.5 g/);
        assert.match(html, locale === 'en' ? /excluding scenery/ : /ohne Umgebung/);
        assert.doesNotMatch(html, /bw-sim-lab-measurement-target-/);
    }
});

const findElement = (element, predicate) => {
    if (!element || typeof element !== 'object') return null;
    if (predicate(element)) return element;
    for (const child of [element.props?.children].flat(Infinity)) {
        const found = findElement(child, predicate); if (found) return found;
    }
    return null;
};
test('plot selection requests a real fresh reading, uses its actual time and clears for replay', () => {
    const session = {}, panel = new Panel({...props, session, sampleTime: 0, paused: true});
    panel.setState = (update, callback) => {Object.assign(panel.state, update); callback?.();};
    panel.props.onSample = () => {panel.props = {...panel.props, rows: props.rows.map(r => ({...r})), sampleTime: 50};};
    panel.render();
    const toggle = findElement(panel.render(), e => e.props?.['data-testid'] === 'bw-sim-measurement-plot-toggle-span');
    toggle.props.onChange({target: {checked: true}});
    let html = renderToStaticMarkup(panel.render());
    assert.match(html,/data-testid="bw-sim-measurement-plot"/); assert.match(html,/Simulation time from window start/);
    assert.deepEqual(panel.history.update({session,definitions:props.definitions,selected:['span'],rows:panel.props.rows,time:50,paused:true}).get('span'),[{time:50,value:36.2}]);
    panel.props={...panel.props,replaying:true};html=renderToStaticMarkup(panel.render());
    assert.doesNotMatch(html,/<svg/);assert.match(html,/hidden during pose replay/);
    panel.props={...panel.props,replaying:false};html=renderToStaticMarkup(panel.render());
    assert.match(html,/No available time samples yet/);
});
test('four plot selections bound the UI and applying a lesson is an explicit edit', () => {
    const definitions=Array.from({length:5},(_,i)=>({...props.definitions[0],id:`m${i}`}));
    let submitted;
    const panel=new Panel({...props,definitions,teachingPreset:{title:'Crank and rocker',definitions:[definitions[4]]},onChange:value=>{submitted=value;}});
    panel.state.plots=definitions.slice(0,4).map(d=>d.id);
    const tree=panel.render(), fifth=findElement(tree,e=>e.props?.['data-testid']==='bw-sim-measurement-plot-toggle-m4');
    assert.equal(fifth.props.disabled,true);assert.equal(submitted,undefined);
    findElement(tree,e=>e.props?.['data-testid']==='bw-sim-measurement-teaching-preset').props.onClick();
    assert.deepEqual(submitted,[definitions[4]]);
});

test('plot labels remain accessible in both languages and unavailable endpoints retain gaps', () => {
    for(const locale of ['en','de']) {
        const panel=new Panel({...props,locale,session:{},sampleTime:0});panel.state.plots=['span'];
        let html=renderToStaticMarkup(panel.render());
        assert.match(html,locale==='de'?/Simulationszeit seit Fensterbeginn/:/Simulation time from window start/);
        assert.match(html,locale==='de'?/Aktuell 36.2 mm/:/Current 36.2 mm/);
        panel.props={...panel.props,sampleTime:100,rows:[{id:'span',available:false,value:null}]};
        html=renderToStaticMarkup(panel.render());
        assert.match(html,locale==='de'?/Aktuell Nicht verfügbar/:/Current Unavailable/);
        assert.match(html,/min 36.2 mm; max 36.2 mm/);
        assert.doesNotMatch(html,/<polyline/,'an unavailable endpoint never connects to a fabricated zero');
    }
});

// Exercise the rendered component's actual controls, with only React's unmounted
// state callback boundary made synchronous. These are not guest physics fixtures.
const editorFixture = overrides => {
    const changes = [], focus = {count: 0};
    const panel = new Panel({...props, session: {model: {}},
        parts: ['a', 'b', 'c', 'd'].map(id => ({id, label: id})),
        ...overrides, onChange (definitions) {
            changes.push(definitions);
            panel.props = {...panel.props, definitions};
        }});
    panel.setState = (update, callback) => {
        Object.assign(panel.state, typeof update === 'function' ? update(panel.state, panel.props) : update);
        callback?.();
    };
    const button = {isConnected: true, focus () {focus.count++;}};
    const control = id => {
        const found = findElement(panel.render(), e => e.props?.['data-testid'] === id);
        assert.ok(found, `rendered control ${id}`);
        return found;
    };
    const edit = id => control(`bw-sim-lab-measurement-edit-${id}`).props.onClick({currentTarget: button});
    const name = value => {
        const input = findElement(panel.render(), e => e.type === 'input' && e.props.maxLength === 80);
        assert.ok(input); input.props.onChange({target: {value}});
    };
    const choose = (id, value) => control(id).props.onChange({target: {value}});
    const submit = () => control('bw-sim-lab-measurement-editor').props.onSubmit({preventDefault () {}});
    return {panel, changes, focus, control, edit, name, choose, submit};
};
const bindingFixture = () => ({
    bodies: [{id: 'left', parts: ['a']}, {id: 'right', parts: ['b']}, {id: 'other', parts: ['c']}],
    joints: [{id: 'j0', type: 'hinge', body1: 'left', body2: 'right'},
        {id: 'j1', type: 'hinge', body1: 'left', body2: 'other'}],
    couplings: [{id: 'r0', kind: 'rope', parts: ['a', 'b']}, {id: 'r1', kind: 'rope', parts: ['a', 'c']}]
});

test('the unchanged Add controls still allocate new IDs and preserve existing definitions', () => {
    const f = editorFixture();
    f.name('New span'); f.submit();
    assert.deepEqual(f.changes[0], [...props.definitions,
        {id: 'custom-1', kind: 'distance', label: 'New span', targets: ['a', 'b'], visible: true}]);
    const name = findElement(f.panel.render(), e => e.type === 'input' && e.props.maxLength === 80);
    assert.equal(name.props.value, '');
    f.name('Another span'); f.submit();
    assert.deepEqual(f.changes[1].map(d => d.id), ['span', 'custom-1', 'custom-2']);
});

test('editing replaces one stable row and preserves latest visibility, other rows and plot selection', () => {
    const definitions = [{id: 'other', kind: 'mass', label: 'Other', targets: ['a'], visible: true},
        {...props.definitions[0], targets: ['a', 'b']}];
    const f = editorFixture({definitions}); f.panel.state.plots = ['span'];
    f.edit('span'); f.name('Edited span');
    f.choose('bw-sim-lab-measurement-target-1', 'c');
    f.panel.props = {...f.panel.props, definitions: [{...definitions[0], label: 'Latest other'}, {...definitions[1], visible: false}]};
    f.submit();
    assert.equal(f.changes.length, 1);
    assert.deepEqual(f.changes[0].map(d => d.id), ['other', 'span']);
    assert.equal(f.changes[0][0].label, 'Latest other');
    assert.deepEqual(f.changes[0][1], {id: 'span', kind: 'distance', label: 'Edited span', targets: ['a', 'c'], visible: false});
    assert.deepEqual(f.panel.state.plots, ['span']); assert.equal(f.focus.count, 1);
    assert.deepEqual(definitions[1].targets, ['a', 'b'], 'the editor did not mutate the original target array');
    assert.deepEqual(schema.measurementDefinitions(f.changes[0]), f.changes[0]);
});

test('Cancel never changes definitions and returns focus to the invoking row', () => {
    const original = Object.freeze({...props.definitions[0], targets: Object.freeze(['a', 'b'])});
    const f = editorFixture({definitions: Object.freeze([original])});
    f.edit('span'); f.name('Unsaved'); f.choose('bw-sim-lab-measurement-target-1', 'c');
    f.control('bw-sim-lab-measurement-cancel').props.onClick();
    assert.equal(f.changes.length, 0); assert.equal(f.panel.props.definitions[0], original);
    assert.equal(f.focus.count, 1); assert.ok(f.control('bw-sim-lab-measurement-add'));
});

test('the 64-definition limit blocks Add while an existing definition can still be edited', () => {
    const definitions = Array.from({length: schema.MEASUREMENT_LIMIT}, (_, i) => ({...props.definitions[0], id: `m${i}`, targets: ['a', 'b']}));
    const f = editorFixture({definitions});
    assert.equal(f.control('bw-sim-lab-measurement-add').props.disabled, true);
    f.edit('m63'); f.name('Last measurement'); f.submit();
    assert.equal(f.changes.length, 1); assert.equal(f.changes[0].length, 64);
    assert.equal(f.changes[0][63].id, 'm63'); assert.equal(f.changes[0][63].label, 'Last measurement');
});

test('joint and rope edits use their selected targets current bindings and discard inapplicable fields', () => {
    const mechanism = bindingFixture();
    const definitions = [{id: 'turn', kind: 'jointAngle', label: 'jointAngle', joint: 'j0', binding: readings.jointBinding(mechanism, mechanism.joints[0]), visible: true},
        {id: 'pull', kind: 'tension', label: 'Rope load', rope: 'r0', binding: readings.ropeBinding(mechanism.couplings[0]), visible: false}];
    const f = editorFixture({mechanism, definitions, rows: []});
    f.edit('turn'); assert.equal(f.control('bw-sim-lab-measurement-joint').props.value, 'j0');
    f.choose('bw-sim-lab-measurement-joint', 'j1'); f.submit();
    assert.equal(f.changes[0][0].joint, 'j1');
    assert.equal(f.changes[0][0].binding, readings.jointBinding(mechanism, mechanism.joints[1]));
    assert.equal(f.changes[0][0].label, 'jointAngle', 'a target-only edit preserves automatic localization');
    f.edit('pull'); f.choose('bw-sim-lab-measurement-rope', 'r1'); f.submit();
    assert.equal(f.changes[1][1].rope, 'r1'); assert.equal(f.changes[1][1].binding, readings.ropeBinding(mechanism.couplings[1]));
    assert.equal(f.changes[1][1].visible, false);
    f.edit('turn'); f.choose('bw-sim-lab-measurement-kind', 'mass'); f.choose('bw-sim-lab-measurement-target-0', 'a'); f.name('Assembly'); f.submit();
    assert.deepEqual(f.changes[2][0], {id: 'turn', kind: 'mass', label: 'Assembly', targets: ['a'], visible: true});
});

test('untouched automatic labels follow quantity and locale changes while custom labels stay custom', () => {
    const mechanism = bindingFixture();
    const definition = {id: 'turn', kind: 'jointAngle', label: 'jointAngle', joint: 'j0',
        binding: readings.jointBinding(mechanism, mechanism.joints[0]), visible: true};
    const f = editorFixture({mechanism, definitions: [definition], rows: []});
    f.edit('turn'); f.choose('bw-sim-lab-measurement-kind', 'jointSpeed');
    const previous = f.panel.props;
    f.panel.props = {...previous, locale: 'de'}; f.panel.componentDidUpdate(previous);
    const name = findElement(f.panel.render(), e => e.type === 'input' && e.props.maxLength === 80);
    assert.equal(name.props.value, 'Gelenkdrehzahl');
    f.submit(); assert.equal(f.changes[0][0].label, 'jointSpeed');
    f.edit('turn'); f.name('My hinge'); f.choose('bw-sim-lab-measurement-kind', 'jointAngle'); f.submit();
    assert.equal(f.changes[1][0].label, 'My hinge');
});

test('legacy or reused joint and rope IDs require explicit target confirmation, never first-option fallback', () => {
    for (const scenario of ['legacy-joint', 'reused-joint', 'reused-rope']) {
        const mechanism = bindingFixture(), rope = scenario === 'reused-rope';
        const definition = rope ? {id: 'saved', kind: 'tension', label: 'Saved', rope: 'r0', binding: readings.ropeBinding(mechanism.couplings[0])} :
            {id: 'saved', kind: 'jointAngle', label: 'Saved', joint: 'j0', binding: readings.jointBinding(mechanism, mechanism.joints[0])};
        if (scenario === 'legacy-joint') definition.binding = JSON.stringify(['hinge', ['a'], ['b']]);
        else if (rope) mechanism.couplings[0].parts = ['a', 'd'];
        else mechanism.bodies[1].parts = ['d'];
        const field = rope ? 'rope' : 'joint', id = rope ? 'r0' : 'j0';
        const f = editorFixture({mechanism, definitions: [definition], rows: []});
        f.edit('saved'); f.name('Name only');
        assert.equal(f.control(`bw-sim-lab-measurement-${field}`).props.value, '');
        assert.equal(f.panel.previewDefinition(), null, 'editing never previews an unconfirmed default binding');
        f.submit(); assert.equal(f.changes.length, 0, scenario);
        f.choose(`bw-sim-lab-measurement-${field}`, id); f.submit();
        assert.equal(f.changes.length, 1); assert.equal(f.changes[0][0].id, 'saved');
        assert.equal(f.changes[0][0].binding, rope ? readings.ropeBinding(mechanism.couplings[0]) : readings.jointBinding(mechanism, mechanism.joints[0]));
    }
});

test('Save rechecks bindings changed in place after Edit and requires same-ID reselection', () => {
    for (const rope of [false, true]) {
        const mechanism = bindingFixture();
        const definition = rope ? {id: 'saved', kind: 'tension', label: 'Saved', rope: 'r0', binding: readings.ropeBinding(mechanism.couplings[0])} :
            {id: 'saved', kind: 'jointAngle', label: 'Saved', joint: 'j0', binding: readings.jointBinding(mechanism, mechanism.joints[0])};
        const f = editorFixture({mechanism, definitions: [definition], rows: []}); f.edit('saved'); f.name('Changed name');
        if (rope) mechanism.couplings[0].parts = ['a', 'd']; else mechanism.bodies[1].parts = ['d'];
        f.submit(); assert.equal(f.changes.length, 0);
        const field = rope ? 'rope' : 'joint';
        assert.equal(f.control(`bw-sim-lab-measurement-${field}`).props.value, '');
        f.choose(`bw-sim-lab-measurement-${field}`, rope ? 'r0' : 'j0'); f.submit();
        assert.equal(f.changes.length, 1); assert.notEqual(f.changes[0][0].binding, definition.binding);
    }
});

test('a pending submit refuses replaced sessions, changed or removed definitions and missing parts', () => {
    for (const scenario of ['session', 'definition', 'removed', 'part']) {
        const f = editorFixture({definitions: structuredClone(props.definitions)}); f.edit('span'); f.name('Unsaved');
        const submit = f.control('bw-sim-lab-measurement-editor').props.onSubmit;
        const previous = f.panel.props;
        if (scenario === 'session') f.panel.props = {...previous, session: {model: previous.session.model}};
        if (scenario === 'definition') f.panel.props = {...previous, definitions: [{...previous.definitions[0], label: 'External change'}]};
        if (scenario === 'removed') f.panel.props = {...previous, definitions: []};
        if (scenario === 'part') f.panel.props = {...previous, parts: previous.parts.filter(p => p.id !== 'b')};
        f.panel.componentDidUpdate(previous);
        submit({preventDefault () {}});
        assert.equal(f.changes.length, 0, scenario);
        assert.ok(f.control('bw-sim-lab-measurement-editor-status'));
    }
});

test('both preset actions cancel a draft even when the replacement definition is identical', () => {
    for (const lesson of [false, true]) {
        let presets = 0;
        const f = editorFixture({teachingPreset: {title: 'Lesson', definitions: props.definitions}, onPresets () {presets++;}});
        f.edit('span'); f.name('Unsaved');
        const action = lesson ? f.control('bw-sim-measurement-teaching-preset') : findElement(f.panel.render(), e =>
            e.type === 'button' && e.props.children === 'Reset to recommended measurements');
        assert.ok(action); action.props.onClick();
        assert.ok(f.control('bw-sim-lab-measurement-add'));
        assert.equal(lesson ? f.changes.length : presets, 1);
        if (lesson) assert.equal(f.changes[0][0].label, props.definitions[0].label);
        const restoredFocus = f.focus.count;
        action.props.onClick();
        assert.equal(f.focus.count, restoredFocus, 'a preset action without an active edit does not jump to an old row');
    }
});

test('preset actions are immediate without a draft and wait for an active cancellation', () => {
    for (const lesson of [false, true]) {
        let presets = 0;
        const f = editorFixture({teachingPreset: {title: 'Lesson', definitions: props.definitions}, onPresets () {presets++;}});
        const synchronousState = f.panel.setState;
        const pending = [];
        const deferState = (update, callback) => pending.push(() => {
            Object.assign(f.panel.state, typeof update === 'function' ? update(f.panel.state, f.panel.props) : update);
            callback?.();
        });
        const action = () => lesson ? f.control('bw-sim-measurement-teaching-preset') : findElement(f.panel.render(), e =>
            e.type === 'button' && e.props.children === 'Reset to recommended measurements');
        const count = () => lesson ? f.changes.length : presets;
        f.panel.setState = deferState;
        action().props.onClick();
        assert.equal(count(), 1, 'no draft means the original preset callback remains immediate');
        assert.equal(pending.length, 0, 'an idle editor needs no state transition');
        f.panel.setState = synchronousState;
        f.edit('span'); f.name('Unsaved');
        f.panel.setState = deferState;
        action().props.onClick();
        assert.ok(f.panel.state.editor);
        assert.equal(count(), 1, 'the active draft must clear before the preset callback');
        assert.equal(pending.length, 1);
        pending.shift()();
        assert.equal(f.panel.state.editor, null);
        assert.equal(count(), 2);
        assert.equal(f.focus.count, 1);
    }
});

test('scene picks modify only the draft, preview it and preserve Cancel and Save semantics', () => {
    let receive, changed;
    const panel = new Panel({...props, onPickTarget: fn => {receive=fn;}, onChange: d => {changed=d;}});
    panel.setState = (u, cb) => {Object.assign(panel.state,u);cb?.();};
    panel.beginEdit(props.definitions[0]);panel.requestTarget(0);
    receive('b');assert.deepEqual(panel.state.editor.targets,['b','b']);assert.equal(changed,undefined);
    assert.deepEqual(panel.previewDefinition().targets,['b','b']);
    panel.cancelEdit();assert.equal(panel.previewDefinition(),null);assert.equal(changed,undefined);
    panel.beginEdit(props.definitions[0]);panel.requestTarget(0);receive('b');panel.submitMeasurement({preventDefault(){}});
    assert.equal(changed.length,1);assert.equal(changed[0].id,'span');assert.deepEqual(changed[0].targets,['b','b']);
});

test('delayed picks refuse changed models, saved definitions, draft kinds and missing part IDs', () => {
    for (const [expected, change] of [[['a','b'],p=>{p.props={...p.props,session:{model:{}}};}],
        [['a','b'],p=>{p.props={...p.props,definitions:props.definitions.map(d=>({...d,label:'changed'}))};}],
        [['a'],p=>{p.changeKind('mass');}],[['a','b'],p=>{p.props={...p.props,parts:[]};}]]) {
        let receive;const panel = new Panel({...props,onPickTarget:fn=>{receive=fn;}});
        panel.setState=(u,cb)=>{Object.assign(panel.state,u);cb?.();};
        panel.beginEdit(props.definitions[0]);panel.requestTarget(0);const pending=receive;
        change(panel);pending('b');assert.deepEqual(panel.state.editor.targets,expected);
    }
});

test('preview refuses stale bindings and model replacements, and scene picking is disabled during replay', () => {
    let picks=0;const panel = new Panel({...props,onPickTarget:()=>picks++});
    panel.setState=(u,cb)=>{Object.assign(panel.state,u);cb?.();};panel.beginEdit(props.definitions[0]);
    assert.ok(panel.previewDefinition());panel.props={...panel.props,replaying:true};
    panel.requestTarget(0);assert.equal(picks,0);assert.equal(panel.previewDefinition(),null);
    panel.props={...panel.props,replaying:false,session:{model:{}}};assert.equal(panel.previewDefinition(),null);
});

test('remounted measurement panel restores bounded per-model plot choices for a second recording', () => {
    const panel=new Panel({...props,initialPlots:['span']});
    assert.deepEqual(panel.state.plots,['span']);
    assert.match(renderToStaticMarkup(panel.render()),/bw-sim-measurement-plot/);
    assert.deepEqual(new Panel({...props,initialPlots:['a','b','c','d','e']}).state.plots,['a','b','c','d']);
});


test('new joint and rope measurements preview the default displayed target before Add', () => {
    for (const [kind, field, expected] of [['jointAngle', 'joint', 'j0'], ['travel', 'joint', 'slide'], ['tension', 'rope', 'r0']]) {
        const mechanism = bindingFixture();
        mechanism.joints.push({id: 'slide', type: 'slider', body1: 'left', body2: 'right'});
        let observed;
        const f = editorFixture({mechanism, onPreview: definition => {observed = definition;}});
        f.choose('bw-sim-lab-measurement-kind', kind);
        assert.equal(f.control(`bw-sim-lab-measurement-${field}`).props.value, expected);
        const preview = f.panel.previewDefinition();
        assert.ok(preview, `${kind} has a preview for its displayed default`);
        assert.equal(preview[field], expected);
        assert.equal(preview.binding, field === 'joint' ? readings.jointBinding(mechanism, mechanism.joints.find(j => j.id === expected)) : readings.ropeBinding(mechanism.couplings[0]));
        f.control('bw-sim-measurement-preview');
        f.panel.syncPreview();
        assert.deepEqual(observed, preview, 'the live preview observer gets the displayed binding');
        f.submit();
        const saved = f.changes[0].at(-1);
        assert.equal(saved[field], preview[field]);
        assert.equal(saved.binding, preview.binding, 'Add measures the target that was previewed');
    }
});

test('new measurement previews follow default fallback after a chosen target disappears', () => {
    for (const [kind, field, initial, fallback] of [['jointAngle', 'joint', 'j1', 'j0'], ['tension', 'rope', 'r1', 'r0']]) {
        const mechanism = bindingFixture(), f = editorFixture({mechanism});
        f.choose('bw-sim-lab-measurement-kind', kind);
        f.choose(`bw-sim-lab-measurement-${field}`, initial);
        assert.equal(f.panel.previewDefinition()[field], initial);
        if (field === 'joint') mechanism.joints = mechanism.joints.filter(j => j.id !== initial);
        else mechanism.couplings = mechanism.couplings.filter(r => r.id !== initial);
        assert.equal(f.control(`bw-sim-lab-measurement-${field}`).props.value, fallback);
        assert.equal(f.panel.previewDefinition()?.[field], fallback);
        if (field === 'joint') mechanism.joints = [];
        else mechanism.couplings = [];
        assert.equal(f.panel.previewDefinition(), null, 'no preview without any valid target');
    }
});

test('angles need three distinct parts in the add form and in an existing measurement draft', () => {
    const f = editorFixture();
    f.choose('bw-sim-lab-measurement-kind', 'angle');
    f.choose('bw-sim-lab-measurement-target-2', 'b');
    assert.equal(f.control('bw-sim-lab-measurement-add').props.disabled, true);
    assert.equal(f.panel.previewDefinition(), null);
    f.submit();
    assert.equal(f.changes.length, 0);
    assert.match(f.control('bw-sim-lab-measurement-editor-status').props.children, /three distinct parts/);
    f.choose('bw-sim-lab-measurement-target-2', 'c');
    f.submit();
    assert.deepEqual(f.changes[0].at(-1).targets, ['a', 'b', 'c']);

    const id = f.changes[0].at(-1).id;
    f.edit(id);
    f.choose('bw-sim-lab-measurement-target-2', 'a');
    f.submit();
    assert.equal(f.changes.length, 1);
    assert.equal(f.panel.previewDefinition(), null);
});

test('a scene replacement clears the Add draft before shared part IDs can reuse its values', () => {
    const f = editorFixture({modelKey: 'original'});
    f.choose('bw-sim-lab-measurement-kind', 'mass');
    f.choose('bw-sim-lab-measurement-target-0', 'b');
    f.name('Old model mass');
    f.panel.state.rolePackId = 'previous-pack';
    const previous = f.panel.props;
    f.panel.props = {...previous, modelKey: 'replacement'};
    f.panel.componentDidUpdate(previous);
    assert.equal(f.panel.state.rolePackId, '');
    assert.equal(f.panel.previewDefinition(), null);
    f.submit();
    assert.deepEqual(f.changes[0].at(-1), {id: 'custom-1', kind: 'distance', label: 'distance', targets: ['a', 'b'], visible: true});
});

test('a mounted measurement panel adopts the new scene’s plot choices', () => {
    const definitions = [...props.definitions, {...props.definitions[0], id: 'travel'}];
    const f = editorFixture({definitions, initialPlots: ['span']});
    const old = f.panel.props;
    f.panel.props = {...old, session: {model: {}}, initialPlots: ['travel']};
    f.panel.componentDidUpdate(old);
    assert.equal(f.control('bw-sim-measurement-plot-toggle-span').props.checked, false);
    assert.equal(f.control('bw-sim-measurement-plot-toggle-travel').props.checked, true);
});

test('plots for removed definitions do not attach to a later definition with the same id', () => {
    const f = editorFixture({initialPlots: ['span']});
    const old = f.panel.props;
    f.panel.props = {...old, definitions: []};
    f.panel.componentDidUpdate(old);
    const empty = f.panel.props;
    f.panel.props = {...empty, definitions: [{...props.definitions[0], label: 'Replacement'}]};
    f.panel.componentDidUpdate(empty);
    assert.equal(f.control('bw-sim-measurement-plot-toggle-span').props.checked, false);
});

test('replacing a measurement picker cancels the callback on its original view only', () => {
    const oldCalls = [], newCalls = [];
    const f = editorFixture({onPickTarget: callback => oldCalls.push(callback)});
    f.panel.requestTarget(0);
    const old = f.panel.props;
    f.panel.props = {...old, onPickTarget: callback => newCalls.push(callback)};
    f.panel.componentDidUpdate(old);
    assert.equal(oldCalls[1], null);
    assert.equal(newCalls.length, 0);
    oldCalls[0]('b');
    assert.equal(f.panel.state.targets[0], '');
    assert.equal(f.panel.state.picking, null);
});

test('changing an existing measurement’s kind keeps Add-form joints out of its draft', () => {
    const mechanism = bindingFixture();
    const definition = {id: 'turn', kind: 'jointAngle', label: 'Old target', joint: 'j0', binding: 'legacy'};
    const f = editorFixture({definitions: [definition], mechanism, rows: []});
    f.choose('bw-sim-lab-measurement-kind', 'jointAngle');
    f.choose('bw-sim-lab-measurement-joint', 'j1');
    f.edit('turn');
    f.choose('bw-sim-lab-measurement-kind', 'jointSpeed');
    assert.equal(f.control('bw-sim-lab-measurement-joint').props.value, '');
    assert.equal(f.panel.state.editor.selectedBinding, '');
    f.submit();
    assert.equal(f.changes.length, 0);
    f.choose('bw-sim-lab-measurement-joint', 'j0');
    f.submit();
    assert.equal(f.changes[0][0].joint, 'j0');
});

test('changing a bound quantity from joint to rope clears its previous binding', () => {
    const mechanism = bindingFixture();
    const definition = {id: 'turn', kind: 'jointAngle', label: 'Hinge', joint: 'j0',
        binding: readings.jointBinding(mechanism, mechanism.joints[0])};
    const f = editorFixture({definitions: [definition], mechanism, rows: []});
    f.edit('turn');
    f.choose('bw-sim-lab-measurement-kind', 'tension');
    assert.equal(f.panel.state.editor.selectedBinding, '');
    f.choose('bw-sim-lab-measurement-rope', 'r0');
    f.submit();
    assert.equal(f.changes[0][0].binding, readings.ropeBinding(mechanism.couplings[0]));
});

test('a stale draft keeps Save and scene picking disabled even after its name is changed', () => {
    const f = editorFixture({onPickTarget () {}});
    f.edit('span');
    const old = f.panel.props;
    f.panel.props = {...old, definitions: [{...old.definitions[0], label: 'Different measurement'}]};
    f.panel.componentDidUpdate(old);
    f.name('Another draft name');
    assert.equal(f.control('bw-sim-lab-measurement-save').props.disabled, true);
    assert.equal(f.control('bw-sim-measurement-pick-0').props.disabled, true);
    assert.match(f.control('bw-sim-lab-measurement-editor-status').props.children, /model or measurement changed/i);
    assert.equal(f.changes.length, 0);
});

test('malformed measurement names leave both the saved definitions and the draft available for retry', () => {
    const f = editorFixture();
    f.edit('span');
    f.name('A\tB');
    f.submit();
    assert.equal(f.changes.length, 0);
    assert.match(f.control('bw-sim-lab-measurement-editor-status').props.children, /could not be saved/i);
    assert.equal(f.panel.state.editor.label, 'A\tB');
    f.name('A to B');
    f.submit();
    assert.equal(f.changes[0][0].label, 'A to B');
});

test('a deferred preset action cannot overwrite measurements for a replacement scene', () => {
    const f = editorFixture({teachingPreset: {title: 'Original lesson', definitions: props.definitions}});
    f.edit('span');
    let complete;
    f.panel.setState = (_update, callback) => { complete = callback; };
    f.control('bw-sim-measurement-teaching-preset').props.onClick();
    f.panel.props = {...f.panel.props, session: {model: {}}, teachingPreset: {title: 'New lesson', definitions: []}};
    complete();
    assert.equal(f.changes.length, 0);
});

test('Escape cancels a point pick first, then cancels the edit and returns focus', () => {
    const requests = [];
    const f = editorFixture({onPickTarget: request => requests.push(request)});
    f.edit('span');
    f.panel.requestTarget(0);
    let stopped = 0;
    const escape = () => f.control('bw-sim-lab-measurement-editor').props.onKeyDown({
        key: 'Escape', preventDefault () {}, stopPropagation () { stopped++; }
    });
    escape();
    assert.equal(requests[1], null);
    assert.ok(f.panel.state.editor);
    escape();
    assert.equal(f.panel.state.editor, null);
    assert.equal(f.focus.count, 1);
    assert.equal(stopped, 2);
});

test('cancel restores focus to the form when the invoking row is gone', () => {
    const f = editorFixture();
    f.edit('span');
    f.panel.returnFocus = {isConnected: false, focus () { assert.fail('focused detached row'); }};
    let restored = 0;
    f.panel.nameInput.current = {focus () { restored++; }};
    f.panel.cancelEdit();
    assert.equal(restored, 1);
});

test('CSV-restored plot selections publish only unique IDs belonging to the current model', () => {
    const ids = [];
    const f = editorFixture({onPlotSelection: value => ids.push(value)});
    const recorder = findElement(f.panel.render(), element => typeof element.props?.onRestoredSelection === 'function');
    recorder.props.onRestoredSelection(['missing', 'span', 'span']);
    assert.deepEqual(f.panel.state.plots, ['span']);
    assert.deepEqual(ids, [['span']]);
});

const ControlPair = loadJSX('sim-lab-control-pair.jsx').default;
const comparisonContext = hash => ({modelSha256: hash.repeat(64)});
const baselineContext = comparisonContext('a');
const controlContext = comparisonContext('b');
const historyFor = (context, definitions, values) => ({
    ...context,
    packet: experiments.experimentsFromRuns([{
        id: 'run-1', modelSha256: context.modelSha256, origin: 'simulation', definitions,
        samples: [{elapsedMs: 0, timeMs: 0, readings: definitions.map((d, index) => ({
            ...d, value: values[index], available: values[index] !== null,
            reason: values[index] === null ? 'missing-target' : '',
            unit: schema.MEASUREMENT_KINDS[d.kind].unit, source: d.kind === 'mass' ? 'configured-mass' : 'configured-weight'
        }))}]
    }], context)
});
const channel = (id, kind = 'mass') => ({id, kind, label: id, targets: ['a']});
const comparisonPanel = (overrides = {}) => {
    const applied = [];
    const panel = new ControlPair({locale: 'en', context: baselineContext,
        histories: [historyFor(baselineContext, [channel('a1'), channel('a2')], [1, 3]),
            historyFor(controlContext, [channel('b1'), channel('b2', 'weight')], [3, 5])],
        onPair: packet => applied.push(packet), onClear () {}, ...overrides});
    panel.setState = update => Object.assign(panel.state, typeof update === 'function' ? update(panel.state) : update);
    const choose = (role, context) => panel.chooseRun(role, `${context.modelSha256}:run-1`);
    const map = (i, a, b) => { panel.mapMeasurement(i, 'baseline', a); panel.mapMeasurement(i, 'control', b); };
    const control = id => findElement(panel.render(), element => element.props?.['data-testid'] === `bw-sim-control-pair-${id}`);
    const markup = () => renderToStaticMarkup(panel.render());
    return {panel, applied, choose, map, control, markup};
};

test('a changed history prompts reselection and offers the changed run again', () => {
    const f = comparisonPanel();
    f.choose('baseline', baselineContext);
    f.choose('control', controlContext);
    f.map(0, 'a1', 'b1');
    assert.equal(f.control('apply').props.disabled, false);
    f.panel.props.histories[0].packet.runs[0].samples[0][2][0][0] = 2;
    assert.equal(f.control('baseline').props.value, '');
    assert.equal(f.control('baseline-measurement-0').props.disabled, true);
    assert.equal(f.control('apply').props.disabled, true);
    assert.match(f.markup(), /selected history changed/i);
    f.choose('baseline', baselineContext);
    f.map(0, 'a1', 'b1');
    f.panel.apply();
    assert.equal(f.applied.length, 1);
});

test('choosing the same unchanged run keeps explicit channel mappings intact', () => {
    const f = comparisonPanel();
    f.choose('baseline', baselineContext); f.choose('control', controlContext);
    f.map(0, 'a1', 'b1');
    f.choose('control', controlContext);
    assert.deepEqual(f.panel.state.mappings, [{baselineId: 'a1', controlId: 'b1'}]);
    assert.equal(f.control('apply').props.disabled, false);
});

test('compare refuses duplicate endpoints and mismatched measurement kinds before applying', () => {
    const f = comparisonPanel();
    f.choose('baseline', baselineContext); f.choose('control', controlContext);
    f.map(0, 'a1', 'b2');
    assert.equal(f.control('apply').props.disabled, true);
    assert.match(f.markup(), /same kind/);
    f.panel.apply();
    assert.equal(f.applied.length, 0);
    f.map(0, 'a1', 'b1');
    f.panel.addMapping();
    f.map(1, 'a2', 'b1');
    assert.equal(f.control('apply').props.disabled, true);
    assert.match(f.markup(), /mapped once/);
    f.panel.apply();
    assert.equal(f.applied.length, 0);
});

test('an invalid saved measurement cannot break the run chooser', () => {
    const incorrect = historyFor(baselineContext, [channel('a1')], [1]);
    incorrect.packet.runs[0].definitions[0] = null;
    const f = comparisonPanel({histories: [incorrect]});
    f.choose('baseline', baselineContext);
    assert.equal(f.control('baseline').props.value, '');
    assert.match(f.markup(), /saved histories are unavailable/i);
});

test('switching models leaves the idle comparison quiet and clears a real draft visibly', () => {
    const f = comparisonPanel();
    const previous = f.panel.props;
    f.panel.props = {...previous, context: controlContext};
    f.panel.componentDidUpdate(previous);
    assert.equal(f.panel.state.error, '');
    f.choose('control', controlContext);
    f.panel.props = previous;
    f.panel.componentDidUpdate({...previous, context: controlContext});
    assert.match(f.panel.state.error, /current model changed/i);
    assert.equal(f.control('control').props.value, '');
});

test('an unsuccessful Clear keeps the control pair and exposes the error', () => {
    const f = comparisonPanel();
    f.choose('baseline', baselineContext); f.choose('control', controlContext); f.map(0, 'a1', 'b1');
    f.panel.apply();
    const pair = f.applied[0];
    f.panel.props = {...f.panel.props, pair, onClear () { throw new Error('Storage unavailable'); }};
    assert.doesNotThrow(() => f.panel.clear());
    assert.match(f.markup(), /Could not clear the control pair: Storage unavailable/);
    assert.equal(f.panel.props.pair, pair);
});

test('control comparison shows unavailable differences while rendering huge finite readings faithfully', () => {
    const a = historyFor(baselineContext, [channel('a1')], [-Number.MAX_VALUE]);
    const b = historyFor(controlContext, [channel('b1')], [Number.MAX_VALUE]);
    const f = comparisonPanel({histories: [a, b]});
    f.choose('baseline', baselineContext); f.choose('control', controlContext); f.map(0, 'a1', 'b1');
    f.panel.apply();
    f.panel.props = {...f.panel.props, pair: f.applied[0]};
    const markup = f.markup();
    assert.match(markup, /share simulation times, but no differences/);
    assert.match(markup, /1\.797693e\+308/);
    assert.doesNotMatch(markup, /NaN|Infinity/);
});
