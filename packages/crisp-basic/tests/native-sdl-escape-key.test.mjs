// SPDX-License-Identifier: BSD-3-Clause
// Revision-3 operations 17-20 (ESCAPE, SYS_FLAGS, FLAGS, KEY) executed by the
// native BBCSDL dispatcher in src/native-sdl-graphics.mjs. Expected @flags%
// bytes follow the pinned upstream layout (bbdata_*: tempo, sysflg, reflag,
// flags from low to high byte; ESCDIS is flags BIT6, so &40000000), and *KEY
// bytes are compared with parseKeyCommand, the compiler's reference parser.
import assert from 'node:assert/strict';
import {spawn, spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {createNativeSession} from '../index.mjs';
import {compileSource} from '../src/compiler/index.mjs';
import {parseKeyCommand} from '../src/compiler/os-command.mjs';
import {nativeSDLGraphicsSource} from '../src/native-sdl-graphics.mjs';
import {runCompiledNativeSDL} from '../src/run-compiled-native-sdl.mjs';
import {prepareSource} from '../src/source.mjs';
import {hostSDLTarget, sdlNativeTarget} from '../scripts/sdl-native-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const consoleExecutable = resolve(process.env.CRISP_BASIC_TEST_NATIVE_EXECUTABLE ||
    join(root, '.build/crispbasic-native'));
const supported = process.platform === 'linux' || process.platform === 'darwin';
const pack = resolve(process.env.CRISP_BASIC_SDL_RUNTIME_PACK || join(root, '.build/sdl/native', hostSDLTarget(), 'runtime'));
const required = process.env.CRISPBASIC_REQUIRE_NATIVE_SDL === '1';
const sdlAvailable = supported && existsSync(join(pack, 'runtime.json'));
const sdlExecution = {skip: !sdlAvailable && !required && 'matching full native SDL runtime unavailable', timeout: 60000};
const consoleExecution = {skip: !existsSync(consoleExecutable) && 'native console interpreter not built (npm run build:native)',
    timeout: 30000};
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy',
    ...(process.platform === 'linux' ? {SDL_VIDEODRIVER: process.env.SDL_VIDEODRIVER || 'offscreen'} : {})};

// The dispatcher's own FNkeytext, verbatim: what runs in BBCSDL is what is tested.
function keytextSource() {
    const source = nativeSDLGraphicsSource();
    const start = source.indexOf('DEF FNkeytext(');
    assert.ok(start > 0, 'dispatcher defines FNkeytext');
    const end = source.indexOf('\nDEF ', start + 1);
    return source.slice(start, end < 0 ? undefined : end + 1);
}

const range = (from, to) => Array.from({length: to - from + 1}, (_, i) => from + i);
// Every escape class: controls, 127, top-bit bytes (plain, control, quote, bar,
// DEL), the bar and quote themselves, a leading quote and plain text.
const KEY_CASES = [
    {name: 'empty', bytes: []},
    {name: 'plain', bytes: [...Buffer.from('RUN')]},
    {name: 'controls', bytes: [...range(1, 31), 127]},
    {name: 'bar and quote', bytes: [0x7c, 0x22, 0x7c, 0x7c, 0x22, 0x22]},
    {name: 'leading quote', bytes: [0x22, 0x41]},
    {name: 'high bytes', bytes: [0x80, 0x81, 0x9b, 0x9f, 0xa0, 0xa2, 0xbf, 0xc1, 0xdf, 0xe0, 0xfc, 0xfe, 0xff]},
    {name: 'printable escape letters', bytes: [...Buffer.from('?@[\\]^_`|!!|')]},
    {name: 'all nonzero bytes', bytes: range(1, 255)}
];

test('FNkeytext output re-parses to the original *KEY bytes (BBCSDL core, parseKeyCommand)', consoleExecution, async t => {
    const session = createNativeSession({executable: consoleExecutable});
    t.after(() => session.dispose());
    // Build each string in short statements: a tokenized line holds 255 bytes.
    const lines = KEY_CASES.flatMap(({bytes}) => ['t$=""',
        ...Array.from({length: Math.ceil(bytes.length / 16)}, (_, chunk) =>
            't$+=' + bytes.slice(chunk * 16, chunk * 16 + 16).map(b => `CHR$${b}`).join('+')),
        'PRINT "<";FNkeytext(t$);">"']);
    const result = await session.run(lines.join('\n') + '\nEND\n' + keytextSource());
    assert.equal(result.status, 'completed', JSON.stringify(result.error));
    const encoded = [...result.text.matchAll(/<([^\r\n]*)>\r\n/g)].map(match => match[1]);
    assert.equal(encoded.length, KEY_CASES.length, result.text);
    KEY_CASES.forEach(({name, bytes}, i) => {
        // The emitted text is ASCII: every byte outside 32..126 is escaped.
        assert.ok(/^[\x20-\x7e]*$/.test(encoded[i]), `${name}: ${JSON.stringify(encoded[i])}`);
        assert.deepEqual(parseKeyCommand(`7 ${encoded[i]}`), {key: 7, bytes}, `${name}: ${encoded[i]}`);
    });
});

