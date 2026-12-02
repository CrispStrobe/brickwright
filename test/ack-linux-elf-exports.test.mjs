// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackArtifactExportRoutes, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack-frontends.js';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const targets = {linux386: [3, true], linuxmips: [8, true], linuxppc: [20, false]};
const listings = {
    c: '#include <stdio.h>\nint main(void) { puts("Hello"); return 0; }',
    pascal: "program greeting(output); begin writeln('Hello') end.",
    modula2: 'MODULE Greeting; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString("Hello"); WriteLn END Greeting.',
    'ack-basic': '10 PRINT "Hello"\n20 END',
    ...Object.fromEntries(['fortran', 'occam', 'algol68'].map(lang =>
        [lang, examples.find(example => example.language === lang && example.id.endsWith('-greeting')).source.trimEnd()]))
};

for (const [language, listing] of Object.entries(listings)) {
    test(`ACK ${language} exports all three Linux ELF targets at O0 and O1`, async t => {
        const routes = ackArtifactExportRoutes(language);
        assert.deepEqual(routes.map(route => route.platform), Object.keys(targets));
        for (const route of routes) {
            assert.equal(route.device, null);
            assert.equal(route.exportOnly, true);
            assert.equal(ackRouteFor(language, null, route.platform), null);
            await t.test(route.platform, async () => {
                const [machine, littleEndian] = targets[route.platform];
                for (const optimize of [0, 1]) {
                    const bytes = await compileAck(listing, route, {loadCompiler: loadAckCompiler, optimize,
                        fetcher: () => assert.fail('ACK ELF export compiles offline')});
                    assert.equal(bytes[5], littleEndian ? 1 : 2);
                    assert.equal(new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(18, littleEndian), machine);
                }
            });
        }
    });
}

test('ELF export rejects incomplete segments, wrong architectures and invalid entry points', async () => {
    const route = ackArtifactExportRoutes('c').find(item => item.platform === 'linuxmips');
    const artifact = new Uint8Array(88);
    artifact.set([0x7f, 0x45, 0x4c, 0x46, 1, 1, 1]);
    const header = new DataView(artifact.buffer);
    for (const [offset, value] of [[16, 2], [18, 8], [40, 52], [42, 32], [44, 1]]) header.setUint16(offset, value, true);
    for (const [offset, value] of [[20, 1], [24, 0x1000], [28, 52], [52, 1], [56, 84], [60, 0x1000],
        [68, 4], [72, 4], [76, 5]]) header.setUint32(offset, value, true);
    const compile = async candidate => compileAck(listings.c, route, {loadCompiler: async () => ({
        createCompiler: () => ({
            compile: async input => ({target: input.target, filename: input.output, language: input.language, artifact: candidate}),
            dispose () {}
        })
    })});
    assert.equal(await compile(artifact), artifact);
    for (const [offset, value] of [[18, 3], [24, 0xffff], [28, 64], [68, 5], [76, 4]]) {
        const wrong = Uint8Array.from(artifact);
        const view = new DataView(wrong.buffer);
        if (offset === 18) view.setUint16(offset, value, true);
        else view.setUint32(offset, value, true);
        await assert.rejects(compile(wrong), /invalid Linux MIPS ELF/);
    }
    await assert.rejects(compileAck(listings.c, {...route, platform: 'linux68k'}), /unavailable/);
    await assert.rejects(compileAck(listings.c, route, {url: 'https://compiler.example',
        fetcher: () => assert.fail('the app must compile this route offline')}), /unavailable/);
});
