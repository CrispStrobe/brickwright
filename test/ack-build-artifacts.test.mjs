// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackArtifactExportRoutes, ackInAppRoutes, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack.js';

const loadCompiler = async () => {
    const {createCompiler} = await import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs');
    return {createCompiler: () => createCompiler({timeoutMs: 120000})};
};
const listings = {
    c: '#include <stdio.h>\nint main(void) { puts("Hello, Brickwright!"); return 0; }\n',
    pascal: "program greeting(output); begin writeln('Hello, Brickwright!') end.",
    modula2: 'MODULE Greeting; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString("Hello, Brickwright!"); WriteLn END Greeting.',
    'ack-basic': '10 PRINT "Hello, Brickwright!"\n20 END\n'
};

test('all packaged ACK export-only pairs emit their expected formats at O0 and O1', {timeout: 900000}, async t => {
    let count = 0;
    for (const [language, listing] of Object.entries(listings)) {
        const targets = ackArtifactExportRoutes(language);
        assert.equal(targets.length, 9);
        for (const route of targets) {
            assert.equal(route.device, null);
            assert.equal(route.exportOnly, true);
            assert.ok(!ackInAppRoutes(language).some(active => active.platform === route.platform));
            await t.test(`${language} → ${route.platform}`, async () => {
                for (const optimize of [0, 1]) {
                    const bytes = await compileAck(listing, route,
                        {loadCompiler, optimize, fetcher: () => assert.fail('ACK source must compile locally')});
                    assert.ok(bytes instanceof Uint8Array && bytes.length >= 20);
                }
            });
            count++;
        }
    }
    assert.equal(count, 36);
});

test('ACK exports reject incorrect target bytes and unknown targets', async () => {
    const route = ackArtifactExportRoutes('c').find(item => item.platform === 'linuxmips');
    const invalidArtifact = new Uint8Array(64);
    invalidArtifact.set([0x7f, 0x45, 0x4c, 0x46, 1, 1, 1]);
    invalidArtifact[18] = 3; // i386 ELF.
    await assert.rejects(compileAck(listings.c, route, {loadCompiler: async () => ({
        createCompiler: () => ({
            compile: async input => ({target: input.target, filename: input.output, language: input.language,
                artifact: invalidArtifact}),
            dispose() {}
        })
    })}), /invalid Linux MIPS artifact/);
    await assert.rejects(compileAck(listings.c, {...route, platform: 'unknown'}), /unavailable/);
});

test('a same-architecture ELF with an entry outside executable file data is rejected', async () => {
    const route = ackArtifactExportRoutes('c').find(item => item.platform === 'linux386');
    const artifact = await compileAck(listings.c, route, {loadCompiler});
    new DataView(artifact.buffer, artifact.byteOffset, artifact.byteLength).setUint32(24, 0xffffffff, true);
    await assert.rejects(compileAck(listings.c, route, {loadCompiler: async () => ({
        createCompiler: () => ({
            compile: async input => ({target: input.target, filename: input.output, language: input.language, artifact}),
            dispose() {}
        })
    })}), /invalid Linux i386 artifact/);
});

test('Fortran, Occam and Algol emit Linux executable downloads at O0 and O1', {timeout: 300000}, async t => {
    for (const language of ['fortran', 'occam', 'algol68']) {
        const source = examples.find(example => example.language === language && example.routes.includes('ack:em24')).source;
        const routes = ackArtifactExportRoutes(language);
        assert.deepEqual(routes.map(route => route.platform), ['linux386', 'linuxmips', 'linuxppc']);
        for (const route of routes) {
            await t.test(`${language} → ${route.platform}`, async () => {
                assert.equal(route.device, null);
                assert.equal(route.exportOnly, true);
                assert.ok(!ackInAppRoutes(language).some(active => active.platform === route.platform));
                for (const optimize of [0, 1]) {
                    const bytes = await compileAck(source, route, {loadCompiler, optimize});
                    assert.ok(bytes instanceof Uint8Array && bytes.length >= 52);
                }
            });
        }
    }
});
