// The RISC-V C starter programs (Code tab) must be honest about their route.
// A `browser` example has to compile in the in-browser shecc subset; a `server`
// example has to be something that subset REJECTS (otherwise it would not need
// the hosted full-C compiler, and the label would mislead). We prove both by
// actually running the source through bw-board's shecc.wasm — the same compiler
// the browser route uses — so an example that quietly drifts out of (or into)
// the subset is caught here, not by a confused learner.

import {test} from 'node:test';
import assert from 'node:assert/strict';
import {riscvCExamplesFor} from '../overlay/scratch-gui/src/lib/bw-asm/examples.js';
import {compileRiscvC, RiscvCcError} from 'bw-board/riscv-cc-wasm.js';
import {createDebugSession, createDebugTarget} from 'bw-board';
import {requestRiscvCBuild} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const EX = riscvCExamplesFor('riscv32');

test('riscv32 offers C starters; non-riscv devices get none', () => {
    assert.ok(EX.length >= 2, 'at least a subset and a full-C example');
    assert.equal(riscvCExamplesFor('i8086').length, 0);
    assert.equal(riscvCExamplesFor('z80').length, 0);
    for (const ex of EX) {
        assert.ok(ex.id && ex.label && ex.labelDe, `${ex.id} has id + both labels`);
        assert.ok(['browser', 'server'].includes(ex.route), `${ex.id} names a valid route`);
        assert.ok(ex.source.includes('\n') && /main\s*\(/.test(ex.source), `${ex.id} is a real program`);
    }
});

test('there is at least one of each route (a subset one and a full-C one)', () => {
    assert.ok(EX.some(e => e.route === 'browser'), 'a no-server subset example');
    assert.ok(EX.some(e => e.route === 'server'), 'a full-C (server) example');
});

for (const ex of EX) {
    test(`${ex.id}: its route label is honest against the shecc subset`, async () => {
        let compiles;
        try { await compileRiscvC(ex.source); compiles = true; }
        catch (e) {
            assert.ok(e instanceof RiscvCcError, `${ex.id} failed for an unexpected reason`);
            // a compile error means shecc's subset does not accept it
            compiles = !(e.reason === 'compile');
            if (e.reason !== 'compile') throw e;   // a tool/transport failure is a test bug
        }
        if (ex.route === 'browser') {
            assert.equal(compiles, true, `${ex.id} is labelled browser but shecc rejects it`);
        } else {
            assert.equal(compiles, false, `${ex.id} is labelled server but shecc ACCEPTS it — it does not need the server`);
        }
    });
}


const output = new Map([
    ...EX.filter(example => example.expected).map(example => [example.id, example.expected]),
    ['rvc-floats', '1 3 5 7 9\nsqrt(2) = 1.41421, pi = 3.14159'],
    ['rvc-hello', 'Hello from C on RISC-V!\nsum(1..10) = 55'],
    ['rvc-fib', [0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89].map((n, i) => `fib(${i}) = ${n}`).join('\n')],
    ['c-riscv32-greeting', 'Hello, Brickwright!'],
    ['c-riscv32-rectangle-area', '42'],
    ['c-riscv32-count-up', '1\n2\n3\n4\n5'],
    ['c-riscv32-count-down', '5\n4\n3\n2\n1\nGo!'],
    ['c-riscv32-choose-message', 'Level complete'],
    ['c-riscv32-sum', '15'],
    ['c-riscv32-squares', '1\n4\n9\n16\n25'],
    ['c-riscv32-coordinates', '11\n12\n13\n21\n22\n23'],
    ['c-riscv32-powers-of-two', '1\n2\n4\n8\n16\n32'],
    ['c-riscv32-swap', '25\n14']
]);

const scope = route => examplesForCode.filter(example => matchesCodeExampleScope(example, {
    machine: 'riscv32', language: 'c', riscvCompiler: route, runProfile: 'bw-run-c-riscv'
}) && example.riscvCompiler === route);

test('the RISC-V Code gallery has twelve distinct titles on each compiler profile', () => {
    for (const route of ['browser', 'server']) {
        const entries = scope(route);
        assert.equal(new Set(entries.map(example => example.title.en)).size, 12, route);
        assert.ok(entries.every(example => example.routes?.includes('shecc') && output.has(example.id)), route);
    }
});

const hostedEndpoint = process.env.BW_VERIFY_RISCV_HOSTED === '1' ? 'https://stc-compiler.vercel.app' : null;
for (const route of ['browser', 'server']) {
    for (const example of scope(route)) {
        const endpoint = route === 'server' ? hostedEndpoint : null;
        test(`${example.id} executes with the expected guest output`, {
            skip: route === 'server' && !endpoint && 'set BW_VERIFY_RISCV_HOSTED=1 to compile on the hosted full-C service'
        }, async () => {
            const artifact = await requestRiscvCBuild({source: example.source, route, endpoint});
            assert.equal(artifact.route, route === 'server' ? 'hosted' : 'local-wasm');
            const {target, adapter} = await createDebugTarget('riscv32', {image: artifact.image});
            const bytes = [];
            adapter.onSerial(byte => bytes.push(byte));
            const session = createDebugSession(target, {onChange () {}});
            try {
                session.start();
                for (let frame = 0; frame < 100 && !adapter.exited(); ++frame) adapter.advanceNs(5_000_000);
                assert.equal(adapter.exited(), true);
                assert.equal(adapter.exitCode(), 0);
                assert.equal(Buffer.from(bytes).toString('utf8').trimEnd().split(/\r?\n/).map(line => line.trimEnd()).join('\n'),
                    output.get(example.id));
            } finally {
                session.stop();
            }
        });
    }
}
