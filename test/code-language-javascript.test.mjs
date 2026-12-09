// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import provider from '../overlay/scratch-gui/src/lib/code-language-services/javascript.js';

const contextFor = (source, overrides = {}) => Object.freeze({source, sourceIdentity: 'lesson-js', revision: 1,
    language: 'javascript', runtime: 'javascript-console', profile: 'classic', environment: 'console', active: true,
    ...overrides});
const fixture = (text, overrides) => {
    const position = text.indexOf('¦');
    assert.ok(position >= 0);
    return {context: contextFor(text.replace('¦', ''), overrides), options: {position, explicit: true}};
};
const query = (operation, text, overrides) => {
    const {context, options} = fixture(text, overrides);
    return provider[operation](context, options);
};
const labels = text => query('completion', text)?.options.map(option => option.label) || [];

test('JavaScript provider declares the implemented five operations', () => {
    assert.equal(provider.id, 'javascript-console');
    assert.deepEqual(provider.capabilities, ['completion', 'hover', 'signature', 'outline', 'definition']);
    assert.ok(Object.isFrozen(provider));
});

test('completion replaces the actual member token and offers only qualified console APIs', () => {
    const {context, options} = fixture('console.lo¦g');
    const result = provider.completion(context, options);
    assert.deepEqual(result.options.map(option => option.label), ['log']);
    assert.equal(context.source.slice(result.from, result.to), 'log');
    assert.equal(result.options[0].detail, 'console.log(...values)');
    assert.deepEqual(labels('console.¦'), ['log', 'error', 'warn', 'info', 'debug']);
    assert.deepEqual(labels('Math.ma¦'), ['max']);
    assert.deepEqual(labels('arbitrary.¦'), []);
    assert.deepEqual(labels('arbitrary.console.¦'), []);
    for (const name of ['constructor', 'toString', '__proto__']) {
        assert.equal(query('completion', `${name}.¦`), null);
        assert.equal(query('hover', `${name}.lo¦g`), null);
        assert.equal(query('signature', `${name}.log(¦`), null);
    }
    assert.deepEqual(labels('console["lo¦"]'), []);
    assert.deepEqual(labels('console?.lo¦'), ['log']);
});

test('catalogue follows the selected execution profile and preserves async and replay semantics', () => {
    assert.equal(query('completion', 'codeRun.¦'), null);
    const owned = {profile: 'owned-console-v1'};
    assert.deepEqual(query('completion', 'codeRun.¦', owned).options.map(option => option.label),
        ['version', 'spawn', 'input', 'sleep']);
    assert.match(query('hover', 'in¦put', owned).text, /await input/);
    assert.match(query('hover', 'pro¦mpt', owned).text, /replaying.*Earlier code runs again/);
    assert.match(query('hover', 'codeRun.sle¦ep', owned).text, /Await.*owner finishes/);
    assert.match(query('hover', 'codeRun.spa¦wn', owned).text, /callback receives.*no join Promise/);
    assert.equal(query('definition', 'console.lo¦g'), null, 'external API does not invent an authored definition');
    assert.equal(query('hover', 'document¦'), null);
    assert.equal(query('hover', 'bwBoard¦'), null);
    assert.ok(!labels('¦').includes('document'));
});

test('local completion uses lexical scopes, including parameters and nested shadowing', () => {
    const source = 'const outer = 1; function first(param) { let inner = 2; { const block = 3; ¦ } } ' +
        'function second(other) { const sibling = 4; }';
    const found = labels(source);
    for (const name of ['outer', 'first', 'second', 'param', 'inner', 'block']) assert.ok(found.includes(name), name);
    for (const name of ['other', 'sibling']) assert.ok(!found.includes(name), name);
    assert.ok(!labels('function f(p) { let hidden = p; } hid¦').includes('hidden'));

    const {context, options} = fixture('let value = 1; function f(value) { return val¦ue; }');
    const definition = provider.definition(context, options);
    assert.equal(definition.from, context.source.indexOf('value)'));
    assert.equal(definition.kind, 'parameter');
    assert.equal(provider.completion(context, options).options.filter(option => option.label === 'value').length, 1);
});

