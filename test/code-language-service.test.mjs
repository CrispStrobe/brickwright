// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {CodeLanguageServiceSession, codeLanguageCapabilities, loadCodeLanguageProvider}
    from '../overlay/scratch-gui/src/lib/code-language-service.js';

const source = 'const answer = 42;\nanswer;';
const context = {sourceIdentity: 'document:1', revision: 1, source, language: 'javascript',
    runtime: 'javascript-console', profile: 'classic', environment: 'console', active: true};
const deferred = () => {
    let resolve, reject;
    const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
    return {promise, resolve, reject};
};
const symbol = {from: 6, to: 12, name: 'answer', kind: 'constant'};
const provider = overrides => ({id: 'test-local', capabilities: ['definition', 'outline', 'completion'],
    definition: () => symbol, outline: () => [symbol],
    completion: () => ({from: 19, to: 25, options: [{label: 'answer', type: 'constant'}]}), ...overrides});

test('only the qualified language/runtime profiles advertise a local provider', async () => {
    assert.deepEqual(codeLanguageCapabilities(context), ['completion', 'hover', 'signature', 'outline', 'definition']);
    assert.equal(codeLanguageCapabilities({...context, profile: 'owned-console-v1'}).length, 5);
    for (const patch of [{language: 'python'}, {language: 'makecode'}, {runtime: 'dojs'}, {runtime: null},
        {profile: 'future-runtime'}, {active: false}]) {
        assert.deepEqual(codeLanguageCapabilities({...context, ...patch}), []);
        assert.equal(await loadCodeLanguageProvider({...context, ...patch}), null);
    }
});

test('Python capabilities require the Skulpt runtime and its selected profile', async () => {
    const python = {...context, language: 'python', runtime: 'skulpt', profile: 'skulpt'};
    assert.deepEqual(codeLanguageCapabilities(python), codeLanguageCapabilities(context));
    for (const patch of [{language: 'micropython'}, {runtime: 'pico-micropython'},
        {runtime: 'microbit-micropython'}, {runtime: 'javascript-console'}, {runtime: null},
        {profile: 'pico-usb'}, {profile: 'classic'}, {profile: 'future-profile'}, {active: false}]) {
        assert.deepEqual(codeLanguageCapabilities({...python, ...patch}), []);
        assert.equal(await loadCodeLanguageProvider({...python, ...patch}), null);
    }
});

test('the real lazy registry keeps JavaScript and Python providers separate and reuses their packaged modules', async () => {
    const python = {...context, language: 'python', runtime: 'skulpt', profile: 'skulpt'};
    const jsLoading = loadCodeLanguageProvider(context);
    const pyLoading = loadCodeLanguageProvider(python);
    assert.notEqual(jsLoading, pyLoading);
    const [javascriptProvider, pythonProvider] = await Promise.all([jsLoading, pyLoading]);
    assert.equal(javascriptProvider.id, 'javascript-console');
    assert.equal(pythonProvider.id, 'python-skulpt');
    assert.deepEqual(javascriptProvider.capabilities, codeLanguageCapabilities(context));
    assert.deepEqual(pythonProvider.capabilities, codeLanguageCapabilities(python));
    assert.equal(await loadCodeLanguageProvider({...context, profile: 'owned-console-v1'}), javascriptProvider);
    assert.equal(await loadCodeLanguageProvider(python), pythonProvider);
});

test('navigation belongs to the exact snapshot and cannot survive an edit followed by undo', async () => {
    const session = new CodeLanguageServiceSession({loadProvider: async () => provider()});
    assert.equal(session.update(context), true);
    const reply = await session.request('definition', {position: source.length - 2});
    assert.ok(session.isCurrent(reply));
    assert.deepEqual(reply.value, symbol);
    assert.ok(Object.isFrozen(reply.context));
    assert.ok(Object.isFrozen(reply.value));
    assert.equal(session.update({...context}), false, 'a React rerender does not invalidate this revision');
    assert.ok(session.isCurrent(reply));
    session.update({...context, revision: 2, source: `${source}\n`});
    session.update({...context, revision: 3});
    assert.equal(session.isCurrent(reply), false, 'identical text after undo still has a newer revision');
    assert.equal(session.isCurrent({...reply}), false, 'a copied envelope is not a request-owned location');
});

