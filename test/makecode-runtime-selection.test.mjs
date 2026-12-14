// SPDX-License-Identifier: BSD-3-Clause
// Exercise the real synchronizer, SHA-256 admission, HTTP reads and publication
// with small pinned tarballs. No remote service or installed PXT runtime needed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdtemp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {gzipSync} from 'node:zlib';
import {BASES, TARGETS, TARBALLS, syncMakecodeRuntime} from '../scripts/sync-makecode-runtime.mjs';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const selected = ['--target', 'arcade', '--simulator-only'];
const expectedArcade = ['VERSIONS.json', 'arcade/LICENSE-pxt-arcade.txt', 'arcade/LICENSE-pxt-core.txt',
    'arcade/hardware.json', 'arcade/pxtworker.js', 'arcade/sim/common-sim.js', 'arcade/sim/config.json',
    'arcade/sim/host.html', 'arcade/sim/pxtsim.js', 'arcade/sim/sim.js', 'arcade/sim/simulator.html',
    'arcade/target.json'].sort();

// An independently assembled ustar archive, including its standard checksum.
function tarball (entries) {
    const chunks = [];
    for (const [filename, value] of entries) {
        const bytes = Buffer.from(value);
        const header = Buffer.alloc(512);
        header.write(`package/${filename}`, 0, 100);
        header.write('0000644\0', 100, 8);
        header.write('0000000\0', 108, 8);
        header.write('0000000\0', 116, 8);
        header.write(bytes.length.toString(8).padStart(11, '0') + '\0', 124, 12);
        header.write('00000000000\0', 136, 12);
        header.fill(32, 148, 156);
        header[156] = 48;
        header.write('ustar\0', 257, 6);
        header.write('00', 263, 2);
        const checksum = header.reduce((sum, byte) => sum + byte, 0);
        header.write(checksum.toString(8).padStart(6, '0') + '\0 ', 148, 8);
        chunks.push(header, bytes, Buffer.alloc((512 - bytes.length % 512) % 512));
    }
    return gzipSync(Buffer.concat([...chunks, Buffer.alloc(1024)]));
}

