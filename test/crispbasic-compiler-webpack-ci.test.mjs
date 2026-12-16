// SPDX-License-Identifier: BSD-3-Clause
// The real optimizer is a mandatory production prerequisite. These routing
// controls require only Node builtins in the lightweight compiler/WASM jobs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {listTests} from '../scripts/list-tests.mjs';
import {workflowBeforeDraftGuard} from './helpers/reviewed-draft-guard.mjs';

// Only the reviewed draft-PR skip (6b54697e45) is inverted; every other job
// condition, including any other `if:` on the owning job, is still judged.
const workflow = workflowBeforeDraftGuard('crispbasic',
    readFileSync(new URL('../.github/workflows/crispbasic.yml', import.meta.url), 'utf8'));
const file = 'test/crispbasic-webpack/emitted-assets.test.mjs';
const oldFile = 'test/crispbasic-compiler-emitted-assets.test.mjs';
const guardFile = 'test/crispbasic-compiler-webpack-ci.test.mjs';
const stepName = '      - name: Verify compiler asset preservation through production webpack\n';
const command = `        run: node --test ${file}\n`;
const pathFilter = "      - 'test/crispbasic-webpack/**'\n";

function block(text, name) {
    const start = text.indexOf(`  ${name}:\n`);
    assert.ok(start >= 0, `missing ${name} block`);
    const rest = text.slice(start + 3 + name.length);
    const end = rest.search(/^  [a-z][\w-]*:\n/m);
    return end < 0 ? rest : rest.slice(0, end);
}

function inspect(text) {
    const production = block(text, 'production');
    const starts = [...production.matchAll(/^      - /gm)].map(match => match.index);
    const steps = starts.map((start, index) => production.slice(start, starts[index + 1] ?? production.length));
    const install = steps.find(step => step.startsWith('      - name: Install the locked GUI dependencies\n'));
    const build = steps.find(step => step.startsWith('      - name: Build the complete production editor\n'));
    const run = steps.filter(step => step.startsWith(stepName));
    const emitted = steps.find(step => step.startsWith("      - name: Verify the emitted independent compiler's exact locked bytes\n"));
    assert.ok(install && /^          npm --prefix packages\/scratch-gui ci --ignore-scripts --legacy-peer-deps --no-audit --no-fund$/m.test(install),
        'the owning job must install the locked GUI optimizer dependencies');
    assert.ok(build && /^          npm --prefix packages\/scratch-gui run build /m.test(build),
        'the complete production build remains mandatory');
    assert.equal(run.length, 1, 'the actual webpack suite must have exactly one production owner');
    assert.ok(run[0].includes(command), 'run the actual nested test as a hard command');
    assert.match(run[0], /^        working-directory: \.$/m, 'resolve the nested test from the repository root');
    assert.ok(steps.indexOf(install) < steps.indexOf(run[0]) && steps.indexOf(run[0]) < steps.indexOf(build),
        'run optimizer controls after GUI installation and before the full build');
    for (const step of [install, run[0], build]) {
        assert.doesNotMatch(step, /^        (?:if|continue-on-error):/m, 'optimizer prerequisites cannot be skipped or softened');
    }
    assert.doesNotMatch(production, /^    (?:if|continue-on-error):/m, 'production remains an unconditional hard job');
    assert.match(production, /^    needs: wasm$/m, 'production still consumes the qualified real WASM runtime');
    assert.ok(emitted && emitted.includes('        run: node scripts/package-crispbasic-compiler.mjs --check --destination packages/scratch-gui/build/static/crispbasic-compiler\n'),
        'the full build must retain its independent emitted-byte verifier');
    assert.ok(steps.indexOf(build) < steps.indexOf(emitted), 'verify final emitted bytes after building');
    assert.match(emitted, /^        if: \$\{\{ !cancelled\(\) && steps\.build_editor\.outcome == 'success' \}\}$/m);
    assert.doesNotMatch(emitted, /^        continue-on-error:/m);
    for (const trigger of ['push', 'pull_request']) {
        assert.equal(block(text, trigger).split(pathFilter).length, 2, `${trigger} must select optimizer-test-only changes`);
    }
    return {production, install, build, step: run[0], emitted};
}

