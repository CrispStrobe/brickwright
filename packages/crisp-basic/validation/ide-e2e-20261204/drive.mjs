#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Run one compiled IDE with the real native BBCSDL renderer (the provider of
// src/run-compiled-native-sdl.mjs) and keep the evidence: the renderer's pid
// (for window capture and input in session.sh), the compiled program's
// stdout (its VDU stream), stderr, a summary of every graphics request, and
// how the run ended. Ends on the program's own exit, on SIGTERM/SIGINT (the
// renderer and program are then killed by the host), or at --timeout.
// Screenshots: create the empty file OUT/commands/shot-NAME; before the
// program's next graphics request the renderer runs *SCREENSAVE "OUT/NAME.bmp"
// (operation 40, the dispatcher's OSCLI). These injected requests are kept
// apart from the program's own trace (injected.jsonl).
//   node drive.mjs --exe PATH --cwd DIR --out DIR [--pack RUNTIME] [--timeout MS] [--arg ARG]...
import {appendFileSync, mkdirSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {runCompiledNativeGraphics} from '../../src/compiled-native-graphics-host.mjs';
import {createNativeSDLGraphics} from '../../src/native-sdl-graphics.mjs';

const {values} = parseArgs({options: {exe: {type: 'string'}, cwd: {type: 'string'}, out: {type: 'string'},
    pack: {type: 'string'}, timeout: {type: 'string'}, arg: {type: 'string', multiple: true}}});
const out = resolve(values.out);
mkdirSync(out, {recursive: true});
const controller = new AbortController();
for (const name of ['SIGTERM', 'SIGINT']) process.on(name, () => controller.abort(new Error('stopped by ' + name)));
// As the native SDL tests do: an occluded OpenGL window can block SDL's
// swap on macOS, so the renderer uses SDL's software renderer.
const env = {SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy'};
const started = Date.now();
const trace = [];
const counts = {};
const provider = await createNativeSDLGraphics({runtimePack: values.pack, env, signal: controller.signal,
    requestTimeoutMs: 3600000, maxRequests: 1000000, maxOutputBytes: 256 * 1024 * 1024});
writeFileSync(join(out, 'renderer.pid'), String(provider.pid));
const text = bytes => Buffer.from(bytes).toString('latin1');
const commands = join(out, 'commands');
mkdirSync(commands, {recursive: true});
let flushed = 0;
const flush = () => { appendFileSync(join(out, 'requests.jsonl'), trace.slice(flushed).map(r => JSON.stringify(r) + '\n').join('')); flushed = trace.length; };
const flushTimer = setInterval(flush, 1000);
async function injected(context) {
    for (const name of readdirSync(commands).sort()) {
        rmSync(join(commands, name));
        if (!name.startsWith('shot-')) continue;
        const command = `SCREENSAVE "${join(out, name.slice(5) + '.bmp')}"`;
        const reply = await provider.request(40, Buffer.from(command, 'latin1'), context);
        appendFileSync(join(out, 'injected.jsonl'), JSON.stringify({t: Date.now() - started, afterRequest: trace.length, command, reply: Array.from(reply)}) + '\n');
    }
}
const wrapper = {
    eventPendingPath: provider.eventPendingPath,
    onOutput: (bytes, context) => provider.onOutput(bytes, context),
    async request(operation, args, context) {
        await injected(context);
        const t = Date.now() - started;
        let reply, failure;
        try { reply = await provider.request(operation, args, context); }
        catch (error) { failure = error; }
        counts[operation] = (counts[operation] || 0) + 1;
        const shownArgs = args instanceof Uint8Array ? text(args).slice(0, 200) : Array.from(args).slice(0, 16);
        const shownReply = reply && !Array.isArray(reply) && !(reply instanceof Int32Array) ? reply : Array.from(reply || []);
        trace.push({t, op: operation, args: shownArgs, reply: shownReply, ...(failure ? {error: failure.message} : {})});
        if (failure) throw failure;
        return reply;
    }
};
let result, failure;
try {
    result = await runCompiledNativeGraphics(resolve(values.exe), {cwd: resolve(values.cwd), provider: wrapper, args: values.arg || [],
        signal: controller.signal, timeoutMs: Number(values.timeout || 600000), maxOutputBytes: 64 * 1024 * 1024,
        maxGraphicsRequests: 1000000, maxGraphicsBytes: 64 * 1024 * 1024});
    await provider.close();
} catch (error) {
    failure = error;
} finally {
    try { await provider.dispose(); } catch {}
}
const evidence = result || failure || {};
writeFileSync(join(out, 'stdout.bin'), evidence.stdout || Buffer.alloc(0));
writeFileSync(join(out, 'stderr.txt'), evidence.stderr || Buffer.alloc(0));
clearInterval(flushTimer);
flush();
const chained = provider.chained;
const summary = {ms: Date.now() - started, exitCode: result?.exitCode ?? null, signal: result?.signal ?? null,
    chained, error: failure ? failure.message : null, stdoutBytes: (evidence.stdout || []).length,
    requests: trace.length, operations: counts, renderer: provider.receipt};
writeFileSync(join(out, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
console.log(JSON.stringify({...summary, renderer: undefined}));
