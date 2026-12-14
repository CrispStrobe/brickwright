// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createEngineeringInputRoute} from '../overlay/scratch-gui/src/lib/bw-debug/engineering-input-route.js';
import {createRunnerOwnership} from '../overlay/scratch-gui/src/lib/bw-debug/runner-ownership.js';
import {clearValueResolver, setValueResolver, valuesAtBlock} from '../overlay/scratch-gui/src/lib/bw-debug/hover-values.js';

const requireGui = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const requireBabel = createRequire(requireGui.resolve('@babel/core'));
const parser = requireBabel('@babel/parser');
const generate = requireBabel('@babel/generator').default;
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const runnerSource = read('overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
const circuitSource = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
const panelSource = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');
const parse = source => parser.parse(source, {sourceType: 'module', plugins: ['jsx']});
const runnerAst = parse(runnerSource);
const circuitAst = parse(circuitSource);
const panelAst = parse(panelSource);
const exported = name => {
    const declaration = runnerAst.program.body.find(node =>
        node.type === 'ExportNamedDeclaration' && node.declaration?.id?.name === name)?.declaration;
    assert.ok(declaration, `missing actual runner export ${name}`);
    return generate(declaration).code;
};
const {selectEsp32S040Circuit, isEsp32S040Target} = new Function(
    `${exported('selectEsp32S040Circuit')}\n${exported('isEsp32S040Target')}
     return {selectEsp32S040Circuit, isEsp32S040Target};`)();
const circuitClass = circuitAst.program.body.find(node => node.type === 'ClassDeclaration' && node.id.name === 'CircuitTab');
const ownerMethods = ['createEsp32S040InputOwner', 'releaseEsp32S040Input'].map(name => {
    const method = circuitClass.body.body.find(node => node.key?.name === name);
    assert.ok(method, `missing actual CircuitTab method ${name}`);
    return generate(method).code;
}).join('\n');
const InputHost = new Function(`return class {${ownerMethods}};`)();
const runnerDeclaration = runnerAst.program.body.find(node => node.declaration?.id?.name === 'createDebugRunner').declaration;
const attachDeclaration = runnerDeclaration.body.body.find(node => node.type === 'FunctionDeclaration' && node.id.name === 'attachEsp32S040');
assert.ok(attachDeclaration, 'actual runner owns the trusted S040 attach');
const panelClass = panelAst.program.body.find(node => node.type === 'ClassDeclaration' && node.id.name === 'DebugPanel');
const classMethods = (declaration, names) => names.map(name => {
    const method = declaration.body.body.find(node => node.key?.name === name);
    assert.ok(method, `missing actual method ${name}`);
    return generate(method).code;
}).join('\n');

// Change only the module loader in the parsed production functions. Deferred
// imports and factories below exercise their actual await/cleanup boundaries.
function withTestImports (node) {
    const copy = structuredClone(node);
    const visit = value => {
        if (!value || typeof value !== 'object') return;
        if (value.type === 'CallExpression' && value.callee?.type === 'Import') {
            value.callee = {type: 'Identifier', name: 'importForTest'};
        }
        for (const child of Object.values(value)) {
            if (Array.isArray(child)) child.forEach(visit);
            else visit(child);
        }
    };
    visit(copy);
    return generate(copy).code;
}
// debug-runner.js's media-launch state, from `let mediaLaunch` through checkMediaLaunch: production
// code, here with no launch pending (bootMedia is null), so a cancelled or replaced launch never applies.
const mediaLaunchState = (() => {
    const start = runnerSource.indexOf('    let mediaLaunch = bootMedia?.launchControl || null;');
    const check = runnerSource.indexOf('    const checkMediaLaunch = () => {', start);
    const end = runnerSource.indexOf('\n    };\n', check) + '\n    };\n'.length;
    assert.ok(start > 0 && check > start && end > check, 'the runner\'s media-launch state');
    return runnerSource.slice(start, end);
})();
const runnerFunctions = names => names.map(name => {
    const declaration = runnerDeclaration.body.body.find(node =>
        node.type === 'FunctionDeclaration' && node.id.name === name);
    assert.ok(declaration, `missing actual runner function ${name}`);
    return withTestImports(declaration);
}).join('\n');
const runnerObject = runnerDeclaration.body.body.filter(node => node.type === 'VariableDeclaration')
    .flatMap(node => node.declarations).find(node => node.id.name === 'runner').init;
const runnerMethods = names => names.map(name => {
    const method = runnerObject.properties.find(node => node.key?.name === name);
    assert.ok(method, `missing actual runner method ${name}`);
    return withTestImports(method);
}).join(',\n');

const part = id => ({id, kind: 'esp32_4848s040', terminals: ['gnd', 'gnd2', 'gpio40', 'gpio44', 'gpio2', 'gpio43', 'gpio1', '5v']});
const sourceBoard = parts => ({parts, getNets: () => [{id: 'h1', terminals: [{part: parts[0]?.id, terminal: 'gpio1'}]}]});
const down = [{component: 'touch', channel: 'x', value: 123},
    {component: 'touch', channel: 'y', value: 456}, {component: 'touch', channel: 'pressed', value: 1}];
const up = [{component: 'touch', channel: 'pressed', value: 0}];

test('only the two explicit S040 selectors enter the trusted board route', () => {
    for (const selection of ['board:esp32-4848s040', 'firmware:esp32-4848s040-merged-flash']) {
        assert.equal(isEsp32S040Target(selection), true);
    }
    for (const selection of [null, '', 'esp32s3', 'firmware:esp32s3-merged-flash',
        'software:samd51-no-asf-simulation', 'board:esp32-4848s040-copy']) assert.equal(isEsp32S040Target(selection), false);
});

test('a placed owner is exact; absent, ambiguous, stale and wrong-kind selections cannot become a phantom board', () => {
    assert.equal(selectEsp32S040Circuit(null, null), null);
    assert.equal(selectEsp32S040Circuit(sourceBoard([{id: 'other', kind: 'mcu'}]), null), null);
    const one = sourceBoard([part('A')]);
    assert.deepEqual(selectEsp32S040Circuit(one, null), {sourceBoard: one, mcuId: 'A'});
    const two = sourceBoard([part('A'), part('B')]);
    assert.throws(() => selectEsp32S040Circuit(two, null), /select exactly one/);
    assert.deepEqual(selectEsp32S040Circuit(two, null, 'B'), {sourceBoard: two, mcuId: 'B'});
    for (const id of ['missing', '', 7]) assert.throws(() => selectEsp32S040Circuit(one, null, id), /select/);
    assert.throws(() => selectEsp32S040Circuit(null, {parts: [part('A')]}), /not ready/);
    assert.throws(() => selectEsp32S040Circuit(one, {netlistError: 'bad connector\nmore detail'}), /circuit was rejected: bad connector$/);
});

function attachHost (actualBoard = null, mcuId = null) {
    const vm = {runtime: {circuitBoard: actualBoard}};
    const runner = {};
    const boot = {kind: 'esp32s3-merged-flash', irom: Uint8Array.of(1), drom: Uint8Array.of(2), console: 'uart0'};
    let romLoads = 0;
    const completions = [];
    const host = new Function('selectEsp32S040Circuit', 'vm', 'esp32S040McuId', 'runner',
        'esp32S3BootOptions', 'finishLabwiredAttach',
        `let board = null, engineNotes = [], releaseEsp32S040Target = null;
         const destroyed = false, checkMediaLaunch = () => true;
         const runBoardOwners = new WeakMap();
         let runBoardPublication = null;
         ${runnerFunctions(['publishRunBoard', 'runBoardUnavailable'])}
         ${generate(attachDeclaration).code}
         return {attach: attachEsp32S040, board: () => board, notes: () => engineNotes};`)(
        selectEsp32S040Circuit, vm, mcuId, runner,
        async () => {romLoads++; return boot;}, (...args) => {completions.push(args); return 'session';});
    const calls = [];
    const factory = async (kind, options) => {
        calls.push({kind, options});
        return {target: {video: () => null}, adapter: {labwiredBoard: {mcuId: options.mcuId ?? null}}, refusals: []};
    };
    class Board {
        constructor(voltage) {this.voltage = voltage;}
        setNetlist(parts, nets) {this.parts = parts; this.nets = nets;}
        setPower(value) {this.powered = value;}
    }
    return {host, vm, runner, boot, calls, completions, romLoads: () => romLoads,
        attach: built => host.attach(built, {wasm: true}, factory, () => {}, Board)};
}

test('addressed S040 attach passes the real H1 netlist and exact selected ID through the public factory', async () => {
    const actual = sourceBoard([part('A')]);
    const h = attachHost(actual);
    const image = Uint8Array.of(0x7f, 0x45, 0x4c, 0x46);
    assert.equal(await h.attach({format: 'elf', image}), 'session');
    assert.equal(h.calls.length, 1);
    const {kind, options} = h.calls[0];
    assert.equal(kind, 'labwired');
    assert.equal(options.labwiredBoardId, 'esp32-4848s040');
    assert.equal(options.mcuId, 'A');
    assert.equal(options.board.parts, actual.parts, 'host must not drop other parts to evade supplier H1 validation');
    assert.deepEqual(options.board.nets, actual.getNets());
    assert.equal(options.board.voltage, 3.3);
    assert.equal(options.board.powered, true);
    assert.equal(options.firmware, image);
    assert.equal('chipYaml' in options, false);
    assert.equal('pins' in options, false);
    assert.equal(h.runner.esp32S040PartId, 'A');
    assert.equal(h.vm.runtime.bwRunBoard, options.board);
    assert.equal(h.romLoads(), 0);
    assert.equal(h.completions[0].at(-1), true, 'keep live video polling before the first DMA frame');
});

test('firmware-only S040 has no circuit owner, and merged flash reuses admitted ROM boot options', async () => {
    const h = attachHost();
    await h.attach({format: 'esp32s3-merged-flash', image: Uint8Array.of(0xe9)});
    const {options} = h.calls[0];
    assert.equal(options.firmwareBoot, h.boot);
    assert.equal(h.romLoads(), 1);
    assert.equal('board' in options, false);
    assert.equal('mcuId' in options, false);
    assert.equal(h.runner.esp32S040PartId, null);
});

test('unsupported firmware and ambiguous circuits are refused before ROM requests or target creation', async () => {
    for (const built of [null, {format: 'uf2', image: new Uint8Array(512)}, {format: 'bin', image: Uint8Array.of(0xe9)}]) {
        const h = attachHost();
        await assert.rejects(h.attach(built), /addressed Xtensa ELF/);
        assert.equal(h.calls.length, 0);
        assert.equal(h.romLoads(), 0);
    }
    const h = attachHost(sourceBoard([part('A'), part('B')]));
    await assert.rejects(h.attach({format: 'esp32s3-merged-flash', image: Uint8Array.of(0xe9)}), /select exactly one/);
    assert.equal(h.calls.length, 0);
    assert.equal(h.romLoads(), 0);
});

test('real host input preserves atomic batches and releases a held contact exactly once to its original runner', () => {
    const calls = [];
    const host = new InputHost();
    let frame = null;
    const runner = {setInputs: changes => {calls.push(changes); return {accepted: true};}, video: () => frame};
    const owner = host.createEsp32S040InputOwner(runner, 'A');
    host._esp32S040InputOwner = owner;
    assert.equal(owner.video(), null);
    frame = {width: 480, height: 480, frame: 1};
    assert.equal(owner.video(), frame, 'first DMA frame appears without changing the callback');
    owner.input(down);
    const move = [{component: 'touch', channel: 'x', value: 321}, {component: 'touch', channel: 'y', value: 47}];
    owner.input(move);
    host.releaseEsp32S040Input();
    host.releaseEsp32S040Input();
    assert.deepEqual(calls, [down, move, up]);
    assert.equal(calls[0], down, 'do not split an atomic touch transaction');
    assert.equal(owner.input(down).accepted, false, 'an old face cannot write to a replacement owner');
    assert.equal(owner.video(), null, 'released video cannot leave a stale frame');
    assert.equal(host._esp32S040InputOwner, null);
});

test('pointer-up and refused downs do not create a second release or a fabricated held contact', () => {
    for (const accepted of [true, false]) {
        const calls = [];
        const owner = new InputHost().createEsp32S040InputOwner({setInputs: changes => {
            calls.push(changes); return {accepted};
        }}, 'A');
        owner.input(down);
        if (accepted) owner.input(up);
        owner.release();
        assert.deepEqual(calls, accepted ? [down, up] : [down]);
    }
});

function deferred () {
    let resolve;
    const promise = new Promise(done => {resolve = done;});
    return {promise, resolve};
}

function runnerLifecycle ({pauseAt, firmware = {name: 'test.bin', bytes: Uint8Array.of(0xe9)},
    selection = 'firmware:esp32-4848s040-merged-flash', destroyInSession = false,
    targetDestroyFailure = false, failStart = false, onSessionStart, window} = {}) {
    const reached = deferred(), resume = deferred();
    const stages = [], phases = [];
    const counts = {compiled: 0, targetCreated: 0, targetDestroyed: 0,
        sessionCreated: 0, sessionDestroyed: 0, started: 0, stopped: 0, scheduled: 0,
        wasmCreated: 0, wasmFreed: []};
    const gate = async name => {
        stages.push(name);
        if (name === pauseAt) {reached.resolve(); await resume.promise;}
    };
    const vm = {runtime: {circuitBoard: sourceBoard([part('A')])}};
    let host, adapter, frame = null, bootImports = 0;
    const machine = () => {
        const id = ++counts.wasmCreated;
        return {free: () => {counts.wasmFreed.push(id);}};
    };
    const resetMachine = () => {
        adapter.sim.free(); adapter.sim = machine(); frame = null;
    };
    const target = {video: () => frame, destroy: () => {
        counts.targetDestroyed++;
        if (targetDestroyFailure) throw new Error('target cleanup failed');
    }};
    class Board {
        setNetlist(parts, nets) {this.parts = parts; this.nets = nets;}
        setPower() {}
    }
    const importForTest = async name => {
        if (name === 'bw-board') {
            await gate('board-import');
            return {BoardImpl: Board,
                createDebugTarget: async (_kind, options) => {
                    await gate('factory');
                    counts.targetCreated++;
                    adapter = {labwiredBoard: {mcuId: options.mcuId}, sim: machine()};
                    return {target, adapter, refusals: []};
                },
                createDebugSession: () => {
                    counts.sessionCreated++;
                    if (destroyInSession) host.runner.destroy();
                    let stopped = false;
                    return {start: () => {
                        if (failStart) throw new Error('test session failed to start');
                        if (stopped) resetMachine();
                        stopped = false;
                        counts.started++;
                        onSessionStart?.(host.runner);
                    },
                        pause: () => {},
                        stop: () => {resetMachine(); stopped = true; counts.stopped++;},
                        destroy: () => {counts.sessionDestroyed++;}};
                }};
        }
        if (name === '../labwired-engine.js') {
            await gate('engine-import');
            return {loadLabwired: async () => {await gate('wasm-load'); return {};}};
        }
        if (name === 'bw-board/labwired-firmware-boot.js') {
            await gate(++bootImports === 1 ? 'validator-import' : 'boot-import');
            return {ESP32S3_FLASH_BOOT_KIND: 'esp32s3-merged-flash',
                validateEsp32S3MergedFlash: bytes => assert.equal(bytes[0], 0xe9)};
        }
        if (name === './esp32s3-firmware.js') {
            await gate('rom-import');
            return {loadEsp32S3Roms: async () => {
                await gate('rom-fetch');
                return {irom: Uint8Array.of(1), drom: Uint8Array.of(2)};
            }};
        }
        throw new Error(`unexpected module ${name}`);
    };
    // Unrelated runner services are inert; selection, firmware routing, import
    // awaits, target/session adoption and destruction are production methods.
    host = new Function('deps', 'importForTest', 'selectEsp32S040Circuit', 'isEsp32S040Target', `
        const {vm, counts, phases, window, userFirmware, labwiredChip, onSessionStart} = deps;
        const targetKind = 'labwired', bootMedia = null, labwiredBoardVariant = null;
        const esp32S040McuId = null, esp32s3Console = 'uart0';
        let board = null, target = null, session = null, symbols = null, destroyed = false;
        const speed = 1;
        let releaseEsp32S040Target = null, sourceDebug = null, espSerialInput = null, cpmConsoleInput = null;
        let releaseAvrFirmwarePins;
        let engineNotes = [], serialLines = [], variableTable = [], pinTable = [], status = {};
        let sessionOperationOwner = {}, serialTerminal, serialEsc, terminalOutput, linuxProgressWatch;
        let imageProvenance, boardBaseNs, reverseCursor, blockOf, yieldOf;
        let unsubscribeBps, unsubscribeDebugEvents, unsubscribeDebugInputs, debugEventsTarget;
        let i8086ExecutionResult, activeRunTo, runToTarget, runToController;
        let cp1LessonBatch = null, unsubscribeCp1Lessons, disposeTerminal, terminalFrame;
        const xtKeyboard = null, pcSerialInput = null, basicStartup = null, cardiacInitialSnapshot = null;
        const noop = () => {}, projectStc = () => null, selectDebugTargetKind = (_device, kind) => kind;
        const cancelCp2Recording = noop;
        const beginForwardBranch = () => ({accepted: true}), reverseContinue = {reset: noop};
        const resetEventBreakpointRuntime = noop, syncBreakpoints = noop, subscribeBreakpoints = () => noop;
        const listBreakpoints = () => [], installSourceDebug = noop;
        const boardTimeBase = () => 0, schedule = () => {counts.scheduled++;}, unschedule = noop;
        const build = () => {counts.compiled++; throw new Error('unexpected compiler request');};
        const i8086ExecutionLifetime = {abort: noop}, i8086Execution = {release: noop};
        const clearValueResolver = noop, setValueResolver = noop, unsubscribeRecordingEvents = noop, clearGlow = noop;
        const runBoardOwners = new WeakMap();
        const forkRecordingStore = {summaries: () => []}, debugFoundation = {clear: noop};
        const replayingDebugHistory = false, replayOutputGate = {emit: noop};
        const snapshotEmitter = {immediate: () => phases.push(status.phase)};
        const S = value => value;
        const ownsRunner = () => true;
        ${mediaLaunchState}
        class CustomEvent {constructor(type) {this.type = type;}}
        ${exported('runnerCompilesProjectBlocks')}
        ${runnerFunctions(['attach', 'attachLabwiredTarget', 'attachEsp32S040', 'esp32S3BootOptions',
        'finishLabwiredAttach', 'builtFromUserFirmware', 'setStatus', 'publishCp1Observations',
        'publishBasicSerial', 'emit', 'wiredCircuitError', 'publishRunBoard', 'releaseRunBoard', 'runBoardUnavailable',
        'circuitMutationRefusal', 'readDebugVariables', 'readBlockValues', 'publishDebugVariables'])}
        const runner = {${runnerMethods(['start', 'stop', 'destroy'])}, variables: () => []};
        return {runner, board: () => board, state: () => status};
    `)({vm, counts, phases, window, userFirmware: firmware, labwiredChip: selection, onSessionStart},
        importForTest, selectEsp32S040Circuit, isEsp32S040Target);
    return {...host, vm, counts, phases, stages, reached: reached.promise, resume: resume.resolve,
        frame: value => {frame = value;}};
}

for (const pauseAt of ['validator-import', 'board-import', 'engine-import', 'wasm-load',
    'boot-import', 'rom-import', 'rom-fetch', 'factory']) {
    test(`detach during ${pauseAt} cannot publish over a replacement or leak a target`, async () => {
        const h = runnerLifecycle({pauseAt});
        const starting = h.runner.start();
        await Promise.race([h.reached, starting.then(() => {throw new Error(`${pauseAt} was never reached`);})]);
        h.runner.destroy();
        const replacementBoard = {}, replacementVariables = () => [];
        h.vm.runtime.bwRunBoard = replacementBoard;
        h.vm.runtime._bwDebugVariables = replacementVariables;
        const phasesAtDetach = [...h.phases], stagesAtDetach = [...h.stages];
        h.resume();
        assert.deepEqual(await starting, {accepted: false, code: 'destroyed'});
        assert.equal(h.vm.runtime.bwRunBoard, replacementBoard);
        assert.equal(h.vm.runtime._bwDebugVariables, replacementVariables);
        assert.equal(h.board(), null);
        assert.equal('esp32S040PartId' in h.runner, false);
        assert.equal('video' in h.runner, false);
        assert.deepEqual(h.phases, phasesAtDetach, 'no status publication after detach');
        assert.deepEqual(h.stages, stagesAtDetach, 'no later import, ROM fetch or factory starts');
        assert.equal(h.counts.targetCreated, pauseAt === 'factory' ? 1 : 0);
        assert.equal(h.counts.targetDestroyed, h.counts.targetCreated, 'dispose a late public factory result once');
        assert.deepEqual(h.counts.wasmFreed, pauseAt === 'factory' ? [1] : [],
            'target disposal also frees the actual WASM allocation');
        assert.equal(h.counts.sessionCreated, 0);
        assert.equal(h.counts.started, 0);
        assert.equal(h.counts.scheduled, 0);
        assert.equal(h.counts.compiled, 0);
    });
}

test('a session returned during synchronous teardown is disposed without starting', async () => {
    const h = runnerLifecycle({destroyInSession: true});
    assert.deepEqual(await h.runner.start(), {accepted: false, code: 'destroyed'});
    assert.equal(h.counts.targetDestroyed, 1);
    assert.deepEqual(h.counts.wasmFreed, [1]);
    assert.equal(h.counts.sessionDestroyed, 1);
    assert.equal(h.counts.started, 0);
    assert.equal(h.counts.scheduled, 0);
    assert.equal('bwRunBoard' in h.vm.runtime, false);
    assert.equal('_bwDebugVariables' in h.vm.runtime, false);
    assert.equal('esp32S040PartId' in h.runner, false);
    assert.equal('video' in h.runner, false);
});

test('a pending hosted compile receives the preparation abort signal', async () => {
    const preparation = new AbortController();
    const requested = deferred();
    const build = new Function('importForTest', 'circuitPreparation', 'fetch', `
        const checkMediaLaunch = () => !circuitPreparation.signal.aborted;
        const S = value => value, setStatus = () => {};
        const projectForEmit = () => ({stc: {device: 'arduino-uno', pins: [{}]}});
        const LOCAL_8051_TARGETS = new Set(), compileTargetFor = () => 'atmega328p';
        const compileFormatFor = () => 'ihx', shippedImageFor = async () => null;
        const compileCacheGet = () => null, compilerUrl = 'https://compiler.invalid';
        let imageProvenance;
        ${runnerFunctions(['build'])}
        return build;
    `)(async path => path.includes('register-art')
        ? {default: class {generateC () { return 'int main(void) {}'; }}}
        : {readYieldMap: () => [1]},
    preparation, (_url, {signal}) => new Promise((_resolve, reject) => {
        requested.resolve(signal);
        signal?.addEventListener('abort', () => reject(signal.reason), {once: true});
    }));
    const building = build();
    const signal = await Promise.race([requested.promise,
        building.then(() => assert.fail('the hosted compile never started'))]);
    assert.equal(signal, preparation.signal);
    preparation.abort();
    await assert.rejects(building, /compiler service .* could not be reached/);
});

for (const stage of ['validator-import', 'engine-import', 'rom-fetch', 'factory']) {
    test(`runner Stop during ${stage} cancels startup and admits a later Run`, async () => {
        const h = runnerLifecycle({pauseAt: stage});
        try {
            const starting = h.runner.start();
            await Promise.race([h.reached, starting.then(() => assert.fail(`${stage} was never reached`))]);
            const preparation = h.vm.runtime.bwCircuitRunPreparing;
            h.runner.stop();
            assert.ok(preparation.signal.aborted);
            assert.equal(h.state().phase, 'idle');
            await assert.rejects(h.runner.start(), /Another circuit run is preparing/);
            const phases = [...h.phases];
            const stages = [...h.stages];
            h.resume();
            assert.deepEqual(await starting, {accepted: false, code: 'cancelled'});
            assert.deepEqual(h.phases, phases, 'no late Ready or error update');
            assert.deepEqual(h.stages, stages, 'no later stage starts for the stopped request');
            assert.equal(h.vm.runtime.bwCircuitRunPreparing, undefined);
            assert.equal(h.vm.runtime.bwRunBoard, undefined);
            assert.equal(h.board(), null);
            assert.equal(h.counts.sessionCreated, 0);
            assert.equal(h.counts.started, 0);
            assert.equal(h.counts.scheduled, 0);
            assert.equal(h.counts.targetDestroyed, stage === 'factory' ? 1 : 0);
            assert.deepEqual(h.counts.wasmFreed, stage === 'factory' ? [1] : []);
            await h.runner.start({paused: true});
            assert.equal(h.state().phase, 'paused', h.state().message);
            assert.equal(h.counts.started, 1);
            assert.equal(h.vm.runtime.bwRunBoard, h.board());
        } finally {
            h.resume();
            h.runner.destroy();
        }
    });
}

test('runner Stop from a board-ready listener releases the provisional S040 engine', async () => {
    let h, stopFirst = true;
    h = runnerLifecycle({window: {dispatchEvent () {
        if (!stopFirst) return;
        stopFirst = false;
        h.runner.stop();
    }}});
    try {
        assert.deepEqual(await h.runner.start(), {accepted: false, code: 'cancelled'});
        assert.equal(h.state().phase, 'idle');
        assert.equal(h.board(), null);
        assert.equal(h.vm.runtime.bwRunBoard, undefined);
        assert.equal(h.runner.esp32S040PartId, undefined);
        assert.deepEqual(h.counts.wasmFreed, [1]);
        assert.equal(h.counts.started, 0);
        await h.runner.start();
        assert.equal(h.counts.started, 1);
        assert.equal(h.counts.scheduled, 1);
    } finally { h.runner.destroy(); }
});

test('runner Stop during the first session update prevents scheduling an already-stopped engine', async () => {
    let stopFirst = true;
    const h = runnerLifecycle({onSessionStart (runner) {
        if (stopFirst) {
            stopFirst = false;
            runner.stop();
        }
    }});
    try {
        assert.deepEqual(await h.runner.start({paused: false}), {accepted: false, code: 'cancelled'});
        assert.equal(h.state().phase, 'idle');
        assert.equal(h.vm.runtime.bwRunBoard, undefined);
        assert.equal(h.counts.scheduled, 0);
        assert.equal(h.counts.stopped, 1);
        await h.runner.start({paused: false});
        assert.equal(h.state().phase, 'running');
        assert.equal(h.counts.sessionCreated, 1);
        assert.equal(h.counts.scheduled, 1);
        assert.equal(h.vm.runtime.bwRunBoard, h.board());
    } finally { h.runner.destroy(); }
});

test('a synchronous board-ready teardown disposes the not-yet-adopted target', async () => {
    let h;
    h = runnerLifecycle({window: {dispatchEvent: () => {h.runner.destroy();}}});
    assert.deepEqual(await h.runner.start(), {accepted: false, code: 'destroyed'});
    assert.equal(h.counts.targetDestroyed, 1);
    assert.deepEqual(h.counts.wasmFreed, [1]);
    assert.equal(h.counts.sessionCreated, 0);
    assert.equal(h.counts.started, 0);
    assert.equal('bwRunBoard' in h.vm.runtime, false);
    assert.equal('video' in h.runner, false);
});

test('live attach retains pending video and transfers target/session cleanup to the runner', async () => {
    const h = runnerLifecycle();
    await h.runner.start();
    assert.equal(h.runner.esp32S040PartId, 'A');
    assert.equal(h.vm.runtime.bwRunBoard, h.board());
    assert.equal(h.runner.video(), null);
    const frame = {width: 480, height: 480, frame: 1};
    h.frame(frame);
    assert.equal(h.runner.video(), frame);
    assert.equal(h.counts.started, 1);
    assert.equal(h.counts.scheduled, 1);
    h.runner.destroy();
    assert.equal(h.counts.targetDestroyed, 1);
    assert.deepEqual(h.counts.wasmFreed, [1]);
    assert.equal(h.counts.sessionDestroyed, 1);
    assert.equal('bwRunBoard' in h.vm.runtime, false);
    assert.equal('video' in h.runner, false);
});

test('stop/restart republishes the reused board and cleanup frees the current reset machine once', async () => {
    const h = runnerLifecycle();
    await h.runner.start();
    const board = h.board();
    h.runner.stop();
    assert.equal('bwRunBoard' in h.vm.runtime, false);
    assert.equal(h.board(), board, 'the session retains its board for restart');
    assert.deepEqual(h.counts.wasmFreed, [1], 'supplier stop/reset replaced the first machine');
    await h.runner.start();
    assert.equal(h.vm.runtime.bwRunBoard, board, 'Widgets follow the resumed circuit again');
    assert.equal(h.counts.targetCreated, 1);
    assert.equal(h.counts.sessionCreated, 1);
    assert.equal(h.counts.started, 2);
    assert.deepEqual(h.counts.wasmFreed, [1, 2], 'supplier restart/reset replaced the second machine');
    h.runner.destroy();
    h.runner.destroy();
    assert.deepEqual(h.counts.wasmFreed, [1, 2, 3], 'free the current machine, never an old reset instance twice');
    assert.equal(h.counts.targetDestroyed, 1);
    assert.equal(h.counts.sessionDestroyed, 1);
    assert.equal('bwRunBoard' in h.vm.runtime, false);
});

test('a failed debugger startup withdraws the board it already published', async () => {
    const h = runnerLifecycle({failStart: true});
    try {
        await h.runner.start();
        assert.equal(h.state().phase, 'error');
        assert.match(h.state().message, /test session failed to start/);
        assert.ok(h.board(), 'the board was built before the failure');
        assert.equal(h.vm.runtime.bwRunBoard, undefined);
        assert.equal(h.vm.runtime.bwCircuitRunPreparing, undefined);
    } finally {
        h.runner.destroy();
    }
});

test('destroying a debugger preserves a replacement variable reader on the same VM', async () => {
    const h = runnerLifecycle();
    await h.runner.start();
    const previous = h.vm.runtime._bwDebugVariables;
    assert.equal(typeof previous, 'function');
    const replacement = () => ['current variable'];
    h.vm.runtime._bwDebugVariables = replacement;
    h.runner.destroy();
    assert.equal(h.vm.runtime._bwDebugVariables, replacement);
});

test('a retired debugger can release only its own block hover resolver', () => {
    const previous = () => ({value: 1});
    const current = () => ({value: 2});
    try {
        setValueResolver(previous);
        setValueResolver(current);
        clearValueResolver(previous);
        assert.deepEqual(valuesAtBlock('block'), {value: 2});
        clearValueResolver(current);
        assert.equal(valuesAtBlock('block'), null);
    } finally {
        clearValueResolver(current);
    }
});

test('a target cleanup error still frees WASM and clears runner publications', async () => {
    const h = runnerLifecycle({targetDestroyFailure: true});
    await h.runner.start();
    assert.throws(() => h.runner.destroy(), /target cleanup failed/);
    assert.deepEqual(h.counts.wasmFreed, [1]);
    assert.equal('bwRunBoard' in h.vm.runtime, false);
    assert.equal('_bwDebugVariables' in h.vm.runtime, false);
    assert.equal('esp32S040PartId' in h.runner, false);
    assert.equal('video' in h.runner, false);
    h.runner.destroy();
    assert.equal(h.counts.targetDestroyed, 1);
    assert.deepEqual(h.counts.wasmFreed, [1]);
});

test('actual start refuses missing firmware, raw BIN and Cortex-M UF2 without loading or compiling', async () => {
    for (const selection of ['board:esp32-4848s040', 'firmware:esp32-4848s040-merged-flash']) {
        const h = runnerLifecycle({selection, firmware: null});
        await h.runner.start();
        assert.equal(h.state().phase, 'error');
        assert.match(h.state().message, /load firmware before starting/);
        assert.deepEqual(h.stages, []);
        assert.equal(h.counts.compiled, 0);
    }
    for (const bytes of [Uint8Array.of(0xe9), Uint8Array.of(0x55, 0x46, 0x32, 0x0a, 0, 0, 0, 0)]) {
        const h = runnerLifecycle({selection: 'board:esp32-4848s040', firmware: {name: 'wrong', bytes}});
        await h.runner.start();
        assert.equal(h.state().phase, 'error');
        assert.match(h.state().message, /addressed Xtensa .elf/);
        assert.deepEqual(h.stages, []);
        assert.equal(h.counts.compiled, 0);
    }
});

const CircuitHost = new Function('applyBenchTemperature', 'advanceDebugPhase',
    'shouldRefreshDesignerDebugState', 'DEBUG_LIVE_REFRESH_MS', `return class {
    ${classMethods(circuitClass, ['handleRunnerChange', 'handleRunnerGone',
        'createEsp32S040InputOwner', 'releaseEsp32S040Input'])}
}`)(() => {}, (_previous, phase) => ({next: phase, dispatch: false}), () => true, 250);
const panelMethods = classMethods(panelClass, ['_teardownRunner', '_cancelSessionImport', '_startRunner',
    'onStart', 'onStop', 'runner', '_onMediaLoad', '_bootFromMedia', '_ownsCodeMedia', '_onAsmRomReady', '_runSketch']);
const PanelHost = new Function('MICROBIT_V2_LABWIRED_BOARD', `return class { ${panelMethods} }`)('board:microbit-v2');
function panelHost (Panel = PanelHost) {
    const panel = new Panel();
    panel.state = {runner: null, ui: {phase: 'idle'}};
    panel.props = {};
    panel._runnerOwnership = createRunnerOwnership();
    panel.releaseSamdButtons = panel._invalidateHddDownload = panel._mouseLeave = () => {};
    panel.setState = (patch, done) => {
        Object.assign(panel.state, typeof patch === 'function' ? patch(panel.state) : patch);
        done?.();
    };
    return panel;
}

for (const teardown of ['panel', 'host']) {
    test(`${teardown} teardown sends one accepted touch-up without reentrant owner recreation`, async () => {
        const host = new CircuitHost(), panel = panelHost();
        host.state = {board: null, debugState: null, debugDock: 'right'};
        host.setState = update => Object.assign(host.state, update);
        host._markReactUpdate = () => {};
        const board = {}, ui = {phase: 'running', session: null}, events = [];
        let alive = true, publications = 0, runner;
        const claim = panel._runnerOwnership.claim();
        const publish = panel._runnerOwnership.guard(claim, () => {
            publications++;
            host.handleRunnerChange(runner, ui);
        });
        const route = createEngineeringInputRoute({
            getTarget: () => ({setInputs: changes => {
                assert.equal(alive, true, 'the final touch-up reaches its original live target');
                events.push(changes);
                return {accepted: true};
            }}),
            onApplied: publish
        });
        runner = {board: () => board, esp32S040PartId: 'A', video: () => null,
            setInputs: route.setInputs, destroy: () => {alive = false; events.push('destroy');}};
        panel.state.runner = runner;
        panel._runnerPromise = Promise.resolve(runner);
        panel.props.onRunnerGone = () => host.handleRunnerGone();
        publish();
        const owner = host._esp32S040InputOwner;
        owner.input(down);
        const before = publications;
        if (teardown === 'panel') panel._teardownRunner();
        else host.handleRunnerGone();
        await Promise.resolve();
        assert.deepEqual(events, teardown === 'panel' ? [down, up, 'destroy'] : [down, up]);
        assert.equal(publications, before + (teardown === 'host' ? 1 : 0),
            'panel fences notifications; a direct host release also tolerates the synchronous callback');
        assert.equal(host._esp32S040InputOwner, null);
        assert.equal(host.state.debugState, null);
        assert.equal(host.state.board, null);
        assert.equal(host._releasingEsp32S040Input, false);
        assert.equal(owner.input(down).accepted, false);
        assert.equal(owner.video(), null);
    });
}

for (const pauseAt of ['creation', 'start']) {
    test(`panel replacement during runner ${pauseAt} cannot start or mirror the old runner`, async () => {
        const panel = panelHost(), reached = deferred(), resume = deferred();
        const events = [];
        const old = {
            start: async () => {
                events.push('old:start');
                if (pauseAt === 'start') {reached.resolve(); await resume.promise;}
            },
            destroy: () => events.push('old:destroy')
        };
        panel._createRunner = async () => {
            if (pauseAt === 'creation') {reached.resolve(); await resume.promise;}
            return old;
        };
        panel.state.kind = 'labwired';
        panel.mirrorRunnerDisplay = runner => events.push(runner === old ? 'old:mirror' : 'new:mirror');
        const starting = panel.onStart();
        await reached.promise;
        panel._teardownRunner();
        const replacement = {};
        panel.state.runner = replacement;
        panel._runnerOwnership.claim();
        panel._runnerPromise = Promise.resolve(replacement);
        resume.resolve();
        await starting;
        await Promise.resolve();
        assert.deepEqual(events, pauseAt === 'creation' ? ['old:destroy'] : ['old:start', 'old:destroy']);
    });
}

for (const stage of ['runner creation', 'compilation', 'attachment', 'the first running update']) {
    test(`Debugger Stop during ${stage} cancels startup and leaves the next Run available`, async () => {
        const panel = panelHost(), entered = deferred(), release = deferred(), events = [];
        const old = {
            async start () {
                events.push('old:start');
                panel.state.ui.phase = stage === 'compilation' ? 'building' :
                    stage === 'attachment' ? 'attaching' : 'running';
                entered.resolve();
                await release.promise;
                if (stage === 'compilation') throw new Error('an obsolete compiler failure');
            },
            destroy: () => events.push('old:destroy'),
            stop: () => assert.fail('startup must be retired')
        };
        panel.state.kind = 'labwired';
        panel._createRunner = async () => {
            if (stage === 'runner creation') {
                entered.resolve();
                await release.promise;
            } else {
                panel.state.runner = old;
            }
            return old;
        };
        panel.mirrorRunnerDisplay = runner => events.push(runner === old ? 'old:mirror' : 'new:mirror');
        panel._mountGuestTerminal = () => events.push('terminal');
        const starting = panel.onStart();
        await entered.promise;
        panel.onStop();
        assert.equal(panel.state.ui.phase, 'idle');
        assert.equal(panel.state.runner, null);
        assert.equal(panel._runnerPromise, null);
        const replacement = {async start () {events.push('new:start');}, state: () => ({phase: 'running'})};
        panel._createRunner = async () => replacement;
        await panel.onStart();
        release.resolve();
        assert.equal(await starting, false);
        assert.deepEqual(events.filter(event => event.startsWith('old:')),
            stage === 'runner creation' ? ['old:destroy'] : ['old:start', 'old:destroy']);
        assert.deepEqual(events.filter(event => !event.startsWith('old:')), ['new:start', 'new:mirror', 'terminal']);
    });
}

test('Stop cancels a gallery ROM completion and retains the selected image', async () => {
    const panel = panelHost(), entered = deferred(), release = deferred(), events = [];
    const detail = {kind: 'z80', slotId: 'rom', bytes: Uint8Array.of(0x42), bootCompletion: {
        resolve: () => assert.fail('stopped boot completed'),
        reject: () => assert.fail('stopped boot reported an error'),
        cancel: () => events.push('cancel')
    }};
    panel._createRunner = async () => ({
        async start () { entered.resolve(); await release.promise; },
        destroy: () => events.push('destroy')
    });
    const starting = panel._onMediaLoad({detail});
    await entered.promise;
    panel.onStop();
    release.resolve();
    await starting;
    assert.deepEqual(events, ['cancel', 'destroy']);
    assert.equal(panel._bootMedia.bytes, detail.bytes);
    assert.equal(panel.state.ui.phase, 'idle');
    assert.equal(await panel._bootFromMedia({detail}), false, 'a deferred copy of this delivery cannot start it again');
});

test('Stop before sketch state commits cancels startup and suppresses the deferred ASM replay', async () => {
    const panel = panelHost();
    const commits = [];
    panel.setState = (patch, done) => commits.push(() => {
        Object.assign(panel.state, typeof patch === 'function' ? patch(panel.state) : patch);
        done?.();
    });
    let starts = 0;
    panel.onStart = () => { starts++; };
    const detail = {format: 'avr-sketch', kind: 'avr8js', firmware: {name: 'Blink', bytes: Uint8Array.of(0)}};
    const previous = {name: 'Previously installed'};
    panel._userFirmware = previous;
    const starting = panel._onAsmRomReady({detail});
    panel.onStop();
    while (commits.length) commits.shift()();
    assert.equal(await starting, false);
    assert.equal(panel._onAsmRomReady({detail}), false);
    assert.equal(starts, 0);
    assert.equal(panel._userFirmware, previous);
    assert.equal(panel.state.ui.phase, 'idle');
    const next = panel._onAsmRomReady({detail: {...detail}});
    while (commits.length) commits.shift()();
    await next;
    assert.equal(starts, 1);
    assert.equal(panel._userFirmware, detail.firmware);
});

test('a failed debugger chunk leaves a retryable launch', async () => {
    const panel = panelHost();
    panel._createRunner = async () => { throw new Error('debugger chunk unavailable'); };
    await assert.rejects(panel.onStart(), /debugger chunk unavailable/);
    assert.equal(panel.state.ui.phase, 'error');
    assert.equal(panel._runnerPromise, null);
    let starts = 0;
    panel._createRunner = async () => ({
        async start () { starts++; },
        state: () => ({phase: 'running'})
    });
    panel._mountGuestTerminal = () => {};
    await panel.onStart();
    assert.equal(starts, 1);
});

test('Stop after startup keeps the stopped debugger available for Run', () => {
    const panel = panelHost();
    let stops = 0;
    const runner = {stop: () => { stops++; }, destroy: () => assert.fail('the attached runner can be reused')};
    panel.state.runner = runner;
    panel.state.ui.phase = 'running';
    panel._runnerPromise = Promise.resolve(runner);
    panel.onStop();
    assert.equal(stops, 1);
    assert.equal(panel.state.runner, runner);
    assert.equal(panel._runnerStoppedExplicitly, true);
});

test('the current panel runner still starts and mirrors normally, and paused runs resume', async () => {
    const panel = panelHost(), events = [];
    const running = {phase: 'running'};
    const current = {start: async () => events.push('start'), resume: () => events.push('resume'),
        state: () => running};
    panel.state.kind = 'labwired';
    panel._createRunner = async () => current;
    panel.mirrorRunnerDisplay = runner => {assert.equal(runner, current); events.push('mirror');};
    panel._mountGuestTerminal = (runner, state) => {
        assert.equal(runner, current);
        assert.equal(state, running);
        events.push('terminal');
    };
    await panel.onStart();
    panel.state.ui.phase = 'paused';
    await panel.onStart();
    assert.deepEqual(events, ['start', 'mirror', 'terminal', 'resume']);
});


test('a wired bench publishes serial to Controller without replacing the Circuit pane', () => {
    const mounts = [];
    const window = {bwMirrorMachineTerminal: (session, focus) => {
        mounts.push({session, focus});
        return () => {};
    }};
    const TerminalHost = new Function('window', 'sendConsoleLine',
        `return class {${classMethods(panelClass, ['_mountGuestTerminal'])}};`)(window,
        (runner, line) => runner.sendSerial(line));
    const host = new TerminalHost();
    host.state = {kind: 'z80', consoleDestination: 'controller'};
    host.tx = key => key;
    const input = [];
    const runner = {sendSerial: line => input.push(line)};
    const ui = {phase: 'running', serialOutput: ['ready']};
    host._mountGuestTerminal(runner, ui, false);
    assert.equal(mounts.length, 1);
    assert.equal(mounts[0].focus, false);
    const lines = [];
    mounts[0].session.subscribe(text => lines.push(text));
    host._guestTerminal.update({...ui, serialOutput: ['ready', 'next']});
    mounts[0].session.send('test');
    assert.deepEqual(lines, ['ready', 'ready\nnext']);
    assert.deepEqual(input, ['test']);
    host._mountGuestTerminal(runner, ui, true, true);
    assert.equal(mounts.at(-1).focus, true, 'explicit Controller action opens the terminal');
    assert.equal(mounts.at(-1).session.focusOnOpen, true);
});


const unmountMethod = classMethods(circuitClass, ['componentWillUnmount']);
const exerciseUnmount = method => {
    // Only browser plumbing is supplied here. Input ownership and the complete
    // unmount method are extracted from the production CircuitTab class.
    const Host = new Function('InputHost', 'window', 'document', 'cancelAnimationFrame',
        `return class extends InputHost {${method}};`)(InputHost,
        {removeEventListener () {}},
        {documentElement: {removeAttribute () {}}, querySelector: () => null},
        () => {});
    const host = new Host(), events = [];
    let alive = true;
    host.props = {};
    const runner = {
        video: () => null,
        setInputs: changes => {
            assert.equal(alive, true, 'held touch must release before its original runner stops');
            events.push(changes);
            return {accepted: true};
        }
    };
    const owner = host.createEsp32S040InputOwner(runner, 'A');
    host._esp32S040InputOwner = owner;
    host._coupledOwner = {stop: () => {alive = false; events.push('stop');}};
    host._coupledBoard = {};
    owner.input(down);
    host.componentWillUnmount();
    host.componentWillUnmount();
    assert.deepEqual(events, [down, up, 'stop']);
    assert.equal(host._esp32S040InputOwner, null);
    assert.equal(host._coupledOwner, null);
    assert.equal(host._coupledBoard, null);
    assert.equal(owner.input(down).accepted, false);
    assert.equal(owner.video(), null);
};

test('unmount releases held touch before stopping the coupled clock owner', () => {
    exerciseUnmount(unmountMethod);
});

test('the unmount regression rejects moving release after the clock owner stops', () => {
    const lateRelease = unmountMethod.replace('this.releaseEsp32S040Input();', '')
        .replace('this._coupledOwner?.stop?.();',
            'this._coupledOwner?.stop?.(); this.releaseEsp32S040Input();');
    assert.notEqual(lateRelease, unmountMethod);
    assert.throws(() => exerciseUnmount(lateRelease),
        /held touch must release before its original runner stops/);
});

test('the checked host source connects exact owner, input and live video and releases before runner destruction', () => {
    assert.ok(panelAst.program.body.length, 'the real panel JSX parses');
    assert.match(circuitSource, /esp32S040PartId=\{this\.state\.debugState\?\.esp32S040PartId \|\| null\}/);
    assert.match(circuitSource, /onEsp32S040Input=\{this\.state\.debugState\?\.onEsp32S040Input \|\| null\}/);
    assert.match(circuitSource, /video: s040\?\.video/);
    assert.match(circuitSource, /previousS040\.runner !== runner \|\| previousS040\.partId !== ownerId/);
    assert.match(circuitSource, /handleRunnerGone \(replacementBoard = null\) \{\s*this\.releaseEsp32S040Input\(\)/);
    const unmount = circuitClass.body.body.find(node => node.key?.name === 'componentWillUnmount');
    const statements = unmount.body.body;
    const releaseIndex = statements.findIndex(node => node.type === 'ExpressionStatement' &&
        node.expression.type === 'CallExpression' && node.expression.callee.type === 'MemberExpression' &&
        node.expression.callee.object.type === 'ThisExpression' &&
        node.expression.callee.property.name === 'releaseEsp32S040Input');
    assert.ok(releaseIndex >= 0, 'unmount unconditionally releases the S040 owner');
    assert.ok(statements.slice(0, releaseIndex).every(node => {
        // Invalidating pending gallery loads (a superseded Microtronic example too) and unsubscribing the
        // RF failure watcher (a board change listener, circuit-rf-status.js) touch no runner either.
        if (['this._codeExampleBench = null;', 'this.galleryArtworkRequest = null;',
            'this._galleryExampleRequest = null;', 'this._stopWatchingRf?.();',
            'this._cancelMicrotronicExample?.();']
            .includes(generate(node, {comments: false}).code)) return true;
        const call = node.expression;
        return call?.type === 'CallExpression' && call.callee.type === 'MemberExpression' &&
            call.callee.object.name === 'window' && call.callee.property.name === 'removeEventListener';
    }), 'only invalidating pending artwork and detaching window listeners may precede input release');
    assert.doesNotMatch(circuitSource, /data-no-code-indicator/);
    // The panel passes its selected S040 MCU, read from this.state directly or destructured from it.
    assert.ok(/esp32S040McuId: this\.state\.esp32S040McuId \|\| null/.test(panelSource) ||
        (/const \{[^}]*\besp32S040McuId\b[^}]*\} = this\.state;/.test(panelSource) &&
            /esp32S040McuId: esp32S040McuId \|\| null/.test(panelSource)), 'the panel passes its selected S040 MCU');
    assert.match(panelSource, /data-esp32s040-part/);
});

