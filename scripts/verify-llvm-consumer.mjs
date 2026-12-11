// SPDX-License-Identifier: BSD-3-Clause
// Run with a local extracted v0.3.0 release, the pinned bw-board source,
// Playwright and node scripts/sync-labwired-wasm.mjs. No assembled app needed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright-core';
import {llvmPackRecord} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';

const root = resolve(process.argv[2]);
const record = llvmPackRecord();
const bytes = await readFile(resolve(root, 'manifest.json'));
assert.equal(createHash('sha256').update(bytes).digest('hex'), record.integrity.manifest.sha256);
assert.equal(bytes.length, record.integrity.manifest.bytes);
const manifest = JSON.parse(bytes);
assert.equal(manifest.version, record.version);
assert.deepEqual(Object.keys(manifest.targets), record.targets);
assert.deepEqual(['manifest.json', ...manifest.files.map(f => f.path)], record.files);

const dirs = {
    '/pack/': root,
    '/app/': resolve('overlay/scratch-gui/src/lib'),
    '/board/': resolve('node_modules/bw-board/src'),
    '/engine/': resolve('packages/scratch-gui/static/labwired')
};
let downloads = 0;
const server = createServer(async (request, response) => {
    try {
        const url = new URL(request.url, 'http://127.0.0.1');
        if (url.pathname === '/') return response.writeHead(200, {'Content-Type': 'text/html'}).end('<!doctype html><title>LLVM</title>');
        const prefix = Object.keys(dirs).find(p => url.pathname.startsWith(p));
        if (!prefix) return response.writeHead(404).end();
        const relative = decodeURIComponent(url.pathname.slice(prefix.length));
        if (prefix === '/pack/') {
            if (!record.files.includes(relative)) return response.writeHead(404).end();
            downloads++;
        }
        const file = resolve(dirs[prefix], relative);
        if (!file.startsWith(dirs[prefix] + sep)) return response.writeHead(403).end();
        const type = /\.m?js$/.test(file) ? 'text/javascript' : file.endsWith('.wasm') ?
            'application/wasm' : 'application/octet-stream';
        const data = await readFile(file);
        response.writeHead(200, {'Content-Type': type}).end(data);
    } catch { response.writeHead(404).end(); }
});
await new Promise((ok, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ok); });
let browser;
try {
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const page = await browser.newPage();
    page.on('pageerror', error => console.error(error.message));
    page.on('requestfailed', request => console.error('fetch failed', request.url()));
    await page.goto('http://127.0.0.1:' + server.address().port);
    await page.evaluate(async () => {
        const pack = await import('/app/llvm-wasm/llvm-pack.js');
        const local = {...pack.llvmPackRecord(), origin: location.origin + '/pack/'};
        await pack.installLlvmPack({record: local});
    });
    assert.ok(downloads >= record.files.length);
    const installed = downloads;
    await page.reload();
    const result = await page.evaluate(async () => {
        const [pack, route, problems, service, stm32, debug, identity, machine, controller,
            engine, catalog, board, driver] = await Promise.all([
            import('/app/llvm-wasm/llvm-pack.js'), import('/app/llvm-wasm/llvm-route.js'),
            import('/app/code-problems.js'), import('/app/code-language-service.js'),
            import('/app/llvm-wasm/llvm-stm32.js'), import('/app/bw-debug/stm32-llvm-source.js'),
            import('/app/code-debug-info.js'), import('/app/bw-debug/cortexm-source-machine.js'),
            import('/app/bw-debug/source-debug-controller.js'), import('/engine/labwired_wasm.js'),
            import('/board/labwired-catalog.js'), import('/board/labwired-adapter.js'), import('/board/labwired-debug.js')
        ]);
        if (!(await pack.inspectLlvmPack()).complete) throw new Error('incomplete pack after reload');
        const profile = 'stm32f103-console';
        const {compiler, adapter} = await pack.createLlvmCompiler();
        const check = source => compiler.compile({...route.llvmBuildRequest(source, {profile,
            packageIdentity: pack.llvmPackIdentity(pack.llvmPackRecord())}), operation: 'check'});
        const source = '/* é 😀 */ int main(void) { return 42 }';
        const valid = await check('extern int later(void); int main(void) { return later(); }');
        const error = await check(source);
        compiler.dispose();
        const context = {sourceIdentity: 'editor', source, language: 'c', filename: 'editor.c', runtime: 'crispllvm', profile};
        const rows = problems.normalizeCodeProblems(route.llvmProblemValue(error), context,
            {producer: route.LLVM_PRODUCER, sourceKind: 'authored'});
        const prefix = '#include <bw_console.h>\nstatic int scale(int x){ return 7*x; }\nint main(void){ return sca';
        const session = new service.CodeLanguageServiceSession({onError: err => { throw err; }});
        session.update({...context, source: prefix});
        const reply = await session.request('completion', {position: prefix.length, explicit: true});
        session.dispose();

        const code = ['#include <bw_console.h>', 'static int square(int x) {', '    return x * x;', '}',
            'int main(void) {', '    int total = 0;', '    for (int i = 1; i <= 4; ++i) {',
            '        total += square(i);', '    }', '    bw_put_i32(total);', '    return total;', '}'].join('\n');
        const {elf} = await stm32.compileStm32WithLlvm(code, {debug: true});
        stm32.disposeStm32LlvmCompiler();
        const detail = stm32.stm32LabwiredDetail(elf);
        const binding = debug.stm32DebugBinding(elf, code, {id: 'editor', digest: identity.sourceDigest(code)});
        await engine.default();
        const chip = catalog.LABWIRED_CATALOG[detail.labwiredChip];
        const lw = board.createLabwiredAdapter({wasm: engine, chipYaml: chip.chipYaml, clockHz: chip.clockHz,
            firmware: detail.firmware.bytes, firmwareOnly: true, blobs: {}});
        const target = driver.createLabwiredDebugTarget({adapter: lw});
        const map = debug.stm32SourceMap(lw.sim, elf, binding);
        if (!map) throw new Error('no source map from STM32 ELF');
        const runner = controller.createSourceDebugController({info: map.debugInfo, target,
            machine: machine.createCortexMSourceMachine(target), schedule: callback => callback()});
        const [bound] = runner.setBreakpoints([8]);
        if (bound.status !== 'bound') throw new Error('line 8 did not bind');
        const stops = [];
        for (let hit = 0; hit < 4; hit++) {
            target.run();
            if (target.runFor(2000000) !== 'halted') throw new Error('breakpoint not reached');
            const vars = Object.fromEntries(lw.sim.frame_variables(0).map(v => [v.name, v.value]));
            stops.push([runner.location()?.line, vars.total, vars.i]);
        }
        runner.setBreakpoints([]);
        runner.step('line');
        if (runner.location()?.line !== 3) runner.step('line');
        const stepped = runner.location()?.line;
        runner.dispose();
        target.destroy();
        return {adapter: adapter.ADAPTER_VERSION, checked: valid.ok && !valid.artifact && valid.stage === 'check',
            located: !error.ok && !error.artifact && rows[0]?.from === source.indexOf('42') + 2,
            completed: reply?.value.options.some(item => item.label === 'scale'), stops, stepped, elfBytes: elf.length};
    });
    console.log(JSON.stringify(result));
    assert.equal(downloads, installed, 'analysis and compilation must not download pack members');
    assert.equal(result.adapter, '0.5.0');
    assert.ok(result.checked && result.located && result.completed);
    assert.deepEqual(result.stops, [[8, '0', '1'], [8, '1', '2'], [8, '5', '3'], [8, '14', '4']]);
    assert.equal(result.stepped, 3);
} finally {
    await browser?.close();
    server.close();
}
