// SPDX-License-Identifier: BSD-3-Clause
// Requires a real matching SDL runtime, like the native SDL bundle suite.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, mkdir, readFile, realpath, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';
import {prepareSource} from '../src/source.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = sdlNativeTarget(process.env.CRISP_BASIC_TEST_NATIVE_TARGET || hostSDLTarget());
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', target.name, 'runtime'));
const runtime = join(pack, target.runtime);
assert.ok(existsSync(join(pack, 'runtime.json')) && existsSync(runtime),
    'Build the full native SDL runtime or set CRISP_BASIC_SDL_RUNTIME_PACK: ' + pack);
const runner = process.env.CRISP_BASIC_TEST_NATIVE_RUNNER ? JSON.parse(process.env.CRISP_BASIC_TEST_NATIVE_RUNNER) : undefined;
const overrides = ['CRISP_BASIC_SOURCE', 'CRISP_BASIC_PROGRAM_PATH', 'CRISP_BASIC_CWD', 'CRISP_BASIC_BATCH'];

function execute(sourceFile, programPath, cwd, extra = {}) {
    const result = spawnSync(runner?.executable || runtime,
        runner ? [...(runner.args || []), runtime, programPath] : [programPath], {
            cwd, timeout: 30000, maxBuffer: 1 << 20,
            env: {...process.env,
                ...(target.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {}),
                SDL_RENDER_DRIVER: process.env.SDL_RENDER_DRIVER || 'software',
                SDL_AUDIODRIVER: process.env.SDL_AUDIODRIVER || 'dummy',
                LD_LIBRARY_PATH: pack, CRISP_BASIC_VDU_STDOUT: '1',
                CRISP_BASIC_SOURCE: sourceFile, CRISP_BASIC_PROGRAM_PATH: programPath,
                CRISP_BASIC_CWD: cwd, CRISP_BASIC_BATCH: '1',
                CRISP_BASIC_IDE_USER_SENTINEL: 'retained', ...extra}
        });
    assert.ifError(result.error);
    assert.equal(result.signal, null, result.stderr?.toString());
    return {...result, text: result.stdout.toString('latin1')};
}

async function fixture(t) {
    const directory = await realpath(await mkdtemp(join(tmpdir(), 'crisp-sdl-child-')));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const parent = join(directory, 'parent');
    const child = join(directory, 'child files');
    const caller = join(directory, 'caller');
    for (const path of [parent, child, caller]) await mkdir(path);
    return {directory, parent, child, caller};
}

function childProgram() {
    // Independent fixed BBCSDL token records. The child writes in its own
    // directory so inherited CWD overrides are observable as well as SOURCE.
    const bodies = [
        Buffer.concat([Buffer.from([0xF1]), Buffer.from(' "CHILD_SELECTED"')]),
        Buffer.concat([Buffer.from('f%='), Buffer.from([0xAE]), Buffer.from('("child-cwd.bin")')]),
        Buffer.concat([Buffer.from([0xD5]), Buffer.from('#f%,81')]),
        Buffer.concat([Buffer.from([0xD9]), Buffer.from('#f%')]),
        Buffer.from([6, 32, 48]) // QUIT 0, independent of batch lifetime.
    ];
    return Buffer.concat([...bodies.map((body, index) => Buffer.concat([
        Buffer.from([body.length + 4, (index + 1) * 10, 0]), body, Buffer.from([13])
    ])), Buffer.from([0, 255, 255])]);
}

