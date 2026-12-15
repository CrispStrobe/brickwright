// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import pins from '../vendor-pins.json' with {type: 'json'};
import {reportMachineRoutes} from './lib/machine-route-report.mjs';

// The browser bundler resolves these two JSON imports. Add the attributes
// Node requires for this import only, then use the unchanged production runner.
const entry = new URL('../overlay/scratch-gui/src/lib/bw-native-benchmarks/index.js', import.meta.url);

async function loadBenchmarks () {
    const hooks = registerHooks({
        resolve (specifier, context, next) {
            const resolved = next(specifier, context);
            if (context.parentURL === entry.href && ['./catalog.json', './provenance.json'].includes(specifier)) {
                return {...resolved, importAttributes: {type: 'json'}};
            }
            return resolved;
        }
    });
    try {
        return await import(entry);
    } finally {
        hooks.deregister();
    }
}

const cases = {
    'native-sieve': result => {
        assert.equal(result.exitCode, null, 'The raw guest halts without invoking DOS.');
        assert.equal(result.stdout, 'NATIVE386 SIEVE n=8192 passes=20 primes=1028 sum=3908641\n');
        return 'the raw guest halted after 20 passes and printed the exact prime count and sum';
    },
    topbench: result => {
        assert.equal(result.exitCode, 4);
        assert.equal(result.videoQueriesValid, true);
        assert.ok(result.screen.some(row => /^Score:\s+\d/.test(row)), 'Missing numeric TOPBENCH score.');
        return 'the DOS guest produced a numeric screen score and completed its video queries';
    },
    whetstone: result => {
        assert.equal(result.exitCode, 0);
        assert.equal(result.whetstone?.valid, true);
        assert.equal(result.whetstone?.modulesValid, true);
        assert.match(result.stdout, /C Converted Double Precision Whetstones:/);
        return 'the double-precision DOS guest passed its numeric module checks';
    }
};

let benchmarks;
async function verifyBenchmark (id, check) {
    const {fetchAssets, runNativeBenchmark} = await (benchmarks ??= loadBenchmarks());
    const assets = await fetchAssets(id, {signal: AbortSignal.timeout(120_000)});
    if (id === 'native-sieve') {
        const stop = new AbortController();
        let retiredBeforeStop = 0;
        await assert.rejects(runNativeBenchmark(assets, {
            signal: stop.signal,
            onProgress (progress) {
                retiredBeforeStop = progress.retired;
                stop.abort();
            }
        }), /Stopped; no accepted result/);
        assert.ok(retiredBeforeStop > 0);
    }
    const result = await runNativeBenchmark(assets);
    assert.equal(result.backend, 'ExperimentalI80386ATMachine');
    assert.equal(result.status, 'complete', JSON.stringify({
        status: result.status, exitCode: result.exitCode, unsupported: result.unsupported
    }));
    assert.equal(result.accepted, true);
    assert.equal(result.terminated, true);
    assert.ok(result.retired > 0, 'No native instructions retired.');
    assert.deepEqual(result.unsupported, []);
    return check(result);
}

const routes = new Map(Object.entries(cases).map(([id, check]) => [id, () => verifyBenchmark(id, check)]));
process.exitCode = await reportMachineRoutes(routes, {
    script: 'scripts/verify-native-benchmarks-cli.mjs', argv: process.argv.slice(2), boardPin: pins['bw-board']
});