async function fixture (t) {
    const directory = await mkdtemp(join(tmpdir(), 'bw-makecode-selection-'));
    const entries = new Map(Object.keys(TARBALLS).map(id => [id, new Map()]));
    const bundle = JSON.stringify({simulator: {aspectRatio: 1.25, boardDefinition: {id: 'fixture-board'}}, bundledpkgs: {}});
    for (const spec of Object.values(TARGETS)) {
        for (const [id, from] of spec.files) {
            const files = entries.get(id);
            if (from === 'built/hexcache/') files.set(from + 'bundled.hex', ':00000001FF\n');
            else if (from === 'sim/public/') files.set(from + 'simulator.html', '<script src="/cdn/pxtsim.js"></script>');
            else files.set(from, from === 'built/target.json' ? bundle : `${id}: ${from}\n`);
        }
    }
    entries.get(TARGETS.arcade.target).set('targetconfig.json', JSON.stringify({
        hardwareOptions: [{name: 'Fixture hardware', variant: 'hw---samd51'}]
    }));
    const responses = new Map();
    const requests = [];
    const server = createServer((request, response) => {
        requests.push(request.url);
        const bytes = responses.get(request.url);
        // All firmware routes deliberately reproduce the hosted CDN refusal.
        response.writeHead(bytes ? 200 : 403);
        response.end(bytes || 'firmware unavailable');
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    t.after(async () => {
        server.closeAllConnections();
        await new Promise(resolve => server.close(resolve));
        await rm(directory, {recursive: true, force: true});
    });
    const origin = `http://127.0.0.1:${server.address().port}`;
    const pins = Object.fromEntries([...entries].map(([id, files]) => {
        const bytes = tarball(files);
        const pathname = `/npm/${encodeURIComponent(id)}.tgz`;
        responses.set(pathname, bytes);
        return [id, {url: origin + pathname, sha256: sha256(bytes)}];
    }));
    const logs = [];
    const cacheDir = join(directory, 'cache');
    const staticDir = join(directory, 'static');
    const options = {cacheDir, staticDir, tarballPins: pins, log: message => logs.push(message),
        fetch: url => fetch(origin + new URL(url).pathname)};
    const cacheFile = id => join(cacheDir, id.replace('@', '-') + '.tgz');
    const sync = args => syncMakecodeRuntime(args, options);
    return {directory, entries, pins, responses, requests, logs, cacheDir, staticDir, cacheFile, sync};
}

test('selected Arcade simulator sync verifies its assets without requesting unrelated firmware, then checks offline', async t => {
    const f = await fixture(t);
    await mkdir(join(f.staticDir, 'arcade', 'hexcache'), {recursive: true});
    await mkdir(join(f.staticDir, 'microbit'), {recursive: true});
    await writeFile(join(f.staticDir, 'arcade', 'hexcache', 'stale.hex'), 'stale firmware');
    await writeFile(join(f.staticDir, 'microbit', 'stale.js'), 'previous target');
    const result = await f.sync(selected);
    assert.deepEqual(result.targets, ['arcade']);
    assert.equal(result.simulatorOnly, true);
    assert.deepEqual(result.files.sort(), expectedArcade);
    assert.deepEqual((await readdir(f.staticDir, {recursive: true})).filter(name => name.includes('.')).sort(), expectedArcade);
    assert.deepEqual(f.requests.sort(), [TARGETS.arcade.target, TARGETS.arcade.core]
        .map(id => new URL(f.pins[id].url).pathname).sort());
    assert.deepEqual(JSON.parse(await readFile(join(f.staticDir, 'VERSIONS.json'), 'utf8')),
        {arcade: {target: TARGETS.arcade.target, core: TARGETS.arcade.core}});
    assert.deepEqual(JSON.parse(await readFile(join(f.staticDir, 'arcade/hardware.json'), 'utf8')), []);
    const expectedWorker = f.entries.get(TARGETS.arcade.core).get('built/web/pxtworker.js');
    assert.equal(await readFile(join(f.staticDir, 'arcade/pxtworker.js'), 'utf8'), expectedWorker);
    const requestCount = f.requests.length;
    const checked = await f.sync(['--target=arcade', '--simulator-only', '--check']);
    assert.equal(checked.checked, true);
    assert.equal(f.requests.length, requestCount, 'Check mode must use only checksum-verified cached tarballs.');
    await writeFile(join(f.staticDir, 'arcade/pxtworker.js'), 'changed served compiler');
    await assert.rejects(f.sync([...selected, '--check']), /served file\(s\) missing or stale.*arcade\/pxtworker\.js/);
    assert.equal(f.requests.length, requestCount);
    await writeFile(join(f.staticDir, 'arcade/pxtworker.js'), expectedWorker);
    assert.equal((await f.sync([...selected, '--check'])).checked, true);
});

test('selected simulator preparation refuses modified tarball bytes before caching or publishing them', async t => {
    const f = await fixture(t);
    const id = TARGETS.arcade.core;
    const changed = new Map(f.entries.get(id));
    changed.set('built/web/pxtworker.js', '// a valid archive containing a substituted compiler\n');
    f.responses.set(new URL(f.pins[id].url).pathname, tarball(changed));
    await mkdir(f.staticDir);
    await writeFile(join(f.staticDir, 'keep.txt'), 'existing installation');
    await assert.rejects(f.sync(selected), /sha256 .* is not the pinned .*refusing it/);
    await assert.rejects(readFile(f.cacheFile(id)), {code: 'ENOENT'});
    assert.deepEqual(await readdir(f.staticDir), ['keep.txt']);
    assert.equal(await readFile(join(f.staticDir, 'keep.txt'), 'utf8'), 'existing installation');
});

test('selected check mode refuses corrupted cached pins without fetching or replacing served assets', async t => {
    const f = await fixture(t);
    await f.sync(selected);
    const worker = await readFile(join(f.staticDir, 'arcade/pxtworker.js'));
    const count = f.requests.length;
    const changed = new Map(f.entries.get(TARGETS.arcade.core));
    changed.set('built/web/pxtworker.js', '// substituted compiler in a valid cached archive\n');
    await writeFile(f.cacheFile(TARGETS.arcade.core), tarball(changed));
    await assert.rejects(f.sync([...selected, '--check']), /cached .* does not match the pinned sha256/);
    assert.equal(f.requests.length, count);
    assert.deepEqual(await readFile(join(f.staticDir, 'arcade/pxtworker.js')), worker);
});

test('default full synchronization still fetches every target and refuses its required firmware HTTP failure', async t => {
    const f = await fixture(t);
    await mkdir(f.staticDir);
    await writeFile(join(f.staticDir, 'keep.txt'), 'existing installation');
    await assert.rejects(f.sync([]), /microbit base: .* -> HTTP 403/);
    assert.deepEqual(f.requests.filter(url => url.startsWith('/npm/')).sort(),
        Object.values(f.pins).map(pin => new URL(pin.url).pathname).sort());
    assert.deepEqual(f.requests.filter(url => url.startsWith('/compile/')), [`/compile/${BASES.microbit[0].sha}.hex`]);
    assert.deepEqual(await readdir(f.staticDir), ['keep.txt']);
    assert.equal(await readFile(join(f.staticDir, 'keep.txt'), 'utf8'), 'existing installation');
});

test('simulator-only across all targets excludes bundled as well as downloaded firmware', async t => {
    const f = await fixture(t);
    const result = await f.sync(['--simulator-only']);
    assert.deepEqual(result.targets, Object.keys(TARGETS));
    assert.deepEqual(f.requests.sort(), Object.values(f.pins).map(pin => new URL(pin.url).pathname).sort());
    assert.ok(result.files.every(name => !/hexcache|\.hex$/.test(name)), result.files.join('\n'));
    const versions = JSON.parse(await readFile(join(f.staticDir, 'VERSIONS.json'), 'utf8'));
    assert.deepEqual(Object.keys(versions), Object.keys(TARGETS));
});

test('selected full Arcade sync retains optional missing-base behavior and strict/built-base refusals', async t => {
    const f = await fixture(t);
    const result = await f.sync(['--target', 'arcade']);
    assert.equal(result.simulatorOnly, false);
    assert.ok(f.requests.some(url => url.startsWith('/compile/')), 'Full Arcade preparation still requests its MCU bases.');
    assert.ok(f.logs.some(message => /native Arcade builds.*NO_BASE_HEX/.test(message)));
    const installed = await readFile(join(f.staticDir, 'VERSIONS.json'));
    await assert.rejects(f.sync(['--target', 'arcade', '--strict-bases']), /every pinned Arcade base must be present/);
    const count = f.requests.length;
    await assert.rejects(f.sync(['--target', 'arcade', '--built-bases']), /every pinned Arcade base must be present/);
    assert.equal(f.requests.length, count, 'A required local build cannot be substituted with a fetched base.');
    assert.deepEqual(await readFile(join(f.staticDir, 'VERSIONS.json')), installed);
});

test('ambiguous targets and incompatible firmware requirements refuse before any download', async t => {
    const f = await fixture(t);
    for (const args of [
        ['--target'], ['--target='], ['--target', 'unknown'], ['--target', '__proto__'],
        ['--target', 'arcade', '--target', 'microbit'], ['--unknown'],
        ['--simulator-only', '--strict-bases'], ['--simulator-only', '--built-bases'],
        ['--simulator-only', '--emu-bases'], ['--target', 'microbit', '--strict-bases'],
        ['--target', 'arcade', '--emu-bases']
    ]) await assert.rejects(f.sync(args), /target|option|firmware bases|emulator bases/);
    assert.deepEqual(f.requests, []);
    await assert.rejects(readdir(f.staticDir), {code: 'ENOENT'});
});

test('Arcade controls prepares and checks selected pinned assets while retaining the actual browser proof', async () => {
    const workflow = await readFile(new URL('../.github/workflows/arcade-controls.yml', import.meta.url), 'utf8');
    assert.match(workflow, /node scripts\/sync-makecode-runtime\.mjs --target arcade --simulator-only\n/);
    assert.match(workflow, /node scripts\/sync-makecode-runtime\.mjs --target arcade --simulator-only --check/);
    assert.match(workflow, /run: node scripts\/verify-arcade-controls\.mjs/);
    assert.equal((workflow.match(/- 'test\/makecode-runtime-selection\.test\.mjs'/g) || []).length, 2);
    assert.match(workflow, /run: node --test[^\n]*test\/makecode-runtime-selection\.test\.mjs/);
    const suite = JSON.parse(await readFile(new URL('./source-suite.json', import.meta.url), 'utf8'));
    assert.ok(suite.includes('makecode-runtime-selection.test.mjs'));
});
