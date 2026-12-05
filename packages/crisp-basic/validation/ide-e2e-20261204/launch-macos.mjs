// SPDX-License-Identifier: BSD-3-Clause
// Entry point of the self-contained compiled IDE preview app.
import {constants} from 'node:fs';
import {spawn} from 'node:child_process';
import {appendFile, copyFile, mkdir, mkdtemp, readFile, readdir, rm, symlink} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {createNativeSDLGraphics} from './src/native-sdl-graphics.mjs';
import {runCompiledNativeGraphics} from './src/compiled-native-graphics-host.mjs';

const resources = resolve(import.meta.dirname, '..');
const {name, contrast, inProcess} = JSON.parse(await readFile(join(resources, 'program.json')));
const base = resolve(process.env.CRISPBASIC_IDE_PREVIEW_HOME ??
    join(homedir(), 'Library/Application Support/CrispBASIC IDE Preview'));
const state = join(base, inProcess ? name + ' In Process' : contrast ? name + ' Contrast' : name);
const work = join(state, 'Workspace'), user = join(state, 'Preferences');
await Promise.all([mkdir(work, {recursive: true}), mkdir(user, {recursive: true})]);
const log = message => appendFile(join(state, 'launch.log'), new Date().toISOString() + ' ' + message + '\n');

// SDLIDE puts this path and @lib$ in one 255-byte *RUN command.
const temporary = await mkdtemp('/tmp/crispbasic-ide-');
const controller = new AbortController();
const cancel = () => controller.abort();
const signals = ['SIGHUP', 'SIGINT', 'SIGTERM'];
for (const signal of signals) process.on(signal, cancel);
const headless = process.env.CRISPBASIC_IDE_PREVIEW_HEADLESS === '1';

async function runInProcess(demo) {
    const executable = join(temporary, 'bbcsdl'), program = join(resources, 'program');
    const runtime = join(resources, 'runtime');
    await Promise.all([copyFile(join(runtime, 'bbcsdl'), executable),
        symlink(join(runtime, 'lib'), join(temporary, 'lib'))]);
    const env = {...process.env, CRISP_BASIC_SOURCE: join(program, 'dispatcher.bas'),
        CRISP_BASIC_PROGRAM_PATH: join(work, 'dispatcher.bas'), CRISP_BASIC_CWD: work, CRISP_BASIC_BATCH: '1',
        CRISPBASIC_IN_PROCESS_LIBRARY: join(program, 'editor.dylib'), CFFIXED_USER_HOME: user, TMPDIR: temporary, CRISPBASIC_SDL_TEMP_DIR: temporary,
        SDL_VIDEODRIVER: headless ? 'dummy' : 'cocoa',
        ...(headless ? {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy', SDL_MAC_BACKGROUND_APP: '1'} : {})};
    if (name === 'SDLIDE') env.CRISPBASIC_IN_PROCESS_DOCUMENT = demo;
    else delete env.CRISPBASIC_IN_PROCESS_DOCUMENT;
    const child = spawn(executable, [], {cwd: work, env, detached: true, stdio: 'inherit'});
    let timer;
    const kill = signal => {
        if (!child.pid) return;
        try { process.kill(-child.pid, signal); }
        catch (error) { if (error.code !== 'ESRCH') throw error; }
    };
    const stop = () => {
        kill('SIGTERM');
        timer = setTimeout(() => kill('SIGKILL'), 500);
    };
    controller.signal.addEventListener('abort', stop, {once: true});
    if (controller.signal.aborted) stop();
    try {
        const status = await new Promise((ok, reject) => {
            child.once('error', reject);
            child.once('exit', (code, signal) => ok(code ?? signal));
        });
        if (!controller.signal.aborted && status !== 0)
            throw new Error('In-process IDE exited with status ' + status);
    } finally {
        clearTimeout(timer);
        controller.signal.removeEventListener('abort', stop);
    }
}

let renderer;
try {
    for (const file of await readdir(join(resources, 'program'))) {
        if (inProcess && (file === 'dispatcher.bas' || file === 'editor.dylib')) continue;
        await copyFile(join(resources, 'program', file), join(work, file));
    }
    const demo = join(work, 'hello.bbc');
    try { await copyFile(join(resources, 'hello.bbc'), demo, constants.COPYFILE_EXCL); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
    if (inProcess) await runInProcess(demo);
    else {
        renderer = await createNativeSDLGraphics({
            runtimePack: join(resources, 'runtime'), signal: controller.signal, startupTimeoutMs: 60000,
            env: {SDL_VIDEODRIVER: headless ? 'dummy' : 'cocoa', SDL_RENDER_DRIVER: 'software',
                ...(headless ? {SDL_AUDIODRIVER: 'dummy', SDL_MAC_BACKGROUND_APP: '1'} : {})},
            maxRequests: 1000000, maxOutputBytes: 64 << 20
        });
        let ready = false;
        const provider = {
            eventPendingPath: renderer.eventPendingPath,
            onOutput: (bytes, context) => renderer.onOutput(bytes, context),
            async request(operation, args, context) {
                if (operation === 41 && (args[0] === 3 || args[0] === 4)) {
                    const value = Buffer.from((args[0] === 3 ? user : temporary) + '/'), chunk = Buffer.alloc(8);
                    const offset = args[1];
                    if (offset < value.length) value.copy(chunk, 0, offset, Math.min(value.length, offset + chunk.length));
                    return [value.length, chunk.readInt32LE(0), chunk.readInt32LE(4)];
                }
                if (!ready && operation === 3 && args[0] >= 0) {
                    ready = true;
                    await log('ready ' + name + ' renderer=' + renderer.pid);
                    if (headless) setImmediate(cancel);
                }
                return renderer.request(operation, args, context);
            }
        };
        const result = await runCompiledNativeGraphics(join(work, name), {
            provider, cwd: work, args: name === 'SDLIDE' ? ['-t', demo] : [],
            signal: controller.signal, timeoutMs: 24 * 60 * 60 * 1000, maxOutputBytes: 64 << 20,
            maxGraphicsRequests: 1000000, maxGraphicsBytes: 64 << 20
        });
        await renderer.close();
        if (result.exitCode !== 0) throw new Error(result.stderr.toString() || 'IDE exited with status ' + result.exitCode);
    }
} catch (error) {
    if (!controller.signal.aborted) {
        await log(error.stack || String(error));
        process.exitCode = 1;
    }
} finally {
    await renderer?.dispose();
    await rm(temporary, {recursive: true, force: true});
    for (const signal of signals) process.off(signal, cancel);
}
