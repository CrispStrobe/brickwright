#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Exercise a compiled IDE using real SDL events, with the dummy display by default.
// Usage: node headless.mjs SDLIDE|touchide EXECUTABLE RUNTIME_PACK NEW_RUN_DIR [--new-file]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chmod, copyFile, mkdir, mkdtemp, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {runCompiledNativeGraphics} from '../../src/compiled-native-graphics-host.mjs';
import {SYS_RESOLVE, SYS_CALL, SYS_ARG_INTEGER} from '../../src/compiler/sys-call.mjs';

import {makeHello} from './make-hello.mjs';

const [name, executable, pack, output, scenario, savedPath, ...extra] = process.argv.slice(2);
const newFile = scenario === '--new-file';
const reopen = scenario === '--reopen';
if (!['SDLIDE', 'touchide'].includes(name) || !executable || !pack || !output || extra.length ||
    (scenario && !(newFile && name === 'touchide' || reopen)) || reopen !== Boolean(savedPath))
    throw new Error('Usage: headless.mjs SDLIDE|touchide EXECUTABLE RUNTIME_PACK NEW_RUN_DIR [--new-file | --reopen SAVED.bbc]');
const directory = resolve(output), work = join(directory, 'program');
const userDirectory = join(directory, 'user');
const digest = value => createHash('sha256').update(value).digest('hex');
const file = join(work, 'hello.bbc'), localExecutable = join(work, name);
await mkdir(directory);
await Promise.all([work, userDirectory].map(path => mkdir(path)));
await copyFile(executable, localExecutable);
await chmod(localExecutable, 0o755);
const before = await readFile(reopen ? savedPath : new URL('./fixtures/hello.bbc.bin', import.meta.url));
const initialRemark = reopen ? ' headless-check' : '';
assert.deepEqual(before, makeHello(initialRemark), 'Expected the original fixture or the exact saved edit');
await writeFile(file, before);

if (name === 'SDLIDE') {
    // The compiled program resolves @dir$ from its executable. Verify the
    // locked companion files before relocating them with the binary.
    const resourceLock = JSON.parse(await readFile(new URL('../../ide/resources.lock.json', import.meta.url)));
    const upstreamLock = JSON.parse(await readFile(new URL('../../ide/upstream.lock.json', import.meta.url)));
    for (const resource of resourceLock.files.filter(({path}) =>
        path.startsWith('examples/tools/') && !upstreamLock.bbcSDL.files.some(editor => editor.path === path))) {
        const companion = basename(resource.path);
        const bytes = await readFile(join(dirname(resolve(executable)), companion));
        assert.equal(digest(bytes), resource.sha256, companion);
        await writeFile(join(work, companion), bytes);
    }
}

const controller = new AbortController();
const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(480000)]);
function stop() { controller.abort(); }
for (const signalName of ['SIGINT', 'SIGTERM']) process.on(signalName, stop);
// Allow release comparisons to use the exact provider in the public archive.
const providerPath = process.env.CRISPBASIC_IDE_GRAPHICS_MODULE;
const {createNativeSDLGraphics} = await import(providerPath
    ? pathToFileURL(resolve(providerPath)) : '../../src/native-sdl-graphics.mjs');
