import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {parsePushPaths} from '../scripts/lib/doc-triggers.mjs';
import {isAcademyOnly, isDocsOnly, pushWouldBuild} from '../scripts/ci-docs-only.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const yml = readFileSync(path.join(ROOT, '.github/workflows/build.yml'), 'utf8');
const {entries} = parsePushPaths(yml);

test('docs-only is the push trigger filter applied to the PR, failing closed', () => {
    assert.equal(isDocsOnly(['LANES.md'], entries), true);
    assert.equal(isDocsOnly(['LANES.md', 'docs/SOME-UNREAD-NOTE.md'], entries), true);
    // Docs that code reads are build triggers, so they are code changes here.
    for (const f of ['docs/FETCH-PINNING.md', 'docs/generated/x.md', 'THIRD-PARTY-NOTICES.md',
        'overlay/scratch-gui/examples/a/EXPECTED.md', 'scripts/list-tests.mjs', '.github/workflows/build.yml'])
        assert.equal(isDocsOnly(['LANES.md', f], entries), false, f);
    assert.equal(isDocsOnly([], entries), false, 'an empty file list is not evidence of docs-only');
    assert.equal(pushWouldBuild('package.json', entries), true);
    assert.throws(() => pushWouldBuild('x', ['**', '!docs/**/*.md']), /unsupported trigger pattern/);
    assert.throws(() => isDocsOnly(['LANES.md'], ['!LANES.md']), /must start with \*\*/);
});

test('the CLI prints a GITHUB_OUTPUT line', () => {
    const run = input => spawnSync(process.execPath, ['scripts/ci-docs-only.mjs'], {cwd: ROOT, input, encoding: 'utf8'});
    assert.equal(run('LANES.md\nREADME.md\n').stdout.trim(), 'docs_only=true\nacademy_only=false');
    assert.equal(run('LANES.md\nsrc/x.js\n').stdout.trim(), 'docs_only=false\nacademy_only=false');
    const nul = spawnSync(process.execPath, ['scripts/ci-docs-only.mjs', '--null'],
        {cwd: ROOT, input: 'docs/Two\nlines.md\0LANES.md\0', encoding: 'utf8'});
    assert.equal(nul.status, 0, nul.stderr);
    assert.equal(nul.stdout.trim(), 'docs_only=true\nacademy_only=false');
});

test('Academy-only changes select lesson checks including generated mirrors', () => {
    const lesson = ['curriculum/python-intro/trial.json',
        'packages/scratch-gui/src/lib/academy/pack.json', 'LANES.md'];
    assert.equal(isAcademyOnly(lesson, entries), true);
    assert.equal(isAcademyOnly([...lesson, 'overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js'], entries), false);
    assert.equal(isAcademyOnly(['LANES.md'], entries), false);
    assert.equal(isAcademyOnly([], entries), false);
});

test('build.yml wires the tiers: scope, gate, fast and thorough conditions', () => {
    const jobs = new Map([...yml.matchAll(/^  ([a-z][\w-]*):\n([\s\S]*?)(?=^  [a-z][\w-]*:\n|(?![\s\S]))/gm)].map(m => [m[1], m[2]]));
    const scope = jobs.get('scope'), gate = jobs.get('full-ci-gate');
    assert.ok(scope && gate, 'scope and full-ci-gate jobs exist');
    assert.match(scope, /node scripts\/ci-docs-only\.mjs/);
    assert.match(gate, /name: full CI requested/);
    assert.match(gate, /FAST: \$\{\{ needs\.scope\.outputs\.fast \}\}/);
    assert.match(gate, /THOROUGH: \$\{\{ needs\.scope\.outputs\.thorough \}\}/);
    assert.doesNotMatch(gate, /HAS_FULL|BROWSER_NEEDED|github\.event\.label/);
    for (const fast of ['unit', 'build', 'corpus']) assert.match(jobs.get(fast), /needs\.scope\.outputs\.fast == 'true'/, fast);
    for (const heavy of ['browser', 'fpga-surface']) assert.match(jobs.get(heavy), /needs\.scope\.outputs\.thorough == 'true'/, heavy);
    assert.match(yml, /pull_request:\n    types: \[opened, synchronize, reopened, labeled, unlabeled, ready_for_review\]/);
});

