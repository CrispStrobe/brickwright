import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {balancedFrom} from './helpers/js-scope.mjs';
import {shouldLoadCircuitDesigner} from
    '../overlay/scratch-gui/src/lib/bw-debug/circuit-designer-load-policy.js';

const tabSource = () => readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx', import.meta.url), 'utf8');

test('right and solo Code layouts load only the debugger until Circuit is requested', () => {
    for (const debugDock of ['right', 'solo']) {
        assert.equal(shouldLoadCircuitDesigner({portalOn: true, debugDock}), false);
    }
    assert.equal(shouldLoadCircuitDesigner({portalOn: false, debugDock: 'right'}), false);
});

test('every layout which paints CircuitDesigner still loads it', () => {
    for (const debugDock of ['top', 'off']) {
        assert.equal(shouldLoadCircuitDesigner({portalOn: true, debugDock}), true);
    }
    for (const debugDock of ['right', 'solo', 'top', 'off']) {
        assert.equal(shouldLoadCircuitDesigner({isVisible: true, debugDock}), true);
    }
    assert.equal(shouldLoadCircuitDesigner({explicit: true, debugDock: 'right'}), true,
        'cold File-menu and circuit-starter actions must wake their receiver');
});

function assertDesignerLoadBoundary (source) {
    const method = signature => {
        const start = source.indexOf(signature);
        assert.ok(start >= 0 && source.indexOf(signature, start + 1) === -1, `one actual ${signature}`);
        return balancedFrom(source, start + signature.length, '{', '}', signature);
    };
    const beforeClass = source.slice(0, source.indexOf('class CircuitTab'));
    for (const specifier of [
        `bw-circuit-ui/model/drc.js`,
        `bw-board/m6502-extract.js`,
        `bw-board/z80-extract.js`,
        `bw-board/i8086-extract.js`
    ]) {
        assert.ok(!beforeClass.includes(specifier), `${specifier} returned to the initial import graph`);
    }

    const wrapper = method('load (options)');
    assert.match(wrapper, /const pending = this\.loadDesigner\(options\);/,
        'the public load wrapper forwards its actual presentation options');
    const load = method('async loadDesigner ({explicit = false} = {})');
    const guard = 'if (!shouldLoadCircuitDesigner(';
    const at = load.indexOf(guard);
    assert.ok(at >= 0 && load.indexOf(guard, at + 1) === -1,
        'one actual presentation guard belongs to the designer loader');
    const condition = balancedFrom(load, at, '(', ')', 'designer admission');
    assert.ok(load.slice(at + 'if '.length + condition.length).trimStart().startsWith('return;'),
        'the designer loader returns immediately when presentation admission refuses');
    assert.ok(at < load.indexOf('import('),
        'presentation admission precedes every broad dynamic import');
    for (const specifier of [
        `bw-board`,
        `bw-board/m6502-extract.js`,
        `bw-board/z80-extract.js`,
        `bw-board/i8086-extract.js`,
        `bw-circuit-ui`
    ]) {
        // Containment, not co-presence: the specifier must sit INSIDE a dynamic
        // import with a chunk name, not merely somewhere in the same slice as one.
        const escaped = specifier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        assert.match(load, new RegExp(`import\\(/\\* webpackChunkName: "[^"]+" \\*/ '${escaped}'\\)`),
            `${specifier} is no longer dynamically owned by the guarded designer load`);
    }
    const wake = method('_circuitFileWake (e)');
    assert.match(wake, /this\.load\(\{explicit: true\}\)/,
        'a cold File-menu action must bypass presentation-only deferral');
    const starter = method('async loadStarterJourney (event)');
    assert.match(starter, /this\.load\(\{explicit: true\}\)/,
        'a circuit starter must bypass presentation-only deferral');
}

test('CircuitTab keeps broad circuit imports behind the guarded load boundary', () => {
    assertDesignerLoadBoundary(tabSource());
});

test('the actual load-boundary guard rejects missing admission, forwarding, imports and cold-entry options', () => {
    const source = tabSource();
    for (const [before, after] of [
        ['if (!shouldLoadCircuitDesigner({', 'if (!unreviewedDesignerAdmission({'],
        ['this.loadDesigner(options)', 'this.loadDesigner({explicit: true})'],
        ["import(/* webpackChunkName: \"bw-board\" */ 'bw-board/m6502-extract.js')", 'Promise.resolve({})'],
        ['this.load({explicit: true});', 'this.load({explicit: false});']
    ]) {
        const changed = source.replaceAll(before, after);
        assert.notEqual(changed, source);
        assert.throws(() => assertDesignerLoadBoundary(changed), assert.AssertionError);
    }
});

test('the hosted receipt rejects broad circuit chunks before its existing Circuit click', () => {
    const source = readFileSync(new URL('../scripts/bench-i8086-browser.mjs', import.meta.url), 'utf8');
    const mark = source.indexOf("await mark('circuit-open-request')");
    const click = source.indexOf("getByRole('tab', {name: /Circuit/}).click", mark);
    assert.ok(mark >= 0 && mark < click, 'the pre-Circuit boundary moved after the Circuit click');
    assert.match(source, /from: 0,[\s\S]*to: circuitOpenAt,[\s\S]*preCircuitResources/);
    assert.match(source, /bw-\(\?:board\|circuit-ui\)\\\.js/,
        'the browser gate no longer rejects both deferred named chunks');
});