function compileNative(t, directory, source) {
    const c = compileSource(source, {allowNativeGraphics: true, filename: 'escape-key.bas'}).c;
    const cPath = join(directory, 'program.c'), executable = join(directory, 'program');
    return writeFile(cPath, c).then(() => {
        const build = spawnSync(process.env.CRISP_BASIC_C99_CC || (process.platform === 'darwin' ? 'cc' : 'gcc'),
            ['-std=c99', '-O1', cPath, '-lm', '-o', executable], {encoding: 'utf8', timeout: 30000});
        assert.ifError(build.error); assert.equal(build.status, 0, build.stderr);
        return executable;
    });
}

test('compiled *ESC, *SYS and @flags% execute through the native SDL pipe', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-escape-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const executable = await compileNative(t, directory, [
        // Hexadecimal: decimal PRINT of @flags% above 2^30 uses E notation in BBCSDL.
        'PRINT ;~@flags%', '*ESC OFF', 'PRINT ;~@flags%', '*SYS 9', 'PRINT ;~@flags%',
        '*ESC ON', 'PRINT ;~@flags%', '*SYS 0', 'PRINT ;~@flags%', '*ES. 1', '*SYS 0x102', 'PRINT ;~@flags%',
        // bbccli.c reads *SYS with sscanf %i: BASIC's & prefix is not a number to C.
        '*SYS &102', 'PRINT ;~@flags%',
        // An error handler switches revision-4 Escape reporting on (op 21).
        'ON ERROR PRINT "unexpected";ERR:END', 'PRINT ;~@flags%', 'END', ''].join('\n'));
    const result = await runCompiledNativeSDL(executable, {timeoutMs: 20000, sdl: {runtimePack: pack, env}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(result.graphics.graphicsRevision, 6);
    assert.deepEqual(result.requests.map(record => record.operation), [19, 17, 19, 18, 19, 17, 19, 18, 19, 17, 18, 19, 18, 19, 21, 19]);
    const flags = result.stdout.toString('latin1').trim().split(/\r?\n/).map(text => parseInt(text, 16) | 0);
    assert.equal(flags.length, 8, result.stdout.toString('latin1'));
    // Only sysflg (byte 1) and ESCDIS (bit 30) may change; tempo, reflag and
    // the remaining flag bits stay at the renderer's initial value.
    const base = flags[0] & ~0x4000ff00;
    const expected = [[0, false], [0, true], [9, true], [9, false], [0, false], [2, true], [0, true], [0, true]];
    flags.forEach((value, i) => {
        const [sys, escDisabled] = expected[i];
        assert.equal((value >>> 8) & 255, sys, `@flags% #${i}: ${value.toString(16)}`);
        assert.equal(Boolean(value & 0x40000000), escDisabled, `@flags% #${i}: ${value.toString(16)}`);
        assert.equal(value & ~0x4000ff00, base, `@flags% #${i}: ${value.toString(16)}`);
    });
});

test('compiled *KEY definitions reach BBCSDL through operation 20 and are accepted', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-key-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    // Source spelling of each definition; the compiler parses it with parseKeyCommand.
    const definitions = ['*KEY 1 "RUN|M"', '*KEY 2 "|!|A|!||x|"y"', '*KEY 3 |?|[|!|?', '*KEY 24 "||||"', '*KEY 4'];
    const executable = await compileNative(t, directory, [...definitions, 'PRINT "done"', 'END', ''].join('\n'));
    const result = await runCompiledNativeSDL(executable, {timeoutMs: 20000, sdl: {runtimePack: pack, env}});
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.deepEqual(result.requests.map(record => record.operation), definitions.map(() => 20));
    assert.ok(result.stdout.toString('latin1').endsWith('done\r\n'), result.stdout.toString('latin1'));
    definitions.forEach((definition, i) => {
        const {key, bytes} = parseKeyCommand(definition.slice(4));
        assert.deepEqual([...result.requests[i].args], [key, ...bytes], definition);
    });
});