// Execute the checked-in shell, not a second JavaScript tier implementation.
// Use the runner's explicit Bash path; absence fails closed, without PATH fallback.
const workflowJob = (source, name) => {
    const jobs = new Map([...source.matchAll(/^  ([a-z][\w-]*):\n([\s\S]*?)(?=^  [a-z][\w-]*:\n|(?![\s\S]))/gm)]
        .map(match => [match[1], match[2]]));
    assert.ok(jobs.has(name), `missing workflow job: ${name}`);
    return jobs.get(name);
};
const workflowShell = (job, marker) => {
    const start = job.indexOf(marker);
    assert.ok(start >= 0, `missing workflow step: ${marker}`);
    const run = job.indexOf('        run: |\n', start);
    assert.ok(run >= 0, `missing shell for: ${marker}`);
    const lines = job.slice(run + '        run: |\n'.length).split('\n');
    const body = [];
    for (const line of lines) {
        if (line && !line.startsWith('          ')) break;
        body.push(line.slice(10));
    }
    assert.ok(body.some(line => line.trim()), 'workflow shell must not be empty');
    return body.join('\n');
};
const tierShell = workflowShell(workflowJob(yml, 'scope'), '- id: tier');
const gateShell = workflowShell(workflowJob(yml, 'full-ci-gate'), '- name: Admit selected CI tier');
const filesShell = workflowShell(workflowJob(yml, 'scope'), '- id: files');

test('scope reads the shallow event merge and keeps both paths of a rename', t => {
    const root = mkdtempSync(path.join(tmpdir(), 'bw-ci-merge-scope-'));
    t.after(() => rmSync(root, {recursive: true, force: true}));
    const repo = path.join(root, 'repo');
    const clone = path.join(root, 'checkout');
    mkdirSync(repo);
    const git = (...args) => {
        // The workflow test needs real Git merge parents in this temporary repository.
        // gate-shapes-allow
        const result = spawnSync('git', ['-c', 'user.name=CI fixture', '-c', 'user.email=ci@example.invalid',
            '-c', 'commit.gpgSign=false', ...args], {cwd: repo, encoding: 'utf8'});
        assert.equal(result.status, 0, result.stderr);
    };
    const write = (file, content) => writeFileSync(path.join(repo, file), content);
    git('init', '-b', 'main');
    mkdirSync(path.join(repo, 'docs'));
    mkdirSync(path.join(repo, 'scripts'));
    write('scripts/old.mjs', 'export const value = 42;\n');
    git('add', '.');
    git('commit', '-m', 'Initial source');
    git('checkout', '-b', 'topic');
    git('mv', 'scripts/old.mjs', 'docs/renamed.md');
    const oddPath = 'scripts/new\nname.mjs';
    write(oddPath, 'export const value = 17;\n');
    git('add', '.');
    git('commit', '-m', 'Rename and add paths');
    git('checkout', 'main');
    write('scripts/base-only.mjs', 'export const baseOnly = 1;\n');
    git('add', '.');
    git('commit', '-m', 'Advance the base before the event merge');
    git('checkout', '-b', 'event-merge');
    git('merge', '--no-ff', '-m', 'Event merge', 'topic');
    git('clone', '--depth=2', '--branch=event-merge', pathToFileURL(repo).href, clone);
    git('checkout', 'main');
    write('scripts/later-base.mjs', 'export const later = 1;\n');
    git('add', '.');
    git('commit', '-m', 'Advance the live base after checkout');
    const output = path.join(root, 'outputs');
    const run = spawnSync('/bin/bash', ['-c', [
        'node() { command node "$WORKFLOW_ROOT/$1" "${@:2}"; }',
        filesShell
    ].join('\n')], {
        cwd: clone,
        env: {...process.env, EVENT: 'pull_request', PR_FILES: '121', WORKFLOW_ROOT: ROOT,
            RUNNER_TEMP: root, GITHUB_OUTPUT: output},
        encoding: 'utf8'
    });
    assert.equal(run.status, 0, run.stderr);
    assert.deepEqual(readFileSync(path.join(root, 'changed-files'), 'utf8').split('\0'),
        ['docs/renamed.md', oddPath, 'scripts/old.mjs', '']);
    assert.match(readFileSync(output, 'utf8'), /^docs_only=false$/m);
});

