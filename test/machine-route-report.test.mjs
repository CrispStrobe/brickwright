// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {reportMachineRoutes} from '../scripts/lib/machine-route-report.mjs';

async function run (argv, entries, missing = []) {
    const stdout = [];
    const stderr = [];
    let tick = 0;
    const status = await reportMachineRoutes(new Map(entries), {
        script: 'scripts/verify-dos-guests.mjs', argv, missing: new Map(missing), boardPin: 'a'.repeat(40),
        log: message => stdout.push(message), diagnostic: message => stderr.push(message), now: () => (tick += 11)
    });
    return {status, stdout, stderr};
}

const optional = ['logo53', 'Original Logo archive required.'];

test('the inventory lists optional routes in registration order without running a guest', async () => {
    const result = await run(['--list', '--json'], [['xt', assert.fail], ['logo53', assert.fail]], [optional]);
    assert.equal(result.status, 0);
    assert.deepEqual(result.stderr, []);
    assert.deepEqual(JSON.parse(result.stdout[0]), {
        boardPin: 'a'.repeat(40),
        routes: [{id: 'xt', available: true}, {id: 'logo53', available: false, reason: optional[1]}]
    });
});

test('the default report counts unavailable optional routes as skipped', async () => {
    const result = await run(['--json'], [['xt', () => 'Booted'], ['logo53', assert.fail]], [optional]);
    assert.equal(result.status, 0);
    assert.equal(result.stdout.length, 1);
    assert.deepEqual(JSON.parse(result.stdout[0]), {
        boardPin: 'a'.repeat(40), counts: {passed: 1, failed: 0, skipped: 1},
        results: [
            {id: 'xt', status: 'passed', elapsedMs: 11, message: 'Booted'},
            {id: 'logo53', status: 'skipped', reason: optional[1]}
        ]
    });
    assert.ok(result.stderr.some(line => line.startsWith('SKIP logo53:')));
});

test('strict mode counts missing media as a failure and still visits later routes', async () => {
    const result = await run(['--require-all'], [['logo53', assert.fail], ['xt', () => 'Booted']], [optional]);
    assert.equal(result.status, 1);
    assert.match(result.stderr[0], /^FAIL logo53:/);
    assert.ok(result.stdout.includes('PASS xt: Booted'));
    assert.match(result.stdout.at(-1), /2 routes: 1 passed, 1 failed, 0 skipped/);
});

test('an explicitly selected unavailable guest fails with a media diagnostic', async () => {
    const result = await run(['logo53', '--json'], [['logo53', assert.fail]], [optional]);
    assert.equal(result.status, 1);
    assert.deepEqual(JSON.parse(result.stdout[0]).results, [{id: 'logo53', status: 'failed', reason: optional[1]}]);
});

test('a guest exception is recorded once and later named routes still run in first-requested order', async () => {
    const calls = [];
    const result = await run(['at', 'xt', 'at', '--json'], [
        ['xt', async () => { calls.push('xt'); return 'Booted'; }],
        ['at', async () => { calls.push('at'); throw new Error('No DOS prompt'); }],
        ['unselected', assert.fail]
    ]);
    assert.deepEqual(calls, ['at', 'xt']);
    assert.equal(result.status, 1);
    assert.deepEqual(JSON.parse(result.stdout[0]).results, [
        {id: 'at', status: 'failed', elapsedMs: 11, reason: 'No DOS prompt'},
        {id: 'xt', status: 'passed', elapsedMs: 11, message: 'Booted'}
    ]);
    assert.match(result.stderr.find(line => line.startsWith('FAIL')), /No DOS prompt/);
});

test('list filters by named routes and keeps JSON clean', async () => {
    const result = await run(['xt', '--list', '--json'], [['at', assert.fail], ['xt', assert.fail]]);
    assert.equal(result.status, 0);
    assert.deepEqual(JSON.parse(result.stdout[0]).routes, [{id: 'xt', available: true}]);
    assert.deepEqual(result.stderr, []);
});

test('a typo rejects the entire selection before any guest executes', async () => {
    const result = await run(['xt', '--typo', 'unknown'], [['xt', assert.fail]]);
    assert.equal(result.status, 2);
    assert.deepEqual(result.stdout, []);
    assert.ok(result.stderr[0].includes('--typo, unknown'));
    assert.match(result.stderr[2], /^Routes: xt$/);
});

test('help stands alone and strict inventory is rejected before doing guest work', async () => {
    const help = await run(['--help'], [['xt', assert.fail]]);
    assert.equal(help.status, 0);
    assert.match(help.stdout[0], /--require-all/);
    const invalid = await run(['--list', '--require-all'], [['xt', assert.fail]]);
    assert.equal(invalid.status, 2);
    assert.match(invalid.stderr[0], /applies to a run/);
});

test('strict mode runs an optional route when its supplied media is available', async () => {
    const result = await run(['--require-all', '--json'], [['logo53', () => 'Started from selected media']]);
    assert.equal(result.status, 0);
    const report = JSON.parse(result.stdout[0]);
    assert.deepEqual(report.counts, {passed: 1, failed: 0, skipped: 0});
    assert.equal(report.results[0].message, 'Started from selected media');
});

test('the plain inventory tells the caller how to enable an unavailable route', async () => {
    const result = await run(['--list'], [['xt', assert.fail], ['logo53', assert.fail]], [optional]);
    assert.equal(result.status, 0);
    assert.deepEqual(result.stdout, ['xt', 'logo53 — Original Logo archive required.']);
    assert.deepEqual(result.stderr, []);
});

test('only execution enters the machine harness and cleanup follows the last case', async () => {
    const events = [];
    const routes = new Map([
        ['failing', () => { events.push('failing'); throw new Error('boot refused'); }],
        ['healthy', () => { events.push('healthy'); return 'prompt'; }]
    ]);
    const log = line => events.push(line);
    const options = {
        script: 'scripts/verify-8bit-machines.mjs',
        log, diagnostic: () => {},
        async execute (runCases) {
            events.push('setup');
            try {
                await runCases();
            } finally {
                events.push('cleanup');
            }
        }
    };
    assert.equal(await reportMachineRoutes(routes, {...options, argv: ['--help']}), 0);
    assert.match(events.pop(), /Usage: node scripts\/verify-8bit-machines.mjs/);
    assert.equal(await reportMachineRoutes(routes, {...options, argv: ['--list']}), 0);
    assert.deepEqual(events.splice(0), ['failing', 'healthy']);
    assert.equal(await reportMachineRoutes(routes, {...options, argv: ['--json']}), 1);
    assert.deepEqual(events.slice(0, -1), ['setup', 'failing', 'healthy', 'cleanup']);
    assert.deepEqual(JSON.parse(events.at(-1)).counts, {passed: 1, failed: 1, skipped: 0});
});
