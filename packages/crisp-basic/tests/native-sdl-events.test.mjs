// SPDX-License-Identifier: BSD-3-Clause
// Revision 5 events on native BBCSDL. Each case runs a program in the pinned
// SDL interpreter and the compiled form of the same program through the
// native dispatcher, and compares stdout byte for byte.
//
// Injection: the reference program pushes SDL_QUIT events into SDL's queue
// with SDL_PushEvent; the compiled program has no SYS, so the
// harness sends SIGTERM to the dispatcher's own bbcsdl process before it
// forwards a marker request (WAIT 77). SDL turns SIGTERM into SDL_QUIT, so
// both reach the unchanged bbcsdl.c close path. ON TIME uses the real timer.
import assert from 'node:assert/strict';
import {execFileSync, spawn, spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {createNativeSDLGraphics} from '../src/native-sdl-graphics.mjs';
import {runCompiledNativeGraphics} from '../src/compiled-native-graphics-host.mjs';
import {hostSDLTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const supported = process.platform === 'linux' || process.platform === 'darwin';
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const required = process.env.CRISPBASIC_REQUIRE_NATIVE_SDL === '1';
const sdlAvailable = supported && existsSync(join(pack, 'runtime.json'));
const sdlExecution = {skip: !sdlAvailable && !required && 'matching full native SDL runtime unavailable', timeout: 120000};
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};
const sleep = ms => new Promise(resolveSleep => setTimeout(resolveSleep, ms));
const MARKER = 'WAIT 77';

async function reference(t, directory, source) {
    const filename = join(directory, 'reference.bas');
    await writeFile(filename, source, 'latin1');
    const child = spawn(process.execPath, [join(root, 'scripts/run-sdl-native.mjs'), filename], {cwd: directory,
        env: {...process.env, ...env, CRISP_BASIC_SDL_RUNTIME_PACK: pack, CRISP_BASIC_VDU_STDOUT: '1'},
        stdio: ['ignore', 'pipe', 'pipe'], detached: true});
    // The launcher starts bbcsdl as its own child: end the whole group.
    t.after(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} });
    let stdout = Buffer.alloc(0), stderr = '';
    child.stdout.on('data', chunk => { stdout = Buffer.concat([stdout, chunk]); });
    child.stderr.on('data', chunk => { stderr += chunk; });
    const status = await new Promise(resolveExit => child.on('exit', code => resolveExit(code)));
    return {stdout: stdout.toString('latin1'), status, stderr};
}

// SDL_PushEvent returns at once; the SDL thread queues the event for the
// interpreter milliseconds later, so consecutive pushes all queue before the
// first is delivered. (Adding several SDL_QUIT events with one
// SDL_PeepEvents call sometimes stalls the pinned host's event loop.)
const peep = count => Array(count).fill('SYS "SDL_PushEvent", Q%%').join(' : ');
const queueSetup = 'DIM Q%% 63 : !Q%%=&100';

async function compiled(t, directory, source, signals) {
    const cPath = join(directory, 'program.c'), executable = join(directory, 'program');
    await writeFile(cPath, compileSource(source, {allowNativeGraphics: true, filename: 'events.bas'}).c);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || (process.platform === 'darwin' ? 'cc' : 'gcc'),
        ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {encoding: 'utf8', timeout: 60000});
    assert.ifError(build.error); assert.equal(build.status, 0, build.stderr);
    const provider = await createNativeSDLGraphics({runtimePack: pack, env, startupTimeoutMs: 60000});
    t.after(() => provider.dispose());
    const interpreter = () => execFileSync('ps', ['-A', '-o', 'pid=,pgid=,comm=']).toString().split('\n')
        .map(line => line.trim().split(/\s+/))
        .filter(([, group, command]) => Number(group) === provider.pid && /bbcsdl$/i.test(command ?? ''))
        .map(([pid]) => Number(pid));
    const requests = [];
    let marker = 0;
    const wrapped = {eventPendingPath: provider.eventPendingPath, onOutput: (bytes, options) => provider.onOutput(bytes, options),
        async request(operation, args, options) {
            if (operation === 6 && args[0] === 77) {
                const [pid] = interpreter();
                assert.ok(pid, 'dispatcher bbcsdl process');
                for (let i = 0; i < signals[marker]; i++) { process.kill(pid, "SIGTERM"); await sleep(250); }
                marker++;
                await sleep(150);
            }
            const reply = await provider.request(operation, args, options);
            if (operation === 24)
                assert.ok(reply[0], 'the renderer should only be polled for a queued event');
            requests.push([operation, ...Array.from(args)]);
            return reply;
        }};
    const result = await runCompiledNativeGraphics(executable, {provider: wrapped, timeoutMs: 60000});
    await provider.close();
    return {stdout: Buffer.from(result.stdout).toString('latin1'), status: result.exitCode, requests};
}

const cases = [
    {name: "two queued close events nest and carry WM_CLOSE", signals: [2], program: [
        'PRINT ;@msg%;",";@wparam%;",";@lparam%',
        'ON CLOSE PRINT "<";@msg%;",";@wparam%;",";@lparam%;:PRINT ">";:RETURN',
        MARKER, 'WAIT 150', 'PRINT', 'PRINT "end"', 'QUIT']},
    {name: 'ON CLOSE LOCAL is restored at ENDPROC', signals: [1, 1], program: [
        'ON CLOSE PRINT "outer";:RETURN', 'PROCa', MARKER, 'WAIT 150', 'PRINT', 'QUIT',
        'DEF PROCa', 'ON CLOSE LOCAL PRINT "inner|";:RETURN', MARKER, 'WAIT 150', 'ENDPROC']},
    {name: 'QUIT inside a close handler ends the program', signals: [1], program: [
        'ON CLOSE IF @lparam%=0 PRINT "bye" : QUIT ELSE RETURN', MARKER, 'WAIT 150', 'PRINT "not reached"', 'QUIT']},
    {name: 'ON TIME from the real timer, then OFF', signals: [], program: [
        'n%=0', 'ON TIME n%+=1 : RETURN', 'REPEAT UNTIL n%>=2', 'ON TIME OFF',
        'PRINT ;n%;",";@msg%;",";@wparam%;",";@lparam%', 'WAIT 60', 'PRINT ;n%', 'QUIT']}
];

for (const item of cases) {
    test(`native BBCSDL and compiled: ${item.name}`, sdlExecution, async t => {
        assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
        const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-events-'));
        t.after(() => rm(directory, {recursive: true, force: true}));
        let markers = 0;
        const referenceSource = [queueSetup, ...item.program.map(line => line === MARKER ? peep(item.signals[markers++]) : line)]
            .join('\n') + '\n';
        const expected = await reference(t, directory, referenceSource);
        assert.equal(expected.status, 0, expected.stderr);
        const actual = await compiled(t, directory, item.program.join('\n') + '\n', item.signals);
        assert.equal(actual.status, 0);
        assert.equal(actual.stdout, expected.stdout);
        t.diagnostic(JSON.stringify({stdout: expected.stdout,
            requests: actual.requests.filter(([operation]) => operation !== 24 || actual.requests.length < 40)}));
    });
}
