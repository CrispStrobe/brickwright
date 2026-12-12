// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createEditor, portsForCopies} from '../overlay/scratch-gui/src/lib/bw-sim/editor/editor-state.js';
import {parseModel, serializeModel} from '../overlay/scratch-gui/src/lib/bw-sim/model/ldraw-model.js';

const rotation = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const placed = (id, part, port) => ({id, part, position: [0, 0, 0], rotation, ...(port === undefined ? {} : {port})});
const catalog = new Map([
    ['hub.dat', {category: 'hub', hub: {ports: ['A', 'B']}}],
    ['motor.dat', {motor: {output: ['out']}}],
    ['beam.dat', {category: 'beam'}]
]);
const address = {hub: 'hub', port: 'A'};
const wired = (port = address) => ({version: 2, parts: [placed('hub', 'hub.dat'), placed('motor', 'motor.dat', port)]});
const editor = model => createEditor({model, catalog});

test('Build adds a part with a qualified port on an existing hub', () => {
    const e = editor(wired());
    e.apply({type: 'place', ...placed('unused', 'motor.dat', {hub: 'hub', port: 'B'})});
    assert.deepEqual(e.model.parts.at(-1).port, {hub: 'hub', port: 'B'});
});

test('Build can change a v2 device to a profile-specific port and undo that edit', () => {
    const e = editor(wired());
    const port = {hub: 'hub', port: 'GPIO 3'};
    e.apply({type: 'setPort', id: 'motor', port});
    assert.deepEqual(e.model.parts[1].port, port);
    assert.deepEqual(e.undo().parts[1].port, address);
});

test('Build exposes a hub’s numbered sockets and keeps the selected custom socket visible', () => {
    const numeric = new Map(catalog).set('hub.dat', {category: 'hub', hub: {ports: ['1', '2', '3', '4']}});
    const e = createEditor({model: wired({hub: 'hub', port: 'GPIO 3'}), catalog: numeric});
    assert.deepEqual(e.portChoices('motor'), ['1', '2', '3', '4', 'GPIO 3']);
});

test('choosing a port in the pane retains the addressed hub and Disconnect removes the address', () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-pane.jsx', import.meta.url), 'utf8');
    const body = source.slice(source.indexOf('    pickPort (id, port)'), source.indexOf('    setOverlay (change)'));
    const pane = new Function(`return new class {${body}};`)();
    pane.editor = editor(wired());
    pane.setState = () => {};
    pane.pickPort('motor', 'B');
    assert.deepEqual(pane.editor.model.parts[1].port, {hub: 'hub', port: 'B'});
    pane.pickPort('motor', '');
    assert.equal(pane.editor.model.parts[1].port, undefined);
});

test('Properties shows the current addressed socket and routes changes through the shared port action', () => {
    const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
    const {transformSync} = requireGui('@babel/core');
    const React = requireGui('react');
    const src = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/sim-lab-properties.jsx', import.meta.url), 'utf8');
    const start = src.indexOf('<select data-testid="bw-sim-lab-prop-port"');
    const select = src.slice(start, src.indexOf('</select>', start) + '</select>'.length);
    const {code} = transformSync(`const control = ({editor, one, onPort, T, field}) => (${select});`, {
        babelrc: false, configFile: false, presets: [requireGui.resolve('@babel/preset-react')]
    });
    const control = new Function('React', `${code}\nreturn control;`)(React);
    const e = editor(wired());
    const calls = [];
    const element = control({editor: e, one: e.model.parts[1], onPort: (...args) => calls.push(args), T: {port: 'Port'}});
    assert.equal(element.props.value, 'A');
    assert.deepEqual(element.props.children.flat().map(child => child.props.value), ['', 'A', 'B']);
    element.props.onChange({target: {value: 'B'}});
    assert.deepEqual(calls, [['motor', 'B']]);
});

test('a single v2 clone does not compete with its original for the same hub port', () => {
    const e = editor(wired());
    e.apply({type: 'clone', id: 'motor'});
    assert.deepEqual(e.model.parts[1].port, address);
    assert.equal(e.model.parts.at(-1).port, undefined);
});

test('cross-model paste cannot attach an explicitly wired copy to a coincidentally named hub', () => {
    const source = wired();
    const target = {version: 1, parts: [placed('hub', 'hub.dat')]};
    const [port] = portsForCopies(target, catalog, [source.parts[1]]);
    assert.equal(port, undefined);
});

