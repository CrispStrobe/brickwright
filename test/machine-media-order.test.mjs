import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import test from 'node:test';

const panelPath = join(import.meta.dirname, '..', 'overlay', 'scratch-gui', 'src',
    'components', 'tw-pseudocode', 'debug-panel.jsx');

const extractMachineHandler = () => {
    const source = readFileSync(panelPath, 'utf8');
    const signature = '_onMachineExtracted (e) {';
    const start = source.indexOf(signature);
    const end = source.indexOf('\n    }\n\n    /** Machine Loader', start);
    assert.ok(start >= 0 && end > start, 'machine extraction handler is missing');
    const bodyStart = start + signature.length;
    // Execute the body copied from the shipped component. A hand-written mock
    // of the rule would keep passing if the component regressed again.
    // eslint-disable-next-line no-new-func
    return new Function('e', source.slice(bodyStart, end));
};

test('building machine wiring does not discard a ROM loaded by the example', () => {
    const rom = {slot: 'rom', bytes: Uint8Array.from([0xea, 0x4c, 0x00, 0x80])};
    const panel = {
        _bootMedia: rom,
        state: {kind: 'emulator'},
        _teardownRunner () { this.tornDown = true; },
        setState (next) { this.state = {...this.state, ...next}; },
    };

    extractMachineHandler().call(panel, {
        detail: {kind: 'eater6502', config: {regions: [{kind: 'rom'}]}},
    });

    assert.equal(panel._bootMedia, rom, 'the current image must survive re-extraction');
    assert.equal(panel.tornDown, true, 'the old runner must still be replaced');
    assert.equal(panel.state.kind, 'eater6502');
    assert.deepEqual(panel.state.machineConfig, {regions: [{kind: 'rom'}]});
    assert.match(panel.state.ui.message, /loaded program ready/);
});

test('a machine with no image still asks the learner to load one', () => {
    const panel = {
        _bootMedia: null,
        state: {kind: 'emulator'},
        _teardownRunner () {},
        setState (next) { this.state = {...this.state, ...next}; },
    };

    extractMachineHandler().call(panel, {
        detail: {kind: '6502', config: {regions: []}},
    });

    assert.match(panel.state.ui.message, /load a program/);
});

function firmwarePanel () {
    const source = readFileSync(panelPath, 'utf8');
    const methods = ['_beginFirmwareRead', '_openFirmwarePicker', 'onFirmwareFile', 'onFirmwareClear',
        '_teardownRunner', 'onStop', '_cancelSessionImport'];
    const authored = methods.map(name => {
        const start = source.search(new RegExp(`^    (?:async )?${name} \\(`, 'm'));
        assert.notEqual(start, -1, name);
        const end = source.indexOf('\n    }', start);
        return source.slice(start, end + 6);
    }).join('\n');
    // onStop reads two module constants that name Code-owned boards.
    const Panel = new Function('MICROBIT_V2_LABWIRED_BOARD', 'PYBADGE_UART_SIM',
        `return class { ${authored} };`)('board:microbit-v2', 'pybadge-uart-sim');
    return Object.assign(new Panel(), {
        props: {vm: {}}, state: {kind: 'avr8js', ui: {phase: 'idle'}, firmwareName: null},
        firmwareInput: {click() {}}, _runnerOwnership: {release() {}},
        _invalidateHddDownload() {}, releaseSamdButtons() {},
        tx(key) { return key; },
        setState(patch) { Object.assign(this.state, patch); }
    });
}

const selection = (name, read) => ({target: {files: [{name, arrayBuffer: read}], value: name}});
const bytes = (...values) => Uint8Array.of(...values).buffer;

test('active firmware selection loads raw and Intel HEX images through the file handler', async () => {
    const panel = firmwarePanel();
    for (const [name, contents] of [['image.bin', bytes(0x01, 0x02)], ['image.hex', bytes(0x3a, 0x31)]]) {
        panel._openFirmwarePicker();
        const event = selection(name, async () => contents);
        await panel.onFirmwareFile(event);
        assert.equal(event.target.value, '');
        assert.equal(panel.state.firmwareName, name);
        if (name.endsWith('.hex')) assert.equal(panel._userFirmware.text, ':1');
        else assert.deepEqual(panel._userFirmware.bytes, new Uint8Array(contents));
    }
});

