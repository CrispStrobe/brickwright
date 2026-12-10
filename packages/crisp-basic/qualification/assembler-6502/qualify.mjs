// SPDX-License-Identifier: BSD-3-Clause
// Optional reference check. Run from an isolated directory as described in README.md.
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const comparison = process.argv[2] === 'compare-source' ? 'source' : 'wasm';
const backend = comparison === 'source' ? undefined : process.argv[2];
assert.ok([undefined, 'rom', 'wasm', 'source'].includes(backend), 'Usage: node qualify.mjs [rom|wasm|source|compare-source]');
if (backend === 'wasm' || backend === 'source')
    assert.ok(process.env.CRISPBASIC_ROOT, 'Set CRISPBASIC_ROOT to the checkout');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const hex = (b) => Buffer.from(b).toString('hex');
const oracle = {
    probe: [['42', '42', 'sum:', '-3.625', '90', 'aZc'], 1],
    alias: [['15', '14', 'OX'], 1],
    lifetime: [['ab', '0', '77', '77'], 3],
    reals: [['1'], 510],
    power: [['1'], 510]
};
const rows = {};
function capture(get) {
    const mem = (p, n) => Array.from({length: n}, (_, i) => get(p + i));
    const n = get(0x600);
    if (n === 77 || n === 0) return {count: n};
    assert(n > 0 && n <= 9);
    const raw = mem(0x600, 3 * n + 1);
    const entries = Array.from({length: n}, (_, i) => {
        const p = raw[1 + 3 * i] + 256 * raw[2 + 3 * i],
            t = raw[3 + 3 * i];
        if (t === 129) {
            const d = mem(p, 4),
                ptr = d[0] + 256 * d[1];
            assert(d[3] <= d[2]);
            return {t, p, ptr, capacity: d[2], length: d[3], value: hex(mem(ptr, d[3]))};
        }
        assert([0, 4, 5, 128].includes(t));
        return {t, p, value: hex(mem(p, t === 128 ? 4 : t || 1))};
    });
    return {count: n, table: hex(raw), entries};
}
async function runRom(source) {
    const {MachineSession} = await import('jsbeeb');
    const m = new MachineSession('B-DFS1.2');
    const calls = [];
    try {
        await m.initialise();
        assert.match((await m.boot()).screenText, /BBC Computer 32K/);
        await m.loadBasic(source);
        let before,
            entry,
            steps = 0;
        const get = (p) => m.readMemory(p, 1)[0];
        m.onExecute((pc) => {
            // Every test routine is straight-line and resides in BASIC's DIM buffer.
            if (pc < 0x1900 || pc >= 0x4000) return;
            if (!steps) {
                before = capture(get);
                entry = pc;
            }
            ++steps;
            if (get(pc) === 0x60) {
                calls.push({
                    entry,
                    before,
                    after: capture(get),
                    steps,
                    code: hex(m.readMemory(entry, pc + 1 - entry))
                });
                steps = 0;
            }
        });
        await m.type('RUN');
        const lines = (await m.runUntilPrompt()).screenText
            .trim()
            .split('\n')
            .map((s) => s.trim());
        assert.equal(lines.shift(), 'RUN');
        assert.equal(lines.pop(), '>');
        return {calls, lines};
    } finally {
        m.destroy();
    }
}
async function runGuest(id, source) {
    const load = (rel) => import(pathToFileURL(resolve(process.env.CRISPBASIC_ROOT, 'src', rel)));
    const calls = [];
    let steps = [];
    function onGuestCall({memory, entry}) {
        const after = capture((p) => memory[p]);
        // Undo the fixture's CPU writes to reconstruct its entry values.
        for (const step of steps.toReversed())
            for (const w of step.writes.toReversed()) memory[w.address] = w.previous;
        const before = capture((p) => memory[p]);
        calls.push({
            entry,
            before,
            after,
            steps: steps.length,
            code: hex(steps.flatMap((s) => [...s.bytes]))
        });
        steps = [];
    }
    if (backend === 'source') {
        const {createAssemblyInterpreter} = await load('assembler/interpreter.mjs');
        const machine = createAssemblyInterpreter(source);
        for (const {step} of machine.events) if (step) {
            steps.push(step);
            if (step.after.done) onGuestCall({memory: machine.snapshot().memory, entry: steps[0].before.pc});
        }
        return {calls, lines: machine.snapshot().text.trim().split('\n').map((s) => s.trim())};
    }
    const [{compileSource}, {buildCompiledC}, {runCompiledWasm}] = await Promise.all([
        load('compiler/index.mjs'),
        load('compiler-targets.mjs'),
        load('compiled-wasm.mjs')
    ]);
    const target = 'wasm32-wasi',
        assembler = 'nmos6502';
    const sourcePath = resolve(id + '.c'),
        output = resolve(id + '.wasm');
    await writeFile(sourcePath, compileSource(source, {target, assembler}).c);
    await buildCompiledC({sourcePath, output, target});
    const result = await runCompiledWasm(await readFile(output), {
        assembler,
        onGuestStep: (r) => steps.push(r),
        onGuestCall
    });
    assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
    return {
        calls,
        lines: result.text
            .trim()
            .split('\n')
            .map((s) => s.trim())
    };
}
function normalize(id, r, i) {
    if (!r.entries) return [r.count];
    const {entries: e} = r;
    if (id === 'probe') {
        assert.deepEqual(
            e.map((a) => a.t),
            [4, 4, 4, 4, 129, 5, 0, 4, 128]
        );
        assert.equal(e[0].p, e[1].p);
        assert.equal(e[3].p - e[2].p, 4);
        assert.equal(e[6].p, e[7].p);
        assert.equal(e[8].p - e[7].p, 8);
    }
    if (id === 'alias') {
        assert.equal(e[0].p, e[1].p);
        assert.equal(e[2].p, e[3].p);
        assert.equal(e[2].ptr, e[3].ptr);
    }
    if (id === 'reals') {
        assert.equal(e[0].t, 5);
        assert.equal(e[0].value.slice(0, 2), hex([1 + (i >> 1)]));
    }
    return [r.count, ...e.map(({t, length, value}) => [t, length, value])];
}
for (const [id, [expected, count]] of Object.entries(oracle)) {
    const source = (await readFile(id + '.bas', 'utf8')).replace(/\r\n/g, '\n');
    if (backend) {
        const {lines, calls} = backend === 'rom' ? await runRom(source) : await runGuest(id, source);
        assert.deepEqual(lines, expected);
        assert.equal(calls.length, count);
        rows[id] = {sha256: sha(source), lines, calls};
        console.log(backend, id, count, lines.join(' '));
    } else {
        const [a, b] = await Promise.all(
            ['rom', comparison].map(async (k) => JSON.parse(await readFile(k + '.json', 'utf8'))[id])
        );
        assert.equal(a.sha256, sha(source));
        assert.equal(a.sha256, b.sha256);
        for (const run of [a, b]) {
            assert.deepEqual(run.lines, expected);
            assert.equal(run.calls.length, count);
        }
        let differing = 0;
        for (let i = 0; i < a.calls.length; i++) {
            const x = a.calls[i],
                y = b.calls[i];
            assert.equal(x.code, y.code);
            assert.equal(x.steps, y.steps);
            const maps = [x, y].map((c) => [normalize(id, c.before, i), normalize(id, c.after, i)]);
            if (id === 'power') {
                if (x.before.entries[0].value !== y.before.entries[0].value) differing++;
            } else assert.deepEqual(maps[0], maps[1]);
            if (id === 'reals' || id === 'power')
                for (const c of [x, y]) {
                    const pre = c.before.entries[0].value,
                        post = c.after.entries[0].value;
                    assert.equal(BigInt('0x' + pre) ^ BigInt('0x' + post), 0x80000000n);
                    if (id === 'reals') assert.equal(post, hex([1 + (i >> 1), i % 2 ? 0xd0 : 0x50, 0, 0, 0]));
                }
        }
        rows[id] = {
            sha256: a.sha256,
            lines: a.lines,
            calls: count,
            steps: a.calls.reduce((sum, c) => sum + c.steps, 0),
            codeBytes: a.calls[0].code.length / 2,
            distinctInputReals: differing,
            rom: a.calls[0],
            [comparison]: b.calls[0]
        };
        console.log(id, count, 'calls', rows[id].steps, 'steps', differing, 'different real inputs');
    }
}
const filename = comparison === 'source' ? 'summary-source' : backend || 'summary';
await writeFile(filename + '.json', JSON.stringify(rows, null, 2) + '\n');
