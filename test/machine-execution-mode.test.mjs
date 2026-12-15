import test from 'node:test';
import assert from 'node:assert/strict';
import {fromMediaManifest, fromManifestRepo} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {openConfiguredCircuit} from '../overlay/scratch-gui/src/lib/bw-machines/machine-launch-control.js';

const manifest = {
    title: 'Address decode lesson', machine: 'i8086',
    circuit: {ref: 'circuits/address-decode'},
    slots: {rom: 'alternate.rom'}
};

const noFunctionalBoot = {
    fetcher() { assert.fail('wired lesson fetched functional boot media'); },
    dispatch() { assert.fail('wired lesson dispatched a functional boot'); }
};

test('a wired manifest retains its Circuit example through bulk import and launch', async () => {
    const {configs, errors} = fromManifestRepo({
        'lessons/address-decode/brickwright-media.json': {...manifest, executionMode: 'wired'}
    }, {baseUrl: 'https://example.test'});
    assert.deepEqual(errors, []);
    assert.equal(configs[0].executionMode, 'wired');
    const result = await runMachineConfig(configs[0], noFunctionalBoot);
    const signal = new AbortController().signal;
    let opened = 0;
    assert.equal(await openConfiguredCircuit(result, async (id, codeOnly, options) => {
        opened++;
        assert.equal(id, 'address-decode');
        assert.equal(codeOnly, false);
        assert.equal(options.signal, signal);
        assert.equal(options.requireWired, true);
        assert.equal(options.isCurrent(), true);
        return true;
    }, signal), result);
    assert.equal(opened, 1);
});

test('missing wired circuits refuse without trying bootable functional media', async () => {
    const config = fromMediaManifest({...manifest, executionMode: 'wired', circuit: undefined});
    await assert.rejects(runMachineConfig(config, noFunctionalBoot), /requires circuit.ref/);
    const result = await runMachineConfig(fromMediaManifest({...manifest, executionMode: 'wired'}),
        noFunctionalBoot);
    await assert.rejects(openConfiguredCircuit(result), /Circuit editor unavailable for address-decode/);
    await assert.rejects(openConfiguredCircuit(result, async () => false), /Could not open Circuit example address-decode/);
    const emptyId = await runMachineConfig(fromMediaManifest({...manifest, executionMode: 'wired',
        circuit: {ref: 'circuits/'}}), noFunctionalBoot);
    await assert.rejects(openConfiguredCircuit(emptyId, () => assert.fail('opened an empty ID')), /Missing Circuit example ID/);
});

test('an aborted Circuit launch cannot claim success or fall back', async () => {
    const result = await runMachineConfig(fromMediaManifest({...manifest, executionMode: 'wired'}),
        noFunctionalBoot);
    const controller = new AbortController();
    assert.equal(await openConfiguredCircuit(result, async (id, codeOnly, options) => {
        controller.abort();
        assert.equal(options.isCurrent(), false);
        return true;
    }, controller.signal), false);
    assert.equal(await openConfiguredCircuit(result, () => assert.fail('cancelled launch opened a circuit'),
        controller.signal), false);
});

test('older media manifests and explicitly functional alternatives boot the PC', async () => {
    for (const mode of [undefined, 'functional', 'auto']) {
        const input = mode === undefined ? manifest : {...manifest, executionMode: mode};
        const config = fromMediaManifest(input);
        let fetched = 0, dispatched = 0;
        const result = await runMachineConfig(config, {
            fetcher: async ref => {
                assert.equal(ref.url, 'alternate.rom');
                fetched++;
                return {bytes: Uint8Array.of(0xf4)};
            },
            dispatch: () => { dispatched++; }
        });
        assert.equal(result.mode, 'functional');
        assert.equal(fetched, 1);
        assert.equal(dispatched, 1);
    }
    const automatic = fromMediaManifest({...manifest, executionMode: 'auto', slots: {}});
    assert.equal((await runMachineConfig(automatic, noFunctionalBoot)).mode, 'wired');
});

test('invalid execution modes surface as manifest import errors', () => {
    for (const executionMode of ['wiredd', '', null]) {
        const {configs, errors} = fromManifestRepo([{...manifest, executionMode}]);
        assert.deepEqual(configs, []);
        assert.match(errors[0].error, /executionMode must be one of functional\|wired\|auto/);
    }
});
