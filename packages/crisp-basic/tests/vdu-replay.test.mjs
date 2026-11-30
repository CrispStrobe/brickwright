import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {link, mkdir, mkdtemp, readFile, rm, symlink, truncate, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {bundleVDU, createVDUReplaySource, MAX_VDU_REPLAY_BYTES,
    VDU_REPLAY_ASSET_PATH, VDU_REPLAY_RECEIPT_PATH} from '../src/vdu-replay.mjs';
import {runVDUReplayCli} from '../src/vdu-replay-cli.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
async function setup(t) {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-vdu-test-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const pack = join(dir, 'runtime'); await mkdir(pack);
    const files = new Map([
        ['runtime.js', Buffer.from('function createCrispBasicSDL(){};var mainScriptUrlOrBlob;')],
        ['runtime.wasm', Buffer.from([0, 97, 115, 109, 1, 0, 0, 0])],
        ['notice.txt', Buffer.from('BBCSDL test notice')]
    ]);
    for (const [path, bytes] of files) await writeFile(join(pack, path), bytes);
    await writeFile(join(pack, 'build.json'), JSON.stringify({
        schemaVersion: 1, hostABI: 1, format: 'crispbasic-sdl-web-runtime', backend: 'bbcsdl-sdl-wasm',
        upstreamCommit: 'test-pin', module: 'runtime.js', wasm: 'runtime.wasm',
        files: [...files].map(([path, bytes]) => ({path, bytes: bytes.length, sha256: digest(bytes)})),
        notices: [{name: 'BBCSDL', path: 'notice.txt'}], assets: [], capabilities: {graphics: true}, limitations: []
    }));
    return {dir, pack, filename: join(dir, 'capture.vdu'), output: join(dir, 'capture.html')};
}
async function payload(path) {
    const html = await readFile(path, 'utf8');
    return JSON.parse(html.match(/id="crispbasic-sdl-payload">([\s\S]*?)<\/script>/)[1]);
}

test('VDU replay snapshots all byte values and embeds its independent identity receipt', async t => {
    const {pack, filename, output} = await setup(t);
    const input = Uint8Array.from({length: 256}, (_, i) => i), expected = Buffer.from(input);
    await writeFile(filename, input);
    const pending = bundleVDU(input, {filename, output, target: 'web', runtimePack: pack});
    input.fill(65);
    const result = await pending, page = await payload(output);
    const asset = page.resources.find(value => value.path === VDU_REPLAY_ASSET_PATH);
    const receipt = JSON.parse(Buffer.from(page.resources.find(value => value.path === VDU_REPLAY_RECEIPT_PATH).data, 'base64'));
    assert.deepEqual(Buffer.from(asset.data, 'base64'), expected);
    assert.equal(asset.sha256, digest(expected));
    assert.equal(result.kind, 'vdu-replay');
    assert.deepEqual(receipt, result.replay);
    assert.deepEqual(receipt.input, {filename: 'capture.vdu', bytes: 256, sha256: digest(expected)});
    assert.equal(receipt.hold, 'none');
    assert.equal(receipt.semantics.synchronousGraphicsQueries, false);
    assert.equal(receipt.semantics.liveStreaming, false);
    assert.match(Buffer.from(page.program, 'base64').toString('ascii'), /WHILE NOT EOF#f%\n\d+ VDU BGET#f%/);
    assert.equal(Buffer.from(page.program, 'base64').includes('MODE'), false, 'no display state is added');
    assert.deepEqual(await readFile(filename), expected);
});

test('empty and partial-command captures remain byte-exact resources', async t => {
    const {dir, pack, filename} = await setup(t);
    for (const [name, bytes] of [['empty', Buffer.alloc(0)], ['partial', Buffer.from([25, 69, 255])]]) {
        const result = await bundleVDU(bytes, {filename, output: join(dir, name + '.html'), target: 'web', runtimePack: pack});
        const page = await payload(result.path);
        assert.deepEqual(Buffer.from(page.resources.find(value => value.path === VDU_REPLAY_ASSET_PATH).data, 'base64'), bytes);
        assert.equal(result.replay.input.bytes, bytes.length);
    }
});

test('bounded byte-only input and explicit replay options reject unsuitable contracts', async () => {
    for (const input of ['VDU 65', [65], new DataView(new ArrayBuffer(1)), new Uint16Array([65])]) {
        await assert.rejects(bundleVDU(input), /Uint8Array or Buffer/);
    }
    await assert.rejects(bundleVDU(new Uint8Array(MAX_VDU_REPLAY_BYTES + 1)), /exceeds 16 MiB/);
    await assert.rejects(bundleVDU(new Uint8Array(new SharedArrayBuffer(1))), /SharedArrayBuffer/);
    await assert.rejects(bundleVDU(Buffer.alloc(0), {target: 'arduino-uno'}), /Unsupported VDU replay target/);
    await assert.rejects(bundleVDU(Buffer.alloc(0), {profile: 'headless'}), /Unsupported VDU replay option/);
    await assert.rejects(bundleVDU(Buffer.alloc(0), {target: 'web', hold: 1}), /hold must be a boolean/);
    await assert.rejects(bundleVDU(Buffer.alloc(0), {target: 'web', overwrite: 1}), /overwrite must be a boolean/);
    assert.throws(() => createVDUReplaySource({hold: 'yes'}), /hold must be a boolean/);
    assert.match(createVDUReplaySource({hold: true}), /CLOSE#f%\nkey%=GET\nEND\n$/);
    assert.doesNotMatch(createVDUReplaySource(), /key%=GET/);
});

test('replay refuses to replace its original capture or symlink and hard-link aliases', async t => {
    const {dir, pack, filename} = await setup(t), input = Buffer.from([0, 13, 10, 255]);
    await writeFile(filename, input);
    const symbolic = join(dir, 'symbolic.html'), hard = join(dir, 'hard.html');
    await symlink(filename, symbolic); await link(filename, hard);
    for (const output of [filename, symbolic, hard]) {
        await assert.rejects(bundleVDU(input, {filename, output, target: 'web', runtimePack: pack, overwrite: true}),
            /output must differ from its input/);
        assert.deepEqual(await readFile(filename), input);
    }
});

test('CLI packages raw files and emits a parseable replay receipt', async t => {
    const {pack, filename, output} = await setup(t), input = Buffer.from([0, 13, 10, 0xc3, 0xa9, 0xff]);
    await writeFile(filename, input);
    let printed = '';
    const result = await runVDUReplayCli([filename, '--target', 'web', '--runtime-pack', pack, '-o', output, '--no-hold', '--json'],
        {writeOut: value => { printed += value; }});
    assert.equal(JSON.parse(printed).sha256, result.sha256);
    assert.equal(result.replay.input.sha256, digest(input));
    assert.equal(result.replay.hold, 'none');
    const page = await payload(output);
    assert.deepEqual(Buffer.from(page.resources.find(value => value.path === VDU_REPLAY_ASSET_PATH).data, 'base64'), input);
    assert.deepEqual(await readFile(filename), input);
});

test('CLI errors preserve inputs and reject oversized files before packaging', async t => {
    const {dir, pack, filename} = await setup(t);
    await writeFile(filename, Buffer.from([0, 255]));
    const noOutput = {writeOut: () => { throw new Error('Unexpected output'); }};
    await assert.rejects(runVDUReplayCli([filename, '--force', '-o', filename, '--target', 'web', '--runtime-pack', pack], noOutput),
        /output must differ from its input/);
    assert.deepEqual(await readFile(filename), Buffer.from([0, 255]));
    await assert.rejects(runVDUReplayCli([filename, '--target', 'web', '--target', 'web'], noOutput), /only once/);
    await assert.rejects(runVDUReplayCli([filename, '--profile', 'headless'], noOutput), /Unknown option/);
    await assert.rejects(runVDUReplayCli([], noOutput), /expects one raw VDU capture/);
    await assert.rejects(runVDUReplayCli([dir], noOutput), /ordinary file/);
    await truncate(filename, MAX_VDU_REPLAY_BYTES + 1);
    await assert.rejects(runVDUReplayCli([filename], noOutput), /exceeds 16 MiB/);
});
