// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {cp, mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createNativeSession} from '../src/native-session.mjs';
import {detokenizeBbc, isTokenizedBbc} from '../src/detokenize.mjs';
import {germanStarterSource} from '../scripts/electron-starter-locale.mjs';
import {prepareSource} from '../src/source.mjs';
import {packageElectronStarter, starterMenuSource, starterSourceDirectory, tokenizeStarterSource} from '../scripts/package-electron-starter.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {runBasic} from './helpers/electron-starter.mjs';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const listing = source => prepareSource(source).lines.map(line =>
    `${line.basicLine} ${line.text.replace(/^[ \t]+/, '')}`).join('\n') + '\n';

async function workspace(t) {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-starter-package-test-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
}

async function packagedPaths(directory, prefix = '') {
    const paths = [];
    for (const entry of await readdir(directory, {withFileTypes: true})) {
        const path = prefix + entry.name;
        if (entry.isDirectory()) paths.push(...await packagedPaths(join(directory, entry.name), path + '/'));
        else paths.push(path);
    }
    return paths.sort();
}

async function chain(t, directory, filename, input = '') {
    const session = createNativeSession(nativeOptions({cwd: directory}));
    t.after(() => session.dispose());
    // CHAIN exercises the interpreter's binary loader, bypassing JavaScript
    // detokenization. A fixed local filename keeps this BASIC string literal.
    assert.match(filename, /^[a-z][a-z0-9-]*\.bbc$/);
    const result = await session.run(`CHAIN "${filename}"\n`, {input, loadDir: directory});
    assert.equal(result.status, 'completed', JSON.stringify(result.error));
    return result;
}

test('starter tokenizer preserves explicit and implicit labels without executing source or leaking scaffolding', async t => {
    const directory = await workspace(t);
    const programs = [
        `10 REM Numeric labels and DATA survive packaging.
20 GOTO 100
30 ERROR 100,"Wrong branch"
100 RESTORE 65279
110 READ value%
120 PRINT "VALUE ";value%
130 END
65279 DATA 42
`,
        `REM Original unnumbered source.
GOTO 5
ERROR 100,"Wrong branch"
END
PRINT "FIVE"
END
`
    ];
    for (const [index, source] of programs.entries()) {
        const bytes = await tokenizeStarterSource(source, {native: nativeOptions()});
        assert.ok(isTokenizedBbc(bytes));
        assert.deepEqual([...bytes.subarray(-3)], [0, 255, 255]);
        assert.equal(detokenizeBbc(bytes), listing(source));
        const recordNumbers = [];
        for (let offset = 0; bytes[offset] !== 0; offset += bytes[offset]) recordNumbers.push(bytes.readUInt16LE(offset + 1));
        assert.deepEqual(recordNumbers, prepareSource(source).lines.map(line => line.basicLine));
        assert.equal(bytes.includes(Buffer.from('starter-tokenize.bbc')), false);
        await writeFile(join(directory, 'fixture.bbc'), bytes);
        const result = await chain(t, directory, 'fixture.bbc');
        assert.equal(result.text.replace(/\r\n/g, '\n'), index === 0 ? 'VALUE 42\n' : 'FIVE\n');
    }
    const neverRun = 'ERROR 100,"Source must not run while tokenizing"\nEND\n';
    assert.equal(detokenizeBbc(await tokenizeStarterSource(neverRun, {native: nativeOptions()})), listing(neverRun));
});