test('the real compiler optimizer tests have a mandatory prepared production owner', () => {
    inspect(workflow);
    assert.ok(existsSync(new URL(`../${file}`, import.meta.url)));
    assert.equal(existsSync(new URL(`../${oldFile}`, import.meta.url)), false);
    const fast = listTests('fast');
    assert.ok(fast.includes(guardFile), 'Build shards retain a source-only owner guard');
    assert.equal(fast.includes(file), false, 'GUI-dependent optimizer work belongs to its prepared production job');
    assert.equal(fast.includes(oldFile), false);
    assert.match(block(workflow, 'compiler'), /node --test test\/crispbasic-compiler\*\.test\.mjs/,
        'the dependency-free compiler job still runs this guard');
    const scripts = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).scripts;
    assert.match(scripts['test:crispbasic-integration'], /node --test test\/crispbasic-\*\.test\.mjs/,
        'the WASM integration source suite still runs this guard');
    const nested = readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
    assert.match(nested, /path\.resolve\(import\.meta\.dirname, '\.\.\/\.\.'\)/);
    assert.match(nested, /from '\.\.\/\.\.\/scripts\/package-crispbasic-compiler\.mjs'/);
});

test('the optimizer route refuses omissions, early execution and softened prerequisites', () => {
    const {install, build, step, production} = inspect(workflow);
    const mutations = [
        workflow.replace(step, ''),
        workflow.replace(step, step.replace(command, '        run: echo omitted optimizer\n')),
        workflow.replace(step, step.replace(command, command.trimEnd() + ' || true\n')),
        workflow.replace(step, step.replace(stepName, stepName + '        if: false\n')),
        workflow.replace(step, step.replace(stepName, stepName + '        continue-on-error: true\n')),
        workflow.replace(step, step.replace('working-directory: .', 'working-directory: packages/crisp-basic')),
        workflow.replace(step, '').replace(install, step + install),
        workflow.replace(install, install.replace('          npm --prefix packages/scratch-gui ci ', '          echo omitted dependency install ')),
        workflow.replace(install, install.replace('\n', '\n        continue-on-error: true\n')),
        workflow.replace(build, build.replace('\n', '\n        continue-on-error: true\n')),
        workflow.replace(step, '').replace('  native:\n', '  native:\n' + step),
        workflow.replace(production, production.replace('    needs: wasm\n', '    needs: []\n')),
        workflow.replace('  production:\n', '  production:\n    continue-on-error: true\n'),
        workflow.replace('  production:\n', '  production:\n    if: false\n')
    ];
    for (const changed of mutations) {
        assert.notEqual(changed, workflow);
        assert.throws(() => inspect(changed));
    }
});

test('both nested path triggers and the final emitted compiler check remain binding', () => {
    for (const trigger of ['push', 'pull_request']) {
        const original = block(workflow, trigger);
        const replacement = original.replace(pathFilter, '');
        assert.notEqual(replacement, original);
        const start = workflow.indexOf(`  ${trigger}:\n`) + 3 + trigger.length;
        assert.throws(() => inspect(workflow.slice(0, start) + replacement + workflow.slice(start + original.length)), new RegExp(trigger));
    }
    const {emitted} = inspect(workflow);
    for (const changed of [workflow.replace(emitted, ''),
        workflow.replace(emitted, emitted.replace(' --check --destination ', ' --destination ')),
        workflow.replace(emitted, emitted.replace("if: ${{ !cancelled() && steps.build_editor.outcome == 'success' }}", 'if: false')),
        workflow.replace(emitted, emitted.replace('        run:', '        continue-on-error: true\n        run:'))]) {
        assert.notEqual(changed, workflow);
        assert.throws(() => inspect(changed));
    }
});