test('a firmware picker opened for another machine never reads the selected file', async () => {
    const panel = firmwarePanel();
    panel._openFirmwarePicker();
    panel.state.kind = 'z80';
    await panel.onFirmwareFile(selection('old.bin', () => assert.fail('obsolete picker read the file')));
    assert.equal(panel.state.firmwareName, null);
});

for (const [label, change] of [
    ['Stop', panel => panel.onStop()],
    ['runner teardown', panel => panel._teardownRunner()],
    ['firmware clear', panel => panel.onFirmwareClear()],
    ['replacement VM', panel => { panel.props.vm = {}; }],
    ['new Run', panel => { panel.state.ui = {phase: 'running'}; }]
]) {
    test(`firmware read completing after ${label} is discarded`, async () => {
        const panel = firmwarePanel();
        let finish;
        const reading = panel.onFirmwareFile(selection('late.bin', () => new Promise(resolve => {finish = resolve;})));
        change(panel);
        finish(bytes(1));
        await reading;
        assert.equal(panel.state.firmwareName, null);
    });
}

test('an older firmware read cannot replace the most recent selection or report a stale error', async () => {
    const panel = firmwarePanel();
    let fail;
    const pending = panel.onFirmwareFile(selection('old.bin', () => new Promise((resolve, reject) => {fail = reject;})));
    await panel.onFirmwareFile(selection('new.bin', async () => bytes(2)));
    fail(new Error('file disappeared'));
    await pending;
    assert.equal(panel.state.firmwareName, 'new.bin');
    assert.equal(panel.state.ui.phase, 'idle');
});

test('binary firmware can begin with a colon and supersedes the older boot media', async () => {
    const panel = firmwarePanel();
    panel._bootMedia = {kind: 'z80'};
    panel._codeFirmware = true;
    const firmware = bytes(0x3a, 0x89, 0x00);
    await panel.onFirmwareFile(selection('firmware.bin', async () => firmware));
    assert.deepEqual(panel._userFirmware, {name: 'firmware.bin', bytes: new Uint8Array(firmware), text: null});
    assert.equal(panel._bootMedia, null);
    assert.equal(panel._codeFirmware, false);
});

for (const [name, content, status] of [
    ['empty.bin', bytes(), 'emptyFirmware'],
    ['text.hex', bytes(0x33, 0x88), 'invalidHexFirmware']
]) {
    test(`rejecting ${name} preserves the already loaded firmware`, async () => {
        const panel = firmwarePanel();
        await panel.onFirmwareFile(selection('existing.hex', async () => bytes(0x3a, 0x31)));
        const previous = panel._userFirmware;
        await panel.onFirmwareFile(selection(name, async () => content));
        assert.equal(panel._userFirmware, previous);
        assert.equal(panel.state.firmwareName, 'existing.hex');
        assert.equal(panel.state.ui.message, status);
    });
}

test('firmware selected after a target-chip change cannot read into the previous picker owner', async () => {
    const panel = firmwarePanel();
    panel.state.kind = 'labwired';
    panel.state.labwiredChip = 'old';
    panel._openFirmwarePicker();
    panel.state.labwiredChip = 'new';
    await panel.onFirmwareFile(selection('late.elf', () => assert.fail('superseded firmware was read')));
    assert.equal(panel.state.firmwareName, null);
});

test('a cancelled OS picker releases its firmware read without clearing loaded media', async () => {
    const panel = firmwarePanel();
    panel._userFirmware = {name: 'keep.hex'};
    panel._openFirmwarePicker();
    await panel.onFirmwareFile({target: {files: [], value: ''}});
    assert.equal(panel._firmwareRead, null);
    assert.equal(panel._userFirmware.name, 'keep.hex');
});