test('starter package is reproducible and every shipped byte has a verified integrity entry', async t => {
    const directory = await workspace(t);
    const sourceDir = join(directory, 'sources');
    // Both builds consume one stable snapshot, independent of concurrent work
    // on other activities in the development checkout.
    await cp(starterSourceDirectory, sourceDir, {recursive: true});
    const first = await packageElectronStarter({sourceDir, outputDir: join(directory, 'first'), native: nativeOptions()});
    const second = await packageElectronStarter({sourceDir, outputDir: join(directory, 'second'), native: nativeOptions()});
    assert.deepEqual(second.manifest, first.manifest);
    const manifest = JSON.parse(await readFile(join(sourceDir, 'manifest.json'), 'utf8'));
    assert.equal(manifest.programs.length, 19);
    assert.equal(first.manifest.entryPoint, 'intro.bbc');
    assert.equal(first.manifest.tokenizer.nativeExecutableSha256,
        digest(await readFile(nativeOptions().executable)));
    const menuPrograms = manifest.programs.filter(program => program.id !== 'intro');
    assert.deepEqual(first.manifest.languages, ['en', 'de']);
    const prefixes = ['', 'de-'];
    assert.deepEqual(first.manifest.menuPrograms, prefixes.flatMap(prefix => menuPrograms.map(program => {
        const id = prefix + program.id;
        return {id, source: `menu/${id}.bas`, file: `menu/${id}.bbc`, standaloneSource: id + '.bas'};
    })));
    assert.equal(first.manifest.menuPrograms.length, 36);
    assert.equal(first.manifest.files.filter(file => file.path.endsWith('.bbc')).length,
        prefixes.length * (manifest.programs.length + menuPrograms.length));
    const paths = first.manifest.files.map(file => file.path);
    assert.deepEqual(paths, [...new Set(paths)].sort());
    assert.deepEqual(await packagedPaths(first.outputDir), [...paths, 'package-manifest.json'].sort());
    for (const path of ['LICENSE', 'README.md', 'PROVENANCE.md', 'manifest.json', 'run.mjs',
        'specs/teaching.md', 'specs/graphics.md', 'specs/games.md']) assert.ok(paths.includes(path), path);
    let relativeDocLinks = 0;
    for (const file of first.manifest.files) {
        const one = await readFile(join(first.outputDir, file.path));
        assert.deepEqual(await readFile(join(second.outputDir, file.path)), one, file.path);
        assert.equal(one.length, file.bytes, file.path);
        assert.equal(digest(one), file.sha256, file.path);
        const details = await stat(join(first.outputDir, file.path));
        assert.equal(details.mtimeMs, 0, file.path);
        if (process.platform !== 'win32') assert.equal(details.mode & 0o777, Number.parseInt(file.mode, 8), file.path);
        if (file.path.endsWith('.md')) {
            // Inline links and images in the distributed docs must survive
            // relocation. Repository-only resources use absolute web URLs.
            for (const [, destination] of one.toString('utf8').matchAll(/\[[^\]\n]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
                if (/^(?:#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(destination)) continue;
                const target = resolve(dirname(join(first.outputDir, file.path)),
                    decodeURIComponent(destination.split(/[?#]/, 1)[0]));
                const inside = relative(first.outputDir, target);
                assert.ok(!isAbsolute(inside) && inside.split(sep)[0] !== '..',
                    `${file.path}: link escapes the generated package: ${destination}`);
                assert.ok(await stat(target).catch(() => false),
                    `${file.path}: missing packaged link target: ${destination}`);
                relativeDocLinks++;
            }
        }
    }
    assert.ok(relativeDocLinks > 0, 'verify the shipped relative documentation links');
    assert.deepEqual(await readFile(join(first.outputDir, 'package-manifest.json')),
        await readFile(join(second.outputDir, 'package-manifest.json')));
    for (const program of manifest.programs) {
        const original = await readFile(join(sourceDir, program.file));
        assert.deepEqual(await readFile(join(first.outputDir, program.file)), original);
        const tokens = await readFile(join(first.outputDir, program.id + '.bbc'));
        assert.ok(isTokenizedBbc(tokens), program.id);
        assert.equal(detokenizeBbc(tokens), listing(original.toString('utf8')), program.id);
        assert.equal(tokens.includes(Buffer.from('starter-tokenize.bbc')), false, program.id);
        assert.doesNotMatch(original.toString('utf8'), /PROCstarterMenuReturn/, program.id);
        if (program.id !== 'intro') {
            const menuSource = await readFile(join(first.outputDir, `menu/${program.id}.bas`), 'utf8');
            const menuTokens = await readFile(join(first.outputDir, `menu/${program.id}.bbc`));
            assert.equal(menuSource, starterMenuSource(original.toString('utf8')), program.id);
            assert.match(menuSource, /^PROCmain\nPROCstarterMenuReturn\nEND$/m, program.id);
            assert.match(menuSource, /IF Z%<>&454C53 ENDPROC/, program.id);
            assert.ok(isTokenizedBbc(menuTokens), program.id);
            assert.equal(detokenizeBbc(menuTokens), listing(menuSource), `menu/${program.id}`);
            assert.equal(menuTokens.includes(Buffer.from('starter-tokenize.bbc')), false, program.id);
        }
    }
    const cards = JSON.parse(await readFile(join(first.outputDir, 'de/activities.json')));
    assert.deepEqual(Object.keys(cards).sort(), manifest.programs.map(p => p.id).sort());
    for (const {id, file} of manifest.programs) {
        const standalone = await readFile(join(first.outputDir, 'de-' + file), 'utf8');
        const binary = await readFile(join(first.outputDir, 'de-' + id + '.bbc'));
        assert.equal(detokenizeBbc(binary), listing(standalone), id);
        assert.doesNotMatch(standalone, /PROCstarterMenuReturn/);
        if (id === 'intro') {
            for (const card of Object.values(cards)) {
                for (const text of Object.values(card)) assert.ok(standalone.includes('"' + text + '"'), text);
            }
            continue;
        }
        const adapter = await readFile(join(first.outputDir, 'menu/de-' + file), 'utf8');
        assert.equal(adapter, starterMenuSource(standalone, 'de'));
        assert.match(adapter, /CHAIN @dir\$\+"de-intro.bbc"/);
        assert.equal(detokenizeBbc(await readFile(join(first.outputDir, 'menu/de-' + id + '.bbc'))),
            listing(adapter), 'German menu program ' + id);
    }
    const actual = await chain(t, first.outputDir, 'message.bbc', 'Q');
    const reference = createNativeSession(nativeOptions());
    t.after(() => reference.dispose());
    const expected = await reference.run(await readFile(join(sourceDir, 'message.bas'), 'utf8'), {input: 'Q'});
    assert.equal(expected.status, 'completed');
    assert.deepEqual(actual.output, expected.output);
    assert.match(actual.text, /MESSAGE - turning the page/);
    assert.match(await readFile(join(first.outputDir, 'intro.bas'), 'utf8'), /CHAIN @dir\$\+"menu\/"\+menuPrefix\$\+name\$\+"\.bbc"/);
    assert.match(await readFile(join(first.outputDir, 'run.mjs'), 'utf8'), /scripts\/run-sdl-native\.mjs/);

    // Discovery remains usable without the runtime or a repository nearby.
    const inspect = args => {
        const result = spawnSync(process.execPath, [join(first.outputDir, 'run.mjs'), ...args], {
            cwd: directory, encoding: 'utf8', timeout: 10000,
            env: {...process.env, CRISP_BASIC_ROOT: join(directory, 'no-runtime')}
        });
        assert.ifError(result.error);
        return result;
    };
    const help = inspect(['--help']);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /Usage: node run\.mjs/);
    const list = inspect(['--list']);
    assert.equal(list.status, 0, list.stderr);
    assert.equal(list.stdout.trim().split('\n').length, manifest.programs.length);
    for (const entry of manifest.programs) assert.match(list.stdout, new RegExp(`\\b${entry.id}\\b`));
    const info = inspect(['--info', 'TURTLE.BAS']);
    assert.equal(info.status, 0, info.stderr);
    assert.match(info.stdout, /REPEAT 4 \[F 140; L 90\]/);
    assert.match(info.stdout, /Source: turtle\.bas/);
    for (const args of [['--info'], ['missing'], ['../turtle']]) {
        const refused = inspect(args);
        assert.equal(refused.status, 2);
        assert.match(refused.stderr, /Unknown activity:.*Use --list/);
        assert.doesNotMatch(refused.stderr, /\n\s+at /, 'give a useful CLI message without a stack trace');
    }

    const german = inspect(['--lang', 'DE', '--info', 'TURTLE.BAS']);
    assert.equal(german.status, 0, german.stderr);
    assert.match(german.stdout, /Tasten: .*GRID/);
    assert.match(german.stdout, /Quelle: de-turtle\.bas\nStart: node run\.mjs --lang de turtle/);
    const translatedList = inspect(['--list', '--lang=de']);
    assert.equal(translatedList.status, 0);
    for (const {summary} of Object.values(cards)) assert.ok(translatedList.stdout.includes(summary), summary);
    assert.match(inspect(['--help','--lang','de']).stdout, /Sprache/);
    assert.equal(inspect(['--lang','en','--list']).stdout, list.stdout);
    for (const args of [['--lang=fr'], ['--lang'], ['--lang', '../de']]) {
        const refused = inspect(args);
        assert.equal(refused.status, 2);
        assert.match(refused.stderr, /--lang en or --lang de/);
    }

    // Record the runner arguments independently of the real SDL journeys.
    const stub = join(directory, 'no-runtime', 'scripts');
    await mkdir(stub, {recursive: true});
    await writeFile(join(stub, 'run-sdl-native.mjs'), 'console.log(JSON.stringify(process.argv.slice(2)))');
    for (const [args, expected] of [
        [['--lang=DE'], ['de-intro.bbc']],
        [['Piano.bas', '--lang', 'de', 'user argument'], ['de-piano.bbc', 'user argument']],
        [['--lang', 'en', 'clock'], ['clock.bbc']]
    ]) {
        const call = inspect(args);
        assert.equal(call.status, 0, call.stderr);
        assert.deepEqual(JSON.parse(call.stdout), [join(first.outputDir, expected[0]), ...expected.slice(1)]);
    }

    // Rebuilding an owned output replaces it deterministically.
    const rebuilt = await packageElectronStarter({sourceDir, outputDir: first.outputDir, native: nativeOptions()});
    assert.deepEqual(rebuilt.manifest, first.manifest);
    const before = await readFile(join(first.outputDir, 'package-manifest.json'));
    await writeFile(join(sourceDir, 'clock.bas'), 'REM ' + 'x'.repeat(300) + '\nEND\n');
    await assert.rejects(packageElectronStarter({sourceDir, outputDir: first.outputDir, native: nativeOptions()}),
        /native tokenization failed/);
    assert.deepEqual(await readFile(join(first.outputDir, 'package-manifest.json')), before);
    assert.equal((await readdir(directory)).some(path => path.startsWith('.electron-starter-')), false);
});

test('menu adaptation requires the canonical entry and remains inert without its launcher cookie', async t => {
    const directory = await workspace(t);
    const original = 'REM Original fixture\nPROCmain\nEND\n\nDEF PROCmain\nPRINT "STANDALONE FINISHED"\nENDPROC\n';
    const adapted = starterMenuSource(original);
    assert.equal(original.includes('PROCstarterMenuReturn'), false);
    assert.throws(() => starterMenuSource('PRINT "No canonical entry"\nEND\n'), /PROCmain \/ END entry/);
    assert.throws(() => starterMenuSource(adapted), /unused return procedure name/);
    const bytes = await tokenizeStarterSource(adapted, {native: nativeOptions()});
    assert.equal(detokenizeBbc(bytes), listing(adapted));
    await writeFile(join(directory, 'adapter.bbc'), bytes);
    const result = await chain(t, directory, 'adapter.bbc');
    assert.equal(result.text.replace(/\r\n/g, '\n'), 'STANDALONE FINISHED\n');
});

test('shared clock preserves fractional ticks across stores and repeated restores', async t => {
    const result = await runBasic(t, 'clock', `
Z%=&454C53:V%=&434C4B:X%=86399:W%=1000
PROCclockRestore(1101)
PRINT FNclockText$;",";STR$(clockRemainder%);",";STR$(clockShared%)
PROCclockStore(1101)
PRINT STR$(X%);",";STR$(W%)
PROCclockRestore(1199):PROCclockStore(1199)
PRINT FNclockText$;",";STR$(clockRemainder%);",";STR$(W%)
PROCclockRestore(1200)
PRINT FNclockText$;",";STR$(clockRemainder%)
Z%=0:PROCclockRestore(1300)
PRINT STR$(clockShared%)
Z%=&454C53:V%=0:PROCclockRestore(1300)
PRINT STR$(clockShared%)
`);
    assert.deepEqual(result.text.replace(/\r\n/g, '\n').trim().split('\n'), [
        '00:00:00,1,-1', '0,1100', '00:00:00,99,1100', '00:00:01,0', '0', '0'
    ]);
});

test('starter packager refuses source overlap and unowned output directories', async t => {
    const directory = await workspace(t);
    await writeFile(join(directory, 'keep.txt'), 'Keep this file.');
    await assert.rejects(packageElectronStarter({outputDir: directory, native: nativeOptions()}), /Refusing to replace/);
    assert.equal(await readFile(join(directory, 'keep.txt'), 'utf8'), 'Keep this file.');
    await assert.rejects(packageElectronStarter({sourceDir: directory, outputDir: join(directory, 'child')}), /must not overlap/);
    const sourceDir = join(directory, 'bad-source');
    await mkdir(sourceDir);
    await writeFile(join(sourceDir, 'manifest.json'), JSON.stringify({schemaVersion: 1, license: 'BSD-3-Clause',
        programs: [{id: 'intro', file: '../outside.bas', specification: 'specs/teaching.md'}]}));
    await assert.rejects(packageElectronStarter({sourceDir, outputDir: join(directory, 'bad-output')}), /unique safe ids/);
});

test('starter package CLI forwards runner argv and hashes the selected target executable', async t => {
    const directory = await workspace(t);
    const sourceDir = join(directory, 'source');
    const outputDir = join(directory, 'output');
    await mkdir(join(sourceDir, 'specs'), {recursive: true});
    const source = 'PRINT "PACKAGED THROUGH RUNNER"\nEND\n';
    await writeFile(join(sourceDir, 'intro.bas'), source);
    await writeFile(join(sourceDir, 'specs/teaching.md'), '# Original test fixture\n');
    await writeFile(join(sourceDir, 'manifest.json'), JSON.stringify({schemaVersion: 1, license: 'BSD-3-Clause',
        programs: [{id: 'intro', file: 'intro.bas', specification: 'specs/teaching.md'}]}));
    const selected = nativeOptions();
    const log = join(directory, 'runner-log.json');
    const proxy = join(directory, 'runner with spaces.mjs');
    // This host-side proxy preserves the CI runner when the selected native
    // executable is ARM/ARM64 and QEMU is required. FD 3 remains the native
    // result protocol; no shell is involved in either launch.
    await writeFile(proxy, `
import {spawn} from 'node:child_process';
import {writeFileSync} from 'node:fs';
const args = process.argv.slice(2);
const [marker, executable, program] = args;
if (marker !== '--marker=value with spaces' || args.length !== 3) throw new Error('Runner argv changed');
writeFileSync(${JSON.stringify(log)}, JSON.stringify({marker, executable}));
const runner = ${JSON.stringify(selected.runner || null)};
const child = spawn(runner?.executable || executable,
    runner ? [...(runner.args || []), executable, program] : [program],
    {stdio: ['inherit', 'inherit', 'inherit', 'inherit']});
child.once('error', error => { console.error(error.message); process.exitCode = 1; });
child.once('exit', code => { process.exitCode = code ?? 1; });
`);
    const script = fileURLToPath(new URL('../scripts/package-electron-starter.mjs', import.meta.url));
    const result = spawnSync(process.execPath, [script, '--source', sourceDir, '--output', outputDir,
        '--native-executable', selected.executable, '--native-runner', process.execPath,
        '--native-runner-arg=' + proxy, '--native-runner-arg=--marker=value with spaces', '--json'],
    {encoding: 'utf8', timeout: 30000});
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stderr);
    const report = JSON.parse(result.stdout);
    assert.equal(report.manifest.tokenizer.nativeExecutableSha256, digest(await readFile(selected.executable)));
    assert.deepEqual(report.manifest.menuPrograms, []);
    assert.deepEqual(JSON.parse(await readFile(log, 'utf8')),
        {marker: '--marker=value with spaces', executable: selected.executable});
    assert.equal(detokenizeBbc(await readFile(join(outputDir, 'intro.bbc'))), listing(source));
    const invalid = spawnSync(process.execPath, [script, '--native-runner-arg=-cpu'], {encoding: 'utf8', timeout: 10000});
    assert.equal(invalid.status, 1);
    assert.match(invalid.stderr, /--native-runner-arg requires --native-runner/);
});

test('starter localisation replaces only exact complete literals and rejects unsafe or stale text', () => {
    const source = 'REM Keep "Open"\nIF key$="O" PRINT "Open":PRINT "Open it":PRINT "Open"\n';
    const translate = dictionary => germanStarterSource(source, 'sample', dictionary);
    assert.equal(translate({Open: 'Auf'}),
        'REM Keep "Open"\nIF key$="O" PRINT "Auf":PRINT "Open it":PRINT "Auf"\n');
    assert.throws(() => translate({Closed: 'Zu'}), /unused German translations/);
    assert.equal(translate({Open: 'ÄÖÜäöüß'}).split('ÄÖÜäöüß').length, 3);
    for (const text of ['Auf" END', 'Auf\nEND', '', 7, 'u\u0308', '€', '\x80', 'A'.repeat(256)]) {
        assert.throws(() => translate({Open: text}), /printable ASCII/);
    }
});