test('block declarations stay local and var declarations belong to their function body', () => {
    const text = 'function f() { { var shared = 1; let hidden = 2; } ¦ }';
    assert.ok(labels(text).includes('shared'));
    assert.ok(!labels(text).includes('hidden'));
    assert.ok(!labels('function f() { var shared = 1; } sha¦').includes('shared'));
    const source = 'const name = 1; function f(value = na¦me) { var name = 2; }';
    assert.equal(query('definition', source).from, 6, 'body var is absent from the default-parameter environment');
});

test('declaration-site navigation does not jump to a later same-named parameter', () => {
    const {context, options} = fixture('function na¦me(name) { return name; }');
    assert.equal(provider.definition(context, options).from, context.source.indexOf('name'));
    assert.equal(provider.hover(context, options).signature, 'name(name)');
});

test('named function expressions and arrow parameters retain their own scopes and signatures', () => {
    const source = 'const alias = function inside(value) { return ins¦ide(value); };';
    assert.equal(query('definition', source).from, source.indexOf('inside'));
    assert.equal(query('definition', 'const alias = function inside(value) { return value; }; ins¦ide;'), null);
    assert.equal(query('signature', 'const sum = (left, right = 2) => left + right; sum(1, ¦').label,
        'sum(left, right = 2)');
    const {context, options} = fixture('const identity = async value => val¦ue;');
    assert.equal(provider.definition(context, options).from, context.source.indexOf('value'));
});

test('a closing body delimiter ends its scope at the exact end of the document', () => {
    for (const ending of [
        'function f(hidden) {}',
        'const alias = function inside(hidden) {}',
        'try {} catch (hidden) {}',
        'class A {}'
    ]) {
        const found = labels(`const outer = 1; ${ending}¦`);
        assert.ok(found.includes('outer'), ending);
        assert.ok(found.includes('Math'), ending);
        assert.ok(!found.includes('hidden'), ending);
        assert.ok(!found.includes('inside'), ending);
    }
    assert.ok(labels('const arrow = value => val¦').includes('value'),
        'an expression arrow remains usable at its incomplete expression end');
});

test('loop and catch bindings do not leak to following code', () => {
    assert.ok(labels('for (let index = 0; index < 3; index++) { ind¦ }').includes('index'));
    assert.ok(!labels('for (let index = 0; index < 3; index++) {} ind¦').includes('index'));
    assert.ok(labels('try {} catch (problem) { pro¦ }').includes('problem'));
    assert.ok(!labels('try {} catch (problem) {} pro¦').includes('problem'));
    for (const operator of ['in', 'of']) {
        assert.ok(labels(`for (let item ${operator} items) { it¦ }`).includes('item'));
        assert.ok(!labels(`for (let item ${operator} items) {} it¦`).includes('item'));
        assert.equal(query('completion', `for (const Math ${operator} items) { Math.¦ }`), null);
        assert.deepEqual(labels(`for (const Math ${operator} items) {} Math.ma¦`), ['max']);
        assert.equal(query('completion', `for (var Math ${operator} items) {} Math.¦`), null);
    }
});

test('shadowed API namespaces never supply builtin members or signatures', () => {
    for (const source of [
        'const console = {}; console.¦',
        'function f(Math) { Math.¦ }',
        'const codeRun = {}; codeRun.¦'
    ]) assert.equal(query('completion', source, {profile: 'owned-console-v1'}), null, source);
    assert.equal(query('hover', 'const Math = {}; Math.ma¦x'), null);
    assert.equal(query('signature', 'const console = {}; console.log(¦'), null);
    assert.equal(query('hover', 'function f(input) { inp¦ut }').signature, 'parameter input');
    assert.equal(query('signature', 'function f(input) { input(¦ }'), null);
});

test('destructuring suppresses misleading outer definitions and APIs without guessing patterns', () => {
    for (const source of [
        'const {Math} = other; Math.¦',
        'const {field: Math} = other; Math.¦',
        'const [Math] = other; Math.¦',
        'function f({Math}) { Math.¦ }',
        'function f([Math]) { Math.¦ }'
    ]) assert.equal(query('completion', source), null, source);
    assert.equal(query('definition', 'const item = 1; function f({item}) { it¦em; }'), null);
    assert.deepEqual(labels('const {Math: alias} = other; Math.ma¦'), ['max'], 'property keys are not local bindings');
    assert.equal(query('signature', 'function f({item}) {} f(¦'), null, 'unsupported parameter forms have no invented signature');
});