function childCommand(path) {
    const args = runner ? [runner.executable, ...(runner.args || []), runtime, path] : [runtime, path];
    if (process.platform === 'win32') {
        assert.ok(args.every(arg => !/["%\r\n]/.test(arg)), 'controlled Windows fixture paths must be shell-literal');
        // system() passes this to cmd /c, which removes the outer quote pair.
        return '"' + args.map(arg => '"' + arg + '"').join(' ') + '"';
    }
    return args.map(arg => "'" + arg.replace(/'/g, "'\"'\"'") + "'").join(' ');
}

test('full SDL consumes launch overrides before an IDE starts a child program', async t => {
    const f = await fixture(t);
    const child = join(f.child, 'program.bbc');
    await writeFile(child, childProgram());
    await writeFile(join(f.parent, 'command.txt'), childCommand(child) + '\n');
    const guard = join(f.directory, 'parent-entered.bin');
    // getenv returns a pointer. On ARMv7, %% would also retain the undefined
    // high return register r1; receive only the target's actual pointer width.
    const pointer = target.architecture === 'arm' ? 'value%' : 'value%%';
    const body = [
        `f%=OPENIN("${guard}")`,
        'IF f% CLOSE#f%:PRINT "WRONG_PARENT_SOURCE":QUIT 41',
        `f%=OPENOUT("${guard}"):BPUT#f%,1:CLOSE#f%`,
        ...overrides.flatMap(name => [`SYS "getenv", "${name}" TO ${pointer}`, `PRINT "${name}=";${pointer}`]),
        ...(target.platform === 'win32' ? ['DIM buffer%% 4', ...overrides.flatMap(name => [
            `SYS "GetEnvironmentVariableA", "${name}", buffer%%, 4 TO value%`, `PRINT "OS_${name}=";value%`
        ])] : []),
        `SYS "getenv", "CRISP_BASIC_IDE_USER_SENTINEL" TO ${pointer}`,
        `IF ${pointer} THEN SYS "strcmp",${pointer},"retained" TO same%:PRINT "USER_MATCH=";same% ELSE PRINT "USER_MISSING"`,
        'f%=OPENIN(@dir$+"command.txt"):command$=GET$#f%:CLOSE#f%',
        'SYS "system",command$ TO status%',
        'PRINT "CHILD_STATUS=";status%',
        'f%=OPENOUT("parent-cwd.bin"):BPUT#f%,82:CLOSE#f%',
        'QUIT 7'
    ].join('\n');
    const sourceFile = join(f.directory, 'prepared.bas');
    const programPath = join(f.parent, 'main.bas');
    await writeFile(sourceFile, prepareSource(body, {filename: programPath}).numberedSource, 'latin1');
    const result = execute(sourceFile, programPath, f.caller);
    const diagnostic = JSON.stringify({stdout: result.text, stderr: result.stderr.toString()});
    assert.equal(result.status, 7, diagnostic);
    assert.doesNotMatch(result.text, /WRONG_PARENT_SOURCE/, diagnostic);
    assert.match(result.text, /CHILD_SELECTED\r\n/, diagnostic);
    assert.match(result.text, /CHILD_STATUS=0\r\n/, diagnostic);
    for (const name of overrides) {
        assert.ok(result.text.includes(name + '=0\r\n'), diagnostic);
        if (target.platform === 'win32') assert.ok(result.text.includes('OS_' + name + '=0\r\n'), diagnostic);
    }
    assert.match(result.text, /USER_MATCH=0\r\n/, diagnostic);
    assert.deepEqual(await readFile(join(f.child, 'child-cwd.bin')), Buffer.from([81]));
    assert.deepEqual(await readFile(join(f.caller, 'parent-cwd.bin')), Buffer.from([82]));
    assert.equal(existsSync(join(f.caller, 'child-cwd.bin')), false);
});

for (const [name, source, expected] of [
    ['ordinary END', 'PRINT "PARENT_END"\nEND', 'PARENT_END\r\n'],
    ['caught error END', 'ON ERROR PRINT "PARENT_CAUGHT=";ERR:END\nERROR 123,"expected"', 'PARENT_CAUGHT=123\r\n']
]) test('full SDL retains the parent batch lifetime after clearing overrides: ' + name, async t => {
    const f = await fixture(t);
    const filename = join(f.parent, 'parent.bas');
    await writeFile(filename, prepareSource(source, {filename}).numberedSource, 'latin1');
    const result = execute(filename, filename, f.caller);
    assert.equal(result.status, 0, result.stderr.toString());
    assert.equal(result.text, expected);
});
