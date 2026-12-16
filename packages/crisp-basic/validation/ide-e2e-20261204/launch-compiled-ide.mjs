// SPDX-License-Identifier: BSD-3-Clause
// Entry point of the compiled IDE preview with a separate pipe renderer.
import {constants} from 'node:fs';
import {appendFile, copyFile, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {join, resolve} from 'node:path';
import {resolveSDLIDEDocument} from './src/sdlide-document.mjs';

const resources = resolve(import.meta.dirname, '..');
const linux = process.platform === 'linux';
const {name, contrast} = linux ? {name: process.argv[2], contrast: false}
    : JSON.parse(await readFile(join(resources, 'program.json')));
if (!['SDLIDE', 'touchide'].includes(name)) throw new Error('Unknown compiled IDE: ' + name);
const document = linux ? await resolveSDLIDEDocument(name, process.argv.slice(3)) : undefined;
const defaultHome = linux ? join(process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share'), 'CrispBASIC IDE Preview')
    : join(homedir(), 'Library/Application Support/CrispBASIC IDE Preview');
const base = resolve(process.env.CRISPBASIC_IDE_PREVIEW_HOME ?? defaultHome);
const state = join(base, contrast ? name + ' Contrast' : name);
const work = join(state, 'Workspace'), user = join(state, 'Preferences');
await Promise.all([mkdir(work, {recursive: true}), mkdir(user, {recursive: true})]);
const log = message => appendFile(join(state, 'launch.log'), new Date().toISOString() + ' ' + message + '\n');

async function seedWorkspaceFile(source, destination) {
    try { await copyFile(source, destination, constants.COPYFILE_EXCL); }
    catch (error) { if (error.code !== 'EEXIST') throw error; }
}

// SDLIDE puts this path and @lib$ in one 255-byte *RUN command.
const temporary = await mkdtemp('/tmp/crispbasic-ide-');
const controller = new AbortController();
const cancel = () => controller.abort();
const signals = ['SIGHUP', 'SIGINT', 'SIGTERM'];
for (const signal of signals) process.on(signal, cancel);
const headless = process.env.CRISPBASIC_IDE_PREVIEW_HEADLESS === '1';
const traceFile = process.env.CRISPBASIC_IDE_TRACE;
const trace = [], sysNames = new Map();
const now = () => Number(process.hrtime.bigint() / 1000n);
const address = ([lo, hi]) => BigInt.asIntN(64, (BigInt(hi) << 32n) | BigInt(lo >>> 0));

let renderer;
try {
    const program = linux ? join(resources, 'program', name) : join(resources, 'program');
    const executable = join(work, name);
    // Keep @dir$ in the workspace and publish the executable on the same
    // filesystem. A running editor keeps its original executable open.
    const staging = await mkdtemp(join(work, '.editor-'));
    try {
        const staged = join(staging, name);
        await copyFile(join(program, name), staged);
        await rename(staged, executable);
    } finally { await rm(staging, {recursive: true, force: true}); }
    for (const file of await readdir(program)) {
        if (file !== name) await seedWorkspaceFile(join(program, file), join(work, file));
    }
    const demo = join(work, 'hello.bbc');
    await seedWorkspaceFile(join(resources, 'hello.bbc'), demo);
    const [{createNativeSDLGraphics}, {runCompiledNativeGraphics}] = await Promise.all([
        import('./src/native-sdl-graphics.mjs'), import('./src/compiled-native-graphics-host.mjs')
    ]);
    renderer = await createNativeSDLGraphics({
        runtimePack: join(resources, 'runtime'), signal: controller.signal, startupTimeoutMs: 60000,
        env: {SDL_RENDER_DRIVER: 'software',
            ...(linux ? {} : {SDL_VIDEODRIVER: 'cocoa'}),
            ...(headless ? {SDL_VIDEODRIVER: 'dummy'} : {}),
            ...(headless ? {SDL_AUDIODRIVER: 'dummy', SDL_MAC_BACKGROUND_APP: '1'} : {})},
        maxRequests: 1000000, maxOutputBytes: 64 << 20
    });
    const sysABI = traceFile && await import('./src/compiler/sys-call.mjs');
    async function record(operation, args, request) {
        if (trace.length >= 20000) return request();
        const start = now();
        const reply = await request();
        const event = {operation, start, end: now()};
        if ([3, 5, 24].includes(operation)) {
            event.args = args;
            event.reply = reply;
        } else if (operation === 22 && Array.isArray(reply)) {
            const call = sysABI.decodeSysRequest(args);
            if (call.sub === sysABI.SYS_RESOLVE) {
                if (address(reply)) sysNames.set(address(reply), call.name);
                event.name = call.name;
            } else if (call.sub === sysABI.SYS_CALL) {
                event.name = sysNames.get(call.address);
            }
        } else if (operation === 40) {
            const text = Buffer.from(args).toString('latin1');
            event.command = /^RUN(?: |$)/i.test(text) ? text : text.split(' ', 1)[0].toUpperCase();
            event.reply = reply;
        } else if (operation === 51) {
            event.range = args.join(',');
        }
        trace.push(event);
        return reply;
    }
    let ready = false;
    const provider = {
        eventPendingPath: renderer.eventPendingPath,
        wideHostText: renderer.wideHostText,
        onOutput: traceFile ? (bytes, context) => record(0, [], () => renderer.onOutput(bytes, context))
            : (bytes, context) => renderer.onOutput(bytes, context),
        async request(operation, args, context) {
            if ((operation === 41 || operation === 54) && (args[0] === 3 || args[0] === 4)) {
                const value = Buffer.from((args[0] === 3 ? user : temporary) + '/');
                const words = context.resultCount - 1;
                const chunk = Buffer.alloc(words * 4);
                const offset = args[1];
                if (offset < value.length) value.copy(chunk, 0, offset, Math.min(value.length, offset + chunk.length));
                return [value.length, ...Array.from({length: words}, (_, word) => chunk.readInt32LE(word * 4))];
            }
            if (!ready && operation === 3 && args[0] >= 0) {
                ready = true;
                await log('ready ' + name + ' renderer=' + renderer.pid);
                if (headless) setImmediate(cancel);
            }
            return traceFile ? record(operation, args, () => renderer.request(operation, args, context))
                : renderer.request(operation, args, context);
        }
    };
    const result = await runCompiledNativeGraphics(executable, {
        provider, cwd: work, args: name === 'SDLIDE' ? ['-t', document ?? demo] : [],
        signal: controller.signal, timeoutMs: 24 * 60 * 60 * 1000, maxOutputBytes: 64 << 20,
        maxGraphicsRequests: 1000000, maxGraphicsBytes: 64 << 20
    });
    await renderer.close();
    if (result.exitCode !== 0) throw new Error(result.stderr.toString() || 'IDE exited with status ' + result.exitCode);
} catch (error) {
    if (!controller.signal.aborted) {
        await log(error.stack || String(error));
        process.exitCode = 1;
    }
} finally {
    await renderer?.dispose();
    await rm(temporary, {recursive: true, force: true});
    for (const signal of signals) process.off(signal, cancel);
    if (traceFile) {
        try { await writeFile(traceFile, JSON.stringify(trace) + '\n'); }
        catch (error) { await log('trace write failed: ' + error.message); }
    }
}