const renderer = await createNativeSDLGraphics({runtimePack: pack, signal, startupTimeoutMs: 30000,
    env: {SDL_VIDEODRIVER: process.env.CRISPBASIC_IDE_PROBE_VIDEO_DRIVER || 'dummy',
        SDL_MAC_BACKGROUND_APP: '1', SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy'},
    maxRequests: 100000});
const tempDirectory = await mkdtemp('/tmp/crispbasic-ide-');
const screenshot = join(work, 'chained.bmp'), starterFile = join(work, 'new-check.bbc');
const expectedStarter = '900ea39045f81ed632a3447bb90b609d8c6fb22c2f56671723f5ad3445c1dfca';
const key = scancode => 0x40000000 | scancode;
const down = key(81), right = key(79), end = key(77), escape = 27, enter = 13, tab = 9;
const edit = {text: reopen ? ' second-check' : ' headless-check'}, save = {key: 's'.charCodeAt(0), mod: 0xc0};
const runMenu = {mouse: {x: 251, y: 9}}, runItem = {text: 'r'};
const keys = name === 'SDLIDE' ? [end, edit, save, right, runMenu, runItem] : newFile ?
    [down, enter, {text: 'new-check.bbc'}, enter] :
    [down, down, down, down, tab, down, down, enter, end, edit, escape, enter, down, down, down, down, enter];
const operations = {}, accepted = [];
const menuCommands = new Map(), menuRequests = new Map(), menuMemoryReads = new Map();
const inMenuOpening = () => menuStarted !== undefined && menuMs === undefined;
function recordMenuTiming(timings, key, start) {
    const sample = timings.get(key) ?? {calls: 0, elapsedMs: 0};
    sample.calls++;
    sample.elapsedMs += performance.now() - start;
    timings.set(key, sample);
}
let inputCount = 0, next = 0, nextInput = 1, openedEdit = false, didRun = false, closed = false, injectedEscape = false;
let runCommand, macroState = false, menuStarted, menuMs, mouseSamples = 0, rightClicked = false, created;
let launchStarted, firstInputMs;

const combine = ([lo, hi]) => BigInt(hi) << 32n | BigInt(lo >>> 0);
async function address(symbol) {
    const result = combine(await renderer.request(22, Buffer.concat([Buffer.of(SYS_RESOLVE), Buffer.from(symbol)])));
    assert.ok(result, symbol);
    return result;
}
async function call(symbol, argument, acceptEscape = false) {
    const request = Buffer.alloc(19);
    request[0] = SYS_CALL;
    request.writeBigInt64LE(symbol, 1);
    request[9] = 1;
    request[10] = SYS_ARG_INTEGER;
    request.writeBigInt64LE(argument, 11);
    const reply = await renderer.request(22, request);
    // Escape can interrupt the test's own SDL_PushEvent call. Deliver that
    // same report to the compiled application's pending keyboard request.
    if (reply.status === 17 && acceptEscape) {
        injectedEscape = true;
        return 1n;
    }
    return combine(reply);
}
function directoryReply(path, offset, words) {
    const value = Buffer.from(path + '/'), chunk = Buffer.alloc((words - 1) * 4);
    if (offset < value.length) value.copy(chunk, 0, offset, Math.min(value.length, offset + chunk.length));
    return [value.length, ...Array.from({length: words - 1}, (_, index) => chunk.readInt32LE(index * 4))];
}
async function screenshotExists() {
    try { return (await stat(screenshot)).size > 0; }
    catch (error) {
        if (error.code === 'ENOENT') return false;
        throw error;
    }
}

try {
    const allocate = await address('SDL_malloc'), push = await address('SDL_PushEvent');
    const event = await call(allocate, 56n);
    assert.ok(event);
    async function inject(code) {
        const request = Buffer.alloc(8 + 56);
        request.writeBigInt64LE(event);
        // SDL_Event is 56 bytes. Keyboard keysym is at byte 16, text at 12.
        request.writeUInt32LE(code === null ? 0x100 : code?.mouse ? 0x401 : code?.text ? 0x303 : 0x300, 8);
        if (code?.mouse) {
            request[8 + 16] = 1;
            request[8 + 17] = 1;
            request[8 + 18] = 1;
            request.writeInt32LE(code.mouse.x, 8 + 20);
            request.writeInt32LE(code.mouse.y, 8 + 24);
        } else if (code?.text) request.write(code.text, 8 + 12, 31, 'ascii');
        else if (code !== null) {
            request[8 + 12] = 1;
            request.writeInt32LE(code.key ?? code, 8 + 20);
            request.writeUInt16LE(code.mod ?? 0, 8 + 24);
        }
        await renderer.request(52, request);
        assert.equal(await call(push, event, code === escape), 1n);
    }
    const provider = {
        eventPendingPath: renderer.eventPendingPath, wideHostText: renderer.wideHostText,
        async onOutput(bytes, context) {
            const start = inMenuOpening() ? performance.now() : undefined;
            await renderer.onOutput(bytes, context);
            if (start !== undefined) recordMenuTiming(menuRequests, 'output', start);
        },
        async request(operation, args, context) {
            operations[operation] = (operations[operation] ?? 0) + 1;
            if (inMenuOpening() && operation === 51) {
                const range = args.join(',');
                menuMemoryReads.set(range, (menuMemoryReads.get(range) ?? 0) + 1);
            }
            // Keep IDE preferences and undo files in this run's directories.
            const hostText = operation === 41 || operation === 54;
            if (hostText && (args[0] === 3 || args[0] === 4))
                return directoryReply(args[0] === 3 ? userDirectory : tempDirectory, args[1], context.resultCount);
            if (operation === 41 && args[0] === 8) macroState = true;
            if (newFile && operation === 5 && inputCount > 0 && !rightClicked && ++mouseSamples === 2) {
                // TouchIDE polls button state. Supply one right click in
                // the blank space beneath the file list and then release it.
                rightClicked = true;
                nextInput = inputCount + 3;
                return [40, 100, 1];
            }
            const isInput = operation === 3 && args[0] >= 0;
            let menuCommand;
            if (operation === 40) {
                const command = Buffer.from(args).toString('latin1');
                if (inMenuOpening())
                    menuCommand = /^(FONT|GSAVE|REFRESH)(?: |$)/i.exec(command)?.[1].toUpperCase() ?? 'other';
                if (/^FONT .*FreeMono/i.test(command)) openedEdit = true;
                if (/^RUN .*?bbcsdl/i.test(command)) {
                    runCommand = command;
                    assert.ok(command.endsWith('hello.bbc.tmp" ;'), 'SDLIDE passed the whole child command');
                    didRun = true;
                }
            }
            if (isInput) {
                firstInputMs ??= performance.now() - launchStarted;
                inputCount++;
                if (inMenuOpening() && args[0] === 4)
                    menuMs = performance.now() - menuStarted;
                if (newFile && next === keys.length) {
                    const bytes = await readFile(starterFile).catch(error => {
                        if (error.code === 'ENOENT') return null;
                        throw error;
                    });
                    if (bytes) {
                        assert.equal(digest(bytes), expectedStarter, 'new file matches the pinned interpreter template');
                        created = {name, bytes: bytes.length, sha256: expectedStarter};
                        controller.abort();
                    }
                }
                const value = keys[next];
                if ((!newFile || rightClicked) && next < keys.length && inputCount >= nextInput &&
                    (value !== runItem || args[0] === 4)) {
                    next++;
                    if (value === runMenu) menuStarted = performance.now();
                    await inject(value);
                    if (value === runMenu) recordMenuTiming(menuRequests, 'inject', menuStarted);
                    let delay = 2;
                    if (value?.text) delay = value.text.length + 5;
                    else if (value === enter || value === escape || value === save) delay = 10;
                    nextInput = inputCount + delay;
                }
                if (name === 'SDLIDE' && didRun && !closed && inputCount % 8 === 0 && await screenshotExists()) {
                    await inject(null);
                    closed = true;
                }
                if (injectedEscape) {
                    injectedEscape = false;
                    return {status: 17};
                }
            }
            const start = inMenuOpening() ? performance.now() : undefined;
            const reply = await renderer.request(operation, args, context);
            if (start !== undefined) {
                recordMenuTiming(menuRequests, hostText ? `${operation}:${args[0]}` : operation, start);
                if (menuCommand) recordMenuTiming(menuCommands, menuCommand, start);
            }
            if (operation === 24) assert.ok(reply[0] || reply.status === 17, 'event request had no waiting event');
            if (isInput && Array.isArray(reply) && reply[0] >= 0) accepted.push(reply[0]);
            return reply;
        }
    };
    launchStarted = performance.now();
    const result = await runCompiledNativeGraphics(localExecutable, {args: name === 'SDLIDE' ? ['-t', file] : [],
        cwd: work, provider, signal, timeoutMs: 470000, maxGraphicsRequests: 100000});
    await renderer.close();
    assert.equal(result.exitCode, 0, result.stderr.toString());
    assert.equal(renderer.chained?.exitCode ?? null, name === 'SDLIDE' ? null : 7);
    const saved = await readFile(file);
    assert.deepEqual(saved, makeHello(initialRemark + edit.text), 'IDE saved the complete edited tokenized program');
    const savedFile = {bytes: saved.length, sha256: digest(saved)};
    if (name === 'SDLIDE') {
        assert.ok(didRun && closed, 'SDLIDE ran the program from its menu and handled close');
        assert.ok(macroState, 'SDLIDE read the native keyboard macro state');
        assert.ok(Number.isFinite(menuMs), 'SDLIDE drew the Run menu');
    }
    else assert.ok(openedEdit, 'TouchIDE opened the editor');
    const bmpSha256 = digest(await readFile(screenshot));
    assert.equal(bmpSha256, 'a549acab8c38cb9edbf3b7ff59e13cf3795a4fc0c0cac38eb286863d2abc11dd',
        'child program screenshot matches the pinned interpreter');
    const summary = {name, exitCode: result.exitCode, chained: renderer.chained, operations, firstInputMs, accepted, savedFile, bmpSha256,
        ...(reopen ? {reopenedSha256: digest(before)} : {}),
        ...(name === 'SDLIDE' ? {menuMs, menuRequests: Object.fromEntries(menuRequests), menuCommands: Object.fromEntries(menuCommands),
            menuMemoryReadCounts: [...menuMemoryReads.values()].sort((a, b) => b - a)} : {})};
    await writeFile(join(directory, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
    console.log(JSON.stringify(summary));
} catch (error) {
    if (!created || error.name !== 'AbortError') {
        console.error(JSON.stringify({operations, accepted, openedEdit, didRun, runCommand, inputCount, menuMs, macroState}));
        throw error;
    }
    await writeFile(join(directory, 'summary.json'), JSON.stringify(created, null, 2) + '\n');
    console.log(JSON.stringify(created));
} finally {
    await renderer.dispose();
    await rm(tempDirectory, {recursive: true, force: true});
    for (const signalName of ['SIGINT', 'SIGTERM']) process.off(signalName, stop);
}
