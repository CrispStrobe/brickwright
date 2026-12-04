import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {MACHINE_ROUTES, acquireMedia, bsdSum, constantReader, mediaFilename, mediaPin,
    prepareMachineRouteMedia, reviseAmbBook, routeInputs} from '../scripts/prepare-machine-route-media.mjs';

const root = path.resolve(import.meta.dirname, '..');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const temp = async t => {
    const directory = await mkdtemp(path.join(tmpdir(), 'machine-route-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
};

test('media inputs come from literal app bindings, with executable and ambiguous expressions refused', () => {
    const source = "const base = 'https://example.invalid/'; const revision = 'fixed'; " +
        "export const url = `${base}${revision}/archive.zip`; const release = {size: 12, sha256: 'hash'};";
    const get = constantReader(source);
    assert.equal(get('url'), 'https://example.invalid/fixed/archive.zip');
    assert.equal(get('release', 'size'), 12);
    for (const bad of [
        source.replace('size: 12', 'size: fetch("/size")'),
        source.replace('size: 12', 'get size () { return 12; }'),
        source.replace('size: 12', '["size"]: 12'),
        source.replace('size: 12', 'size: 12, size: 99'),
        source.replace('size: 12', 'size: 12, ...override'),
        source.replace('const release', 'let release')
    ]) assert.throws(() => constantReader(bad)('release', 'size'));
    assert.throws(() => constantReader('const a = b; const b = a;')('a'), /Cyclic/);
    assert.throws(() => get('unknown'), /Declared/);
});

test('all 31 routes resolve their 8 preflight media contracts without a copied payload pin', async () => {
    assert.equal(Object.keys(MACHINE_ROUTES).length, 31);
    assert.deepEqual(routeInputs('chip8-pulse-panel-browser'), [], 'the app verifies both downloaded files');
    assert.deepEqual(routeInputs('elks-basic'), [], 'the app downloads its pinned floppy at launch');
    assert.deepEqual(routeInputs('gwbasic-machine'), [], 'the app downloads its pinned floppy at launch');
    const names = [...new Set(Object.values(MACHINE_ROUTES).flat())]
        .filter(name => !name.startsWith('--') && name !== 'revised-amb');
    assert.equal(names.length, 8);
    for (const name of names) {
        const pin = await mediaPin(name);
        assert.equal(hash(await readFile(path.join(root, pin.sourceFile))), pin.sourceSha256);
        assert.match(pin.sha256, /^[a-f0-9]{64}$/);
        assert.ok(pin.size > 0 && pin.size < 64 * 1024 * 1024);
        assert.equal(new URL(pin.url).protocol, 'https:');
    }
});

test('the MINIX browser proof uses the original publisher gzip accepted by Machines', async () => {
    const [name] = routeInputs('minix-native-cc-browser');
    assert.equal(mediaFilename(name), 'hd-64MB.img.gz');
    const {minixCompilerArchive} = await import('../overlay/scratch-gui/src/lib/bw-machines/minix-native-cc.js');
    const {sourceFile, sourceSha256, ...pin} = await mediaPin(name);
    assert.match(sourceFile, /\/minix-native-cc\.js$/);
    assert.equal(sourceSha256, hash(await readFile(path.join(root, sourceFile))));
    assert.deepEqual(pin, minixCompilerArchive);
});

test('Sopwith qualification uses the desktop downloader’s pinned original archive', async () => {
    const sourceFile = 'overlay/scratch-gui/src/lib/bw-machines/guest-downloads.json';
    const registry = await readFile(path.join(root, sourceFile));
    assert.deepEqual(await mediaPin('sopwith'), {
        ...JSON.parse(registry).sopwith, sourceFile, sourceSha256: hash(registry)
    });
});

test('the media stager writes only byte-complete hash-matching original input and never overwrites', async t => {
    const directory = await temp(t), bytes = Buffer.from('actual checked fixture bytes');
    const pin = {url: 'https://example.invalid/original.zip', size: bytes.length, sha256: hash(bytes)};
    const destination = path.join(directory, 'input.zip');
    const receipt = await acquireMedia(pin, destination, {fetchImpl: async (url, options) => {
        assert.equal(url, pin.url); assert.ok(options.signal instanceof AbortSignal);
        return new Response(bytes);
    }});
    assert.deepEqual(await readFile(destination), bytes);
    assert.deepEqual(receipt, {bytes: bytes.length, sha256: pin.sha256});
    await assert.rejects(acquireMedia(pin, destination, {fetchImpl: async () => new Response(bytes)}), /EEXIST/);
    assert.deepEqual(await readFile(destination), bytes);
});

test('corrupt, oversized, truncated, failed and unpinned downloads refuse before writing a media file', async t => {
    const directory = await temp(t), bytes = Buffer.from('bound payload');
    const pin = {url: 'https://example.invalid/original.zip', size: bytes.length, sha256: hash(bytes)};
    for (const [label, response, pattern] of [
        ['hash', () => new Response(Buffer.alloc(bytes.length)), /SHA256 differs/],
        ['long', () => new Response(Buffer.concat([bytes, Buffer.from('x')])), /exceeds/],
        ['short', () => new Response(bytes.subarray(1)), /length differs/],
        ['status', () => new Response('', {status: 503}), /download failed/],
        ['body', () => new Response(null), /download failed/]
    ]) {
        await assert.rejects(acquireMedia(pin, path.join(directory, label), {fetchImpl: async () => response()}), pattern);
        assert.deepEqual(await readdir(directory), []);
    }
    let calls = 0;
    for (const bad of [{...pin, sha256: 'mutable'}, {...pin, size: 0}, {...pin, url: 'http://example.invalid/x'}]) {
        await assert.rejects(acquireMedia(bad, path.join(directory, 'bad'), {fetchImpl: async () => { calls++; }}));
    }
    assert.equal(calls, 0);
});

test('one exact route acquires only its own media; unknown routes fail before I/O', async t => {
    const directory = await temp(t), bytes = Buffer.from('original media');
    const sourceDir = path.join(directory, 'overlay/scratch-gui/src/lib/bw-machines');
    await mkdir(sourceDir, {recursive: true});
    await writeFile(path.join(sourceDir, 'guest-downloads.json'), JSON.stringify({
        freedos14: {url: 'https://example.invalid/freedos.zip', size: bytes.length, sha256: hash(bytes)},
        dojs: {url: 'https://example.invalid/unused.zip', size: 1, sha256: 'a'.repeat(64)}
    }));
    const requests = [], out = path.join(directory, 'out');
    const options = {sourceRoot: directory, fetchImpl: async url => { requests.push(url); return new Response(bytes); }};
    const receipt = await prepareMachineRouteMedia('i80386-data-disk', out, options);
    assert.deepEqual(requests, ['https://example.invalid/freedos.zip']);
    assert.deepEqual(await readdir(out), ['freedos14.zip']);
    assert.equal(receipt.route, 'i80386-data-disk');
    assert.equal(receipt.inputs[0].sha256, hash(bytes));
    for (const bad of ['all', '../alice-pascal-machine', '', 'toString']) {
        assert.throws(() => routeInputs(bad), /Unknown qualification route/);
        await assert.rejects(prepareMachineRouteMedia(bad, out, options), /Unknown qualification route/);
    }
    assert.equal(requests.length, 1);
    const browserOwned = await prepareMachineRouteMedia('machine-guest-downloads', path.join(directory, 'web'), options);
    assert.deepEqual(browserOwned.inputs, []);
    assert.deepEqual(routeInputs('machine-guest-downloads'), ['--web']);
    assert.equal(requests.length, 1, 'the original browser proof must drive its actual pinned web downloader');
    for (const route of ['alice-pascal', 'opengem', 'tpasm', 'grafx2', 'dojs',
        'berkeley-logo', 'gifsicle', 'imgedit', 'ldebug', 'sqlite']) {
        const name = `${route}-machine`;
        assert.deepEqual(routeInputs(name), [route === 'imgedit' ? '--hosted' : '--download']);
        const guest = await prepareMachineRouteMedia(name, path.join(directory, route), options);
        assert.deepEqual(guest.inputs, [], `${name} must acquire media in the app`);
    }
    const interactiveBoots = {
        'floppybird-machine': [],
        'mikeos-basic': ['--hosted'],
        'mikeos-machine': ['--hosted'],
        'sopwith-machine': [],
        'wde-machine': ['--download']
    };
    for (const [name, args] of Object.entries(interactiveBoots)) {
        assert.deepEqual(routeInputs(name), args, name);
        const guest = await prepareMachineRouteMedia(name, path.join(directory, name), options);
        assert.deepEqual(guest.inputs, [], `${name} must acquire media in the app`);
    }
    assert.equal(requests.length, 1, 'no preflight fetch bypasses the browser download paths');
});

test('the retained original AMB book is rebuilt with only its workshop article changed and valid original checksums', async () => {
    const original = await readFile(path.join(root, 'overlay/scratch-gui/static/roms/brickwright-manual.amb'));
    const changed = reviseAmbBook(original);
    assert.equal(changed.length, original.length + ' Revised'.length);
    assert.equal(changed.readUInt16LE(4), original.readUInt16LE(4));
    for (let at = 6; at < 6 + original.readUInt16LE(4) * 20; at += 20) {
        const oldData = original.subarray(original.readUInt32LE(at + 12), original.readUInt32LE(at + 12) + original.readUInt16LE(at + 16));
        const newData = changed.subarray(changed.readUInt32LE(at + 12), changed.readUInt32LE(at + 12) + changed.readUInt16LE(at + 16));
        assert.equal(bsdSum(oldData), original.readUInt16LE(at + 18), 'checksum independently retained in the original artifact');
        assert.equal(bsdSum(newData), changed.readUInt16LE(at + 18));
        const name = original.subarray(at, at + 12).toString().replace(/\0.*$/, '');
        if (name === 'disks.ama') assert.equal(newData.toString(), oldData.toString().replace('%hFloppy Workshop\n', '%hFloppy Workshop Revised\n'));
        else assert.deepEqual(newData, oldData);
    }
    const corrupt = Buffer.from(original); corrupt[corrupt.length - 1] ^= 1;
    assert.throws(() => reviseAmbBook(corrupt), /checksum/);
    const outside = Buffer.from(original); outside.writeUInt32LE(original.length + 1, 18);
    assert.throws(() => reviseAmbBook(outside), /Contiguous|Bounded/);
});

const checkCaller = source => {
    assert.match(source, /on:\n  workflow_dispatch:\n/);
    assert.doesNotMatch(source, /^  (?:push|pull_request|pull_request_target|schedule|workflow_call):/m);
    assert.match(source, /permissions:\n  contents: read\n\n/);
    const jobEnv = /^    env:\n([\s\S]*?)^    steps:/m.exec(source)?.[1];
    assert.ok(jobEnv, 'The actual qualification job declares its environment');
    assert.doesNotMatch(jobEnv, /\$\{\{[^}]*\brunner\s*(?:\.|\[)/,
        'Runner context is unavailable in job-level env before a runner exists');
    assert.match(source, /concurrency:\n  group: machine-route-\$\{\{ github\.run_id \}\}\n  cancel-in-progress: false\n/);
    const options = [...source.matchAll(/^          - ([a-z0-9-]+)$/gm)].map(match => match[1]);
    assert.deepEqual(options, Object.keys(MACHINE_ROUTES));
    const body = /^          case "\$BW_MACHINE_ROUTE" in\n([\s\S]*?)^          esac$/m.exec(source)?.[1];
    assert.ok(body, 'one real selected-route shell dispatch');
    const cases = [...body.matchAll(/^            ([a-z0-9-]+)\)\n              (node [^\n]+)\n              ;;$/gm)];
    assert.deepEqual(cases.map(match => match[1]), options);
    for (const [, route, command] of cases) {
        const args = ['"$PROOF_URL"', ...routeInputs(route).map(name => name.startsWith('--') ? name : `"$BW_MACHINE_MEDIA_DIR/${mediaFilename(name)}"`)];
        assert.equal(command, `node scripts/verify-${route}.mjs ${args.join(' ')} 2>&1 | tee "$EVIDENCE/proof.log"`);
    }
    assert.match(body, /\*\) echo 'Unknown machine route' >&2; exit 2 ;;/);
    assert.match(source, /set -euo pipefail/);
    assert.match(source, /!cancelled\(\) && steps\.media\.outcome == 'success' && steps\.build_editor\.outcome == 'success'/);
    assert.doesNotMatch(source, /BW_SKIP_|continue-on-error:/);
    const actions = [...source.matchAll(/uses: ([^\s]+)/g)];
    assert.equal(actions.length, 3);
    for (const match of actions) assert.match(match[1], /@[0-9a-f]{40}$/);
};

test('the optional workflow executes exactly the selected unchanged gate with its real media argv', async () => {
    const source = await readFile(path.join(root, '.github/workflows/machine-route-qualification.yml'), 'utf8');
    checkCaller(source);
    for (const mutant of [
        source.replace('node scripts/verify-amb-reader.mjs', 'echo node scripts/verify-amb-reader.mjs'),
        source.replace('"$BW_MACHINE_MEDIA_DIR/revised.amb"', '"$BW_MACHINE_MEDIA_DIR/wrong.amb"'),
        source.replace('            ldebug-machine)\n', '            unknown-machine)\n'),
        source.replace('on:\n  workflow_dispatch:', 'on:\n  push:\n  workflow_dispatch:'),
        source.replace('actions/checkout@11d5960a326750d5838078e36cf38b85af677262', 'actions/checkout@v4'),
        source.replace("!cancelled() && steps.media", "steps.media"),
        source.replace('cancel-in-progress: false', 'cancel-in-progress: true'),
        source.replace('group: machine-route-${{ github.run_id }}', 'group: machine-route'),
        source.replace('  contents: read\n', '  contents: read\n  actions: write\n')
    ]) assert.throws(() => checkCaller(mutant));
});

test('the actual preparation shell exports a fresh runner media path for subsequent steps and refuses missing runner inputs', async t => {
    const source = await readFile(path.join(root, '.github/workflows/machine-route-qualification.yml'), 'utf8');
    checkCaller(source);
    const preparation = source.split('      - name: Prepare the ordinary production GUI\n')[1]?.split('      - name:')[0];
    const setup = preparation?.match(/^          printf 'BW_MACHINE_MEDIA_DIR=[^\n]+$/gm);
    assert.equal(setup?.length, 1, 'One actual preparation command exports the media path');
    const directory = await temp(t), runnerTemp = path.join(directory, 'runner temp');
    await mkdir(runnerTemp);
    const environmentFile = path.join(directory, 'github-env');
    const env = {...process.env, RUNNER_TEMP: runnerTemp, GITHUB_ENV: environmentFile};
    const run = childEnv => spawnSync('/bin/bash', ['-euo', 'pipefail', '-c', setup[0].trim()],
        {env: childEnv, encoding: 'utf8'});
    const result = run(env);
    assert.equal(result.status, 0, result.stderr);
    const expected = `BW_MACHINE_MEDIA_DIR=${runnerTemp}/machine-route-media\n`;
    assert.equal(await readFile(environmentFile, 'utf8'), expected);
    assert.deepEqual(await readdir(runnerTemp), [], 'The media stager still receives a fresh output directory');
    for (const name of ['RUNNER_TEMP', 'GITHUB_ENV']) {
        const missing = run({...env, [name]: ''});
        assert.notEqual(missing.status, 0, `Missing ${name} must fail closed`);
        assert.match(missing.stderr, new RegExp(name));
        assert.equal(await readFile(environmentFile, 'utf8'), expected, 'No incomplete environment value was appended');
    }
    const former = source.replace('    env:\n', '    env:\n      BW_MACHINE_MEDIA_DIR: ${{ runner.temp }}/machine-route-media\n');
    assert.notEqual(former, source);
    assert.throws(() => checkCaller(former), /Runner context is unavailable/);
});

const checkCodeCaller = source => {
    for (const event of ['push', 'pull_request']) {
        const trigger = source.split(`  ${event}:\n`)[1]?.split(/^  [a-z_]+:/m)[0];
        assert.ok(trigger, `Existing ${event} trigger`);
        assert.match(trigger, /^      - 'scripts\/verify-code-editor-routes\.mjs'$/m,
            'Changing the actual verifier must summon its own runtime lane');
    }
    const block = source.split('      - name: Drive the Code editor routes with the qualified WASM payload\n');
    assert.equal(block.length, 2);
    const body = block[1].split(/^      - /m, 1)[0];
    assert.match(body, /!cancelled\(\) && steps\.build_editor\.outcome == 'success'/);
    assert.match(body, /timeout-minutes: 8/);
    assert.match(body, /node scripts\/verify-code-editor-routes\.mjs http:\/\/127\.0\.0\.1:8619\/ 2>&1 \| tee artifacts\/crispbasic-production\/editor-routes\.log/);
    assert.match(body, /set -euo pipefail/);
    assert.doesNotMatch(body, /BW_SKIP_|continue-on-error:/);
    assert.match(block[0], /name: crispbasic-wasm-\$\{\{ github\.sha \}\}/);
    assert.match(block[0], /name: Build the complete production editor\n        id: build_editor/);
};

test('the Code editor route runs independently against the dedicated production build with real WASM and both proof branches enabled', async () => {
    const source = await readFile(path.join(root, '.github/workflows/crispbasic.yml'), 'utf8');
    checkCodeCaller(source);
    for (const mutant of [
        source.replace("      - 'scripts/verify-code-editor-routes.mjs'\n", ''),
        source.replaceAll("      - 'scripts/verify-code-editor-routes.mjs'\n", ''),
        source.replace('node scripts/verify-code-editor-routes.mjs http:', 'echo scripts/verify-code-editor-routes.mjs http:'),
        source.replace(/(name: Drive the Code editor routes with the qualified WASM payload\n        if: \$\{\{ )!cancelled\(\) && /, '$1')
    ]) {
        assert.notEqual(mutant, source, 'The actual Code route source changed');
        assert.throws(() => checkCodeCaller(mutant));
    }
});
