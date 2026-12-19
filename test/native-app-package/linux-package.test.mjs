// SPDX-License-Identifier: BSD-3-Clause
// Requires Linux x86-64, a C compiler, binutils, SDL2 development headers and
// the GUI lock's TypeScript. The dedicated workflow installs these; no skips.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {after, before, test} from 'node:test';
import {chmod, copyFile, cp, lstat, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {inspectLinuxDependencies, packageArcadeProbe, verifyArcadePackageDirectory}
    from '../../scripts/probes/arcade-linux-aot/package.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const fixture = join(root, 'scripts/probes/arcade-linux-aot/game.ts');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const run = (binary, args, options = {}) => execFileSync(binary, args,
    {encoding: 'utf8', timeout: 30000, maxBuffer: 8 * 1024 * 1024, ...options});
let work, source, built, app, originalBytes;
const evidence = {schema: 'brickwright-arcade-linux-package-execution/1',
    platform: process.platform, architecture: process.arch, fixtures: []};

async function extract (archive, name) {
    const directory = join(work, name);
    await mkdir(directory);
    run('tar', ['-xzf', archive, '-C', directory]);
    return join(directory, 'arcade-app');
}

before(async () => {
    assert.equal(process.platform, 'linux', 'Native package qualification requires Linux.');
    assert.equal(process.arch, 'x64', 'Only native x86-64 is qualified by this suite.');
    work = await mkdtemp(join(tmpdir(), 'brickwright-native-package-'));
    source = await readFile(fixture, 'utf8');
    const inputDirectory = join(work, 'original authoring tree');
    await mkdir(inputDirectory);
    const input = join(inputDirectory, 'edited game.ts');
    await writeFile(input, source);
    built = await packageArcadeProbe({input, output: join(work, 'original.tar.gz')});
    originalBytes = await readFile(built.archivePath);
    assert.equal(sha256(originalBytes), built.sha256);
    app = await extract(built.archivePath, 'relocated app with spaces');
    // Both the original source and the packager's private build tree are gone
    // before any delivered program is executed.
    await rm(inputDirectory, {recursive: true});
});

after(async () => {
    const destination = process.env.BW_NATIVE_PACKAGE_ARTIFACTS;
    if (destination && built && evidence.fixtures.length) {
        await mkdir(destination, {recursive: true});
        await copyFile(built.archivePath, join(destination, 'arcade-linux-x86_64.tar.gz'));
        await writeFile(join(destination, 'SHA256SUMS'), `${built.sha256}  arcade-linux-x86_64.tar.gz\n`);
        await writeFile(join(destination, 'execution.json'), JSON.stringify(evidence, null, 2) + '\n');
    }
    if (work) await rm(work, {recursive: true, force: true});
});

function expectedFrame (x, y) {
    // Independent 160 x 120 RGB anchor: white background, the four literal
    // rows in game.ts, and the expected center after the selected input.
    const rgb = Buffer.alloc(160 * 120 * 3, 255);
    const rows = ['.22.', '2552', '2552', '.22.'];
    const colors = {'2': [255, 33, 33], '5': [255, 246, 9]};
    rows.forEach((row, dy) => [...row].forEach((ink, dx) => {
        if (ink !== '.') rgb.set(colors[ink], ((y - 2 + dy) * 160 + x - 2 + dx) * 3);
    }));
    return rgb;
}