test('comments, strings, property keys and arbitrary member names are not local definitions', () => {
    const header = 'const value = 1; // function fake() {}\nconst text = "function imaginary() {}";\n';
    assert.deepEqual(provider.outline(contextFor(header)).map(row => row.name), ['value', 'text']);
    for (const suffix of ['// val¦ue', '/* val¦ue */', '"val¦ue"', '`val¦ue`', '/val¦ue/',
        'object.val¦ue', '({val¦ue: 2})']) {
        assert.equal(query('definition', header + suffix), null, suffix);
        assert.equal(query('hover', header + suffix), null, suffix);
        assert.equal(query('completion', header + suffix), null, suffix);
    }
    assert.equal(query('definition', header + '`text ${val¦ue}`').name, 'value');
});

test('outline uses actual declaration name ranges and excludes parameter/property names', () => {
    const source = 'const greeting = "😀";\r\nfunction greet(name, suffix, times) {\n' +
        '  let count = times; function inner(local) { return local; }\n}\nconst object = {field: 1};';
    const outline = provider.outline(contextFor(source));
    assert.deepEqual(outline.map(row => row.name), ['greeting', 'greet', 'count', 'inner', 'object']);
    for (const row of outline) assert.equal(source.slice(row.from, row.to), row.name);
    assert.deepEqual(outline.map(row => row.depth), [0, 0, 1, 1, 0]);
    assert.equal(outline[1].detail, 'greet(name, suffix, times)');
});

test('signature help counts only commas in the active argument list', () => {
    const header = 'function greet(name, suffix, times) {} ';
    const third = query('signature', header + 'greet("hello", Math.max(1, 2), ¦');
    assert.equal(third.label, 'greet(name, suffix, times)');
    assert.equal(third.activeParameter, 2);
    assert.deepEqual(third.parameters, ['name', 'suffix', 'times']);
    assert.equal(query('signature', header + 'greet({a: 1, b: 2}, [1, 2], ¦').activeParameter, 2);
    assert.equal(query('signature', header + 'greet("a,b", /x,y/, ¦').activeParameter, 2);
    assert.equal(query('signature', header + 'greet(`a,b${Math.max(1,2)}`, [1,2], ¦').activeParameter, 2);
    assert.equal(query('signature', header + 'greet(1, /* comma, */ ¦').activeParameter, 1);
    const inner = query('signature', header + 'greet(1, Math.pow(2, ¦), 3)');
    assert.equal(inner.label, 'Math.pow(base, exponent)');
    assert.equal(inner.activeParameter, 1);
    assert.equal(query('signature', header + 'greet(1, unknown(¦), 3)'), null);
    assert.equal(query('signature', header + 'greet(1, 2, 3)¦'), null);
});

test('rest and zero-argument signatures keep the active parameter bounded', () => {
    assert.equal(query('signature', 'console.log(1, 2, 3, ¦').activeParameter, 0);
    assert.equal(query('signature', 'Math.random(¦').activeParameter, 0);
    assert.deepEqual(query('signature', 'Math.random(¦').parameters, []);
    const signature = query('signature', 'function f(first, ...remaining) {} f(1,2,3,¦');
    assert.equal(signature.activeParameter, 1);
    assert.deepEqual(signature.parameters, ['first', '...remaining']);
});

test('incomplete code remains useful without promoting a missing declaration or parameter', () => {
    assert.deepEqual(labels('const value = 1; function f(item) { val¦'), ['value']);
    assert.deepEqual(provider.outline(contextFor('const = ; function () {}')).map(row => row.name), []);
    assert.equal(query('signature', 'function f(first, {) {} f(¦'), null);
    assert.equal(query('completion', 'const text = "console.lo¦'), null);
    assert.equal(query('hover', 'function f(Math) { Math.lo¦g('), null);
});

test('duplicate declarations withhold ambiguous lexical answers instead of selecting an arbitrary one', () => {
    assert.equal(query('definition', 'var value = 1; var value = 2; val¦ue'), null);
    assert.ok(!labels('var value = 1; var value = 2; val¦').includes('value'));
    assert.equal(query('completion', 'var Math = 1; var Math = 2; Math.¦'), null);
});

