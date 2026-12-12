// SPDX-License-Identifier: BSD-3-Clause
// node scripts/verify-llvm-mos-consumer.mjs <extracted pack/> [trusted manifest SHA-256]
// Use the shipped inventory for every run, including a local repeat.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright-core';
import {mosPackRecord} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-mos.js';

assert.ok(process.argv[2], 'supply the extracted MOS pack directory containing manifest.json');
const root = resolve(process.argv[2]);
const bytes = await readFile(resolve(root, 'manifest.json'));
const sha256 = createHash('sha256').update(bytes).digest('hex');
if (process.argv[3]) assert.equal(sha256, process.argv[3], 'MOS release pin mismatch');
const manifest = JSON.parse(bytes);
assert.equal(manifest.schema, 'crispllvm-package/1');
assert.equal(manifest.name, 'crispllvm-mos-eater');
assert.deepEqual(Object.keys(manifest.targets), ['mos-eater-w65c02']);
assert.equal(manifest.targets['mos-eater-w65c02'].cpu, 'mosw65c02');
assert.ok(manifest.files.some(f => f.path === 'crispllvm-adapter.js'));
const record = {...mosPackRecord()};
assert.equal(sha256, record.integrity.manifest.sha256);
assert.equal(bytes.length, record.integrity.manifest.bytes);
assert.equal(record.version, manifest.version);
assert.equal(record.adapterVersion, manifest.adapter);
assert.deepEqual(record.files, ['manifest.json', ...manifest.files.map(f => f.path)]);
assert.equal(new Set(record.files).size, record.files.length);