const executeShell = (shell, inputs) => {
    const dir = mkdtempSync(path.join(tmpdir(), 'bw-ci-tier-'));
    const output = path.join(dir, 'output');
    try {
        const run = spawnSync('/bin/bash', ['-c', shell], {
            env: {PATH: process.env.PATH, EVENT: 'pull_request', ACTION: 'synchronize',
                LABEL: '', HAS_FULL: 'false', HAS_BUILD: 'false', HAS_BROWSER: 'false', DOCS_ONLY: 'false',
                NEED_HEAVY: 'true', NEED_LIGHT: 'true', NEED_ROBOTLAB: 'true', NEED_FPGA: 'true',
                NEED_LIGHTCAD1: 'false', NEED_LIGHTCAD2: 'false', NEED_LIGHTCAD3: 'false',
                NEED_LIGHTARTWORK: 'false', NEED_ROBOTVIEW: 'false',
                NEED_HEAVY2: 'false', NEED_LIGHT2: 'false', NEED_LIGHT3: 'false', NEED_LIGHT4: 'false',
                SCOPE_RESULT: 'success', GUARD_RESULT: 'success',
                BASIC: 'false', BASIC_RESULT: 'skipped', FAST: 'false', THOROUGH: 'false',
                BROWSER: 'false', BROWSER_RESULT: 'skipped', FPGA: 'false', FPGA_RESULT: 'skipped',
                BUILD_RESULT: 'skipped', UNIT_RESULT: 'skipped', CORPUS_RESULT: 'skipped', ARCADE_RESULT: 'skipped',
                ...inputs, GITHUB_OUTPUT: output},
            encoding: 'utf8', timeout: 5000, maxBuffer: 65536
        });
        assert.ifError(run.error);
        return {...run, output: run.status === 0 && shell === tierShell ?
            Object.fromEntries(readFileSync(output, 'utf8').trim().split('\n').map(line => line.split('='))) : {}};
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
};

const sourcePass = {BASIC: 'true', BASIC_RESULT: 'success'};
const buildPass = {FAST: 'true', BUILD_RESULT: 'success', UNIT_RESULT: 'success',
    CORPUS_RESULT: 'success', ARCADE_RESULT: 'success'};
const browserPass = {THOROUGH: 'true', BROWSER: 'true', BROWSER_RESULT: 'success',
    FPGA: 'true', FPGA_RESULT: 'success'};
const fullPass = {...sourcePass, ...buildPass, ...browserPass};
const gateCases = [
    ['documentation only', {DOCS_ONLY: 'true'}, 0],
    ['source checks passed', sourcePass, 0],
    ['source and build', {...sourcePass, ...buildPass}, 0],
    ['source and browser', {...sourcePass, ...browserPass}, 0],
    ['all requested jobs', fullPass, 0],
    ['no source checks', {...buildPass, ...browserPass}, 1],
    ['no tier', {}, 1],
    ['unavailable scope', {...fullPass, SCOPE_RESULT: 'failure'}, 1],
    ['guard cancelled', {...fullPass, GUARD_RESULT: 'cancelled'}, 1],
    ['unexpected check failure', {...sourcePass, UNIT_RESULT: 'failure'}, 1],
    ['missing tier output', {...fullPass, DOCS_ONLY: ''}, 1],
    ['invalid tier output', {...fullPass, FAST: 'TRUE'}, 1]
];
for (const name of ['BASIC', 'BUILD', 'UNIT', 'CORPUS', 'ARCADE', 'BROWSER', 'FPGA']) {
    for (const result of ['failure', 'cancelled', 'skipped', '']) {
        gateCases.push([`${name} = ${result || '(missing)'}`, {...fullPass, [`${name}_RESULT`]: result}, 1]);
    }
}
const assertGateCases = shell => {
    for (const [name, inputs, expected] of gateCases) {
        const actual = executeShell(shell, inputs);
        assert.equal(actual.status, expected, `${name}: ${actual.stderr || actual.stdout}`);
    }
};

test('actual workflow admission accepts selected tiers and rejects absent or invalid execution', () => {
    assertGateCases(gateShell);
});

test('actual workflow selector runs source checks by default and selects requested jobs', () => {
    const cases = [
        ['code PR', {}, 'true', 'false', 'false', false],
        ['code PR with full selection', {HAS_FULL: 'true'}, 'true', 'true', 'true', true],
        ['full label event', {ACTION: 'labeled', LABEL: 'ci:full', HAS_FULL: 'true'}, 'true', 'true', 'true', true],
        ['build label event', {ACTION: 'labeled', LABEL: 'ci:build', HAS_BUILD: 'true'}, 'true', 'true', 'false', false],
        ['browser label event', {ACTION: 'labeled', LABEL: 'ci:browser', HAS_BROWSER: 'true'}, 'true', 'false', 'true', true],
        ['removed full label', {ACTION: 'unlabeled', LABEL: 'ci:full'}, 'true', 'false', 'false', false],
        ['unrelated label', {ACTION: 'labeled', LABEL: 'example'}, 'true', 'false', 'false', false],
        ['unrelated label on full CI PR', {ACTION: 'labeled', HAS_FULL: 'true'}, 'true', 'true', 'true', true],
        ['removed build label with full CI still selected',
            {ACTION: 'unlabeled', HAS_FULL: 'true'}, 'true', 'true', 'true', true],
        ['documentation PR', {DOCS_ONLY: 'true'}, 'false', 'false', 'false', false],
        ['main push', {EVENT: 'push'}, 'false', 'true', 'true', true],
        ['manual dispatch', {EVENT: 'workflow_dispatch'}, 'false', 'true', 'true', true]
    ];
    for (const [name, inputs, basic, fast, thorough, browser] of cases) {
        const result = executeShell(tierShell, inputs);
        assert.equal(result.status, 0, `${name}: ${result.stderr || result.stdout}`);
        assert.equal(result.output.basic, basic, name);
        assert.equal(result.output.fast, fast, name);
        assert.equal(result.output.thorough, thorough, name);
        for (const shard of ['browser', 'heavy', 'light', 'robotlab', 'fpga'])
            assert.equal(result.output[shard], String(browser), `${name}: ${shard}`);
        if (inputs.EVENT) continue; // the merge gate only runs on PRs
        const gate = executeShell(gateShell, {DOCS_ONLY: inputs.DOCS_ONLY || 'false',
            ...(basic === 'true' ? sourcePass : {}), ...(fast === 'true' ? buildPass : {}),
            ...(thorough === 'true' ? browserPass : {})});
        assert.equal(gate.status, 0, `${name}: actual selector to actual gate`);
    }
});

test('admission matrix rejects buildable missing-branch and unconditional-success mutations', () => {
    const anchor = 'require_result unit "$FAST" "$UNIT_RESULT"';
    assert.ok(gateShell.includes(anchor));
    const variants = [
        ['ignored failed unit shard', gateShell.replace(anchor, 'true')],
        ['unconditional success', `exit 0\n${gateShell}`]
    ];
    for (const [name, mutant] of variants) {
        assert.equal(spawnSync('/bin/bash', ['-n'], {input: mutant}).status, 0, `${name}: buildable shell`);
        assert.throws(() => assertGateCases(mutant), {name: 'AssertionError'}, `${name}: real verdict must differ`);
    }
});
