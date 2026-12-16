import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {readFile} from 'node:fs/promises';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import Technic from '../packages/scratch-vm/src/extensions/crispstrobe/technic/index.js';

const projectOpcodes = creator => creator.project.targets.flatMap(
    target => Object.values(target.blocks).filter(block => block.opcode.startsWith('technic_'))
);
const example = name => new URL(`../overlay/scratch-gui/examples/${name}`, import.meta.url);

const assertRadioMotion = (commands, setup) => {
    assert.deepEqual(commands.slice(0, setup.length), setup);
    assert.equal(commands.at(-1), 'HHHH');
    // The timer can wake before the deadline and repeat the same vector.
    const motion = commands.slice(setup.length, -1);
    assert.ok(motion.length > 0);
    assert.ok(motion.every(command => command === 'KHHG'));
};

test('Technic vectors with Scratch expressions round-trip between blocks and Pseudocode', () => {
    const creator = new SB3Creator();
    creator.parse('SPRITE Controller:\n  WHEN flag clicked:\n    connect technic cada via circuit\n' +
        '    technic outputs (1 + 2), 0, 0, 0, -2 for 0.1 seconds\n    stop technic motors');
    assert.deepEqual(projectOpcodes(creator).map(block => block.opcode),
        ['technic_connect', 'technic_drive', 'technic_stop']);
    assert.ok(creator.project.extensions.includes('technic'));
    const rebuilt = new SB3Creator();
    rebuilt.parse(creator.decompile());
    assert.deepEqual(projectOpcodes(rebuilt).map(block => block.opcode),
        ['technic_connect', 'technic_drive', 'technic_stop']);
    assert.deepEqual(projectOpcodes(rebuilt)[0].fields, projectOpcodes(creator)[0].fields);
});

test('ESP32-S3, classic ESP32, Uno and Pico Technic benches drive actual lights and release them', async () => {
    const {Circuit} = await loadCircuitModel(new URL('..', import.meta.url).pathname);
    for (const file of ['circuit.json', 'circuit.esp32.json', 'circuit.arduino-uno.json', 'circuit.pico.json']) {
        const data = JSON.parse(await readFile(example(`technic-handset-bridge/${file}`), 'utf8'));
        const circuit = Circuit.fromJSON(data);
        assert.equal(circuit.netlistError || '', '');
        circuit.setPower(true);
        const runtime = Object.assign(new EventEmitter(), {circuitBoard: circuit.board});
        const ext = new Technic(runtime);
        await ext.connect({PROFILE: 'cada', ROUTE: 'circuit'});
        const move = ext.drive({A: 3, E: -2, SECONDS: 1});
        await new Promise(resolve => setImmediate(resolve));
        const read = id => circuit.board.ledBrightness(id);
        circuit.advanceTo(circuit.board.timeNs + 50_000_000n);
        assert.ok(read('A-positive') > 0.01, file);
        assert.ok(read('E-negative') > 0.01, file);
        assert.ok(read('A-negative') < 0.01, file);
        runtime.emit('PROJECT_STOP_ALL');
        await move;
        circuit.advanceTo(circuit.board.timeNs + 50_000_000n);
        assert.ok(read('A-positive') < 0.01, file);
        assert.ok(read('E-negative') < 0.01, file);
    }
});

test('Stop while a bridge write is pending prevents a later moving vector', async () => {
    const calls = [];
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    const runtime = new EventEmitter();
    const ext = new Technic(runtime);
    ext.connection = {count: 4, send: async value => {
        calls.push(value);
        await pending;
    }};
    const moving = ext.drive({A: 7, SECONDS: 1});
    await new Promise(resolve => setImmediate(resolve));
    runtime.emit('PROJECT_STOP_ALL');
    release();
    await moving;
    await ext.requests;
    assert.deepEqual(calls, ['HHHH', 'HHHH']);
});

test('reseating selects a matching circuit and a pin-independent program', async () => {
    const {resolveExampleBench, exampleProgramForDevice} =
        await import('../overlay/scratch-gui/src/lib/example-bench.js');
    const catalog = JSON.parse(await readFile(example('index.json'), 'utf8'));
    for (const id of ['technic-handset-bridge', 'technic-ir-transmitter']) {
        const item = catalog.find(entry => entry.id === id);
        for (const target of item.devices) {
            assert.equal(exampleProgramForDevice(item, target), item.files.program);
            const bench = resolveExampleBench(item, target, item.authored);
            assert.equal(bench.path, item.benches[target] || item.files.circuit);
            assert.doesNotMatch(await readFile(example(item.files.program), 'utf8'), /^DEVICE|^PIN/m);
        }
    }
});