async function replay (directory, archive, name, positions, pitch, samples) {
    const output = join(work, `${name} observed frames`);
    await mkdir(output);
    const executable = join(directory, 'arcade-probe');
    const result = run(executable, ['--probe', output, 'right', 'a', 'left'], {
        cwd: output,
        env: {PATH: '', SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy', LANG: 'C'}
    });
    const frames = result.trim().split('\n').map(line => JSON.parse(line));
    assert.deepEqual(frames.map(frame => [frame.x, frame.y, frame.tones]), positions);
    assert.equal(frames[2].pitch, pitch);
    assert.equal(frames[2].samples, samples);
    assert.equal(frames[2].queuedBytes, samples * 2);
    assert.equal(frames[2].peak, 4096);
    assert.ok(frames[2].crossings >= Math.floor(pitch * samples / 48000));
    assert.ok(frames[2].crossings <= Math.ceil(pitch * samples / 48000));
    const hashes = [];
    for (const [index, [x, y]] of positions.entries()) {
        const actual = await readFile(join(output, `frame-${index}.rgb`));
        assert.deepEqual(actual, expectedFrame(x, y), `Independent full-frame pixels after input ${index}`);
        hashes.push(sha256(actual));
    }
    evidence.fixtures.push({name, archiveSha256: sha256(await readFile(archive)),
        executableSha256: sha256(await readFile(executable)),
        sourceAndBuildTreeUnavailable: true, pathContainsSpaces: directory.includes(' '),
        developmentToolsOnPath: false, videoDriver: 'dummy', audioDriver: 'dummy',
        graphics: 'passed', input: 'passed', audioQueue: 'passed', cleanExit: 'passed',
        physicalDisplayAndAudio: 'not-tested', frames: frames.map((frame, i) => ({...frame, rgbSha256: hashes[i]}))});
}

test('the delivered archive runs compiled graphics, keyboard input and audio outside its build tree', async () => {
    const manifest = await verifyArcadePackageDirectory(app);
    assert.equal(manifest.schema, 'brickwright-arcade-linux-package/1');
    assert.equal(manifest.profile, 'arcade-typescript-probe');
    assert.equal(manifest.execution, 'native-aot');
    assert.equal(manifest.qualification.execution, 'not-run', 'Building must not invent execution evidence.');
    assert.equal((await lstat(join(app, 'arcade-probe'))).mode & 0o777, 0o755);
    assert.equal(await readFile(join(app, 'source/game.ts'), 'utf8'), source);
    await replay(app, built.archivePath, 'original', [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]], 440, 3840);
});

