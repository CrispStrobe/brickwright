// Replay the actual CI assertion against downloaded, unchanged hosted reports.
// Negative cases are labeled mutations; they are not claimed simulator runs.
import assert from 'node:assert/strict';
import {mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../..');
const workflow = readFileSync(join(root, '.github/workflows/ci.yml'), 'utf8');
const blocks = [...workflow.matchAll(/^( +)node --input-type=module <<'JS'\n([\s\S]*?)^\1JS\s*$/gm)]
    .map(match => match[2]).filter(body => body.includes('report.fixtures.map'));
assert.equal(blocks.length, 1, 'identify exactly the real board-receipt assertion');
const fixed = blocks[0];
const original = readFileSync(join(here, 'original-assertion.mjs'), 'utf8');
const controls = [
    ['missing-formatted-data', report => { report.fixtures.pop(); }],
    ['duplicate-fixture-identity', report => { report.fixtures.at(-1).fixture = report.fixtures[0].fixture; }],
    ['summary-build-only', report => { report.validation.status = 'build-only'; }],
    ['fixture-build-only', report => { report.fixtures.at(-1).validation.status = 'build-only'; }],
    ['single-cold-boot', report => { report.fixtures.at(-1).coldBoots.pop(); }],
    ['unchecked-formatted-uart', report => { report.fixtures.at(-1).validation.uartComparison = 'unchecked'; }],
    ['wrong-overflow-uart-mode', report => {
        report.fixtures.find(fixture => fixture.fixture.endsWith('/overflow.bas'))
            .validation.uartComparison = 'exact-bytes';
    }]
];
const results = [];
const temporary = mkdtempSync(join(here, 'replay-'));
try {
    const reports = join(temporary, '.build/compiler-board-proof');
    mkdirSync(reports, {recursive: true});
    const execute = (target, name, source, report, expectedSuccess) => {
        writeFileSync(join(reports, target + '.json'), JSON.stringify(report));
        const child = spawnSync(process.execPath, ['--input-type=module', '-'], {
            input: source, cwd: temporary,
            env: {...process.env, COMPILER_BOARD_TARGET: target},
            encoding: 'utf8', timeout: 10_000
        });
        assert.ifError(child.error);
        assert.equal(child.signal, null, name);
        assert.equal(child.status === 0, expectedSuccess, `${target}/${name}: ${child.stderr}`);
        if (!expectedSuccess) assert.match(child.stderr, /AssertionError/, `${target}/${name}`);
        results.push({target, name, expectedSuccess, exitStatus: child.status});
    };
    for (const target of ['arduino-uno', 'pico']) {
        const report = JSON.parse(readFileSync(join(here, target + '.json'), 'utf8'));
        execute(target, 'original-rejects-real-five-fixture-report', original, report, false);
        execute(target, 'fixed-accepts-real-five-fixture-report', fixed, report, true);
        for (const [name, mutate] of controls) {
            const changed = structuredClone(report);
            mutate(changed);
            execute(target, name, fixed, changed, false);
        }
    }
} finally {
    rmSync(temporary, {recursive: true, force: true});
}
console.log(JSON.stringify({schema: 'crispbasic.ci-board-fixture-replay.v1',
    cases: results.length, actualReportsAccepted: 2, originalFailuresReproduced: 2,
    negativeControlsRejected: controls.length * 2, results}, null, 2));