test('the IR test block round-trips and leaves its simulated emitter low', async () => {
    const creator = new SB3Creator();
    creator.parse(await readFile(example('technic-ir-transmitter/program.bw'), 'utf8'));
    const rebuilt = new SB3Creator();
    rebuilt.parse(creator.decompile());
    assert.deepEqual(projectOpcodes(rebuilt).map(block => block.opcode), ['technic_testir']);

    const {Circuit} = await loadCircuitModel(new URL('..', import.meta.url).pathname);
    for (const file of ['circuit.json', 'circuit.pico.json', 'circuit.esp32-s3.json']) {
        const data = JSON.parse(await readFile(example(`technic-ir-transmitter/${file}`), 'utf8'));
        const circuit = Circuit.fromJSON(data);
        circuit.setPower(true);
        const ext = new Technic(Object.assign(new EventEmitter(), {circuitBoard: circuit.board}));
        const pulsing = ext.testir({SECONDS: 0.05});
        await new Promise(resolve => setImmediate(resolve));
        circuit.advanceTo(circuit.board.timeNs + 50_000_000n);
        assert.ok(circuit.board.ledBrightness('emitter') > 0.01, file);
        await pulsing;
        circuit.advanceTo(circuit.board.timeNs + 50_000_000n);
        assert.ok(circuit.board.ledBrightness('emitter') < 0.01, file);
    }
});

test('continuous servo blocks round-trip and stop the mirrored rover wheels on every bench', async () => {
    const creator = new SB3Creator();
    const program = await readFile(example('servo-rover/program.bw'), 'utf8');
    creator.parse(`${program}    spin servo "left-wheel" at 25% for 0.1 seconds\n`);
    const rebuilt = new SB3Creator();
    rebuilt.parse(creator.decompile());
    assert.deepEqual(projectOpcodes(rebuilt).map(block => block.opcode), projectOpcodes(creator).map(block => block.opcode));
    assert.ok(projectOpcodes(rebuilt).some(block => block.opcode === 'technic_driverobot'));
    assert.ok(projectOpcodes(rebuilt).some(block => block.opcode === 'technic_spinservo'));

    const {circuitGalleryExample, exampleProgramForDevice, resolveExampleBench} =
        await import('../overlay/scratch-gui/src/lib/example-bench.js');
    const catalog = JSON.parse(await readFile(example('index.json'), 'utf8'));
    const rover = catalog.find(entry => entry.id === 'servo-rover');
    const gallery = circuitGalleryExample(rover);
    assert.deepEqual(gallery.targets, rover.devices);
    const {Circuit} = await loadCircuitModel(new URL('..', import.meta.url).pathname);
    for (const device of gallery.targets) {
        assert.equal(exampleProgramForDevice(rover, device), rover.files.program, device);
        const bench = resolveExampleBench(rover, device, rover.authored);
        assert.ok(bench.path && !bench.error, device);
        const data = JSON.parse(await readFile(example(bench.path), 'utf8'));
        const circuit = Circuit.fromJSON(data);
        assert.equal(circuit.netlistError || '', '', device);
        circuit.setPower(true);
        const board = circuit.board;
        const runtime = Object.assign(new EventEmitter(), {circuitBoard: board});
        const technic = new Technic(runtime);
        const drive = technic.driverobot({LEFT: 40, RIGHT: 40, SECONDS: 1});
        await new Promise(resolve => setImmediate(resolve));
        const left = board.getDeviceState('left-wheel');
        const right = board.getDeviceState('right-wheel');
        assert.deepEqual([left.speed, right.speed], [40, -40], device);
        circuit.advanceTo(board.timeNs + 500_000_000n);
        assert.ok(left.actualAngle > 0 && right.actualAngle > 180, device);
        runtime.emit('PROJECT_STOP_ALL');
        await drive;
        assert.deepEqual([left.speed, right.speed], [0, 0], device);

        const single = technic.spinservo({SERVO: 'left-wheel', SPEED: -120, SECONDS: 1});
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual([left.speed, right.speed], [-100, 0], device);
        await technic.stop();
        await single;
        assert.deepEqual([left.speed, right.speed], [0, 0], device);
    }
});

test('ESP32 extension route binds and sends a neutral motor frame through the native command', async () => {
    const calls = [];
    const savedWindow = globalThis.window;
    globalThis.window = {__TAURI__: {core: {invoke: async (method, args) => calls.push({method, ...args})}}};
    try {
        const ext = new Technic(new EventEmitter());
        await ext.connect({PROFILE: 'mk40', ROUTE: 'esp32'});
        await ext.drive({A: 3, D: -1, E: 7, SECONDS: 0.02});
        assertRadioMotion(calls.map(call => call.command), [null, 'HHHH', 'HHHH']);
        assert.ok(calls.every(call => call.method === 'technic_bridge' && call.profile === 'mk40'));
    } finally {
        if (savedWindow === undefined) delete globalThis.window;
        else globalThis.window = savedWindow;
    }
});

