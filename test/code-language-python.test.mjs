// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {Worker} from 'node:worker_threads';
import test from 'node:test';
import provider from '../overlay/scratch-gui/src/lib/code-language-services/python.js';
import {createPythonWorkerSource} from '../overlay/scratch-gui/src/lib/code-execution-workers.js';

const contextFor = (source, overrides = {}) => Object.freeze({source, sourceIdentity: 'lesson-python', revision: 1,
    language: 'python', runtime: 'skulpt', profile: 'skulpt', environment: 'console', active: true, ...overrides});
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

test('Python provider declares the implemented five operations for the Skulpt profile', () => {
    assert.equal(provider.id, 'python-skulpt');
    assert.deepEqual(provider.capabilities, ['completion', 'hover', 'signature', 'outline', 'definition']);
    assert.ok(Object.isFrozen(provider));
    assert.ok(Object.isFrozen(provider.capabilities));
});

test('built-in completion replaces the complete token and describes console input/output', () => {
    const {context, options} = fixture('pri¦nt');
    const result = provider.completion(context, options);
    assert.deepEqual(result.options.map(option => option.label), ['print']);
    assert.equal(context.source.slice(result.from, result.to), 'print');
    assert.match(result.options[0].detail, /^print\(\*objects/);
    assert.match(query('hover', 'in¦put').text, /this run’s console input/);
    assert.equal(query('definition', 'pri¦nt'), null);
    for (const name of ['console', 'Math', 'codeRun', 'machine', 'microbit', 'document']) {
        assert.ok(!labels('¦').includes(name), name);
    }
});

test('function scopes include local parameters and bindings without leaking sibling locals', () => {
    const source = 'outer = 1\ndef first(param):\n    local = 2\n    if param:\n        branch = 3\n    ¦\n' +
        'def second(other):\n    sibling = 4\n';
    const found = labels(source);
    for (const name of ['outer', 'first', 'second', 'param', 'local', 'branch']) assert.ok(found.includes(name), name);
    for (const name of ['other', 'sibling']) assert.ok(!found.includes(name), name);
    assert.ok(!labels('def f(hidden):\n    local = hidden\nloc¦').includes('local'));
    assert.ok(!labels('def f(hidden):\n    local = hidden\nhid¦').includes('hidden'));
});

test('nested parameters shadow outer names and go to their own physical source ranges', () => {
    const {context, options} = fixture('value = 1\ndef outer(value):\n    def inner(value):\n        return val¦ue\n');
    const def = provider.definition(context, options);
    assert.equal(def.from, context.source.indexOf('value):', context.source.indexOf('def inner')));
    assert.equal(def.kind, 'parameter');
    assert.equal(provider.hover(context, options).signature, 'parameter value');
    assert.equal(provider.completion(context, options).options.filter(option => option.label === 'value').length, 1);
});

test('later assignments shadow built-ins throughout a function instead of leaking built-in help', () => {
    const source = 'def f():\n    len(¦)\n    len = other\n';
    assert.equal(query('signature', source), null);
    assert.equal(query('hover', 'def f():\n    le¦n([])\n    len = other\n').signature, 'variable len');
    assert.equal(query('definition', 'def f():\n    le¦n([])\n    len = other\n').from, 25);
    assert.equal(query('signature', 'def f(input):\n    input(¦)\n'), null);
});

test('Python 3 print bindings retain original names, literals and Unicode offsets with the legacy grammar', () => {
    const source = 'print = custom\nprInt = other\nπprint = 2\nimprint = 3\n';
    assert.deepEqual(provider.outline(contextFor(source)).map(row => row.name), ['print', 'prInt', 'πprint', 'imprint']);
    assert.equal(query('definition', source + 'pri¦nt').from, 0);
    assert.equal(query('definition', source + 'prI¦nt').from, source.indexOf('prInt'));
    assert.equal(query('definition', source + 'πpr¦int').from, source.indexOf('πprint'));
    assert.equal(query('signature', source + 'print(¦'), null);
    assert.equal(query('definition', 'def f(print):\n    pri¦nt').from, 6);
    assert.equal(query('signature', 'def f(value="print  prInt"):\n    pass\nf(¦').label,
        'f(value="print  prInt")');
    const context = contextFor('print("imprint πprint")');
    provider.outline(context);
    assert.equal(context.source, 'print("imprint πprint")');
});

test('defaults and annotations use enclosing scope and are never mistaken for parameters', () => {
    const source = 'value = 1\ndef f(parameter=val¦ue):\n    value = 2\n    return parameter\n';
    assert.equal(query('definition', source).from, 0);
    const found = labels('outer = 1\ndef f(param=outer, typed: int=2):\n    ¦');
    assert.ok(found.includes('param'));
    assert.ok(found.includes('typed'));
    assert.equal(query('definition', 'outer = 1\ndef f(param=outer):\n    return out¦er\n').from, 0);
    assert.equal(query('hover', 'def f(param=outer):\n    ou¦ter\n'), null,
        'an unresolved default expression does not introduce a parameter');
    assert.equal(query('signature', 'def f(param=outer, typed: int=2):\n    pass\nf(¦').label,
        'f(param=outer, typed: int=2)');
});

test('function declaration names do not resolve to a same-named parameter', () => {
    assert.equal(query('definition', 'def na¦me(name):\n    return name\n').from, 4);
    assert.equal(query('hover', 'def na¦me(name):\n    return name\n').signature, 'name(name)');
});

test('assignment, tuple unpacking and chained bindings use their first lexical binding', () => {
    const source = 'a, (b, c) = values\nleft = right = 42\na += 1\na = 4\n¦';
    for (const name of ['a', 'b', 'c', 'left', 'right']) assert.ok(labels(source).includes(name), name);
    assert.equal(query('definition', 'total = 0\nfor item in items:\n    total += item\ntot¦al').from, 0);
    const outline = provider.outline(contextFor(source.replace('¦', '')));
    assert.equal(outline.filter(row => row.name === 'a').length, 1);
    assert.equal(query('hover', 'object.field = 1\nfie¦ld'), null);
    assert.equal(query('hover', 'object[index] = 1\nind¦ex'), null);
    assert.equal(query('signature', 'head, *len = values\nlen(¦'), null);
    assert.equal(query('signature', '[head, *print] = values\nprint(¦'), null);
    assert.equal(query('signature', 'len: int = 2\nlen(¦'), null);
});

test('for, with and exception bindings belong to their Python function rather than a block', () => {
    const source = 'def f():\n    for item in values:\n        pass\n    with resource as handle:\n        pass\n' +
        '    try:\n        pass\n    except Error as problem:\n        pass\n    ¦';
    for (const name of ['item', 'handle', 'problem']) assert.ok(labels(source).includes(name), name);
    for (const name of ['item', 'handle', 'problem']) assert.ok(!labels(source.replace('    ¦', '¦')).includes(name), name);
});

test('indented and dedented blank lines at EOF choose the intended function scope', () => {
    assert.ok(labels('def f(hidden):\n    ¦').includes('hidden'));
    assert.ok(labels('def f(hidden):\n    pass\n    ¦').includes('hidden'));
    assert.ok(!labels('def f(hidden):\n    pass\n¦').includes('hidden'));
    assert.ok(labels('def f(hidden):\n    pass\n  ¦').includes('hidden'),
        'an indented incomplete line remains in the recovering body');
    const nested = 'def outer(first):\n    def inner(second):\n        pass\n    ¦';
    assert.ok(labels(nested).includes('first'));
    assert.ok(!labels(nested).includes('second'));
});

test('import aliases have local navigation without guessing module contents or imported signatures', () => {
    const source = 'import os.path\nimport math as maths\nfrom math import (sin as wave, cos)\n¦';
    const found = labels(source);
    for (const name of ['os', 'maths', 'wave', 'cos']) assert.ok(found.includes(name), name);
    for (const name of ['path', 'math', 'sin']) assert.ok(!found.includes(name), name);
    assert.equal(query('definition', 'from math import sin as wave\nwa¦ve').from, 24);
    assert.match(query('hover', 'import math\nma¦th').text, /Module contents are not resolved/);
    assert.equal(query('signature', 'from other import len\nlen(¦'), null);
    assert.equal(query('completion', 'import math\nmath.¦'), null);
    assert.equal(query('definition', 'import math\nmath.sq¦rt'), null);
    assert.equal(query('hover', 'import oth¦er as alias'), null);
    assert.equal(query('completion', 'from other import *\nlen¦'), null);
});

test('comments, strings, f-strings, attribute properties and keyword labels are not references', () => {
    const header = 'value = 1\n';
    for (const tail of ['# val¦ue', '"val¦ue"', "'''val¦ue'''", "f'{val¦ue}'", 'object.val¦ue',
        'object.¦', 'unknown(value¦=2)']) {
        for (const operation of ['completion', 'hover', 'definition']) {
            assert.equal(query(operation, header + tail), null, `${operation}: ${tail}`);
        }
    }
    assert.equal(query('completion', '"unterminated pri¦'), null);
    assert.equal(query('completion', '# pri¦'), null);
    assert.equal(query('definition', header + 'value¦[0]').from, 0, 'a receiver is still a variable reference');
});

test('outline contains real names and UTF-16 ranges, excludes parameters and preserves nesting', () => {
    const source = 'greeting = "😀"\r\ndef greet(name, suffix, times):\r\n    count = times\r\n' +
        '    def inner(local):\r\n        return local\r\nπ = 3\r\n';
    const outline = provider.outline(contextFor(source));
    assert.deepEqual(outline.map(row => row.name), ['greeting', 'greet', 'count', 'inner', 'π']);
    assert.deepEqual(outline.map(row => row.depth), [0, 0, 1, 1, 0]);
    for (const row of outline) assert.equal(source.slice(row.from, row.to), row.name);
    assert.equal(outline[1].detail, 'greet(name, suffix, times)');
    assert.equal(query('definition', source + 'π¦').from, source.indexOf('π'));
});

test('signature help counts commas at the active call depth and leaves unknown inner calls alone', () => {
    const header = 'def greet(name, suffix, times):\n    pass\n';
    const third = query('signature', header + "greet('hello', str(len([1, 2])), ¦");
    assert.equal(third.label, 'greet(name, suffix, times)');
    assert.equal(third.activeParameter, 2);
    assert.deepEqual(third.parameters, ['name', 'suffix', 'times']);
    for (const args of ['{"a": 1, "b": 2}, [1, 2], ¦', '"a,b", (1, 2), ¦']) {
        assert.equal(query('signature', header + `greet(${args}`).activeParameter, 2);
    }
    assert.equal(query('signature', header + 'greet(1, unknown(¦), 3)'), null);
    assert.equal(query('signature', header + 'greet(1, len(¦), 3)').label, 'len(object)');
    assert.equal(query('signature', header + 'greet(1, 2, 3)¦'), null);
    assert.equal(query('signature', header + 'greet("text"¦').activeParameter, 0);
});

test('signature help maps named arguments and keeps variadic and zero-parameter calls bounded', () => {
    const header = 'def f(first, second=2, *remaining, **keywords):\n    pass\n';
    assert.equal(query('signature', header + 'f(second=2, first=¦').activeParameter, 0);
    assert.equal(query('signature', header + 'f(first=1, second=¦').activeParameter, 1);
    assert.equal(query('signature', header + 'f(1, 2, 3, 4, ¦').activeParameter, 2);
    assert.equal(query('signature', header + 'f(extra=¦').activeParameter, 3);
    assert.equal(query('signature', 'print("a", sep=¦').activeParameter, 1);
    assert.equal(query('signature', 'def f():\n    pass\nf(¦').activeParameter, 0);
    assert.deepEqual(query('signature', 'def f():\n    pass\nf(¦').parameters, []);
    assert.equal(query('signature', 'def f(first):\n    pass\nf(unknown=¦'), null);
    const keywordOnly = 'def f(first, *, enabled=False):\n    pass\n';
    assert.equal(query('signature', keywordOnly + 'f(1, enabled=¦').label, 'f(first, *, enabled=False)');
    assert.equal(query('signature', keywordOnly + 'f(1, enabled=¦').activeParameter, 1);
    assert.equal(provider.outline(contextFor(keywordOnly))[0].detail, 'f(first, *, enabled=False)');
    assert.equal(query('signature', header + 'f(*values, ¦'), null);
    assert.equal(query('signature', header + 'f(*values, second=¦').activeParameter, 1);
});

test('range signatures choose the actual argument shape, including later arguments and a trailing comma', () => {
    assert.deepEqual(query('signature', 'range(¦').parameters, ['stop']);
    assert.deepEqual(query('signature', 'range(1¦)').parameters, ['stop']);
    assert.deepEqual(query('signature', 'range(1¦,)').parameters, ['stop']);
    assert.equal(query('signature', 'range(1, ¦').label, 'range(start, stop, step=1)');
    assert.equal(query('signature', 'range(1, ¦').activeParameter, 1);
    assert.equal(query('signature', 'range(1¦, 4)').label, 'range(start, stop, step=1)');
    assert.equal(query('signature', 'range(1, 4, ¦)').activeParameter, 2);
});

test('rebinding a function or builtin suppresses a stale callable signature', () => {
    assert.equal(query('signature', 'def f(first):\n    pass\nf = other\nf(¦'), null);
    assert.equal(query('signature', 'len = other\nlen(¦'), null);
    assert.equal(query('signature', 'from other import input\ninput(¦'), null);
    assert.equal(query('signature', 'def f(first):\n    pass\ndef f(second):\n    pass\nf(¦'), null);
    assert.equal(query('definition', 'def f(first):\n    pass\nf = other\nf¦').from, 4);
    assert.equal(query('signature', '@decorator\ndef f(first):\n    pass\nf(¦'), null);
});

test('class, lambda and comprehension scopes withhold answers without leaking their bindings', () => {
    for (const source of [
        'outer = 1\nclass C:\n    out¦er',
        'outer = 1\nclass C:\n    def f(self):\n        out¦er',
        'outer = 1\n(lambda outer: out¦er)',
        'outer = 1\n[outer¦ for outer in values]',
        'outer = 1\nlist(outer¦ for outer in values)'
    ]) for (const operation of ['completion', 'hover', 'definition']) assert.equal(query(operation, source), null, source);
    assert.ok(!labels('[leaked for leaked in values]\nlea¦').includes('leaked'));
    assert.ok(!labels('class C:\n    leaked = 1\nlea¦').includes('leaked'));
    assert.deepEqual(provider.outline(contextFor('class C:\n    field = 1\n    def method(self):\n        pass\n'))
        .map(row => row.name), ['C']);
    assert.ok(labels('class C:\n    pass\n¦').includes('print'));
    assert.ok(labels('[value for value in values]¦').includes('print'));
    assert.ok(labels('list(value for value in values)¦').includes('print'));
});

test('global/nonlocal and dynamic scopes never fall through to a misleading outer binding', () => {
    for (const source of [
        'value = 1\ndef f():\n    global value\n    val¦ue',
        'value = 1\ndef f():\n    nonlocal value\n    val¦ue',
        'exec("len = custom")\nlen¦',
        'globals()["len"] = custom\nlen¦',
        'len = 1\n[eval("len") for x in []]\nlen¦',
        '[(len := x) for x in []]\nlen¦'
    ]) for (const operation of ['completion', 'hover', 'definition']) assert.equal(query(operation, source), null, source);
    assert.ok(labels('def f():\n    global unknown\n    pass\npri¦').includes('print'),
        'an opaque function does not disable unrelated module references');
});

test('annotation-only and deleted bindings do not acquire a guessed runtime declaration', () => {
    assert.equal(query('hover', 'len: int\nle¦n'), null);
    assert.equal(query('signature', 'len: int\nlen(¦'), null);
    assert.equal(query('definition', 'value = 1\ndel value\nval¦ue'), null);
});

test('incomplete code remains useful, while malformed parameters have no callable signature', () => {
    assert.deepEqual(labels('value = 1\ndef f(item):\n    val¦'), ['value']);
    assert.deepEqual(labels('pri¦'), ['print']);
    assert.equal(query('signature', 'def f(first,,second):\n    pass\nf(¦'), null);
    assert.deepEqual(provider.outline(contextFor('def (): pass\n')).map(row => row.name), []);
});

test('provider rejects other runtime profiles, inactive contexts and invalid source positions', () => {
    for (const overrides of [{language: 'micropython'}, {language: 'javascript'}, {runtime: 'pico-micropython'},
        {runtime: 'javascript-console'}, {profile: 'classic'}, {active: false}]) {
        for (const operation of ['completion', 'hover', 'definition', 'signature']) {
            assert.equal(query(operation, 'pri¦nt', overrides), null);
        }
        assert.deepEqual(provider.outline(contextFor('value=1', overrides)), []);
    }
    for (const position of [-1, 1.5, 50, NaN, '1']) {
        assert.equal(provider.completion(contextFor('print'), {position, explicit: true}), null);
    }
});

test('resource bounds withhold all partial lexical results', () => {
    const long = 'x=1\n'.repeat(70000);
    assert.deepEqual(provider.outline(contextFor(long)), []);
    assert.equal(provider.completion(contextFor(long), {position: long.length, explicit: true}), null);
    const bindings = Array.from({length: 4100}, (_, i) => `name${i}=0`).join('\n');
    assert.deepEqual(provider.outline(contextFor(bindings)), []);
    const deep = `${'('.repeat(180)}value${')'.repeat(180)}`;
    assert.deepEqual(provider.outline(contextFor('value=1\n' + deep)), []);
});

test('different snapshots are independent and returned locations cannot mutate the cache', () => {
    const context = contextFor('answer=42\nanswer');
    const first = provider.outline(context);
    first[0].name = 'corrupted';
    assert.equal(provider.outline(context)[0].name, 'answer');
    const callable = contextFor('def f(first):\n    pass\nf(');
    const reply = provider.signature(callable, {position: callable.source.length});
    assert.ok(reply);
    reply.parameters[0] = 'corrupted';
    assert.equal(provider.signature(callable, {position: callable.source.length}).parameters[0], 'first');
    assert.deepEqual(provider.outline(contextFor('replacement=42')).map(row => row.name), ['replacement']);
});

// Exercise the exact packaged runtime via the production worker, rather than
// trusting a generic Python documentation catalogue or mocking its built-ins.
test('the builtin catalogue executes in the locked Skulpt console including asynchronous input', async () => {
    const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
    const sources = {core: readFileSync(requireGui.resolve('skulpt/dist/skulpt.min.js'), 'utf8'),
        stdlib: readFileSync(requireGui.resolve('skulpt/dist/skulpt-stdlib.js'), 'utf8')};
    const worker = new Worker(`const {parentPort} = require('node:worker_threads');
        globalThis.self = globalThis;
        globalThis.postMessage = value => parentPort.postMessage(value);
        ${createPythonWorkerSource(sources)}
        parentPort.on('message', data => self.onmessage({data}));`, {eval: true, execArgv: []});
    const code = [
        'print("a", "b", sep="-", end="!")',
        'print(input("name?"))',
        'print(len([1,2]), list(range(3)), list(range(2,7,2)))',
        'print(abs(-3), round(1.25, 1), sum([1,2], 4), min(3,1), max([1,3]))',
        'print(str(42), int("10", 2), float("1.5"), bool(1), list((1,2)), tuple([1,2]))',
        'print(list(enumerate(["x"], start=3)), sorted([3,1,2], reverse=True))',
        'print(sorted([-3,1,-2], key=abs))'
    ].join('\n');
    let output = '';
    try {
        await new Promise((resolve, reject) => {
            const timer = setTimeout(() => reject(new Error('packaged Python catalogue run timed out')), 10000);
            worker.once('error', error => { clearTimeout(timer); reject(error); });
            worker.on('message', message => {
                if (message.type === 'out') output += message.text;
                else if (message.type === 'input') {
                    worker.postMessage({type: 'input-reply', runId: 'catalogue', requestId: message.requestId, value: 'Ada'});
                } else if (message.type === 'done') { clearTimeout(timer); resolve(); }
                else if (message.type !== 'output-reset') { clearTimeout(timer); reject(new Error(JSON.stringify(message))); }
            });
            worker.postMessage({type: 'run', runId: 'catalogue', code, maxOutputChars: 65536});
        });
    } finally { await worker.terminate(); }
    assert.equal(output, 'a-b!Ada\n2 [0, 1, 2] [2, 4, 6]\n3 1.2 7 1 3\n42 2 1.5 True [1, 2] (1, 2)\n' +
        "[(3, 'x')] [3, 2, 1]\n[1, -2, -3]\n");
});