test('*KEY text from FNkeytext is stored by the real SDL interpreter byte-for-byte', sdlExecution, async t => {
    assert.ok(sdlAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-keyread-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    // The definition is read back through BBCSDL's own expansion path: putkey
    // queues F1 (145), rdkey substitutes keystr[1], INKEY$ returns its bytes.
    // Key strings are NUL-terminated upstream, so NUL is not a case here.
    const cases = KEY_CASES.filter(({bytes}) => bytes.length);
    const program = [...cases.flatMap(({bytes}) => ['t$=""',
        ...Array.from({length: Math.ceil(bytes.length / 16)}, (_, chunk) =>
            't$+=' + bytes.slice(chunk * 16, chunk * 16 + 16).map(b => `CHR$${b}`).join('+')),
        'OSCLI "KEY 1 "+FNkeytext(t$)', 'SYS "putkey",145', 'r$=""',
        'FOR i%=1 TO LEN(t$):r$+=INKEY$(100):NEXT', 'IF INKEY$(0)<>"" THEN r$+="<extra>"',
        'PRINT "<";FNhex(r$);">"']), 'QUIT',
    'DEF FNhex(s$)', 'LOCAL h$,j%', 'FOR j%=1 TO LEN(s$):h$+=RIGHT$("0"+STR$~ASC(MID$(s$,j%,1)),2):NEXT', '=h$',
    keytextSource()].join('\n');
    const filename = join(directory, 'keyread.bas');
    await writeFile(filename, program, 'latin1');
    const run = spawnSync(process.execPath, [join(root, 'scripts/run-sdl-native.mjs'), filename], {cwd: directory,
        env: {...process.env, ...env, CRISP_BASIC_SDL_RUNTIME_PACK: pack, CRISP_BASIC_VDU_STDOUT: '1'},
        encoding: 'latin1', timeout: 60000});
    assert.ifError(run.error);
    assert.equal(run.status, 0, run.stderr);
    const read = [...run.stdout.matchAll(/<([0-9A-F]*)>/g)].map(match => match[1]);
    assert.equal(read.length, cases.length, run.stdout);
    cases.forEach(({name, bytes}, i) =>
        assert.equal(read[i], Buffer.from(bytes).toString('hex').toUpperCase(), name));
});

// Revision 4 Escape reporting in the real BBCSDL dispatcher. The test plays
// the dispatcher's own file protocol. The fixture sets ESCFLG (bit 7 of the
// flags byte, the top byte of @flags%) before GET and INKEY and during a
// staged reply. That is what BBCSDL's key event
// handler does for an enabled Escape key; the interpreter's own trap() then
// acknowledges it and raises error 17 while the request is executing.
const windows = process.platform === 'win32';
const replayAvailable = (supported || windows) && existsSync(join(pack, 'runtime.json'));
const mailboxExecution = {...sdlExecution, skip: !replayAvailable && !required && 'matching full native SDL runtime unavailable'};
for (const sequencedFiles of windows ? [true] : [false, true]) test(
    `the ${sequencedFiles ? 'sequenced' : 'fixed-file'} SDL mailbox reports Escape only in report mode`,
    mailboxExecution, async t => {
    assert.ok(replayAvailable, 'CRISPBASIC_REQUIRE_NATIVE_SDL requires a matching full SDL pack');
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-native-sdl-report-'));
    const source = nativeSDLGraphicsSource({windows, sequencedFiles});
    for (const line of ['WHEN 3:r%(0)=INKEY(a%(0)):rc%=1', 'WHEN 4:r%(0)=GET:rc%=1']) assert.ok(source.includes(line), line);
    const escape = '?(^@flags%+3)=?(^@flags%+3) OR &80';
    let injected = source.replace('WHEN 3:r%(0)=INKEY(a%(0)):rc%=1', `WHEN 3:${escape}:r%(0)=INKEY(a%(0)):rc%=1`)
        .replace('WHEN 4:r%(0)=GET:rc%=1', `WHEN 4:${escape}:r%(0)=GET:rc%=1`);
    if (sequencedFiles) {
        const close = 'CLOSE#out%\nstagingReply%=FALSE';
        assert.ok(injected.includes(close), 'sequenced reply closes before publishing');
        injected = injected.replace(close,
            `CLOSE#out%\nIF op%=13 AND NOT replyInterrupted% THEN replyInterrupted%=TRUE:${escape}\nstagingReply%=FALSE`);
        injected = injected.replace('published%=FALSE:publishing%=-1:stagingReply%=FALSE',
            'published%=FALSE:publishing%=-1:stagingReply%=FALSE:replyInterrupted%=FALSE');
    }
    const filename = join(directory, 'dispatcher.bas');
    await writeFile(filename, prepareSource(injected, {filename}).numberedSource, 'latin1');
    const executable = join(pack, sdlNativeTarget(hostSDLTarget()).runtime);
    const child = spawn(executable, [filename], {cwd: directory, windowsHide: true,
        env: {...process.env, ...env, LD_LIBRARY_PATH: pack,
            CRISP_BASIC_SOURCE: filename, CRISP_BASIC_PROGRAM_PATH: filename,
            CRISP_BASIC_CWD: directory, CRISP_BASIC_BATCH: '1',
            ...(windows ? {SDL_VIDEODRIVER: 'dummy'} : {})}, stdio: ['ignore', 'ignore', 'pipe']});
    let stderr = '', launchError;
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', error => { launchError = error; });
    const exited = new Promise(resolve => child.once('close', resolve));
    t.after(async () => {
        if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL');
        await exited;
        await rm(directory, {recursive: true, force: true});
    });
    const response = async sequence => {
        const deadline = Date.now() + 20000;
        for (;;) {
            if (launchError) throw launchError;
            try {
                let bytes;
                if (sequencedFiles) bytes = await readFile(join(directory, `response-${sequence}.bin`));
                else {
                    const ready = await readFile(join(directory, 'ready.bin'));
                    if (ready.length === 4 && ready.readInt32LE() === sequence)
                        bytes = await readFile(join(directory, 'response.bin'));
                }
                if (bytes) {
                    assert.equal(bytes.readUInt32LE(0), 0x31474243);
                    assert.equal(bytes.readInt32LE(4), sequence);
                    return {status: bytes.readInt32LE(8), results: Array.from({length: bytes.readInt32LE(12)},
                        (_, i) => bytes.readInt32LE(16 + i * 4)), message: bytes.subarray(16 + 4 * bytes.readInt32LE(12)).toString('latin1')};
                }
            } catch (cause) { if (cause.code !== 'ENOENT') throw cause; }
            assert.ok(Date.now() < deadline, `no response ${sequence}; stderr ${stderr}`);
            await new Promise(resolve => setTimeout(resolve, 5));
        }
    };
    let sequence = 0;
    const request = async (operation, args = []) => {
        const packet = Buffer.alloc(16 + args.length * 4);
        packet.writeUInt32LE(0x31474243, 0); packet.writeInt32LE(++sequence, 4);
        packet.writeInt32LE(operation, 8); packet.writeInt32LE(args.length * 4, 12);
        args.forEach((value, i) => packet.writeInt32LE(value, 16 + i * 4));
        await writeFile(join(directory, 'request.next'), packet);
        const requestPath = join(directory, sequencedFiles ? `request-${sequence}.bin` : 'request.bin');
        await rename(join(directory, 'request.next'), requestPath);
        const reply = await response(sequence);
        if (sequencedFiles) await Promise.all([rm(requestPath), rm(join(directory, `response-${sequence}.bin`))]);
        return reply;
    };
    await response(0);
    assert.deepEqual(await request(21, [1]), {status: 0, results: [], message: ''});
    assert.deepEqual(await request(4), {status: -17, results: [], message: ''}, 'GET interrupted');
    assert.deepEqual(await request(3, [100]), {status: -17, results: [], message: ''}, 'INKEY interrupted');
    assert.deepEqual(await request(13), {status: 0, results: [0], message: ''}, 'dispatcher continues after a report');
    if (sequencedFiles) {
        assert.deepEqual(await request(13), {status: -17, results: [], message: ''}, 'Escape during publication is reported once');
        assert.deepEqual(await request(13), {status: 0, results: [0], message: ''}, 'mailbox accepts the next request');
    }
    assert.deepEqual(await request(21, [0]), {status: 0, results: [], message: ''});
    // Report mode off: Escape is untrapped exactly as in revision 3.
    assert.deepEqual(await request(4), {status: 17, results: [], message: 'Escape'});
    assert.equal(await exited, 70);
});
