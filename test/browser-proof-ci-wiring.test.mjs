// Exercise the actual workflow shell without launching a browser or compiler.
// The child deliberately fails: a retained log must not turn its verdict green.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, writeFileSync, mkdtempSync, mkdirSync, rmSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {EventEmitter} from 'node:events';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {parseJobs, isBrowserStep, shardsOf} from '../scripts/lib/workflow-gates.mjs';
import {decide, loadContext} from '../scripts/ci-browser-scope.mjs';
import {balancedFrom} from './helpers/js-scope.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const source = readFileSync(path.join(ROOT, '.github/workflows/build.yml'), 'utf8');
const lines = source.split('\n');
const jobs = parseJobs(source);
const browser = jobs.get('browser');
const proofs = browser.steps.filter(step => step.id?.startsWith('bw_proof_') && isBrowserStep(step.name));
const body = step => {
    const start = step.line - 1;
    let end = start + 1;
    while (end < lines.length && !/^      - |^  [a-z][\w-]*:/.test(lines[end])) end++;
    return lines.slice(start, end).join('\n');
};
const runShell = step => {
    const block = body(step).split('\n');
    const start = block.indexOf('        run: |');
    assert(start >= 0, `${step.name}: an actual shell block is required`);
    const run = [];
    for (const line of block.slice(start + 1)) {
        if (line.trim() && !line.startsWith('          ')) break;
        run.push(line.slice(10));
    }
    return run.join('\n');
};
const scratch = prefix => mkdtempSync(path.join(tmpdir(), prefix));

test('each new browser proof keeps its failing process verdict, log, URL and required arguments', () => {
    assert.equal(proofs.length, 39);
    const cwd = scratch('bw-proof-wiring-');
    try {
        writeFileSync(path.join(cwd, 'node'), `#!${process.execPath}\nconsole.log('fixture-argv ' + JSON.stringify(process.argv.slice(2)));\nconsole.error('intentional proof process failure');\nprocess.exit(42);\n`, {mode: 0o755});
        const argumentsByScript = new Map();
        for (const step of proofs) {
            const shard = shardsOf(step)[0];
            const result = spawnSync('/bin/bash', ['-c', runShell(step)], {
                cwd, env: {...process.env, PATH: `${cwd}:${process.env.PATH}`}, encoding: 'utf8', timeout: 5000
            });
            assert.equal(result.status, 42, `${step.name}: tee must preserve the child's nonzero status\n${result.stderr}`);
            const recorded = result.stdout.split('\n').find(line => line.startsWith('fixture-argv '));
            assert(recorded, `${step.name}: the declared command ran`);
            const args = JSON.parse(recorded.slice('fixture-argv '.length));
            assert.deepEqual(args.slice(0, 2), ['--import', './scripts/lib/register-gui-scope.mjs']);
            const script = args[2];
            assert.match(script, /^scripts\/verify-[\w-]+\.mjs$/);
            assert.equal(argumentsByScript.has(script), false, `${script}: one independent caller`);
            argumentsByScript.set(script, args.slice(3));
            const urlAt = script === 'scripts/verify-owned-console-code-tab.mjs' ? 4 : 3;
            assert.equal(args[urlAt], 'http://127.0.0.1:8617/', `${script}: actual served build URL`);
            const name = path.basename(script, '.mjs').slice('verify-'.length);
            const log = readFileSync(path.join(cwd, 'test-results/browser-proof', shard, `${name}.log`), 'utf8');
            assert.match(log, /intentional proof process failure/);
            assert.doesNotMatch(runShell(step), /BW_\w+_BASELINE|--qualification-manifest|\|\|\s*true/);
        }
        const cadDir = 'test-results/browser-proof/lightcad3';
        assert.deepEqual(argumentsByScript.get('scripts/verify-cad-dwg-browser.mjs'), ['http://127.0.0.1:8617/', 'test/fixtures/cad/browser/inch-plate.dwg', `${cadDir}/roundtrip.dwg`]);
        assert.deepEqual(argumentsByScript.get('scripts/verify-cad-step-browser.mjs'), ['http://127.0.0.1:8617/', 'test/fixtures/cad/browser/Adafruit3777.step']);
        assert.deepEqual(argumentsByScript.get('scripts/verify-cad-dxf-region-browser.mjs'), ['http://127.0.0.1:8617/', '', `${cadDir}/region.dxf`, `${cadDir}/region.pdf`]);
        assert.deepEqual(argumentsByScript.get('scripts/verify-cad-path-dxf-browser.mjs'), ['http://127.0.0.1:8617/', '', `${cadDir}/path.dxf`]);
        assert.deepEqual(argumentsByScript.get('scripts/verify-owned-console-code-tab.mjs'), ['--url', 'http://127.0.0.1:8617/', '--out', 'test-results/browser-proof/lightartwork/owned-console/current.json']);
        assert.deepEqual(argumentsByScript.get('scripts/verify-academy-browser.mjs'), ['http://127.0.0.1:8617/']);
    } finally { rmSync(cwd, {recursive: true, force: true}); }
});