function mediaBootFixture ({video = false, i8086MediaIo = null} = {}) {
    const confirmation = Promise.withResolvers();
    const prompted = deferred();
    const prompts = [];
    const board = {nets: [], getNets () { return this.nets; }, getParts: () => [{kind: 'i8086'}]};
    const config = {};
    const window = {__bwMachineExtracted: {kind: 'i8086', config}};
    const methods = panelMethods.replace("import('../../lib/bw-debug/i8086-media-hardware.js')", 'loadHardware()');
    const Panel = new Function('window', 'confirmAsync', 'loadHardware', 'MICROBIT_V2_LABWIRED_BOARD',
        `return class { ${methods} }`)(window, message => {
        prompts.push(message);
        prompted.resolve();
        return confirmation.promise;
    }, async () => ({isI8086Rom: () => true, i8086CanUseBreadboard: () => true}), 'board:microbit-v2');
    const events = [];
    const images = [];
    const starts = [];
    const terminalFocus = [];
    const videoFocus = [];
    const pcFocus = [];
    const windowFocus = [];
    window.bwMirrorMachineVideo = options => videoFocus.push(options.focusController);
    const makePanel = () => {
        const panel = panelHost(Panel);
        panel.props.vm = {runtime: {circuitBoard: board}};
        panel._createRunner = async () => {
            const image = panel._bootMedia;
            images.push(image);
            const runner = {
                ...(video ? {video: () => ({})} : {}),
                i8086MediaIo,
                start: async options => {
                    starts.push(options);
                    panel.state.runner = runner;
                    panel.state.ui.phase = options?.paused ? 'paused' : 'running';
                    events.push(`start:${image.name}`);
                },
                state: () => ({phase: panel.state.ui.phase}),
                stop: () => events.push(`stop:${image.name}`),
                resume: () => events.push(`resume:${image.name}`),
                destroy: () => events.push(`destroy:${image.name}`)
            };
            return runner;
        };
        panel._mountGuestTerminal = (_runner, _ui, preferController, focusOnOpen) =>
            terminalFocus.push({preferController, focusOnOpen});
        panel._installPcController = (_runner, options) => pcFocus.push(options.focusController);
        panel._showPcController = () => windowFocus.push(true);
        return panel;
    };
    const panel = makePanel();
    const event = (name = 'old', kind = 'i8086', extra = {}) => ({detail: {
        kind, slotId: 'rom', name, bytes: Uint8Array.of(0x90), ...extra, bootCompletion: {
            resolve: () => events.push(`resolve:${name}`),
            reject: error => events.push(`reject:${name}:${error.message}`),
            cancel: () => events.push(`cancel:${name}`)
        }
    }});
    return {panel, board, config, confirmation, prompted: prompted.promise, events, images, starts, prompts,
        event, window, makePanel, terminalFocus, videoFocus, pcFocus, windowFocus};
}