test('late provider loads cannot run against a replacement document or runtime', async () => {
    for (const patch of [{sourceIdentity: 'second-document'}, {profile: 'owned-console-v1'},
        {environment: 'different-target'}, {language: 'python'}, {runtime: 'dojs'}, {active: false}]) {
        const loading = deferred();
        let calls = 0;
        const session = new CodeLanguageServiceSession({loadProvider: () => loading.promise});
        session.update(context);
        const pending = session.request('definition', {position: 20});
        session.update({...context, ...patch});
        loading.resolve(provider({definition: () => { calls++; return symbol; }}));
        assert.equal(await pending, null);
        assert.equal(calls, 0, `the old provider must not inspect the new ${JSON.stringify(patch)}`);
    }
});

test('superseding a request aborts only that operation and rejects out-of-order results', async () => {
    const first = deferred(), second = deferred();
    const signals = [];
    const session = new CodeLanguageServiceSession({loadProvider: async () => provider({
        definition: (_context, options) => {
            signals.push(options.signal);
            return signals.length === 1 ? first.promise : second.promise;
        }
    })});
    session.update(context);
    const outline = await session.request('outline');
    const earlier = session.request('definition', {position: 19});
    await Promise.resolve();
    const later = session.request('definition', {position: 20});
    await Promise.resolve();
    assert.equal(signals[0].aborted, true);
    second.resolve(symbol);
    const current = await later;
    first.resolve({...symbol, from: 0, to: 5});
    assert.equal(await earlier, null);
    assert.ok(session.isCurrent(current));
    assert.ok(session.isCurrent(outline), 'definition requests do not invalidate the outline');
});

test('capabilities are enforced even when a provider has an undeclared method', async () => {
    let calls = 0;
    const session = new CodeLanguageServiceSession({loadProvider: async () => provider({
        capabilities: ['outline'], definition: () => { calls++; return symbol; }
    })});
    session.update(context);
    assert.equal(await session.request('definition', {position: 20}), null);
    assert.equal(await session.request('__proto__'), null);
    assert.equal(await session.request('outline') instanceof Object, true);
    assert.equal(calls, 0);
});

test('invalid producer locations are unavailable instead of navigating to a clamped position', async () => {
    for (const location of [{from: -1, to: 2}, {from: 2, to: source.length + 1}, {from: 8, to: 2},
        {from: 1.5, to: 2}, {from: 0, to: Infinity}]) {
        const session = new CodeLanguageServiceSession({loadProvider: async () => provider({definition: () => location})});
        session.update(context);
        assert.equal(await session.request('definition', {position: 20}), null);
    }
});

test('out-of-range requests never call the provider and completion callbacks stay outside the protocol', async () => {
    let calls = 0;
    const session = new CodeLanguageServiceSession({loadProvider: async () => {
        calls++;
        return provider({completion: () => ({from: 0, to: 0,
            options: [{label: 'safe', apply: () => assert.fail('must never execute'), info: () => 'HTML'}]})});
    }});
    session.update(context);
    for (const position of [-1, 0.5, source.length + 1, '1', NaN]) {
        assert.equal(await session.request('completion', {position}), null);
    }
    assert.equal(calls, 0);
    const reply = await session.request('completion', {position: 0});
    assert.equal(reply.value.options[0].apply, undefined);
    assert.equal(reply.value.options[0].info, '');
});

test('provider failures keep the editor usable and a later request can retry', async () => {
    const errors = [];
    let attempts = 0;
    const session = new CodeLanguageServiceSession({loadProvider: async () => {
        if (++attempts === 1) throw new Error('optional chunk unavailable');
        return provider();
    }, onError: (error, operation) => errors.push([error.message, operation])});
    session.update(context);
    assert.equal(await session.request('outline'), null);
    assert.deepEqual(errors, [['optional chunk unavailable', 'outline']]);
    assert.deepEqual((await session.request('outline')).value.map(row => row.name), ['answer']);
});

test('late failures are silent, and hiding/disposal rejects existing and pending results', async () => {
    const loading = deferred();
    const errors = [];
    const session = new CodeLanguageServiceSession({loadProvider: () => loading.promise,
        onError: error => errors.push(error)});
    session.update(context);
    const pending = session.request('outline');
    session.invalidate();
    loading.reject(new Error('late import'));
    assert.equal(await pending, null);
    assert.deepEqual(errors, []);

    const other = new CodeLanguageServiceSession({loadProvider: async () => provider()});
    other.update(context);
    const reply = await other.request('outline');
    other.update({...context, active: false});
    assert.equal(other.isCurrent(reply), false);
    assert.equal(await other.request('outline'), null);
    other.dispose();
    assert.equal(other.update(context), false);
    assert.equal(await other.request('outline'), null);
});