for (const [label, wiring] of [['qualified', address], ['default-hub', 'A']]) {
    test(`duplicating a ${label} hub assembly reconnects the copied motor to the copied hub`, () => {
        const e = editor(wired(wiring));
        e.apply({type: 'cloneMany', ids: ['motor', 'hub']});
        const [motor, hub] = e.model.parts.slice(2);
        assert.deepEqual(motor.port, {hub: hub.id, port: 'A'});
        assert.deepEqual(e.model.parts[1].port, wiring);
    });
}

const twoParts = [placed('a', 'beam.dat'), placed('b', 'beam.dat')];
const fixtures = {
    belts: [{id: 'b1', band: 'band.dat', around: ['a', 'b']}],
    ropes: [{id: 'r1', lengthLdu: 100, around: ['a', 'b']}],
    hoses: [{id: 'h1', a: {part: 'a', port: 'P'}, b: {part: 'b', port: 'Q'}}],
    drawings: [{surface: 'a', pen: 'b', tip: [1, 2, 3], center: [4, 5, 6], radiusLdu: 20}],
    internalEdgeRemovalPairs: [['a', 'b']]
};
const endpoints = {
    belts: x => x.around, ropes: x => x.around, hoses: x => [x.a.part, x.b.part],
    drawings: x => [x.surface, x.pen], internalEdgeRemovalPairs: x => x
};
for (const [kind, links] of Object.entries(fixtures)) {
    test(`duplicating an assembly preserves its internal ${kind} and remaps the endpoints`, () => {
        const e = editor({version: 1, parts: twoParts, [kind]: links});
        const previous = e.model;
        e.apply({type: 'cloneMany', ids: ['a', 'b']});
        const copied = e.model.parts.slice(2).map(p => p.id);
        const result = e.model[kind];
        assert.equal(result.length, 2);
        assert.deepEqual(result[0], links[0]);
        assert.deepEqual(endpoints[kind](result[1]), copied);
        if (result[0].id) assert.notEqual(result[0].id, result[1].id);
        assert.equal(e.undo(), previous);
        e.apply({type: 'cloneMany', ids: ['a']});
        assert.deepEqual(e.model[kind], links);
    });
}

test('saving and reopening a v2 model preserves qualified and profile-specific port IDs', () => {
    const source = wired({hub: 'hub', port: 'GPIO 3'});
    source.parts.push(placed('default', 'motor.dat', 'IN5'));
    const {model, refusals} = parseModel(serializeModel(source), {catalog});
    assert.deepEqual(refusals, []);
    assert.equal(model.version, 2);
    assert.deepEqual(model.parts.map(p => p.port), source.parts.map(p => p.port));
});

test('saving an unplugged v2 model preserves its version for later cable edits', () => {
    const source = {version: 2, parts: [placed('hub', 'hub.dat')]};
    assert.equal(parseModel(serializeModel(source), {catalog}).model.version, 2);
});

test('reopening reports a missing addressed hub and does not retain a dangling cable', () => {
    const source = wired({hub: 'missing', port: 'A'});
    const {model, refusals} = parseModel(serializeModel(source), {catalog});
    assert.equal(model.version, 2);
    assert.equal(model.parts[1].port, undefined);
    assert.ok(refusals.some(r => r.code === 'bad-port' && /missing/.test(r.message)));
});

test('two instances of a wired submodel each address the hub in their own instance', () => {
    const child = serializeModel(wired(), {name: 'child.ldr'}).replace(/^0 FILE child\.ldr\n/, '').replace(/0 NOFILE\n?$/, '');
    const partLine = offset => `1 16 ${offset} 0 0 1 0 0 0 1 0 0 0 1 child.ldr`;
    const source = ['0 FILE main.ldr', '0 !BW MODEL_VERSION 2', partLine(0), partLine(100), '0 FILE child.ldr', child, '0 NOFILE', ''].join('\n');
    const {model, refusals} = parseModel(source, {catalog});
    const hubs = model.parts.filter(p => p.part === 'hub.dat');
    const motors = model.parts.filter(p => p.part === 'motor.dat');
    assert.equal(hubs.length, 2);
    assert.ok(!refusals.some(r => r.code === 'bad-port'));
    assert.deepEqual(motors.map(p => p.port), hubs.map(p => ({hub: p.id, port: 'A'})));
});