for (const type of ['media', 'asm']) {
    test(`reopening a loaded ${type} ROM keeps the current pane while mounting its serial widget`, async () => {
        const f = mediaBootFixture();
        const event = type === 'asm' ? {detail: {target: 'z80', rom: Uint8Array.of(42)}} : f.event('monitor', 'z80');
        const deliver = panel => type === 'asm' ? panel._onAsmRomReady(event) : panel._onMediaLoad(event);
        f.window.__bwPendingMedia = {type, detail: event.detail};
        await deliver(f.panel);
        await deliver(f.makePanel());
        assert.deepEqual(f.terminalFocus.map(item => item.preferController), [true, false]);
        assert.deepEqual(f.images.map(image => image.keepCircuitView), [false, true]);
    });
}

test('reopening a RISC-V image preserves the selected pane and its serial widget', async () => {
    const f = mediaBootFixture();
    const event = {detail: {format: 'riscv', target: 'riscv32', image: {entry: 0}}};
    f.window.__bwPendingMedia = {type: 'asm', detail: event.detail};
    await f.panel._onAsmRomReady(event);
    await f.makePanel()._onAsmRomReady(event);
    assert.deepEqual(f.terminalFocus.map(item => item.preferController), [true, false]);
    assert.deepEqual(f.images.map(image => image.riscvImage), [event.detail.image, event.detail.image]);
});