test('servo rover Pseudocode sends equal opposite power for a half-speed pivot and stops', async () => {
    const creator = new SB3Creator();
    creator.parse('SPRITE Rover:\n  WHEN flag clicked:\n    connect technic servo360 via esp32\n' +
        '    drive servo robot left 50% right -50% for 0.1 seconds\n');
    const [connect] = projectOpcodes(creator);
    assert.deepEqual(connect.fields, {PROFILE: ['servo360', null], ROUTE: ['esp32', null]});

    const calls = [];
    const savedWindow = globalThis.window;
    globalThis.window = {__TAURI__: {core: {invoke: async (method, args) => calls.push({method, ...args})}}};
    try {
        const ext = new Technic(new EventEmitter());
        await ext.connect({PROFILE: 'servo360', ROUTE: 'esp32'});
        await ext.driverobot({LEFT: 50, RIGHT: -50, SECONDS: 0.1});
        const commands = calls.map(call => call.command);
        assert.deepEqual(commands.slice(0, 3), [null, 'HH', 'HH']);
        assert.equal(commands.at(-1), 'HH');
        assert.deepEqual([...new Set(commands.slice(3, -1))], ['LD']);
        assert.ok(calls.every(call => call.method === 'technic_bridge' && call.profile === 'servo360'));
    } finally {
        if (savedWindow === undefined) delete globalThis.window;
        else globalThis.window = savedWindow;
    }
});

test('iPad Mould King Pseudocode round-trips and uses the native four-port advertiser', async () => {
    const creator = new SB3Creator();
    creator.parse('SPRITE Controller:\n  WHEN flag clicked:\n    connect technic mk40 via ipad\n' +
        '    technic outputs 3, 0, 0, -1, 0 for 0.02 seconds\n    stop technic motors');
    const rebuilt = new SB3Creator();
    rebuilt.parse(creator.decompile());
    const [connect] = projectOpcodes(rebuilt);
    assert.deepEqual(connect.fields, {PROFILE: ['mk40', null], ROUTE: ['ipad', null]});

    const calls = [];
    const savedWindow = globalThis.window;
    globalThis.window = {__TAURI__: {core: {invoke: async (method, args) => calls.push({method, ...args})}}};
    try {
        const ext = new Technic(new EventEmitter());
        await assert.rejects(ext.connect({PROFILE: 'cada', ROUTE: 'ipad'}), /Mould King 4\.0/);
        assert.deepEqual(calls, []);
        await ext.connect({PROFILE: 'mk40', ROUTE: 'ipad'});
        await ext.drive({A: 3, D: -1, E: 7, SECONDS: 0.02});
        assertRadioMotion(calls.map(call => call.operation ?? call.command), ['bind', 'wait', 'HHHH', 'HHHH']);
        assert.ok(calls.every(call => call.method === 'technic_ipad' && !('profile' in call)));
    } finally {
        if (savedWindow === undefined) delete globalThis.window;
        else globalThis.window = savedWindow;
    }
});

test('Stop cancels iPad radio startup before waiting for a bind', async () => {
    const calls = [];
    let releaseStart;
    const starting = new Promise(resolve => { releaseStart = resolve; });
    const savedWindow = globalThis.window;
    globalThis.window = {__TAURI__: {core: {invoke: async (method, {operation}) => {
        assert.equal(method, 'technic_ipad');
        calls.push(operation);
        if (operation === 'bind') await starting;
    }}}};
    try {
        const ext = new Technic(new EventEmitter());
        const binding = ext.connect({PROFILE: 'mk40', ROUTE: 'ipad'});
        await new Promise(resolve => setImmediate(resolve));
        const stopping = ext.stop();
        assert.deepEqual(calls, ['bind']);
        releaseStart();
        await Promise.all([binding, stopping]);
        await assert.rejects(ext.drive({A: 7, SECONDS: 1}), /Connect Technic/);
        assert.deepEqual(calls, ['bind', 'cancel']);
    } finally {
        if (savedWindow === undefined) delete globalThis.window;
        else globalThis.window = savedWindow;
    }
});

test('Stop cancels an active iPad bind before allowing the next bind', async () => {
    const calls = [];
    let rejectWait;
    let finishCancel;
    const waiting = new Promise((resolve, reject) => { rejectWait = reject; });
    const canceling = new Promise(resolve => { finishCancel = resolve; });
    const savedWindow = globalThis.window;
    globalThis.window = {__TAURI__: {core: {invoke: async (method, {operation, command}) => {
        assert.equal(method, 'technic_ipad');
        calls.push(operation ?? command);
        if (operation === 'wait' && calls.length === 2) await waiting;
        if (operation === 'cancel') {
            rejectWait(new Error('Bind canceled'));
            await canceling;
        }
    }}}};
    try {
        const ext = new Technic(new EventEmitter());
        const profile = {PROFILE: 'mk40', ROUTE: 'ipad'};
        const binding = ext.connect(profile);
        await new Promise(resolve => setImmediate(resolve));
        const stopping = ext.stop();
        const reconnecting = ext.connect(profile);
        await new Promise(resolve => setImmediate(resolve));
        assert.deepEqual(calls, ['bind', 'wait', 'cancel']);
        finishCancel();
        await Promise.all([binding, stopping, reconnecting]);
        assert.deepEqual(calls, ['bind', 'wait', 'cancel', 'bind', 'wait', 'HHHH']);
    } finally {
        if (savedWindow === undefined) delete globalThis.window;
        else globalThis.window = savedWindow;
    }
});