test('the extracted archive includes and rebuilds all runtime source and notices', async () => {
    const manifest = await verifyArcadePackageDirectory(app);
    for (const name of ['particle-host', 'status-bar-host']) {
        for (const suffix of ['inc', 'LICENSE']) {
            const path = `runtime/${name}.${suffix}`;
            const data = await readFile(join(app, path));
            assert.equal(sha256(data), manifest.files.find(file => file.path === path).sha256);
        }
    }
    const executable = join(work, 'rebuilt-from-archive');
    const args = manifest.buildInputs.arguments.map(arg => arg.replaceAll('$RUNTIME', join(app, 'runtime'))
        .replaceAll('$SDL_PREFIX', process.env.BW_ARCADE_PROBE_SDL_PREFIX || ''));
    run(process.env.BW_ARCADE_PROBE_CC || 'cc', [...args.slice(0, -1), executable], {cwd: app});
    const frames = join(work, 'rebuilt-frames');
    await mkdir(frames);
    run(executable, ['--probe', frames, 'right', 'a', 'left'], {
        env: {PATH: '', SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy'}
    });
    assert.deepEqual(await readFile(join(frames, 'frame-3.rgb')), expectedFrame(30, 52));
});

test('an edited source changes the delivered native movement, tone and framebuffer', async () => {
    const changed = source.replace('cursor.x += 8', 'cursor.x += 13')
        .replace('cursor.x += -8', 'cursor.x += -13').replace('440, 80', '660, 45');
    const inputDirectory = join(work, 'second authoring tree');
    await mkdir(inputDirectory);
    const input = join(inputDirectory, 'different.ts');
    await writeFile(input, changed);
    const result = await packageArcadeProbe({input, output: join(work, 'changed.tar.gz')});
    const relocated = await extract(result.archivePath, 'edited relocated app with spaces');
    await rm(inputDirectory, {recursive: true});
    await verifyArcadePackageDirectory(relocated);
    assert.notEqual(result.sha256, built.sha256);
    await replay(relocated, result.archivePath, 'edited', [[30, 60, 0], [43, 60, 0], [43, 52, 1], [30, 52, 1]], 660, 2160);
});

test('identical input bytes and tools produce identical archive bytes across input and output paths', async () => {
    const alternateInput = join(work, 'same content with a different name.ts');
    await writeFile(alternateInput, source);
    const result = await packageArcadeProbe({input: alternateInput, output: join(work, 'reproduced.tar.gz')});
    assert.equal(result.sha256, built.sha256);
    assert.deepEqual(await readFile(result.archivePath), originalBytes);
    const paths = run('tar', ['-tzf', result.archivePath]).trim().split('\n');
    assert.ok(paths.every(path => path.startsWith('arcade-app/') && !path.includes('../')));
    assert.equal(new Set(paths).size, paths.length);
    assert.ok(!JSON.stringify(result.manifest).includes(work), 'The manifest must not leak private staging paths.');
});

test('ambient tar options cannot silently remove the executable from a successful package', async () => {
    const previous = process.env.TAR_OPTIONS;
    let result;
    try {
        process.env.TAR_OPTIONS = '--exclude=arcade-app/arcade-probe';
        result = await packageArcadeProbe({input: fixture, output: join(work, 'ambient-tar-options.tar.gz')});
    } finally {
        if (previous === undefined) delete process.env.TAR_OPTIONS;
        else process.env.TAR_OPTIONS = previous;
    }
    assert.deepEqual(await readFile(result.archivePath), originalBytes);
    await verifyArcadePackageDirectory(await extract(result.archivePath, 'tar option extraction'));
});

test('the runtime record names the real SDL dependency and its observed loader closure', async () => {
    const dependencies = await inspectLinuxDependencies(join(app, 'arcade-probe'));
    assert.equal(dependencies.format, 'elf');
    assert.equal(dependencies.architecture, 'x86_64');
    assert.ok(dependencies.directDependencies.includes('libSDL2-2.0.so.0'));
    assert.ok(dependencies.systemLibraries.some(library => library.soname === 'libSDL2-2.0.so.0'));
    assert.ok(dependencies.systemLibraries.every(library => /^[0-9a-f]{64}$/.test(library.sha256) && library.bytes > 0));
    assert.equal(dependencies.optionalDynamicModules, 'not-inventoried');
    assert.doesNotMatch(JSON.stringify(dependencies), /lib(?:node|python|v8|webkit)/i);
    assert.ok(built.manifest.buildInputs.headers.some(header => header.name === 'SDL.h'));
    assert.match(built.manifest.buildInputs.sdlHeaders.version, /^2\.\d+\.\d+$/);
    assert.match(built.manifest.buildInputs.linker.sha256, /^[0-9a-f]{64}$/);
    assert.match(built.manifest.buildInputs.assembler.sha256, /^[0-9a-f]{64}$/);
});

test('packaging refuses unsupported source without publishing an archive or retaining staging files', async () => {
    const input = join(work, 'unsupported.ts');
    const output = join(work, 'must-not-exist.tar.gz');
    await writeFile(input, source.replace('cursor.x += 8', 'control.pauseUntil(() => true)'));
    const before = (await readdir(work)).sort();
    await assert.rejects(packageArcadeProbe({input, output}), /(?:game|unsupported)\.ts:12:5 .*outside|callback can move/i);
    await assert.rejects(lstat(output), {code: 'ENOENT'});
    assert.deepEqual((await readdir(work)).sort(), before);
});

test('an existing destination is preserved and cannot be overwritten by packaging', async () => {
    const input = join(work, 'repeat.ts');
    await writeFile(input, source);
    await assert.rejects(packageArcadeProbe({input, output: built.archivePath}), /exist|overwrite/i);
    assert.deepEqual(await readFile(built.archivePath), originalBytes);
});

async function mutatedCopy (name, mutate) {
    const copy = join(work, name);
    await cp(app, copy, {recursive: true});
    await mutate(copy);
    return copy;
}

test('package verification rejects corrupt source and executable bytes', async () => {
    for (const file of ['source/game.ts', 'arcade-probe']) {
        const copy = await mutatedCopy(`corrupt-${basename(file)}`, async directory => {
            const path = join(directory, file);
            const bytes = await readFile(path);
            bytes[bytes.length - 1] ^= 1;
            await writeFile(path, bytes);
        });
        await assert.rejects(verifyArcadePackageDirectory(copy), /digest|hash|sha256|integrity/i);
    }
});

test('package verification rejects changed permissions, symlink payloads and unlisted files', async () => {
    const mode = await mutatedCopy('wrong-mode', directory => chmod(join(directory, 'arcade-probe'), 0o644));
    await assert.rejects(verifyArcadePackageDirectory(mode), /mode|permission/i);
    const linked = await mutatedCopy('symlink-payload', async directory => {
        await rm(join(directory, 'source/game.ts'));
        await symlink(join(app, 'source/game.ts'), join(directory, 'source/game.ts'));
    });
    await assert.rejects(verifyArcadePackageDirectory(linked), /symlink|regular file/i);
    const extra = await mutatedCopy('extra-payload', directory => writeFile(join(directory, 'unlisted.txt'), 'extra'));
    await assert.rejects(verifyArcadePackageDirectory(extra), /unlisted|unexpected|inventory|file list|fixed payload/i);
});

test('a concurrent publisher cannot replace the first completed archive', async () => {
    const output = join(work, 'concurrent.tar.gz');
    const attempts = await Promise.allSettled([
        packageArcadeProbe({input: fixture, output}),
        packageArcadeProbe({input: fixture, output})
    ]);
    assert.equal(attempts.filter(result => result.status === 'fulfilled').length, 1,
        attempts.map(result => result.status === 'fulfilled' ? 'published' :
            `refused: ${result.reason.message}`).join('\n'));
    const refusal = attempts.find(result => result.status === 'rejected');
    assert.match(refusal.reason.message, /exist|overwrite/i);
    assert.deepEqual(await readFile(output), originalBytes);
    assert.ok(!(await readdir(work)).some(name => name.startsWith('.arcade-package-')));
});

test('verification rejects source-record mismatch and fabricated compatibility summaries', async () => {
    const mutations = [
        ['source-binding', manifest => { manifest.source.sha256 = '0'.repeat(64); }],
        ['elf-glibc', manifest => { manifest.runtime.glibcVersionFromElf = '0.1'; }],
        ['closure-glibc', manifest => { manifest.runtime.observedClosureGlibcVersion = '0.1'; }]
    ];
    for (const [name, mutate] of mutations) {
        const copy = await mutatedCopy(name, async directory => {
            const path = join(directory, 'manifest.json');
            const manifest = JSON.parse(await readFile(path, 'utf8'));
            mutate(manifest);
            await writeFile(path, JSON.stringify(manifest));
        });
        await assert.rejects(verifyArcadePackageDirectory(copy), /binding|GLIBC|compatibility|version|inventory/i);
    }
});

test('the observed runtime closure cannot omit required transitive libraries', async () => {
    const copy = await mutatedCopy('omitted-transitive-runtime', async directory => {
        const path = join(directory, 'manifest.json');
        const manifest = JSON.parse(await readFile(path, 'utf8'));
        const direct = new Set([...manifest.runtime.directDependencies, basename(manifest.runtime.interpreter)]);
        assert.ok(manifest.runtime.systemLibraries.some(library => !direct.has(library.soname)));
        manifest.runtime.systemLibraries = manifest.runtime.systemLibraries.filter(library => direct.has(library.soname));
        await writeFile(path, JSON.stringify(manifest));
    });
    await assert.rejects(verifyArcadePackageDirectory(copy), /closure|incomplete|dependency|version|GLIBC/i);
});

test('wrong-CPU and non-ELF artifacts fail structural inspection', async () => {
    const bytes = await readFile(join(app, 'arcade-probe'));
    // e_machine = EM_AARCH64. The ELF is still long enough and well-formed
    // enough to pass a four-byte magic check, but cannot be an x86-64 package.
    bytes.writeUInt16LE(183, 18);
    const wrong = join(work, 'wrong-cpu');
    await writeFile(wrong, bytes, {mode: 0o755});
    await assert.rejects(inspectLinuxDependencies(wrong), /x86|architecture|machine/i);
    const fake = join(work, 'fake-elf');
    await writeFile(fake, Buffer.from([0x7f, 0x45, 0x4c, 0x46]), {mode: 0o755});
    await assert.rejects(inspectLinuxDependencies(fake), /ELF|header|truncat|readelf/i);
});

test('an ELF with an unresolved required library is refused before packaging', async () => {
    const bytes = await readFile(join(app, 'arcade-probe'));
    const original = Buffer.from('libSDL2-2.0.so.0\0');
    const offset = bytes.indexOf(original);
    assert.ok(offset > 0, 'Actual ELF must carry its SDL DT_NEEDED string.');
    Buffer.from('libBAD2-2.0.so.0\0').copy(bytes, offset);
    const missing = join(work, 'missing-library');
    await writeFile(missing, bytes, {mode: 0o755});
    await assert.rejects(inspectLinuxDependencies(missing), /not found|missing|unresolved/i);
});

test('the public package CLI returns a real archive and rejects invalid arguments', async () => {
    const cli = join(root, 'scripts/probes/arcade-linux-aot/package.mjs');
    const output = join(work, 'cli result.tar.gz');
    const result = JSON.parse(run(process.execPath, [cli, fixture, output], {cwd: work}));
    assert.equal(resolve(result.archivePath), output);
    assert.equal(result.sha256, sha256(await readFile(output)));
    await verifyArcadePackageDirectory(await extract(output, 'cli extraction with spaces'));
    const refused = spawnSync(process.execPath, [cli], {encoding: 'utf8', timeout: 30000});
    assert.notEqual(refused.status, 0);
    assert.match(refused.stderr, /usage/i);
});

async function isolateCompiler (isolated) {
    const probePath = 'scripts/probes/arcade-linux-aot';
    const projectAssets = 'overlay/scratch-gui/src/lib/bw-makecode';
    const gui = 'packages/scratch-gui';
    const requireGui = createRequire(join(root, gui, 'package.json'));
    const typescript = dirname(dirname(requireGui.resolve('typescript')));
    await mkdir(join(isolated, gui, 'node_modules'), {recursive: true});
    await symlink(typescript, join(isolated, gui, 'node_modules/typescript'), 'dir');
    await copyFile(join(root, gui, 'package.json'), join(isolated, gui, 'package.json'));
    for (const dir of [probePath, projectAssets]) {
        const destination = join(isolated, dir);
        await mkdir(dirname(destination), {recursive: true});
        await cp(join(root, dir), destination, {recursive: true});
    }
    await copyFile(join(root, 'LICENSE'), join(isolated, 'LICENSE'));
    return join(isolated, probePath);
}

test('a long-lived builder refuses changed compiler modules instead of misattributing cached code', async () => {
    const isolated = join(work, 'isolated compiler checkout');
    const probe = await isolateCompiler(isolated);
    const script = `
        import assert from 'node:assert/strict';
        import {appendFile, lstat, readFile, writeFile} from 'node:fs/promises';
        import {join} from 'node:path';
        import {pathToFileURL} from 'node:url';
        const [probe, output] = process.argv.slice(1);
        const {packageArcadeProbe} = await import(pathToFileURL(join(probe, 'package.mjs')));
        const input = join(probe, 'game.ts');
        await packageArcadeProbe({input, output: join(output, 'before-module-edit.tar.gz')});
        for (const module of ['lower.mjs', 'lower-tilemap.mjs']) {
            const filename = join(probe, module);
            const original = await readFile(filename);
            await appendFile(filename, '\\n// Changed compiler revision.\\n');
            const rejected = join(output, 'stale-' + module + '-must-not-publish.tar.gz');
            await assert.rejects(packageArcadeProbe({input, output: rejected}), /changed.*(?:loading|process)|compiler.*changed/i,
                'Every executed lowering module must be bound to the recorded compiler revision: ' + module);
            await assert.rejects(lstat(rejected), {code: 'ENOENT'});
            await writeFile(filename, original);
        }
    `;
    run(process.execPath, ['--input-type=module', '-e', script, probe, work]);
});

test('compiler imports cached before the package API cannot be attributed to newer files', async () => {
    const isolated = join(work, 'compiler cached before package import');
    const probe = await isolateCompiler(isolated);
    const script = `
        import assert from 'node:assert/strict';
        import {lstat, readFile, readdir, writeFile} from 'node:fs/promises';
        import {join} from 'node:path';
        import {pathToFileURL} from 'node:url';
        const [probe, outputDirectory] = process.argv.slice(1);
        await import(pathToFileURL(join(probe, 'lower.mjs')));
        const compilerPath = join(probe, 'lower.mjs');
        const original = await readFile(compilerPath, 'utf8');
        const entry = "export function lowerArcadeProbe (source, filename = 'game.ts', projectFiles = null) {";
        assert.ok(original.includes(entry), 'Mutation must reach the real lowerer.');
        await writeFile(compilerPath, original.replace(entry,
            entry + " throw new Error('NEW_COMPILER_REVISION_MUST_EXECUTE');"));
        const {packageArcadeProbe} = await import(pathToFileURL(join(probe, 'package.mjs')));
        const output = join(outputDirectory, 'preloaded-compiler-must-not-publish.tar.gz');
        const before = (await readdir(outputDirectory)).sort();
        await assert.rejects(packageArcadeProbe({input: join(probe, 'game.ts'), output}),
            /NEW_COMPILER_REVISION_MUST_EXECUTE/);
        await assert.rejects(lstat(output), {code: 'ENOENT'});
        assert.deepEqual((await readdir(outputDirectory)).sort(), before);
    `;
    run(process.execPath, ['--input-type=module', '-e', script, probe, work]);
});

test('the packaging worker does not use a caller\'s cached CommonJS TypeScript parser', async () => {
    const script = `
        import assert from 'node:assert/strict';
        import {createRequire} from 'node:module';
        import {join} from 'node:path';
        import {pathToFileURL} from 'node:url';
        const [root, input, output, expectedDigest] = process.argv.slice(1);
        const requireGui = createRequire(join(root, 'packages/scratch-gui/package.json'));
        const parserPath = requireGui.resolve('typescript');
        const parser = requireGui(parserPath);
        requireGui.cache[parserPath].exports = {...parser, createSourceFile () {
            throw new Error('CALLER_CACHED_PARSER_MUST_NOT_EXECUTE');
        }};
        const {packageArcadeProbe} = await import(pathToFileURL(
            join(root, 'scripts/probes/arcade-linux-aot/package.mjs')));
        const result = await packageArcadeProbe({input, output});
        assert.equal(result.sha256, expectedDigest);
    `;
    const output = join(work, 'isolated parser.tar.gz');
    run(process.execPath, ['--input-type=module', '-e', script, root, fixture, output, built.sha256]);
    assert.deepEqual(await readFile(output), originalBytes);
    await verifyArcadePackageDirectory(await extract(output, 'isolated parser extraction'));
});
