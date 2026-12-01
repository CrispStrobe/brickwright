// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack.js';
import {ackActionPrefix, ackAvailableRoutes, isAckFullEm, ackInAppRoutes, ackRouteFor, ackUsesPackagedCompiler, compileAck}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';

const languages = ['pascal', 'modula2', 'ack-basic'];

test('ACK lessons offer exact in-app and machine variants of each packaged execution route', () => {
    const ids = examples.map(example => example.id);
    assert.equal(new Set(ids).size, ids.length);
    for (const language of languages) {
        const selected = examples.filter(example => example.language === language);
        const routes = ackAvailableRoutes(language).filter(ackUsesPackagedCompiler);
        assert.ok(routes.some(route => route.platform === 'cpm'), language);
        for (const route of routes) {
            for (const machine of route.requiresMachine ? [route.device] : route.device ? [null, route.device] : [null]) {
                const variants = selected.filter(example => example.machine === machine &&
                    example.routes.includes(`ack:${route.platform}`));
                const oneConsoleExample = !route.device && (route.platform === 'emvm' || isAckFullEm(route.platform));
                assert.equal(variants.length, route.requiresMachine || oneConsoleExample ? 1 : 2,
                    `${language}/${route.platform}/${machine}`);
                for (const variant of variants) {
                    assert.equal(variant.kind, machine ? 'simulator' : 'stage', variant.id);
                    assert.equal(variant.runProfile, `${ackActionPrefix(route, machine)}-run`, variant.id);
                    assert.equal(variant.routeLabel, route.label, variant.id);
                    assert.ok(variant.title.en && variant.title.de, variant.id);
                }
            }
        }
        assert.ok(!ackInAppRoutes(language).some(route => route.platform === 'mcs51'));
        for (const variant of selected) {
            assert.ok(routes.some(route => variant.routes.includes(`ack:${route.platform}`) &&
                (!variant.machine || variant.machine === route.device)), variant.id);
        }
    }
});

test('each ACK lesson compiles offline and executes under its CP/M profile', async t => {
    const loadCompiler = () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs');
    const cpm = examples.filter(example => example.machine === null && example.routes.includes('ack:cpm') &&
        languages.includes(example.language));
    assert.equal(cpm.length, languages.length * 2);
    for (const example of cpm) {
        await t.test(example.id, async () => {
            const route = ackRouteFor(example.language, 'z80', 'cpm');
            const bytes = await compileAck(example.source, route, {
                loadCompiler, fetcher: () => assert.fail('The packaged ACK route must never send source to a service')
            });
            const result = await runCpmProgram({bytes, maxSteps: 8_000_000});
            assert.equal(result.terminated, true);
            assert.equal(result.exitCode, 0);
            const output = result.screen.trim().replace(/ +/g, ' ');
            const expected = example.id.endsWith('-check-a-measurement') ? 'Below limit' : 'Sum of squares: 55';
            assert.equal(output, expected);
        });
    }
});