test('reopening a video ROM restores the widget without switching panes', async () => {
    const f = mediaBootFixture({video: true});
    const widgets = [{name: 'CRT', source: 'video'}];
    const event = f.event('video', 'z80', {widgets});
    f.window.__bwPendingMedia = {type: 'media', detail: event.detail};
    await f.panel._onMediaLoad(event);
    f.panel.onStop();
    await f.makePanel()._onMediaLoad(event);

    const replacement = f.event('another video', 'z80', {widgets});
    f.window.__bwPendingMedia = {type: 'media', detail: replacement.detail};
    await f.panel._onMediaLoad(replacement);
    assert.deepEqual(f.videoFocus, [true, false, true]);
    assert.deepEqual(f.starts, [{paused: false}, {paused: true}, {paused: false}]);
});

test('reopening an 8086 display leaves the selected pane in focus', async () => {
    const f = mediaBootFixture({video: true, i8086MediaIo: {display: 'cga'}});
    const event = f.event();
    f.window.__bwPendingMedia = {type: 'media', detail: event.detail};
    const load = f.panel._onMediaLoad(event);
    await f.prompted;
    f.confirmation.resolve(false);
    await load;
    await f.makePanel()._onMediaLoad(event);
    assert.deepEqual(f.videoFocus, [false, false]);
    assert.deepEqual(f.pcFocus, [true, false]);
    assert.equal(f.windowFocus.length, 1);
});

