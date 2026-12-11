import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createCrispBasicPackage, packageCrispBasic, CRISPBASIC_SOURCE_FILES} from '../scripts/package-crispbasic.mjs';
import {verifyCrispBasicProductionAssets} from '../scripts/verify-crispbasic-production-assets.mjs';
import {WASM_LOCAL_INPUTS, WASM_UPSTREAM_INPUTS} from '../packages/crisp-basic/wasm/build-inputs.mjs';
import compilerLock from '../crispbasic-compiler.lock.json' with {type: 'json'};
import {starterSource} from '../packages/crisp-basic/scripts/electron-starter-locale.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const readJSON = async path => JSON.parse(await readFile(path, 'utf8'));
const write = async (root, path, bytes) => {
    await mkdir(dirname(join(root, path)), {recursive: true});
    await writeFile(join(root, path), bytes);
};

// Synthetic build records exercise packaging integrity; this fixture is not a
// BASIC interpreter. Actual generated source/worker execution has a separate
// WASM-dependent test:crispbasic-integration job, so ordinary source tests need no compiler.
async function fixture(t) {
    const parent = join(root, 'artifacts');
    await mkdir(parent, {recursive: true});
    const directory = await mkdtemp(join(parent, 'crispbasic-assets-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const packageRoot = join(directory, 'package');
    const destination = join(directory, 'static/crispbasic');
    const sources = new Set([...WASM_LOCAL_INPUTS, ...CRISPBASIC_SOURCE_FILES, 'package.json',
        'LICENSE', 'THIRD-PARTY-NOTICES.md']);
    const starter = 'examples/electron-starter';
    const {programs} = await readJSON(join(root, 'packages/crisp-basic', starter, 'manifest.json'));
    sources.add(starter + '/manifest.json');
    sources.add(starter + '/web/learning.mjs');
    sources.add(starter + '/de/activities.json');
    for (const {id} of programs) {
        sources.add(starter + '/' + id + '.bas');
    }
    for (const source of sources) {
        await write(packageRoot, source, await readFile(join(root, 'packages/crisp-basic', source)));
    }
    const lock = (await readJSON(join(packageRoot, 'upstream.lock.json'))).bbcSDL;
    const toolchain = (await readJSON(join(packageRoot, 'wasm/toolchain.lock.json'))).emscripten;
    const module = Buffer.from('export default () => { throw new Error("synthetic packaging fixture"); };\n');
    const binary = Buffer.from([0, 97, 115, 109, 1, 0, 0, 0]);
    await write(packageRoot, '.build/wasm/crispbasic.mjs', module);
    await write(packageRoot, '.build/wasm/crispbasic.wasm', binary);
    await write(packageRoot, '.build/wasm/BBCSDL-LICENSE.txt',
        await readFile(join(root, 'packages/crisp-basic/native/BBCSDL-LICENSE.txt')));
    for (const notice of toolchain.notices) {
        await write(packageRoot, `.build/wasm/licenses/${basename(notice.path)}`,
            await readFile(join(root, 'packages/crisp-basic', notice.path)));
    }
    const build = {schemaVersion: 1, backend: 'bbcsdl-wasm',
        upstreamCommit: lock.commit, compiler: 'synthetic packaging fixture',
        toolchain, sourceInputs: lock.files.filter(input => WASM_UPSTREAM_INPUTS.includes(input.path)),
        localSourceInputs: await Promise.all(WASM_LOCAL_INPUTS.map(async path =>
            ({path, sha256: sha(await readFile(join(packageRoot, path)))}))),
        moduleSha256: sha(module), wasmSha256: sha(binary), imports: []};
    await write(packageRoot, '.build/wasm/build.json', JSON.stringify(build));
    return {packageRoot, destination, build, directory};
}

test('the relocated runtime includes a working mixed BASIC and 6502 worker with the CPU notice', async t => {
    const options = await fixture(t);
    const manifest = await packageCrispBasic(options);
    assert.ok(manifest.files['src/assembler/bw-board/LICENSE']);
    const compiled = await import(pathToFileURL(join(options.destination, 'src/assembler/compiled-session.mjs')).href);
    assert.equal(typeof compiled.createCompiledElectronSession, 'function');
    const url = pathToFileURL(join(options.destination, 'src/assembler/session.mjs'));
    const {createAssemblySession} = await import(url.href);
    const source = await readFile(join(root, 'packages/crisp-basic/examples/assembler/nmos6502/multiply.bas'), 'utf8');
    const session = await createAssemblySession(source);
    t.after(() => session.stop());
    const stop = await session.resume('continue', {watches: [0x201f]});
    assert.equal(stop.reason, 'write');
    assert.equal(stop.memory[0x201f], 42);
    assert.equal(stop.cycles, 63);
    assert.equal((await session.resume('basic')).event.line, 23);
});

test('a relocated Electron worker renders a held-key scan and a watched screen write', async t => {
    const options = await fixture(t);
    const manifest = await packageCrispBasic(options);
    assert.ok(manifest.files['src/assembler/bw-board/electron.js']);
    assert.ok(manifest.files['src/assembler/electron-vdu.mjs']);
    const {createAssemblySession} = await import(pathToFileURL(join(options.destination, 'src/assembler/session.mjs')).href);
    const source = 'MODE 0:DIM c% 15:P%=c%:[OPT 2:LDA #&AA:STA &3000:RTS]:CALL c%:k%=INKEY(-66)';
    const session = await createAssemblySession(source, {machine: 'electron'});
    t.after(() => session.stop());
    const stop = await session.resume('continue', {watches: [0x3000]});
    assert.equal(stop.reason, 'write');
    assert.equal(stop.memory[0x3000], 170);
    assert.deepEqual([...stop.electron.pixels.slice(0, 8)], [7, 0, 7, 0, 7, 0, 7, 0]);
    const end = await session.resume('continue', {keys: [-66]});
    assert.equal(end.variables['k%'], -1);
});

test('a relocated live Electron resumes GET with sound and a display memory write', async t => {
    const options = await fixture(t);
    const manifest = await packageCrispBasic(options);
    for (const feature of ['audio', 'keys', 'monitor']) {
        assert.ok(manifest.files[`src/assembler/electron-${feature}.mjs`]);
    }
    const {createAssemblySession} = await import(pathToFileURL(join(options.destination, 'src/assembler/session.mjs')).href);
    const source = 'MODE 0:k%=GET:SOUND 1,-12,k%,4:?&3000=k%';
    const session = await createAssemblySession(source, {machine: 'electron', live: true});
    t.after(() => session.stop());
    assert.equal((await session.resume('continue')).reason, 'input');
    const end = await session.resume('continue', {input: 'A'});
    assert.equal(end.memory[0x3000], 65);
    assert.equal(end.electron.heat[0], 1);
    assert.equal(end.electron.sound.notes[0].pitch, 65);
});

test('relocated guest workers expose MOS text readback and the packaged compiler emits the Z80 ABI', async t => {
    const options = await fixture(t);
    const manifest = await packageCrispBasic(options);
    assert.ok(manifest.files['src/assembler/mos.mjs']);
    const {createAssemblySession} = await import(pathToFileURL(join(options.destination, 'src/assembler/session.mjs')).href);
    const source = await readFile(join(root, 'packages/crisp-basic/examples/assembler/nmos6502/mos.bas'), 'utf8');
    const session = await createAssemblySession(source);
    t.after(() => session.stop());
    const stop = await session.resume('continue', {addresses: [0xfff4]});
    assert.equal(stop.screen.cells[2 * stop.screen.width + 5], 72);
    assert.equal(stop.lastStep.service, 'OSBYTE');
    const {compileSource} = await import(pathToFileURL(join(options.destination, 'browser.mjs')).href);
    const basic = await readFile(join(root, 'packages/crisp-basic/examples/assembler/z80/real.bas'), 'utf8');
    const built = compileSource(basic, {target: 'wasm32-brickwright', assembler: 'z80'});
    assert.equal(built.metadata.assemblerABI, 3);
    assert.match(built.c, /crispbasic_z80_v3/);
});

test('packaging produces a complete relocatable payload and a deterministic byte manifest', async t => {
    const options = await fixture(t);
    const manifest = await packageCrispBasic(options);
    assert.deepEqual(manifest.entries, {
        browser: 'browser.mjs', worker: 'src/wasm-worker.mjs', module: 'wasm/crispbasic.mjs'
    });
    assert.equal(manifest.format, 'brickwright-crispbasic');
    assert.ok(manifest.files['licenses/BBCSDL-LICENSE.txt']);
    assert.ok(manifest.files['licenses/EMSCRIPTEN-LICENSE.txt']);
    assert.ok(manifest.files['licenses/MUSL-COPYRIGHT.txt']);
    assert.ok(manifest.files['LICENSE.txt']);
    assert.ok(manifest.files['src/simulation-host.mjs']);
    assert.ok(manifest.files['src/simulation-protocol.mjs']);
    assert.ok(manifest.files['src/board-targets.mjs']);
    assert.ok(manifest.files['src/board-target-catalog.mjs']);
    assert.ok(manifest.files['src/cli-simulation.mjs']);
    for (const [path, identity] of Object.entries(compilerLock.files)) {
        if (path !== 'LICENSE') assert.deepEqual(manifest.files[path], identity, path);
    }
    for (const source of ['src/detokenize.mjs', 'src/file-source.mjs']) {
        assert.ok(manifest.files[source], `${source} is included in the relocated runtime`);
        assert.deepEqual(await readFile(join(options.destination, source)),
            await readFile(join(options.packageRoot, source)), `${source} retains exact supplier bytes`);
    }
    const browser = await import(pathToFileURL(join(options.destination, 'browser.mjs')).href);
    assert.equal(typeof browser.createCompiledWasmSession, 'function');
    assert.equal(typeof browser.compileSource, 'function');
    assert.equal(typeof browser.createSDLStream, 'function');
    assert.equal(browser.resolveBoardTarget('rp2040').id, 'pi_pico',
        'the relocated browser API imports every target dependency');
    const host = browser.createTargetSimulationHost('nano');
    try {
        host.pinMode(13, 'output');
        host.digitalWrite(13, 1);
        assert.equal(host.digitalRead(13), 1);
        assert.equal(host.capabilities.target.id, 'arduino_nano');
    } finally { host.dispose(); }
    assert.equal(Object.keys(manifest.files).some(path => path.startsWith('.') || path.includes('native-session')), false);
    for (const [path, expected] of Object.entries(manifest.files)) {
        const bytes = await readFile(join(options.destination, path));
        assert.equal(bytes.length, expected.bytes, path);
        assert.equal(sha(bytes), expected.sha256, path);
    }
    const first = await readFile(join(options.destination, 'manifest.json'));
    assert.deepEqual(await packageCrispBasic({...options, check: true}), manifest);
    await packageCrispBasic(options);
    assert.deepEqual(await readFile(join(options.destination, 'manifest.json')), first);
    assert.deepEqual(await readFile(join(options.destination, 'src/wasm-worker.mjs')),
        await readFile(join(options.packageRoot, 'src/wasm-worker.mjs')), 'ESM worker bytes stay unmodified');
});

test('the interpreter package rejects a compiler module that differs from the shared lock', async t => {
    const options = await fixture(t);
    await write(options.packageRoot, 'src/compiler/index.mjs', 'export const changed = true;\n');
    await assert.rejects(createCrispBasicPackage(options.packageRoot), /SHA-256 mismatch: src\/compiler\/index\.mjs/);
});

test('check rejects a missing payload without creating it', async t => {
    const options = await fixture(t);
    await assert.rejects(packageCrispBasic({...options, check: true}), /package is missing/);
    await assert.rejects(readFile(join(options.destination, 'manifest.json')), {code: 'ENOENT'});
});

test('check rejects a tampered asset and repackaging repairs it', async t => {
    const options = await fixture(t);
    await packageCrispBasic(options);
    await write(options.destination, 'src/wasm-worker.mjs', 'tampered worker');
    await assert.rejects(packageCrispBasic({...options, check: true}), /asset is stale: src\/wasm-worker/);
    await packageCrispBasic(options);
    await packageCrispBasic({...options, check: true});
});

test('unexpected stale assets are rejected and removed by complete replacement', async t => {
    const options = await fixture(t);
    await packageCrispBasic(options);
    await write(options.destination, 'obsolete.js', 'old payload');
    await assert.rejects(packageCrispBasic({...options, check: true}), /unexpected files/);
    await packageCrispBasic(options);
    await assert.rejects(readFile(join(options.destination, 'obsolete.js')), {code: 'ENOENT'});
});

test('a changed host source refuses stale compiled artifacts before replacing an existing payload', async t => {
    const options = await fixture(t);
    await packageCrispBasic(options);
    const existing = await readFile(join(options.destination, 'manifest.json'));
    await write(options.packageRoot, 'wasm/crispbasic.c', 'changed C host');
    await assert.rejects(packageCrispBasic(options), /SHA-256 mismatch: wasm\/crispbasic.c/);
    assert.deepEqual(await readFile(join(options.destination, 'manifest.json')), existing);
});

test('a changed shared native patcher also invalidates the WASM build', async t => {
    const options = await fixture(t);
    await write(options.packageRoot, 'native/patch-upstream.mjs', 'changed shared patcher');
    await assert.rejects(createCrispBasicPackage(options.packageRoot),
        /SHA-256 mismatch: native\/patch-upstream.mjs/);
});

for (const [path, label] of [
    ['.build/wasm/crispbasic.mjs', 'generated JavaScript module'],
    ['.build/wasm/crispbasic.wasm', 'WASM binary'],
    ['.build/wasm/BBCSDL-LICENSE.txt', 'BBCSDL licence'],
    ['.build/wasm/licenses/EMSCRIPTEN-LICENSE.txt', 'wasm/licenses/EMSCRIPTEN-LICENSE.txt']
]) {
    test(`packaging rejects a corrupt ${label}`, async t => {
        const options = await fixture(t);
        await write(options.packageRoot, path, 'changed bytes');
        await assert.rejects(createCrispBasicPackage(options.packageRoot), error =>
            error.message.includes(`SHA-256 mismatch: ${label}`));
    });
}

test('packaging requires every distribution notice', async t => {
    const options = await fixture(t);
    await rm(join(options.packageRoot, '.build/wasm/licenses/MUSL-COPYRIGHT.txt'));
    await assert.rejects(createCrispBasicPackage(options.packageRoot), /asset is missing: .*MUSL-COPYRIGHT/);
});

test('packaging rejects an old build without local source provenance', async t => {
    const options = await fixture(t);
    delete options.build.localSourceInputs;
    await write(options.packageRoot, '.build/wasm/build.json', JSON.stringify(options.build));
    await assert.rejects(createCrispBasicPackage(options.packageRoot), /no current local source record/);
});

test('packaging verifies the recorded WASM import surface against the compiled module', async t => {
    const options = await fixture(t);
    options.build.imports.push({module: 'env', name: 'unexpected', kind: 'function'});
    await write(options.packageRoot, '.build/wasm/build.json', JSON.stringify(options.build));
    await assert.rejects(createCrispBasicPackage(options.packageRoot), /imports do not match/);
});

test('packaging rejects an incomplete upstream build record', async t => {
    const options = await fixture(t);
    options.build.sourceInputs.pop();
    await write(options.packageRoot, '.build/wasm/build.json', JSON.stringify(options.build));
    await assert.rejects(createCrispBasicPackage(options.packageRoot), /incomplete upstream source records/);
});

async function productionFixture(t) {
    const options = await fixture(t);
    const buildRoot = join(options.directory, 'build');
    const runtimeManifest = await packageCrispBasic({...options, destination: join(buildRoot, 'static/crispbasic')});
    await write(buildRoot, 'brickwright-build.json', JSON.stringify({schema: 2,
        product: 'Brickwright', commit: '1234567', builtAt: '2026-11-27T00:00:00Z'}));
    await write(buildRoot, 'index.html', '<!doctype html><script defer src="gui.12345678.js"></script>');
    await write(buildRoot, 'gui.12345678.js', '/* synthetic production packaging fixture */');
    await write(buildRoot, 'chunks/editor.js', '/* synthetic lazy chunk */');
    return {...options, buildRoot, runtimeManifest, expectedCommit: '1234567890123456789012345678901234567890'};
}

test('production evidence binds emitted entry, chunks and exact runtime to the requested commit', async t => {
    const options = await productionFixture(t);
    const report = await verifyCrispBasicProductionAssets(options);
    assert.equal(report.sourceCommit, options.expectedCommit);
    assert.deepEqual(report.entries, ['gui.12345678.js']);
    assert.equal(report.chunkCount, 1);
    assert.equal(report.assets['chunks/editor.js'].sha256, sha(Buffer.from('/* synthetic lazy chunk */')));
    assert.equal(report.crispbasic.assetCount, Object.keys(options.runtimeManifest.files).length);
    assert.equal(report.crispbasic.files['wasm/crispbasic.wasm'].sha256, options.build.wasmSha256);
});

test('production qualification authenticates emitted bytes instead of accepting an unchanged copied manifest', async t => {
    const options = await productionFixture(t);
    await write(options.buildRoot, 'static/crispbasic/src/wasm-worker.mjs', 'changed after webpack');
    await assert.rejects(verifyCrispBasicProductionAssets(options), /asset is stale: src\/wasm-worker/);
});

test('production qualification refuses a stale build identity and a page without the local GUI entry', async t => {
    const options = await productionFixture(t);
    await assert.rejects(verifyCrispBasicProductionAssets({...options, expectedCommit: '7654321'}),
        /another source commit/);
    for (const source of ['https://example.test/gui.12345678.js', '../gui.12345678.js', 'harness.js']) {
        await write(options.buildRoot, 'index.html', `<script src="${source}"></script>`);
        await assert.rejects(verifyCrispBasicProductionAssets(options),
            /Non-local production script|Unsafe production script|Expected the webpack production GUI entry/);
    }
});

test('clean web builds include the pinned interpreter, its audio modules and matching notices', async () => {
    const {files, manifest} = await createCrispBasicPackage(undefined, {bundled: true});
    for (const name of ['src/web-audio-sound.mjs', 'src/bbc-sound.mjs', 'src/wasm-worker.mjs',
        'licenses/BBCSDL-LICENSE.txt', 'licenses/EMSCRIPTEN-LICENSE.txt']) {
        assert.ok(manifest.files[name], name);
    }
    const listings = [...files.keys()].filter(name => name.startsWith('electron/') && name.endsWith('.bas'));
    const help = JSON.parse(files.get('electron/controls.json'));
    assert.equal(listings.length, 38);
    assert.deepEqual(files.get('electron/learning.mjs'),
        await readFile(join(root, 'packages/crisp-basic/examples/electron-starter/web/learning.mjs')));
    assert.deepEqual(Object.keys(help).sort(), listings.map(path => basename(path)).sort());
    const intro = await readFile(join(root, 'packages/crisp-basic/examples/electron-starter/intro.bas'), 'utf8');
    const piano = await readFile(join(root, 'packages/crisp-basic/examples/electron-starter/piano.bas'), 'utf8');
    for (const language of ['en', 'de']) {
        assert.equal(files.get('electron/intro-' + language + '.bas').toString('utf8'),
            starterSource(intro, 'intro', language));
        const source = files.get('electron/piano-' + language + '.bas').toString('utf8');
        assert.equal(source, starterSource(piano, 'piano', language));
        assert.match(source, /Rücktaste löscht/);
    }
    const record = JSON.parse(files.get('wasm/build.json'));
    assert.equal(record.compilerCommand.executable, 'emcc');
    assert.equal(record.moduleSha256, manifest.files['wasm/crispbasic.mjs'].sha256);
    assert.equal(record.wasmSha256, manifest.files['wasm/crispbasic.wasm'].sha256);
    const mod = await WebAssembly.compile(files.get('wasm/crispbasic.wasm'));
    assert.ok(WebAssembly.Module.exports(mod).some(entry => entry.name === 'crisp_run'));
});

test('the bundled interpreter cannot mask an edited local C host', async t => {
    const options = await fixture(t);
    await write(options.packageRoot, 'wasm/crispbasic.c', 'stale host');
    await assert.rejects(packageCrispBasic({...options, bundled: true}), /SHA-256 mismatch: wasm\/crispbasic.c/);
});
