// SPDX-License-Identifier: BSD-3-Clause
// OS command, directory and wide host-text operations
// through the native BBCSDL dispatcher, compared with the same program run
// directly by the pinned BBCSDL interpreter in the same kind of temporary
// directory. Host commands (*TEMPO, *REFRESH, *FONT, *DISPLAY, *KEY, *SPOOL)
// run in BBCSDL itself; filesystem commands run in the compiled program and
// operation 42 keeps the host's current directory in step with *CD.
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readdir, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {runCompiledNativeSDL} from '../src/run-compiled-native-sdl.mjs';
import {hostSDLTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const supported = process.platform === 'linux' || process.platform === 'darwin';
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const available = supported && existsSync(join(pack, 'runtime.json'));
const required = process.env.CRISPBASIC_REQUIRE_NATIVE_SDL === '1';
const execution = {skip: !available && !required && 'matching full native SDL runtime unavailable', timeout: 180000};
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};

// Lines 1-4 print values whose meaning, not text, is shared (see below).
const source = [
    'PRINT ;~@platform%', 'PRINT @lib$', 'PRINT @dir$', 'PRINT "[";@cmd$;"]"',
    'PRINT @tmp$', 'PRINT @usr$',
    '*TEMPO 69', 'PRINT ;~@flags% AND &FFFF', '*VOICE 0,0', '*STEREO 1,0', '*TIMER 250', '*FX 15',
    '*REFRESH OFF', 'PRINT ;~@flags% AND &FFFFFF', '*REFRESH ON',
    'PROCtry("FONT nosuchfont,12")', 'PROCtry("DISPLAY nosuch")', 'PROCtry("KEY 99")', 'PROCtry("CD nowhere")',
    'PROCtry("HEX 7")', 'PROCtry("DEL missing")',
    '*MKDIR sub', '*CD sub', 'OSCLI "SPOOL spool.txt"', 'PRINT "spooled"', '*SPOOL', '*CD',
    'OSCLI "CD .."', 'c$="MKDIR two":OSCLI c$', 'PRINT "done"', 'END',
    'DEF PROCtry(c$)', 'ON ERROR LOCAL PRINT ERR;" ";REPORT$:ENDPROC', 'OSCLI c$', 'PRINT "ok ";c$', 'ENDPROC', ''].join('\n');

async function tree(directory) {
    const entries = [];
    const walk = async (path, prefix) => {
        for (const entry of (await readdir(path, {withFileTypes: true})).sort((a, b) => a.name < b.name ? -1 : 1)) {
            if (entry.isDirectory()) { entries.push(prefix + entry.name + '/'); await walk(join(path, entry.name), prefix + entry.name + '/'); }
            else entries.push(`${prefix}${entry.name} ${(await readFile(join(path, entry.name))).toString('hex')}`);
        }
    };
    await walk(directory, '');
    return entries;
}

function runReference(program, cwd) {
    return new Promise((resolveRun, reject) => {
        const child = spawn(process.execPath, [join(root, 'scripts/run-sdl-native.mjs'), program],
            {cwd, detached: true, env: {...process.env, ...env, CRISP_BASIC_VDU_STDOUT: '1'}, stdio: ['ignore', 'pipe', 'pipe']});
        const out = [], err = [];
        child.stdout.on('data', chunk => out.push(chunk));
        child.stderr.on('data', chunk => err.push(chunk));
        // Kill the whole process group (launcher and interpreter) on timeout.
        const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, 90000);
        child.once('error', reject);
        child.once('exit', code => { clearTimeout(timer); resolveRun({code, stdout: Buffer.concat(out), stderr: Buffer.concat(err)}); });
    });
}

test('compiled OS commands and host values through native BBCSDL match BBCSDL itself', execution, async t => {
    assert.ok(available, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await realpath(await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-oscmd-')));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const referenceDir = join(directory, 'reference'), compiledDir = join(directory, 'compiled');
    await mkdir(referenceDir); await mkdir(compiledDir);
    await writeFile(join(referenceDir, 'p.bas'), source, 'latin1');
    const reference = await runReference(join(referenceDir, 'p.bas'), referenceDir);
    assert.equal(reference.code, 0, reference.stderr.toString());

    const c = compileSource(source, {allowNativeGraphics: true, allowFileIO: true, filename: 'p.bas'}).c;
    const executable = join(compiledDir, 'p');
    await writeFile(join(directory, 'p.c'), c);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || (process.platform === 'darwin' ? 'cc' : 'gcc'),
        ['-std=c99', '-O1', join(directory, 'p.c'), '-lm', '-o', executable], {encoding: 'utf8', timeout: 120000});
    assert.ifError(build.error); assert.equal(build.status, 0, build.stderr);
    const result = await runCompiledNativeSDL(executable, {cwd: compiledDir, timeoutMs: 60000, sdl: {runtimePack: pack, env}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    const operations = new Set(result.requests.map(record => record.operation));
    for (const operation of [40, 42, 54]) assert.ok(operations.has(operation), `operation ${operation} used`);
    assert.ok(!operations.has(41), 'wide host reads use only operation 54');
    const libraryReads = result.requests.filter(({operation, args}) => operation === 54 && args[0] === 1);
    assert.ok(libraryReads.length > 0, 'reference library path was read');
    assert.equal(libraryReads.length, Math.ceil(libraryReads[0].results[0] / 60));
    assert.deepEqual(libraryReads.map(({args}) => args[1]), libraryReads.map((_, index) => index * 60));
    const lastLibraryRead = libraryReads.at(-1);
    const tailBytes = lastLibraryRead.results[0] - lastLibraryRead.args[1];
    const lastChunk = Buffer.alloc(60);
    lastLibraryRead.results.slice(1).forEach((word, index) => lastChunk.writeInt32LE(word, index * 4));
    assert.deepEqual(lastChunk.subarray(tailBytes), Buffer.alloc(60 - tailBytes));

    const expected = reference.stdout.toString('latin1').split('\r\n');
    const actual = result.stdout.toString('latin1').split('\r\n');
    assert.equal(actual.length, expected.length, result.stdout.toString('latin1'));
    // @platform% is identical; @lib$ is the library directory of the BBCSDL
    // that executes host commands; @dir$ is the program's directory; @cmd$ is
    // BBCSDL's argv[1..] (the reference launcher passes the program path, a
    // compiled program has no arguments here).
    assert.equal(actual[0], expected[0]);
    assert.match(actual[1], /\/lib\/$/);
    assert.equal(actual[2], compiledDir + '/');
    assert.equal(expected[2], referenceDir + '/');
    assert.equal(actual[3], '[]');
    assert.equal(expected[3], `[${join(referenceDir, 'p.bas')}]`);
    // The rest is identical once each run's own directory is named alike
    // (*CD with no name prints the current directory).
    for (let i = 4; i < expected.length; i++)
        assert.equal(actual[i].replaceAll(compiledDir, '<dir>'), expected[i].replaceAll(referenceDir, '<dir>'), `line ${i}`);
    assert.ok(expected.includes(`${referenceDir}/sub`), reference.stdout.toString('latin1'));
    // Same files, including the spool file written by BBCSDL in the *CD target.
    const compiledTree = (await tree(compiledDir)).filter(entry => !entry.startsWith('p '));
    const referenceTree = (await tree(referenceDir)).filter(entry => !entry.startsWith('p.bas '));
    assert.deepEqual(compiledTree, referenceTree);
    assert.ok(referenceTree.some(entry => entry.startsWith('sub/spool.txt ')), referenceTree.join('\n'));
});