test('a fresh ROM with Circuit view requested keeps the current pane', async () => {
    const f = mediaBootFixture({video: true});
    const event = f.event('video', 'z80', {
        keepCircuitView: true,
        widgets: [{name: 'CRT', source: 'video'}]
    });
    f.window.__bwPendingMedia = {type: 'media', detail: event.detail};
    await f.panel._onMediaLoad(event);
    assert.deepEqual(f.videoFocus, [false]);
    assert.deepEqual(f.terminalFocus, [{preferController: false, focusOnOpen: false}]);
});

for (const type of ['media', 'asm']) {
    for (const hardware of ['wired', 'virtual']) {
        test(`a stopped 8086 ${type} ROM keeps the ${hardware} choice when reopened`, async () => {
            const f = mediaBootFixture();
            const event = type === 'asm' ? {detail: {target: 'i8086', rom: Uint8Array.of(0x90)}} : f.event();
            const deliver = panel => type === 'asm' ? panel._onAsmRomReady(event) : panel._onMediaLoad(event);
            f.window.__bwPendingMedia = {type, detail: event.detail};
            const load = deliver(f.panel);
            await f.prompted;
            f.confirmation.resolve(hardware === 'wired');
            await load;
            f.panel.onStop();

            const reopened = f.makePanel();
            await deliver(reopened);
            assert.equal(f.prompts.length, 1);
            assert.deepEqual(f.starts, [{paused: false}, {paused: true}]);
            assert.deepEqual(f.images.map(image => image.i8086Hardware), [hardware, hardware]);
            assert.equal(f.images[1].wired8086Board, hardware === 'wired' ? f.board : undefined);
        });
    }
}

