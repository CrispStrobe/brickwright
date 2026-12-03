// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {listCompilerTargets, resolveCompilerTarget} from '../src/compiler-target-catalog.mjs';
import {listCompilerTargets as listNativeTargets, resolveCompilerTarget as resolveNativeTarget} from '../src/compiler-targets.mjs';
import {compileSource} from '../src/compiler/index.mjs';

const canonical = ['native', 'pico', 'arduino-uno', 'arduino-nano', 'arduino-mega', 'atmega168p',
    'wasm32-wasi', 'wasm32-brickwright', 'microbit-v2', 'esp8266', 'stm32', 'pybadge',
    'esp32', 'esp32-c3', 'esp32-s3', 'rp2040-sram', 'riscv32', 'lx386', 'lxthumb2', 'lxppc', 'lx68k',
    'cpm8080', 'cpmz80', 'msdos', 'unixv7', 'eater6502', 'stc89c52rc', 'bbct', 'bbctiny',
    'bbct6502', 'fuzix6303', 'bk10dx', 'ataritos', 'amigacpm', 'em44'];
const compact = new Set(['cpm8080', 'cpmz80', 'msdos', 'unixv7', 'eater6502', 'stc89c52rc',
    'bbct', 'bbctiny', 'bbct6502', 'fuzix6303', 'bk10dx', 'ataritos', 'amigacpm', 'em44']);
const hash = text => createHash('sha256').update(text).digest('hex');

test('portable and native discovery expose the same 35 targets, aliases and numeric contracts', () => {
    const targets = listCompilerTargets();
    assert.deepEqual(targets.map(target => target.id).sort(), [...canonical].sort());
    assert.deepEqual(listNativeTargets(), listCompilerTargets({platform: process.platform}));
    const names = new Set();
    for (const target of targets) {
        assert.equal(target.numericProfile, compact.has(target.id) ? 'portable-integer' :
            target.id === 'native' ? 'native-bbcsdl' : 'binary64', target.id);
        assert.equal(target.backend, compact.has(target.id) ? 'crispbasic-c89' : 'crispbasic-c99');
        assert.equal(typeof target.extension, 'string');
        for (const name of [target.id, ...target.aliases]) {
            assert.ok(!names.has(name), 'ambiguous target name: ' + name);
            names.add(name);
            assert.equal(resolveCompilerTarget(name.toUpperCase()).id, target.id);
            assert.equal(resolveNativeTarget(name).id, target.id);
        }
    }
    assert.equal(resolveCompilerTarget().id, 'native');
    for (const name of ['wasm-tools', 'missing', null, 123, {}])
        assert.throws(() => resolveCompilerTarget(name), /Unknown compiler target/);
});

test('portable discovery requires an explicit Windows build host and native discovery retains automatic .exe', () => {
    assert.equal(resolveCompilerTarget('native').extension, '');
    for (const platform of ['linux', 'darwin', 'portable'])
        assert.equal(resolveCompilerTarget('host', {platform}).extension, '');
    const windows = listCompilerTargets({platform: 'win32'});
    assert.equal(windows.find(target => target.id === 'native').extension, '.exe');
    assert.deepEqual(windows.filter(target => target.id !== 'native'),
        listCompilerTargets().filter(target => target.id !== 'native'));
    const script = `Object.defineProperty(process, 'platform', {value: 'win32'});
const {resolveCompilerTarget} = await import(${JSON.stringify(new URL('../src/compiler-targets.mjs', import.meta.url).href)});
process.stdout.write(resolveCompilerTarget('native').extension);`;
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', script], {encoding: 'utf8'});
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout, '.exe');
});

test('catalog and compiler module closures have only local browser-readable dependencies', async () => {
    const checked = new Set();
    async function visit(url) {
        if (checked.has(url.href)) return;
        checked.add(url.href);
        if (url.pathname.endsWith('.json')) return;
        const source = await readFile(url, 'utf8');
        // These production modules use static ESM imports. Refuse an added
        // dynamic loader so a Node fallback cannot escape this closure check.
        assert.doesNotMatch(source, /\bimport\s*\(/, url.pathname);
        const imports = [...source.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\bfrom\s*)?(['"])([^'"]+)\1/g)];
        for (const [, , specifier] of imports) {
            assert.ok(specifier.startsWith('./') || specifier.startsWith('../'),
                `${url.pathname} imports non-browser module ${specifier}`);
            await visit(new URL(specifier, url));
        }
    }
    await visit(new URL('../src/compiler-target-catalog.mjs', import.meta.url));
    await visit(new URL('../src/compiler/index.mjs', import.meta.url));
    assert.ok(checked.size > 5);
});

test('all 35 target C outputs and metadata are unchanged without Node globals', async () => {
    const source = await readFile(new URL('../examples/compiler/targets/compact.bas', import.meta.url), 'utf8');
    const script = `import {createHash} from 'node:crypto';
const host = process;
let source = '';
for await (const chunk of host.stdin) source += chunk;
globalThis.process = undefined;
globalThis.Buffer = undefined;
const {listCompilerTargets} = await import(${JSON.stringify(new URL('../src/compiler-target-catalog.mjs', import.meta.url).href)});
const {compileSource} = await import(${JSON.stringify(new URL('../src/compiler/index.mjs', import.meta.url).href)});
const results = listCompilerTargets().map(({id}) => {
    const compiled = compileSource(source, {target: id, filename: 'portable-catalog.bas'});
    return {id, cSha256: createHash('sha256').update(compiled.c).digest('hex'), metadata: compiled.metadata};
});
host.stdout.write(JSON.stringify(results));`;
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', script],
        {input: source, encoding: 'utf8', maxBuffer: 1024 * 1024, timeout: 15000});
    assert.equal(child.status, 0, child.stderr);
    const actual = JSON.parse(child.stdout);
    const expected = listCompilerTargets().map(({id}) => {
        const compiled = compileSource(source, {target: id, filename: 'portable-catalog.bas'});
        return {id, cSha256: hash(compiled.c), metadata: compiled.metadata};
    });
    assert.deepEqual(actual, expected);
});
