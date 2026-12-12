// SPDX-License-Identifier: BSD-3-Clause
// Run with the extracted pinned release, the pinned bw-board source,
// Playwright and node scripts/sync-labwired-wasm.mjs. No assembled app needed.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, sep} from 'node:path';
import {chromium} from 'playwright-core';
import {verifyLlvmNavigation} from './lib/llvm-navigation.mjs';
import {llvmNavigationAvailable} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';
import {llvmPackRecord} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';

const root = resolve(process.argv[2]);
const record = llvmPackRecord();
const bytes = await readFile(resolve(root, 'manifest.json'));
assert.equal(createHash('sha256').update(bytes).digest('hex'), record.integrity.manifest.sha256);
assert.equal(bytes.length, record.integrity.manifest.bytes);
const manifest = JSON.parse(bytes);
assert.equal(manifest.version, record.version);
assert.equal(manifest.adapter, record.adapterVersion || '0.5.0');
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
    if (llvmNavigationAvailable(record)) await verifyLlvmNavigation(page, record);
    if (manifest.targets['riscv32-console']?.debug) {
        const fixture = await readFile('test/fixtures/llvm/rv32-debug.c', 'utf8');
        const rv32 = await page.evaluate(async source => {
            const [route, identity, machine, debug, board, driver] = await Promise.all([
                import('/app/llvm-wasm/llvm-rv32.js'), import('/app/code-debug-info.js'),
                import('/app/bw-debug/riscv-source-machine.js'), import('/app/bw-debug/source-debug-controller.js'),
                import('/board/riscv32-adapter.js'), import('/board/riscv32-debug.js')
            ]);
            const exercise = async (text, line) => {
                const built = await route.compileRiscvWithLlvm(text, {debug: true});
                const info = await built.debugInfoFor({id: 'c-source:test', digest: identity.sourceDigest(text)});
                const adapter = board.createRiscV32Adapter({image: built.image, ecallTraps: false});
                const target = driver.createRiscV32DebugTarget(adapter);
                const controller = debug.createSourceDebugController({info, target,
                    machine: machine.createRiscvSourceMachine(target), schedule: callback => callback()});
                const [binding] = controller.setBreakpoints([line]);
                if (binding.status !== 'bound') throw new Error('RV32 loop line did not bind');
                const stops = [];
                for (let i = 0; i < 4; i++) {
                    target.run();
                    if (target.runFor(2000000) !== 'halted') throw new Error('RV32 breakpoint not reached');
                    const vars = Object.fromEntries(info.readLocals(target).variables.map(v => [v.name, v.value]));
                    stops.push([controller.location().line, vars.total, vars.i]);
                }
                controller.setBreakpoints([]);
                controller.step('line');
                const frame = info.readLocals(target);
                const inside = [controller.location().line, frame.function, frame.variables[0].value];
                controller.dispose();
                target.run();
                target.runFor(2000000);
                return {stops, inside, pc: binding.addresses[0], exit: adapter.machine.exitCode, output: adapter.machine.output};
            };
            try {
                const original = await exercise(source, 9);
                const moved = await exercise(source.replace('int seed = -11;', 'int pad = 2;\n    int seed = -13 + pad;'), 10);
                return [original, moved];
            } finally { route.disposeRiscvLlvmCompiler(); }
        }, fixture);
        console.log(JSON.stringify({rv32}));
        assert.notEqual(rv32[0].pc, rv32[1].pc);
        for (const [i, run] of rv32.entries()) {
            assert.deepEqual(run.stops, [-11, -10, -6, 3].map((total, k) => [9 + i, total, k + 1]));
            assert.deepEqual(run.inside, [3, 'square', 4]);
            assert.equal(run.exit, 19);
            assert.equal(run.output, '19\n');
        }
    }
    const cxxResult = await page.evaluate(async () => {
        const [pack, route, problems, service] = await Promise.all([
            import('/app/llvm-wasm/llvm-pack.js'), import('/app/llvm-wasm/llvm-route.js'),
            import('/app/code-problems.js'), import('/app/code-language-service.js')
        ]);
        const handle = await pack.createLlvmCompiler();
        const record = pack.llvmPackRecord();
        const profile = 'wasm32-wasi-libcxx';
        const lite = 'wasm32-wasi-cxx';
        const available = route.llvmCxxAvailable(record, route.llvmProfile(profile));
        const request = (source, id) => route.llvmBuildRequest(source, {profile: id,
            packageIdentity: pack.llvmPackIdentity(record)});
        const run = async (source, id) => {
            if (!await route.llvmLibrarySupported(handle, route.llvmProfile(id))) throw new Error('unsupported runtime');
            const result = await handle.compiler.compile(request(source, id));
            if (!result.ok) throw new Error(result.log);
            let output = '';
            const receipt = await handle.adapter.runWasiInWorker(result.artifact, {
                onOutput: (fd, chunk) => { if (fd === 1) output += chunk; }
            }).result;
            return [receipt.exitCode, receipt.stdout, output];
        };
        const liteRun = await run('#include <stdio.h>\ntemplate<int N> consteval int n() {return N * 7;}\n' +
            'int main() {constexpr int v = n<6>(); printf("lite=%d\\n",v); return v;}', lite);
        const invalid = 'int main() { throw 42; }';
        const error = await handle.compiler.compile({...request(invalid, lite), operation: 'check'});
        const rows = problems.normalizeCodeProblems(route.llvmProblemValue(error, 'editor.cpp'),
            {sourceIdentity: 'cpp', source: invalid, language: 'c', filename: 'editor.cpp'},
            {producer: route.LLVM_PRODUCER, sourceKind: 'authored'});
        const stdRun = available ? await run('#include <vector>\n#include <string>\n#include <algorithm>\n#include <stdio.h>\n' +
            'int main() { std::vector<std::string> v{"wasm","clang"}; std::sort(v.begin(),v.end());' +
            'for (const auto &word : v) puts(word.c_str()); return 48; }', profile) : null;
        handle.compiler.dispose();
        const session = new service.CodeLanguageServiceSession({onError: err => { throw err; }});
        const prefix = (available ? '#include <vector>\n' : '') +
            'int scale(int x, int factor);\nint main() { return scale(6, ';
        session.update({language: 'c', runtime: 'crispllvm', profile: available ? profile : lite,
            sourceIdentity: 'cpp', source: prefix, llvmSignature: route.llvmSignatureAvailable(record)});
        const signature = await session.request('signature', {position: prefix.length});
        const label = signature?.value.label;
        const range = signature?.value.activeRange;
        session.dispose();
        return {liteRun, stdRun, diagnostic: !error.ok && rows[0]?.from === invalid.indexOf('throw'),
            signature: label, parameter: range ? label.slice(range.from, range.to) : null};
    });
    console.log(JSON.stringify(cxxResult));
    assert.deepEqual(cxxResult.liteRun, [42, 'lite=42\n', 'lite=42\n']);
    assert.ok(cxxResult.diagnostic);
    const wasi = manifest.targets['wasm32-wasi-console'];
    assert.deepEqual(cxxResult.stdRun, wasi.libcxx ? [48, 'clang\nwasm\n', 'clang\nwasm\n'] : null);
    assert.equal(cxxResult.parameter, manifest.adapter === '0.5.0' ? null : 'int factor');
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
    assert.equal(result.adapter, manifest.adapter);
    assert.ok(result.checked && result.located && result.completed);
    assert.deepEqual(result.stops, [[8, '0', '1'], [8, '1', '2'], [8, '5', '3'], [8, '14', '4']]);
    assert.equal(result.stepped, 3);
} finally {
    await browser?.close();
    server.close();
}