for (const change of ['board replacement', 'CPU removal', 'netlist edit', 'new extracted map']) {
    test(`replaying a wired 8086 ROM refuses a ${change}`, async () => {
        const f = mediaBootFixture();
        const event = f.event();
        f.window.__bwPendingMedia = {type: 'media', detail: event.detail};
        const load = f.panel._onMediaLoad(event);
        await f.prompted;
        f.confirmation.resolve(true);
        await load;
        f.panel.onStop();

        const reopened = f.makePanel();
        if (change === 'board replacement') reopened.props.vm.runtime.circuitBoard = {...f.board};
        else if (change === 'CPU removal') f.board.getParts = () => [];
        else if (change === 'netlist edit') f.board.nets = [{}];
        else f.window.__bwMachineExtracted = {kind: 'i8086', config: {}};
        await assert.rejects(reopened._onMediaLoad(event), /8086 circuit changed before boot/);
        assert.equal(f.prompts.length, 1);
        assert.equal(f.images.length, 1);
    });
}

test('a fresh 8086 load asks again even when its ROM bytes are identical', async () => {
    const f = mediaBootFixture();
    const first = f.event();
    f.window.__bwPendingMedia = {type: 'media', detail: first.detail};
    const load = f.panel._onMediaLoad(first);
    await f.prompted;
    f.confirmation.resolve(false);
    await load;

    const next = f.event('new', 'i8086', {bytes: first.detail.bytes});
    f.window.__bwPendingMedia = {type: 'media', detail: next.detail};
    await f.panel._onMediaLoad(next);
    assert.equal(f.prompts.length, 2);
    assert.deepEqual(f.starts, [{paused: false}, {paused: false}]);
});

