import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openWired386DXBench, WIRED_386DX_LESSON} from '../overlay/scratch-gui/src/lib/bw-machines/wired-386dx.js';

const fixture = {vcc: 5, parts: [{id: 'cpu', kind: 'i80386dx_pga'}], wires: []};
const loadDocument = async () => fixture;
const benchEvent = 'bw-example-bench';

test('the 386DX Machines launcher hands the generated circuit to the bench and waits for acceptance', async () => {
    const host = new EventTarget();
    let finish;
    const controller = new AbortController();
    host.addEventListener(benchEvent, event => {
        event.preventDefault();
        const {data, exampleId, device, signal, onResult} = event.detail;
        assert.equal(data, fixture);
        assert.equal(exampleId, WIRED_386DX_LESSON);
        assert.equal(device, 'i80386');
        assert.equal(signal, controller.signal);
        assert.equal(event.detail.benchPath, undefined);
        assert.equal(event.detail.openInstruments, undefined);
        finish = onResult;
    });
    let accepted = false;
    const opening = openWired386DXBench(host, {signal: controller.signal, loadDocument});
    opening.then(result => { accepted = result; });
    await Promise.resolve();
    assert.equal(typeof finish, 'function');
    assert.equal(accepted, false);
    finish({ok: true});
    assert.equal(await opening, true);
    assert.equal(accepted, true);
});

test('superseding a lazy launch prevents bench publication', async () => {
    const host = new EventTarget();
    let received = false;
    host.addEventListener(benchEvent, () => { received = true; });
    let ready;
    const waiting = new Promise(resolve => { ready = resolve; });
    const controller = new AbortController();
    const opening = openWired386DXBench(host, {signal: controller.signal, loadDocument: () => waiting});
    controller.abort();
    ready(fixture);
    assert.equal(await opening, false);
    assert.equal(received, false);
});

test('closing Machines cancels an outstanding bench request and later replies cannot focus the bench', async () => {
    const host = new EventTarget();
    const controller = new AbortController();
    let request;
    host.addEventListener(benchEvent, event => {
        event.preventDefault();
        request = event.detail;
    });
    const opening = openWired386DXBench(host, {signal: controller.signal, loadDocument});
    await Promise.resolve();
    assert.equal(request.isCurrent(), true);
    controller.abort();
    assert.equal(await opening, false);
    assert.equal(request.isCurrent(), false);
    request.onResult({ok: true});
});

test('a replaced project and a refused circuit do not launch the 386DX lesson', async () => {
    const ignored = new EventTarget();
    assert.equal(await openWired386DXBench(ignored, {loadDocument, isCurrent: () => false}), false);
    await assert.rejects(openWired386DXBench(ignored, {loadDocument}), /Circuit example loader is unavailable/);
    const rejected = new EventTarget();
    rejected.addEventListener(benchEvent, event => {
        event.preventDefault();
        event.detail.onResult({ok: false, error: 'invalid 386DX wire'});
    });
    await assert.rejects(openWired386DXBench(rejected, {loadDocument}), /invalid 386DX wire/);
});

const overlay = path => readFileSync(new URL(`../overlay/scratch-gui/src/${path}`, import.meta.url), 'utf8');

test('the host takes Circuit ownership only after the bench acknowledges the wired lesson', () => {
    const gui = overlay('components/gui/gui.jsx');
    assert.match(gui, /onOpenWired386DX=\{async signal => \{[\s\S]*?await openWired386DXBench[\s\S]*?return false;\s+vm\.stopAll\(\);[\s\S]*?props\.onActivateTab\(CIRCUIT_TAB_INDEX\);/);
    const circuit = overlay('components/tw-pseudocode/circuit-tab.jsx');
    assert.match(circuit, /if \(!benchPath && !providedData\) return;/);
    assert.match(circuit, /this\.retireCircuitDebugger\(wired386DX\);/);
    assert.match(circuit, /createWired386DXBoard=\{this\.state\.createWired386DXBoard\}/);
});