test('Academy has a real-app caller, retained evidence and conservative content-change selection', () => {
    const proof = proofs.find(step => step.id === 'bw_proof_academy_browser');
    assert(proof, 'the Academy browser proof is independently called');
    assert.deepEqual(shardsOf(proof), ['lightartwork']);
    assert.equal(proof.timeout, 8);
    assert.match(runShell(proof), /BW_STEP_BUDGET_MIN=8 node --import \.\/scripts\/lib\/register-gui-scope\.mjs scripts\/verify-academy-browser\.mjs http:\/\/127\.0\.0\.1:8617\//);
    assert(source.includes("bw_proof_academy_browser\t${{ steps['bw_proof_academy_browser'].outcome }}\t${{ steps['bw_proof_academy_browser'].conclusion }}"),
        'the runner terminal audit records the actual proof outcome');
    const upload = browser.steps.find(step => step.id === 'bw_proof_lightartwork_evidence');
    assert.match(body(upload), /path: test-results\/browser-proof\/lightartwork\//);
    const context = loadContext(ROOT);
    assert.deepEqual(decide(['scripts/verify-academy-browser.mjs'], context).needed, ['lightartwork']);
    for (const file of ['curriculum/python-intro/trial.json', 'curriculum/python-intro/code/output-predict.py',
        'overlay/scratch-gui/src/components/tw-pseudocode/academy-panel.jsx']) {
        assert(decide([file], context).needed.includes('lightartwork'), `${file}: the real Academy journey must run`);
    }
});

test('ordinary PR builds run the same Academy journey and retain its failed verdict and evidence', () => {
    const build = jobs.get('build');
    const proof = build.steps.find(step => step.id === 'academy_browser');
    assert(proof, 'the ordinary build independently runs the Academy journey');
    assert.equal(proof.timeout, 8);
    assert.match(body(proof), /steps\.build_editor\.outcome == 'success'/);
    assert.match(body(proof), /steps\.unit_playwright\.outcome == 'success'/);
    const cwd = scratch('bw-academy-build-wiring-');
    try {
        writeFileSync(path.join(cwd, 'node'), `#!${process.execPath}\nconsole.log('fixture-argv ' + JSON.stringify(process.argv.slice(2)));\nconsole.error('intentional Academy proof failure');\nprocess.exit(42);\n`, {mode: 0o755});
        const result = spawnSync('/bin/bash', ['-c', runShell(proof)], {
            cwd, env: {...process.env, PATH: `${cwd}:${process.env.PATH}`}, encoding: 'utf8', timeout: 5000
        });
        assert.equal(result.status, 42, 'retaining output must preserve the failing proof status');
        const args = JSON.parse(result.stdout.split('\n').find(line => line.startsWith('fixture-argv '))
            .slice('fixture-argv '.length));
        assert.deepEqual(args, ['--import', './scripts/lib/register-gui-scope.mjs',
            'scripts/verify-academy-browser.mjs', '--built-app', 'test-results/academy-browser']);
        assert.match(readFileSync(path.join(cwd, 'test-results/academy-browser/run.log'), 'utf8'),
            /intentional Academy proof failure/);
    } finally { rmSync(cwd, {recursive: true, force: true}); }
    const upload = build.steps.find(step => step.name === 'Retain Academy browser report and screenshots');
    assert(upload);
    assert.match(body(upload), /steps\.academy_browser\.outcome == 'failure'/);
    assert.match(body(upload), /path: test-results\/academy-browser\//);
    assert.match(body(upload), /if-no-files-found: error/);
});

test('the actual built-app entry point preserves child failures and closes its confined server', async () => {
    const source = readFileSync(path.join(ROOT, 'scripts/verify-academy-browser.mjs'), 'utf8');
    const marker = 'const runBuiltAppProof = async () => {';
    const at = source.indexOf(marker);
    assert(at >= 0);
    const open = at + marker.length - 1;
    const actual = balancedFrom(source, open, '{', '}', 'runBuiltAppProof')
        .replace("const {serveBuild} = await import('./verify-logikus-browser.mjs');", '')
        .replaceAll('import.meta.url', JSON.stringify('file:///proof/scripts/verify-academy-browser.mjs'));
    for (const verdict of [{code: 0}, {code: 42}, {signal: 'SIGTERM'}, {error: new Error('spawn failed')}]) {
        let closed = 0, disconnected = 0;
        const calls = [];
        const server = {close(done) { closed++; queueMicrotask(done); }, closeAllConnections() { disconnected++; }};
        const serveBuild = async directory => {
            assert.equal(directory, '/proof/packages/scratch-gui/build');
            return {server, url: 'http://127.0.0.1:12345/'};
        };
        const spawn = (...args) => {
            calls.push(args);
            const child = new EventEmitter();
            queueMicrotask(() => verdict.error ? child.emit('error', verdict.error) :
                child.emit('exit', verdict.code ?? null, verdict.signal ?? null));
            return child;
        };
        const fixtureProcess = {execPath: '/node', execArgv: ['--import', './scripts/lib/register-gui-scope.mjs'],
            argv: ['/node', '/proof/scripts/verify-academy-browser.mjs', '--built-app', 'artifacts/academy'], env: {}};
        const run = new Function('serveBuild', 'spawn', 'path', 'root', 'process', 'fileURLToPath',
            `return async () => ${actual}`)(serveBuild, spawn, path, '/proof', fixtureProcess,
            value => new URL(value).pathname);
        if (verdict.error || verdict.signal) await assert.rejects(run(), /spawn failed|terminated by SIGTERM/);
        else assert.equal(await run(), verdict.code);
        assert.equal(closed, 1);
        assert.equal(disconnected, 1);
        assert.deepEqual(calls[0][1], ['--import', './scripts/lib/register-gui-scope.mjs',
            '/proof/scripts/verify-academy-browser.mjs', 'http://127.0.0.1:12345/', 'artifacts/academy']);
        assert.equal(calls[0][2].stdio, 'inherit');
    }
});

test('new proof families remain selected when a PR also changes another browser family', () => {
    const tier = jobs.get('scope').steps.find(step => step.id === 'tier');
    const shell = runShell(tier);
    const bindings = [...body(tier).matchAll(/^          (NEED_[A-Z0-9_]+): \$\{\{ steps\.files\.outputs\.scope_([a-z0-9]+) \}\}$/gm)];
    const ctx = loadContext(ROOT);
    const cwd = scratch('bw-proof-scope-');
    const execute = (text, needed, {full = false} = {}) => {
        const output = path.join(cwd, 'github-output');
        writeFileSync(output, '');
        const env = {...process.env, EVENT: 'pull_request', ACTION: 'synchronize', LABEL: '', HAS_FULL: String(full), HAS_BUILD: 'false', HAS_BROWSER: String(!full), DOCS_ONLY: 'false', GITHUB_OUTPUT: output};
        for (const [, key, shard] of bindings) env[key] = String(needed.includes(shard));
        const result = spawnSync('/bin/bash', ['-c', text], {cwd, env, encoding: 'utf8', timeout: 5000});
        assert.equal(result.status, 0, result.stderr);
        return Object.fromEntries(readFileSync(output, 'utf8').trim().split('\n').map(line => line.split('=')));
    };
    try {
        for (const shard of ['lightcad1', 'lightcad2', 'lightcad3', 'lightartwork', 'robotview']) {
            const proof = proofs.find(step => shardsOf(step)[0] === shard);
            const script = /node --import \S+ (scripts\/verify-[\w-]+\.mjs)/.exec(runShell(proof))[1];
            assert.deepEqual(decide([script], ctx).needed, [shard], 'the real caller discovery selects its shard');
            const family = shard === 'robotview' ? 'robotlab' : 'light';
            const other = shard === 'robotview' ? 'light' : 'heavy';
            const selected = execute(shell, [shard, other]);
            assert.equal(selected[family], 'true', `${shard}: mixed change must retain its family`);
            assert.equal(selected[other], 'true');
            assert.equal(selected.fast, 'false', 'scoped browser selection does not add the build tier');
            const expanded = execute(shell, [shard], {full: true});
            for (const requested of ['heavy', 'light', 'robotlab', 'fpga']) {
                assert.equal(expanded[requested], 'true', `${shard}: explicit full selection retains ${requested}`);
            }
            assert.equal(expanded.fast, 'true', 'full selection also retains the integrated build tier');
            const clause = family === 'light' ? 'NEED_LIGHTCAD1' : 'NEED_ROBOTVIEW';
            const missingAggregation = shell.split('\n').filter(line => !line.startsWith('if ') || !line.includes(clause)).join('\n');
            assert.notEqual(missingAggregation, shell, 'mutation removes actual tier aggregation');
            assert.equal(execute(missingAggregation, [shard, other])[family], 'false', 'the control exposes the skipped family');
            assert(source.includes(`- shard: \${{ needs.scope.outputs.${family} != 'true' && '${shard}' || 'none' }}`));
        }
    } finally { rmSync(cwd, {recursive: true, force: true}); }
});

test('the bounded browser installer adds Firefox for the robot view proofs and retains Chromium elsewhere', () => {
    const install = browser.steps.find(step => step.id === 'playwright');
    const cwd = scratch('bw-proof-browsers-');
    try {
        mkdirSync(path.join(cwd, 'node_modules/.bin'), {recursive: true});
        writeFileSync(path.join(cwd, 'sudo'), '#!/bin/sh\nexec "$@"\n', {mode: 0o755});
        writeFileSync(path.join(cwd, 'timeout'), '#!/bin/sh\nshift\nshift\nexec "$@"\n', {mode: 0o755});
        writeFileSync(path.join(cwd, 'node_modules/.bin/playwright'), `#!${process.execPath}\nconsole.log('fixture-playwright '+JSON.stringify(process.argv.slice(2)));\n`, {mode: 0o755});
        for (const shard of ['light', 'lightcad1', 'lightartwork', 'robotview']) {
            const result = spawnSync('/bin/bash', ['-c', runShell(install)], {cwd, env: {...process.env, BW_BROWSER_SHARD: shard, PATH: `${cwd}:${process.env.PATH}`}, encoding: 'utf8', timeout: 5000});
            assert.equal(result.status, 0, result.stderr);
            const calls = result.stdout.trim().split('\n').map(line => JSON.parse(line.slice('fixture-playwright '.length)));
            const engines = shard === 'robotview' ? ['chromium', 'firefox'] : ['chromium'];
            assert.deepEqual(calls, [['install-deps', ...engines], ['install', ...engines]]);
        }
        const build = browser.steps.find(step => step.id === 'build_editor_browser');
        assert(body(build).includes("BW_ENABLE_CAD: ${{ startsWith(matrix.shard, 'light') && '1' || '0' }}"));
    } finally { rmSync(cwd, {recursive: true, force: true}); }
});