test('reopening a running ROM does not reuse an expired launch owner or acknowledge it twice', async () => {
    const f = mediaBootFixture();
    let current = true;
    const launchControl = {isCurrent: () => current};
    const event = f.event('monitor', 'z80', {launchControl});
    f.window.__bwPendingMedia = {type: 'media', detail: event.detail};
    await f.panel._onMediaLoad(event);
    current = false;

    const reopened = f.makePanel();
    await reopened._onMediaLoad(event);
    assert.deepEqual(f.events, ['start:monitor', 'resolve:monitor', 'start:monitor']);
    assert.deepEqual(f.starts, [{paused: false}, {paused: false}]);
    assert.deepEqual(f.images.map(image => image.launchControl), [launchControl, null]);
    assert.equal(event.detail.launchControl, launchControl);
});

test('ROM attachment records the flag it started with and preserves it when reopened', async () => {
    const f = mediaBootFixture();
    const event = f.event('monitor', 'z80');
    const pending = {type: 'media', detail: event.detail};
    f.window.__bwPendingMedia = pending;
    f.panel.props.runToken = 4;
    const load = f.panel._onMediaLoad(event);
    f.panel.props.runToken = 5;
    await load;
    assert.equal(pending.lastRunToken, 4);

    const reopened = f.makePanel();
    reopened.props.runToken = 5;
    await reopened._onMediaLoad(event);
    assert.equal(pending.lastRunToken, 4);
    await reopened.onStart();
    assert.equal(pending.lastRunToken, 5);
});

test('a fresh ROM delivery still needs a current launch owner', async () => {
    const f = mediaBootFixture();
    const event = f.event('revoked', 'z80', {launchControl: {isCurrent: () => false}});
    f.window.__bwPendingMedia = {type: 'media', detail: event.detail};
    await f.panel._onMediaLoad(event);
    assert.deepEqual(f.events, ['cancel:revoked']);
    assert.deepEqual(f.starts, []);
});

test('a stopped file or preset attaches paused on a new panel without completing the original launch twice', async () => {
    const f = mediaBootFixture();
    const launchControl = {released: true};
    const event = f.event('disk', 'z80', {launchControl});
    const pending = {type: 'media', detail: event.detail};
    f.window.__bwPendingMedia = pending;
    await f.panel._onMediaLoad(event);
    assert.equal(pending.claimed, true);
    assert.deepEqual(f.starts, [{paused: false}]);
    assert.deepEqual(f.events, ['start:disk', 'resolve:disk']);
    f.panel.props.runToken = 7;
    f.panel.onStop();
    assert.equal(pending.stoppedAtRunToken, 7);

    const reopened = f.makePanel();
    await reopened._onMediaLoad({detail: event.detail});
    await reopened._onMediaLoad({detail: event.detail});
    assert.deepEqual(f.starts, [{paused: false}, {paused: true}]);
    assert.deepEqual(f.events, ['start:disk', 'resolve:disk', 'stop:disk', 'start:disk']);
    assert.equal(f.images[1].launchControl, null);
    assert.equal(event.detail.launchControl, launchControl);
    await reopened.onStart();
    assert.equal(f.events.at(-1), 'resume:disk');
    assert.equal(pending.stoppedAtRunToken, undefined);
});

test('Stop during a file boot removes the unfinished handoff', async () => {
    const f = mediaBootFixture();
    const event = f.event();
    f.window.__bwPendingMedia = {type: 'media', detail: event.detail};
    const load = f.panel._onMediaLoad(event);
    await f.prompted;
    f.panel.onStop();
    f.confirmation.resolve(true);
    await load;
    assert.equal(f.window.__bwPendingMedia, undefined);
    assert.deepEqual(f.events, ['cancel:old']);
    assert.deepEqual(f.starts, []);
});

test('retiring the selected machine cancels its open 8086 confirmation', async () => {
    const f = mediaBootFixture();
    const pending = f.panel._onMediaLoad(f.event());
    await f.prompted;
    f.panel._teardownRunner();
    f.panel.state.kind = 'z80';
    assert.deepEqual(f.events, ['cancel:old']);
    f.confirmation.resolve(true);
    await pending;
    assert.deepEqual(f.events, ['cancel:old']);
    assert.equal(f.panel.state.kind, 'z80');
    assert.equal(f.images.length, 0);
});

test('a late rejection from the old confirmation leaves newer media running', async () => {
    const f = mediaBootFixture();
    const pending = f.panel._onMediaLoad(f.event());
    await f.prompted;
    await f.panel._onMediaLoad(f.event('new', 'z80'));
    f.confirmation.reject(new Error('late dialog failure'));
    await pending;
    assert.deepEqual(f.events, ['cancel:old', 'start:new', 'resolve:new']);
    assert.equal(f.panel.state.kind, 'z80');
    assert.equal(f.panel._bootMedia.name, 'new');
});