const modules = {
    '/app/': resolve('overlay/scratch-gui/src/lib'),
    '/board/': resolve('node_modules/bw-board/src')
};
const shell = new Set(['/']);
const downloads = new Set();
const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    const send = (type, data) => response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store'}).end(data);
    try {
        if (path === '/') return send('text/html', '<!doctype html><title>Brickwright MOS</title><link rel="icon" href="data:,"><script type="importmap">{"imports":{"bw-board/":"/board/"}}</script>');
        if (path === '/shell.js') {
            // Cache only the previously imported editor and machine modules.
            // An offline compile must retrieve the adapter and tools from IndexedDB.
            return send('text/javascript', `
                self.oninstall = e => e.waitUntil(caches.open('app').then(c => c.addAll(${JSON.stringify([...shell])})));
                self.onactivate = e => e.waitUntil(self.clients.claim());
                self.onfetch = e => e.respondWith(caches.match(e.request).then(r => r || Response.error()));
            `);
        }
        const pack = path.startsWith('/pack/');
        const prefix = pack ? '/pack/' : Object.keys(modules).find(p => path.startsWith(p));
        if (!prefix) return response.writeHead(404).end();
        const relative = path.slice(prefix.length);
        const dir = pack ? root : modules[prefix];
        const file = resolve(dir, relative);
        if (!file.startsWith(dir + sep) || !(pack ? record.files.includes(relative) : /\.m?js$/.test(file))) {
            return response.writeHead(403).end();
        }
        const data = await readFile(file);
        if (pack) downloads.add(relative);
        else shell.add(path);
        send(pack ? 'application/octet-stream' : 'text/javascript', data);
    } catch {
        response.writeHead(404).end();
    }
});
await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
let browser;
try {
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const context = await browser.newContext();
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', err => errors.push(err.message));
    const url = 'http://127.0.0.1:' + server.address().port;
    record.origin = url + '/pack/';
    await page.goto(url);
    const installed = await page.evaluate(async record => {
        const [pack, route] = await Promise.all([
            import('/app/llvm-wasm/llvm-pack.js'), import('/app/llvm-wasm/llvm-mos.js'),
            import('/board/m6502-adapter.js'), import('/board/m6502-debug.js')
        ]);
        if (!route.llvmMosAvailable('eater6502', record)) throw new Error('Eater route unavailable');
        if ((await pack.inspectLlvmPack({record})).installed) throw new Error('unexpected existing installation');
        const result = await pack.installLlvmPack({record});
        await navigator.serviceWorker.register('/shell.js');
        await navigator.serviceWorker.ready;
        if (!navigator.serviceWorker.controller) {
            await new Promise(ok => navigator.serviceWorker.addEventListener('controllerchange', ok, {once: true}));
        }
        return result;
    }, record);
    assert.equal(installed.manifestSha256, sha256);
    assert.deepEqual(downloads, new Set(record.files));
    // Chromium may independently poll for service worker updates. Close
    // the host completely before reload. No compiler URL may be requested.
    const lateRequests = [];
    page.on('request', request => {
        if (request.url().startsWith(record.origin)) lateRequests.push(request.url());
    });
    await new Promise(ok => server.close(ok));
    await context.setOffline(true);
    await page.reload();
    const runs = await page.evaluate(async record => {
        if (navigator.onLine) throw new Error('expected offline reload');
        const [pack, route, board, debug] = await Promise.all([
            import('/app/llvm-wasm/llvm-pack.js'), import('/app/llvm-wasm/llvm-mos.js'),
            import('/board/m6502-adapter.js'), import('/board/m6502-debug.js')
        ]);
        if (!(await pack.inspectLlvmPack({record})).complete) throw new Error('incomplete offline pack');
        const main = `
            extern void __chrout(char);
            volatile int seed = -37, divisor = 5, count;
            int main(void) {
                if (count++ || seed != -37) return 90;
                int value = scale(seed, divisor);
                __chrout('0' + value / 10);
                __chrout('0' + value % 10);
                __chrout(10);
                return value;
            }`;
        const scale = 'int scale(int x, int d) { return (x / d + 7 + FACTOR) * 6; }';
        const project = factor => ({
            'src/start.c': '#include "api/math.h"\n' + main,
            'src/math.c': '#include "api/math.h"\n' + scale,
            'api/math.h': '#define FACTOR ' + factor + '\nint scale(int, int);'
        });
        const run = async (source, options) => {
            const built = await route.compileMosWithLlvm(source, {record, ...options});
            const detail = await route.mosEaterDetail(built);
            if (detail.target !== 'eater6502' || detail.profile !== 'eater' || detail.origin !== 0x8000 ||
                detail.machineConfig6502?.clockHz !== 1000000 || detail.listing !== null || detail.rom !== built.rom) {
                throw new Error('invalid Eater debugger handoff');
            }
            const adapter = board.createM6502Adapter({rom: detail.rom, config: detail.machineConfig6502, romAt: detail.origin});
            const target = debug.createM6502DebugTarget(adapter);
            adapter.machine.mem.fill(0xa5, 0, 0x4000);
            let serial = '';
            adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
            const halts = [];
            target.onHalt(event => halts.push(event.cause));
            target.reset();
            const vector = offset => built.rom[offset] | (built.rom[offset + 1] << 8);
            if (target.regs().pc !== vector(0x7ffc)) throw new Error('wrong reset vector');
            const irq = vector(0x7ffe);
            const bp = target.setBreakpoint({kind: 'code', addr: irq});
            target.run();
            if (target.runFor(100_000_000) !== 'halted' || target.regs().pc !== irq) throw new Error('IRQ breakpoint missed');
            target.clearBreakpoint(bp);
            target.step('insn');
            if (target.runFor(100_000_000) !== 'halted') throw new Error('step did not halt');
            target.run();
            if (target.runFor(100_000_000) !== 'halted' || !adapter.machine.cpu.stopped) throw new Error('STP not reached');
            const {a, x, sp, cycles} = target.regs();
            const mem = adapter.machine.mem;
            return {serial, result: a | x << 8, sp, softwareStack: mem[0xe0] | mem[0xe1] << 8,
                halts, cycles, bytes: built.bytes, compiler: built.compiler, tools: built.stats.map(s => s.tool)};
        };
        const first = await run('#define FACTOR 7\n' + scale + main, {opt: '-O0'});
        const diagnostic = await route.compileMosWithLlvm('int main(void) { return unknown_name; }', {record})
            .then(() => '', e => e.message);
        if (!diagnostic.includes('unknown_name')) throw new Error('missing C diagnostic: ' + diagnostic);
        const second = await run(project(8), {});
        const third = await run(project(9), {lto: true});
        await pack.removeLlvmPack({record});
        if ((await pack.inspectLlvmPack({record})).installed) throw new Error('offline removal failed');
        return [first, second, third];
    }, record);
    for (const [i, run] of runs.entries()) {
        const result = 42 + 6 * i;
        assert.equal(run.serial, result + '\n');
        assert.equal(run.result, result);
        assert.equal(run.bytes, 32768);
        assert.equal(run.compiler, 'LLVM-MOS ' + manifest.version);
        assert.equal(run.sp, 255);
        assert.equal(run.softwareStack, 0x4000);
        assert.deepEqual(run.halts, ['breakpoint', 'step', 'stopped']);
        assert.deepEqual(run.tools, i ? ['clang', 'clang', 'lld'] : ['clang', 'lld']);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(lateRequests, []);
    console.log(JSON.stringify({browser: browser.version(), sha256, installed: installed.installedBytes,
        offline: true, runs, removed: true}));
} finally {
    await browser?.close();
    if (server.listening) server.close();
}