test('class bodies and dynamic with scopes never invent outer or runtime bindings', () => {
    assert.equal(query('completion', 'const outer = 1; class A { method() { ¦ } }'), null);
    assert.equal(query('definition', 'const outer = 1; class A { method() { out¦er } }'), null);
    assert.equal(query('hover', 'class A { method() { Math.ma¦x } }'), null);
    assert.equal(query('completion', 'class A { static { var leaked = 1; } } lea¦').options.length, 0);
    assert.deepEqual(provider.outline(contextFor('class A { static { var leaked = 1; } method(hidden) {} }'))
        .map(row => row.name), ['A']);
    assert.equal(query('completion', 'with (object) {} Math.¦'), null);
    assert.equal(query('completion', 'eval("var Math = {}"); Math.¦'), null);
    assert.equal(query('completion', 'class X extends (function(Math) { return Math.ma¦x; })() {}'), null);
    assert.equal(query('completion',
        'const C = class extends (function(console) { console.lo¦g(); return Object; })() {}'), null);
    assert.equal(query('definition', 'const outer = 1; class X extends (function() { return out¦er; })() {}'), null);
});

test('Unicode names and escaped shadows retain UTF-16 locations', () => {
    const {context, options} = fixture('const face = "😀"; const grüße = 1; grü¦ße');
    const definition = provider.definition(context, options);
    assert.equal(context.source.slice(definition.from, definition.to), 'grüße');
    assert.equal(definition.from, context.source.indexOf('grüße'));
    assert.equal(query('completion', String.raw`const \u004dath = {}; Math.¦`), null);
});

test('provider refuses unsupported context, invalid offsets and inactive editor requests', () => {
    const text = 'console.lo¦g';
    for (const overrides of [{language: 'python'}, {runtime: 'browser'}, {profile: 'future'}, {active: false}]) {
        const {context, options} = fixture(text, overrides);
        for (const operation of ['completion', 'hover', 'definition', 'signature'])
            assert.equal(provider[operation](context, options), null, operation);
        assert.deepEqual(provider.outline(context), []);
    }
    for (const position of [-1, 1.5, Infinity, NaN, 20])
        assert.equal(provider.completion(contextFor('console.log'), {position, explicit: true}), null);
});

test('static module declarations fail closed instead of dropping imported shadows', () => {
    for (const source of [
        'import {Math} from "./other.js"; Math.ma¦',
        'import Math from "./other.js"; Math.ma¦',
        'import * as console from "./other.js"; console.lo¦',
        'export const other = 1; Math.ma¦'
    ]) {
        const {context, options} = fixture(source);
        assert.equal(provider.completion(context, options), null, source);
        assert.equal(provider.hover(context, options), null, source);
        assert.deepEqual(provider.outline(context), [], source);
    }
});

test('analysis caps fail closed rather than exposing partial scope information', () => {
    const tooLong = 'const Math = {}; ' + ' '.repeat(262144) + 'Math.';
    const tooDeep = 'const outer = 1; ' + '{'.repeat(170) + 'const Math = {}; Math.' + '}'.repeat(170);
    const tooManyBindings = Array.from({length: 4100}, (_value, index) => `let v${index};`).join('') + 'Math.';
    const tooManyNodes = '0;'.repeat(24000) + 'Math.';
    for (const source of [tooLong, tooDeep, tooManyBindings, tooManyNodes]) {
        const context = contextFor(source);
        assert.equal(provider.completion(context, {position: source.lastIndexOf('Math.') + 5, explicit: true}), null);
        assert.deepEqual(provider.outline(context), []);
    }
});

test('a later snapshot is indexed independently and returned values cannot mutate cached symbol state', () => {
    const first = contextFor('const oldName = 1; oldName;');
    const next = contextFor('const nextName = 1; nextName;', {revision: 2});
    const firstOutline = provider.outline(first);
    firstOutline[0].name = 'forged';
    assert.equal(provider.outline(first)[0].name, 'oldName');
    assert.equal(provider.outline(next)[0].name, 'nextName');
    const signatureContext = contextFor('function f(a, b) {} f(1, ');
    provider.signature(signatureContext, {position: signatureContext.source.length}).parameters[0] = 'forged';
    assert.deepEqual(provider.signature(signatureContext, {position: signatureContext.source.length}).parameters, ['a', 'b']);
});
