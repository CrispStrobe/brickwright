// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
import {assertReviewedConcurrency, hddBeforeConcurrencyControl}
    from './helpers/reviewed-concurrency-projections.mjs';
import {compilerWorkflowBeforeReusableGroup, compilerWorkflowBeforeReusableCall,
    hddBeforeReusableCompilerControl} from './helpers/reviewed-reusable-compiler.mjs';

const names = ['crispbasic', 'ack-z80-cpm', 'basic-oracle'];
const caller = readFileSync(new URL('../.github/workflows/compiler-qualification.yml', import.meta.url), 'utf8');
const callerName = /^name: (.+)$/m.exec(caller)[1];
const workflows = new Map(names.map(name => [name,
    readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), 'utf8')]));
const format = (pattern, ...args) => pattern.replace(/\{(\d+)\}/g, (_, index) => String(args[index]));
const expand = (text, github) => text.replace(/\$\{\{(.*?)\}\}/g,
    (_, expression) => String(vm.runInNewContext(expression, {github, format})));
const policy = (source, github) => ({
    group: expand(/^  group: (.*)$/m.exec(source)[1], github).toLowerCase(),
    cancel: expand(/^  cancel-in-progress: (.*)$/m.exec(source)[1], github) === 'true'
});

// Reusable workflows share their caller's github context, including workflow
// and event_name; the event is not changed to workflow_call.
// https://docs.github.com/en/actions/reference/workflows-and-actions/reusing-workflow-configurations
const assertSeparateCallers = sources => {
    assert.deepEqual([...caller.matchAll(/^    uses: \.\/\.github\/workflows\/([\w-]+)\.yml$/gm)]
        .map(match => match[1]).sort(), [...names].sort(), 'the actual wrapper calls exactly the reviewed compilers');
    for (const [event_name, ref, ref_type] of [
        ['pull_request', 'refs/pull/1884/merge', 'branch'],
        ['push', 'refs/heads/main', 'branch'],
        ['workflow_dispatch', 'refs/heads/topic', 'branch'],
        ['push', 'refs/tags/v1', 'tag']
    ]) {
        const github = {workflow: callerName, event_name, ref, ref_type, run_id: 101};
        const results = names.map(name => policy(sources.get(name), github));
        assert.equal(new Set(results.map(row => row.group)).size, names.length,
            `${event_name} ${ref}: sibling compiler calls cannot replace each other`);
        for (const [index, row] of results.entries()) {
            const later = policy(sources.get(names[index]), {...github, run_id: 102});
            const supersedes = ref_type === 'branch' && ['push', 'pull_request'].includes(event_name);
            assert.equal(row.cancel, supersedes);
            assert.equal(row.group === later.group, supersedes,
                'code supersession and preserved-run isolation stay within each callee');
            assert.notEqual(row.group, policy(sources.get(names[index]), {...github, ref: ref + '-other'}).group);
        }
    }
};
test('reusable compiler workflows keep distinct groups for the same caller', () => {
    assertSeparateCallers(workflows);
    const former = new Map(names.map(name => [name,
        workflows.get(name).replace(`  group: ${name}-`, '  group: ')]));
    assert.throws(() => assertSeparateCallers(former), /sibling compiler calls/,
        'the exact former group expressions reproduce the shared-caller collision');
    for (let index = 0; index < names.length; index++) {
        const name = names[index], other = names[(index + 1) % names.length];
        const collision = new Map(workflows);
        collision.set(name, workflows.get(name).replace(`  group: ${name}-`, `  group: ${other}-`));
        assert.throws(() => assertSeparateCallers(collision), /sibling compiler calls/,
            'every callee must have its own namespace');
    }
});

for (const name of names) test(`${name}: exact reusable prefixes preserve older policy and unrelated bytes`, () => {
    const source = workflows.get(name);
    const group = compilerWorkflowBeforeReusableGroup(name, source);
    assertReviewedConcurrency(group);
    const call = compilerWorkflowBeforeReusableCall(name, source);
    assert.equal(call, source.replace('  workflow_call:\n', ''));
    const suffix = '# unrelated source drift\n';
    assert.equal(compilerWorkflowBeforeReusableGroup(name, source + suffix), group + suffix);
    assert.equal(compilerWorkflowBeforeReusableCall(name, source + suffix), call + suffix);
    for (const mutation of [
        source.replace(`  group: ${name}-`, '  group: '),
        source.replace(`  group: ${name}-`, '  group: different-'),
        source.replace(`  group: ${name}-`, `  group: ${name}-${name}-`),
        source + '\nconcurrency:\n',
        source.replace('concurrency:', 'other-concurrency:')
    ]) assert.throws(() => compilerWorkflowBeforeReusableGroup(name, mutation), /exact reviewed compiler/);
    for (const mutation of [
        source.replace('  workflow_call:\n', ''),
        source.replace('  workflow_call:\n', '  workflow_call:\n  workflow_call:\n'),
        source.replace('  workflow_call:\n', '  workflow_call: {}\n'),
        source.replace('  workflow_call:\n', '  workflow_call:\n    inputs: {}\n'),
        source.replace('  workflow_call:\n', '') + '  workflow_call:\n',
        source + '\non:\n'
    ]) assert.throws(() => compilerWorkflowBeforeReusableCall(name, mutation), /exact reviewed/);
    assert.equal(compilerWorkflowBeforeReusableGroup('unreviewed-workflow', source), source);
    assert.equal(compilerWorkflowBeforeReusableCall('unreviewed-workflow', source), source);
});

test('the minimal HDD bridge restores the exact prior source and retains every historical digest', () => {
    const file = 'test/i80386-hdd-gui-actual.test.mjs';
    const source = readFileSync(new URL('../' + file, import.meta.url), 'utf8');
    const digest = text => createHash('sha256').update(text).digest('hex');
    const prior = hddBeforeReusableCompilerControl(file, source);
    assert.equal(Buffer.byteLength(prior), 655955);
    assert.equal(digest(prior), '73f333d1671011c2c4e8993d114f5d083f03ea013dab4e5cbd09a48f9885c842');
    const historic = hddBeforeConcurrencyControl(file, source);
    assert.equal(Buffer.byteLength(historic), 646674);
    assert.equal(digest(historic), '45ef06f71b0bec8064d4f2bee31e1a78dcaa50cd9e6a4fd10fa8ad39cdd857ae');
    const imported = "import {compilerWorkflowBeforeReusableGroup} from './helpers/reviewed-reusable-compiler.mjs';\n";
    const bridge = '    workflow = compilerWorkflowBeforeReusableGroup(name, workflow);\n';
    for (const mutation of [
        source.replace(imported, ''), source + imported,
        source.replace('import {compilerWorkflowBeforeReusableGroup}', 'import {removedCompilerProjection}'),
        source.replace(bridge, ''), source.replace(bridge, bridge + bridge),
        source.replace(bridge, '    workflow = compilerWorkflowBeforeReusableGroup("different", workflow);\n')
    ]) assert.throws(() => hddBeforeConcurrencyControl(file, mutation), /exact reviewed compiler group/);
    const suffix = '// unrelated historical control drift\n';
    assert.equal(hddBeforeReusableCompilerControl(file, source + suffix), prior + suffix);
    assert.notEqual(digest(hddBeforeConcurrencyControl(file, source + suffix)), digest(historic));
    assert.equal(hddBeforeReusableCompilerControl('test/unreviewed.test.mjs', source), source);
});