test('an 8086 boot stops using a Code route revoked while confirmation was open', async () => {
    const f = mediaBootFixture();
    const codeRoute = {};
    f.panel.props.vm.runtime.bwCodeRunRoute = codeRoute;
    const pending = f.panel._onMediaLoad(f.event('old', 'i8086', {codeRoute}));
    await f.prompted;
    f.panel.props.vm.runtime.bwCodeRunRoute = {};
    f.confirmation.resolve(true);
    await pending;
    assert.deepEqual(f.events, ['cancel:old']);
    assert.equal(f.images.length, 0);
});

for (const choice of ['wired', 'virtual']) {
    test(`replacing the board after opening 8086 confirmation respects a ${choice} boot choice`, async () => {
        const f = mediaBootFixture();
        const pending = f.panel._onMediaLoad(f.event('old', 'i8086', {wired8086Board: f.board}));
        await f.prompted;
        f.panel.props.vm.runtime.circuitBoard = {...f.board};
        f.confirmation.resolve(choice === 'wired');
        await pending;
        if (choice === 'wired') {
            assert.deepEqual(f.events, ['reject:old:The 8086 circuit changed before boot.']);
            assert.equal(f.images.length, 0);
        } else {
            assert.deepEqual(f.events, ['start:old', 'resolve:old']);
            assert.equal(f.images[0].i8086Hardware, 'virtual');
            assert.equal(f.images[0].wired8086Board, undefined);
        }
    });
}

for (const change of ['netlist edit', 'new extracted map']) {
    test(`an in-place 8086 ${change} during confirmation prevents the old wired boot`, async () => {
        const f = mediaBootFixture();
        const pending = f.panel._onMediaLoad(f.event());
        await f.prompted;
        if (change === 'netlist edit') f.board.nets = [{}];
        else f.window.__bwMachineExtracted = {kind: 'i8086', config: {}};
        f.confirmation.resolve(true);
        await pending;
        assert.deepEqual(f.events, ['reject:old:The 8086 circuit changed before boot.']);
        assert.deepEqual(f.images, []);
    });
}

test('the confirmed wired 8086 boot pins the board checked before confirmation', async () => {
    const f = mediaBootFixture();
    const pending = f.panel._onMediaLoad(f.event());
    await f.prompted;
    f.confirmation.resolve(true);
    await pending;
    assert.deepEqual(f.events, ['start:old', 'resolve:old']);
    assert.equal(f.images[0].wired8086Board, f.board);
    assert.equal(f.panel.state.machineConfig, f.config);
});

test('the queued React update for an older media boot cannot install its selection', async () => {
    const f = mediaBootFixture();
    const commits = [];
    f.panel.setState = (patch, done) => commits.push(() => {
        Object.assign(f.panel.state, typeof patch === 'function' ? patch(f.panel.state) : patch);
        done?.();
    });
    const first = f.panel._onMediaLoad(f.event('old', 'z80'));
    const second = f.panel._onMediaLoad(f.event('new', 'i80286'));
    assert.equal(commits.length, 2);
    assert.equal(f.panel._bootMedia, undefined);
    commits.shift()();
    assert.equal(f.panel.state.kind, undefined);
    assert.equal(f.panel._bootMedia, undefined);
    commits.shift()();
    await Promise.all([first, second]);
    assert.deepEqual(f.events, ['cancel:old', 'start:new', 'resolve:new']);
    assert.equal(f.panel.state.kind, 'i80286');
});

function sketchBootFixture () {
    const panel = panelHost();
    const events = [];
    const images = [];
    panel.props.vm = {runtime: {}};
    panel._mountGuestTerminal = () => {};
    panel.mirrorRunnerDisplay = () => {};
    panel._installBlinkController = runner => events.push(`blink:${runner.image}`);
    const capturedRunner = (image, start = () => {}, state = () => ({phase: 'running'})) => ({
        image, state,
        async start () {events.push(`start:${image}`); await start();},
        destroy () {events.push(`destroy:${image}`);}
    });
    panel._createRunner = async () => {
        const image = panel._userFirmware.name;
        images.push(image);
        return capturedRunner(image);
    };
    const sketch = (name, extra = {}) => ({detail: {
        format: 'firmware', kind: 'avr8js', firmware: {name, bytes: Uint8Array.of(0x01)},
        asmBlink: {label: name}, ...extra, bootCompletion: {
            resolve: () => events.push(`resolve:${name}`),
            reject: error => events.push(`reject:${name}:${error.message}`),
            cancel: () => events.push(`cancel:${name}`)
        }
    }});
    return {panel, events, images, sketch, capturedRunner};
}

test('a compiled sketch uses its firmware and acknowledges the exact runner before React publishes it', async () => {
    const f = sketchBootFixture();
    f.panel._bootMedia = {name: 'leftover disk', bytes: Uint8Array.of(0)};
    const runner = await f.panel._onAsmRomReady(f.sketch('current'));
    assert.equal(runner.image, 'current');
    assert.equal(f.panel.state.runner, null, 'the runner is still pending publication');
    assert.equal(f.panel._bootMedia, null);
    assert.deepEqual(f.events, ['start:current', 'blink:current', 'resolve:current']);
});

test('the same sketch delivery during a queued React update starts only once', async () => {
    const f = sketchBootFixture();
    const commits = [];
    f.panel.setState = (patch, done) => commits.push(() => {
        Object.assign(f.panel.state, typeof patch === 'function' ? patch(f.panel.state) : patch);
        done?.();
    });
    const event = f.sketch('current');
    const pending = f.panel._onAsmRomReady(event);
    assert.equal(f.panel._onAsmRomReady(event), false);
    assert.equal(commits.length, 1);
    commits.shift()();
    await pending;
    assert.deepEqual(f.events, ['start:current', 'blink:current', 'resolve:current']);
});

test('a newer compiled sketch supersedes firmware and a queued target update', async () => {
    const f = sketchBootFixture();
    const commits = [];
    f.panel.setState = (patch, done) => commits.push(() => {
        Object.assign(f.panel.state, typeof patch === 'function' ? patch(f.panel.state) : patch);
        done?.();
    });
    const old = f.panel._onAsmRomReady(f.sketch('old'));
    const next = f.panel._onAsmRomReady(f.sketch('new', {kind: 'labwired', labwiredChip: 'board:microbit-v2'}));
    commits.shift()();
    assert.equal(f.panel._userFirmware, undefined);
    assert.equal(f.panel.state.kind, undefined);
    commits.shift()();
    await Promise.all([old, next]);
    assert.deepEqual(f.events, ['cancel:old', 'start:new', 'blink:new', 'resolve:new']);
    assert.equal(f.panel.state.labwiredChip, 'board:microbit-v2');
    assert.deepEqual(f.images, ['new']);
});

for (const outcome of ['success', 'failure']) {
    test(`obsolete sketch startup ${outcome} cannot acknowledge or install its Blink widget after a switch`, async () => {
        const f = sketchBootFixture();
        const gate = Promise.withResolvers();
        const entered = deferred();
        f.panel._createRunner = async () => f.capturedRunner('old', () => {
            entered.resolve();
            return gate.promise;
        });
        const old = f.panel._onAsmRomReady(f.sketch('old'));
        await entered.promise;
        f.panel._createRunner = async () => f.capturedRunner('new');
        await f.panel._onAsmRomReady(f.sketch('new'));
        if (outcome === 'failure') gate.reject(new Error('old engine failed'));
        else gate.resolve();
        assert.equal(await old, false);
        assert.equal(f.events.includes('blink:old'), false);
        assert.equal(f.events.includes('resolve:old'), false);
        assert.ok(f.events.includes('cancel:old'));
        assert.ok(f.events.includes('resolve:new'));
        assert.ok(f.events.every(event => !event.startsWith('reject:old')));
    });
}

test('a Code route change during sketch runner creation refuses startup', async () => {
    const f = sketchBootFixture();
    const route = {};
    f.panel.props.vm.runtime.bwCodeRunRoute = route;
    const engine = deferred();
    const entered = deferred();
    f.panel._createRunner = () => {entered.resolve(); return engine.promise;};
    const pending = f.panel._onAsmRomReady(f.sketch('old', {codeRoute: route}));
    await entered.promise;
    f.panel.props.vm.runtime.bwCodeRunRoute = {};
    engine.resolve(f.capturedRunner('old'));
    assert.equal(await pending, false);
    assert.deepEqual(f.events, ['cancel:old', 'destroy:old']);
});

test('the active failed sketch rejects its own completion and remains retryable', async () => {
    const f = sketchBootFixture();
    f.panel._createRunner = async () => f.capturedRunner('old', () => {throw new Error('compiler callback failed');});
    assert.equal(await f.panel._onAsmRomReady(f.sketch('old')), false);
    assert.equal(f.panel.state.ui.phase, 'error');
    assert.ok(f.events.includes('reject:old:compiler callback failed'));
    assert.equal(f.events.includes('cancel:old'), false);
    await Promise.resolve();
    f.panel._createRunner = async () => f.capturedRunner('new');
    await f.panel._onAsmRomReady(f.sketch('new'));
    assert.ok(f.events.includes('resolve:new'));
});
