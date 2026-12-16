// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {ACK_PASCAL_C89_PROVIDER, ackPascalC89Available, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runAckExternalEm} from '../overlay/scratch-gui/src/lib/bw-lang/ack-em-console.js';
import {c89Files} from '../overlay/scratch-gui/src/lib/bw-lang/crisplib-pascal-c89.js';
import {crispLibPascalCrcSource} from '../overlay/scratch-gui/src/lib/code-example-pascal-crc.js';
import {pascalCrcProviderSource} from '../overlay/scratch-gui/src/lib/pascal-crc-provider-source.js';
import {createCodeDocument, editCodeDocument, pascalRouteRefusal, readCodeDocument, selectPascalCrcProvider,
    savedPascalRunRoute, selectPascalEngine, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const standalone = 'standalone-pascal';
const mixed = ACK_PASCAL_C89_PROVIDER;
const profile = 'bw-ack-in-app-em44-run';
const source = c89Files['checksum.p'];
const route = ackRouteFor('pascal', null, 'em44');
const hash = value => createHash('sha256').update(value).digest('hex');
const crcDocument = code => createCodeDocument({lang: 'pascal', code, target: null,
    pascal: {engine: 'ack', provider: standalone, profiles: {'scratch-stage': profile}}});
const choose = (doc, provider) => selectPascalCrcProvider(doc, provider, pascalCrcProviderSource(doc.code, provider).code);

test('supplier bytes, edited caller, custom routines and independent drafts survive a provider and dialect round trip', () => {
    assert.equal(hash(source), 'd267ed7280d7149157ef17d87b9f68adf658e88c3b91140eb900792e3850909b');
    const edited = crispLibPascalCrcSource.replace('123456789', '123456788').replaceAll('\n', '\r\n');
    let doc = choose(crcDocument(edited), mixed);
    assert.equal(doc.code, source.replace('123456789', '123456788').replaceAll('\n', '\r\n'));
    const other = doc.code.replace('123456788', 'different');
    doc = editCodeDocument(doc, {lang: 'pascal', code: other});
    doc = selectPascalEngine(doc, 'p5');
    doc = selectPascalEngine(readCodeDocument(JSON.parse(serializeCodeDocument(doc))), 'ack');
    assert.equal(doc.code, other);
    doc = choose(doc, standalone);
    assert.equal(doc.code, edited);
    const custom = edited.replace('lo := lo + 1', 'lo := lo + 3');
    const firstCustom = pascalCrcProviderSource(custom, mixed);
    assert.ok(firstCustom.switchedDeclarations);
    assert.match(firstCustom.code, /123456788/);
    assert.match(firstCustom.code, /extern;/);
    assert.ok(pascalCrcProviderSource('program myown; begin end.', mixed).freshTemplate);
    doc = choose(editCodeDocument(doc, {lang: 'pascal', code: custom}), mixed);
    assert.equal(doc.code, other);
    assert.equal(choose(doc, standalone).code, custom);
    assert.match(pascalRouteRefusal(doc, null), /requires the installed ACK/);
    assert.match(pascalRouteRefusal(doc, 'z80', 'cpm', true), /requires the Stage ACK EM44/);
    assert.equal(pascalRouteRefusal(doc, null, 'em44', true), null);
});

test('the installed compiler physically advertises v1 or refuses C89 without a server fallback', async () => {
    const capable = await ackPascalC89Available(loadAckCompiler);
    const options = {pascalProvider: mixed, loadCompiler: loadAckCompiler,
        fetcher: () => assert.fail('remote compiler request')};
    await assert.rejects(compileAck(source, ackRouteFor('pascal', null, 'em22'), options), /requires the installed ACK/);
    await assert.rejects(compileAck(source, route, {...options, url: 'https://invalid.example/compile'}), /requires the installed ACK/);
    if (!capable) {
        assert.equal(process.env.BW_REQUIRE_PASCAL_C89, undefined, 'The selected qualification package must advertise C89 v1.');
        await assert.rejects(compileAck(source, route, options), /requires the installed ACK/);
        return;
    }
    const doc = choose(crcDocument(crispLibPascalCrcSource), mixed);
    const run = async text => {
        const artifact = await compileAck(text, savedPascalRunRoute(doc, null), options);
        const result = await runAckExternalEm(artifact, {loadRunner: () => import(new URL('em.mjs', ackWasmBundle))});
        assert.equal(result.exitCode, 0);
        assert.equal(result.stderr.length, 0);
        return [hash(artifact), new TextDecoder().decode(result.stdout)];
    };
    // Native ACK at 5423311 produces these same EM44 images.
    assert.deepEqual(await run(source), ['3169cf4e1acbfa30972f3fd6467ea79c3471ea0bdeb3dbdbd0350d54fb0e3fa2', '10673\n']);
    const edited = doc.code.replace('123456789', '123456788');
    const saved = readCodeDocument(JSON.parse(serializeCodeDocument(editCodeDocument(doc, {lang: 'pascal', code: edited}))));
    assert.equal(saved.pascal.provider, mixed);
    assert.deepEqual(await run(saved.code), ['ad17c3927f9d33c488b706e9f3e497940c85b8a3c185d57a7929ab00092571c3', '14736\n']);
    await assert.rejects(compileAck(source.replace("'123456789'", ''), route, options), /checksum\.p/);
});
