// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {handleMcpRequest, validateSpiceFallback} from '../scripts/crispwright-mcp.mjs';
import {
    Esp32SimBridge,
    DEFAULT_ESP32SIM_WASM_URL,
    loadDefaultEsp32SimWasm,
    BT_TX_TAG,
    BT_RX_TAG,
    BREDR_HANDLE_MIN,
    LE_HANDLE_MIN,
    L2CAP_CID_ATT,
    MOULD_KING_COMPANY_ID,
    BRICKWRIGHT_NUS,
    encodeMouldKingAdv,
    decodeMouldKingAdv,
    parseBtAddr,
    formatBtAddr
} from '../overlay/scratch-gui/src/lib/esp32sim-bridge.js';

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)));

// ---------------------------------------------------------------------------
// Minimal Wasm binary builders (App-Store-safe non-JIT vs forbidden JIT test)
// ---------------------------------------------------------------------------

function encodeUleb128 (val) {
    const out = [];
    let v = val >>> 0;
    do {
        let byte = v & 0x7f;
        v >>>= 7;
        if (v !== 0) byte |= 0x80;
        out.push(byte);
    } while (v !== 0);
    return out;
}

function wasmSection (id, payload) {
    return [id, ...encodeUleb128(payload.length), ...payload];
}

function wasmStr (s) {
    const bytes = [...new TextEncoder().encode(s)];
    return [...encodeUleb128(bytes.length), ...bytes];
}

/** Build a tiny valid Wasm module importing `env.<importName>(i32, i32) -> ()` and exporting `memory`. */
function buildMinimalImportWasm (importName) {
    // Type section: 1 func type (i32, i32) -> ()
    const typeSec = wasmSection(1, [1, 0x60, 2, 0x7f, 0x7f, 0]);
    // Import section: 1 func import env.<importName> with type 0
    const importSec = wasmSection(2, [1, ...wasmStr('env'), ...wasmStr(importName), 0x00, 0]);
    // Memory section: 1 memory min=1 page
    const memSec = wasmSection(5, [1, 0x00, 1]);
    // Export section: export "memory" -> memory 0
    const exportSec = wasmSection(7, [1, ...wasmStr('memory'), 0x02, 0]);
    return Uint8Array.from([
        0x00, 0x61, 0x73, 0x6d, // \0asm
        0x01, 0x00, 0x00, 0x00, // version 1
        ...typeSec,
        ...importSec,
        ...memSec,
        ...exportSec
    ]);
}

// ---------------------------------------------------------------------------
// Mock esp32sim Wasm export table backed by real WebAssembly.Memory
// ---------------------------------------------------------------------------

function createMockEsp32SimWasm () {
    const memory = new WebAssembly.Memory({initial: 4});
    let nextAlloc = 1024;
    const alloc = size => {
        const ptr = nextAlloc;
        nextAlloc = (nextAlloc + Math.max(8, size) + 7) & ~7;
        return ptr;
    };

    const state = {
        emuPtr: 0,
        boardEnabled: false,
        btBridgeEnabled: false,
        bleVirtualLoaded: false,
        booted: false,
        deleted: false,
        loadedSegments: [],
        runCalls: [],
        gpioInputs: new Map(),
        adcInputs: new Map(),
        uartRxQueue: [],
        spiRxQueue: [],
        injectedBtFrames: [],
        // Queues populated by tests to simulate SoC outputs on next step/drain
        pendingBtTx: [],
        takenBtTx: [],
        pendingGpioBytes: new Uint8Array(0),
        pendingRmtBytes: new Uint8Array(0),
        pendingUartTxBytes: new Uint8Array(0),
        pendingSpiBytes: new Uint8Array(0),
        gpioBufPtr: 0,
        rmtBufPtr: 0,
        uartBufPtr: 0,
        spiBufPtr: 0
    };

    const writeScratch = bytes => {
        const ptr = alloc(bytes.length);
        new Uint8Array(memory.buffer, ptr, bytes.length).set(bytes);
        return ptr;
    };

    const exports = {
        memory,
        esp32sim_alloc: size => alloc(size),
        esp32sim_free: () => {},
        esp32sim_new: () => {
            state.emuPtr = 42;
            return state.emuPtr;
        },
        esp32sim_delete: e => {
            if (e === state.emuPtr) state.deleted = true;
        },
        esp32sim_bw_board_enable: e => {
            if (e !== state.emuPtr || state.booted) return 1;
            state.boardEnabled = true;
            return 0;
        },
        esp32sim_load: (e, offset, ptr, len, kind) => {
            if (e !== state.emuPtr) return 1;
            const copy = new Uint8Array(memory.buffer, ptr, len).slice();
            state.loadedSegments.push({offset, kind, bytes: copy});
            return 0;
        },
        esp32sim_ble_virtual: (e, ptr, len) => {
            if (e !== state.emuPtr || len <= 0) return 1;
            state.bleVirtualLoaded = true;
            return 0;
        },
        esp32sim_bt_bridge_enable: (e, enabled) => {
            if (e !== state.emuPtr) return 1;
            state.btBridgeEnabled = enabled !== 0;
            return 0;
        },
        esp32sim_boot: e => {
            if (e !== state.emuPtr) return 1;
            state.booted = true;
            return 0;
        },
        esp32sim_run: (e, cycles, unixMs) => {
            if (e !== state.emuPtr) return 1;
            state.runCalls.push({cycles, unixMs});
            return 0;
        },
        esp32sim_bt_take: e => {
            if (e !== state.emuPtr) return 0;
            state.takenBtTx = state.pendingBtTx.map(raw => ({
                ptr: writeScratch(raw),
                len: raw.length
            }));
            state.pendingBtTx = [];
            return state.takenBtTx.length;
        },
        esp32sim_bt_ptr: (e, idx) => (e === state.emuPtr && state.takenBtTx[idx] ? state.takenBtTx[idx].ptr : 0),
        esp32sim_bt_len: (e, idx) => (e === state.emuPtr && state.takenBtTx[idx] ? state.takenBtTx[idx].len : 0),
        esp32sim_bt_inject: (e, ptr, len) => {
            if (e !== state.emuPtr || len <= 0) return 1;
            state.injectedBtFrames.push(new Uint8Array(memory.buffer, ptr, len).slice());
            return 0;
        },
        esp32sim_bw_gpio_set: (e, pin, level) => {
            if (e !== state.emuPtr) return 1;
            state.gpioInputs.set(pin, level ? 1 : 0);
            return 0;
        },
        esp32sim_bw_gpio_take: e => {
            if (e !== state.emuPtr || state.pendingGpioBytes.length === 0) return 0;
            state.gpioBufPtr = writeScratch(state.pendingGpioBytes);
            const len = state.pendingGpioBytes.length;
            state.pendingGpioBytes = new Uint8Array(0);
            return len;
        },
        esp32sim_bw_gpio_ptr: () => state.gpioBufPtr,
        esp32sim_bw_adc_set: (e, pin, raw) => {
            if (e !== state.emuPtr) return 1;
            state.adcInputs.set(pin, raw);
            return 0;
        },
        esp32sim_bw_rmt_take: e => {
            if (e !== state.emuPtr || state.pendingRmtBytes.length === 0) return 0;
            state.rmtBufPtr = writeScratch(state.pendingRmtBytes);
            const len = state.pendingRmtBytes.length;
            state.pendingRmtBytes = new Uint8Array(0);
            return len;
        },
        esp32sim_bw_rmt_ptr: () => state.rmtBufPtr,
        esp32sim_bw_uart_rx: (e, port, ptr, len) => {
            if (e !== state.emuPtr) return 1;
            state.uartRxQueue.push({port, bytes: new Uint8Array(memory.buffer, ptr, len).slice()});
            return 0;
        },
        esp32sim_bw_uart_tx_take: e => {
            if (e !== state.emuPtr || state.pendingUartTxBytes.length === 0) return 0;
            state.uartBufPtr = writeScratch(state.pendingUartTxBytes);
            const len = state.pendingUartTxBytes.length;
            state.pendingUartTxBytes = new Uint8Array(0);
            return len;
        },
        esp32sim_bw_uart_tx_ptr: () => state.uartBufPtr,
        esp32sim_bw_spi_rx: (e, ptr, len) => {
            if (e !== state.emuPtr) return 1;
            state.spiRxQueue.push(new Uint8Array(memory.buffer, ptr, len).slice());
            return 0;
        },
        esp32sim_bw_spi_take: e => {
            if (e !== state.emuPtr || state.pendingSpiBytes.length === 0) return 0;
            state.spiBufPtr = writeScratch(state.pendingSpiBytes);
            const len = state.pendingSpiBytes.length;
            state.pendingSpiBytes = new Uint8Array(0);
            return len;
        },
        esp32sim_bw_spi_ptr: () => state.spiBufPtr
    };

    return {exports, state};
}

/** Minimal in-memory `air.js`-compatible bus for multi-peer tests. */
function createMockAirBus () {
    const spaces = new Map();
    const joinAir = (space, member) => {
        if (!spaces.has(space)) spaces.set(space, new Set());
        const entry = {space, ...member};
        spaces.get(space).add(entry);
        return entry;
    };
    const leaveAir = entry => {
        const set = spaces.get(entry?.space);
        if (set) set.delete(entry);
    };
    const airSend = (sender, pkt, toAddr = null) => {
        const set = spaces.get(sender?.space);
        if (!set) return 0;
        let delivered = 0;
        const fromAddr = typeof sender.addr === 'function' ? sender.addr() : '';
        for (const peer of set) {
            if (peer === sender) continue;
            const peerAddr = typeof peer.addr === 'function' ? peer.addr() : '';
            if (toAddr && peerAddr !== toAddr) continue;
            peer.deliver(pkt, fromAddr);
            delivered++;
        }
        return delivered;
    };
    return {joinAir, leaveAir, airSend, spaces};
}

// ---------------------------------------------------------------------------
// 1. SPICE-PARITY-UI-MCP tests (`scripts/crispwright-mcp.mjs`)
// ---------------------------------------------------------------------------

test('crispwright-mcp advertises spice_validate, spice_simulate, and spice_measure alongside existing tools', () => {
    const list = handleMcpRequest({jsonrpc: '2.0', id: 10, method: 'tools/list'});
    const names = list.result.tools.map(t => t.name);
    for (const expected of [
        'list_runtime_packages',
        'list_vendor_pins',
        'query_language_device_matrix',
        'check_distribution_policy',
        'spice_validate',
        'spice_simulate',
        'spice_measure'
    ]) {
        assert.ok(names.includes(expected), `Missing MCP tool: ${expected}`);
    }
});

test('spice_validate fallback validates good decks and catches ground, loop, floating, and syntax issues', () => {
    const callValidate = netlist => {
        const res = handleMcpRequest(
            {jsonrpc: '2.0', id: 11, method: 'tools/call', params: {name: 'spice_validate', arguments: {netlist}}},
            {spiceEngine: null}
        );
        return JSON.parse(res.result.content[0].text);
    };

    // Valid RC lowpass deck
    const good = callValidate([
        'RC Lowpass',
        'V1 in 0 5',
        'R1 in out 1k',
        'C1 out 0 1u',
        '.tran 10u 5m',
        '.end'
    ].join('\n'));
    assert.equal(good.valid, true);
    assert.equal(good.diagnostics.length, 0);

    // Missing ground
    const noGnd = callValidate('V1 in ref 5\nR1 in ref 1k\n.end');
    assert.equal(noGnd.valid, false);
    assert.ok(noGnd.diagnostics.some(d => d.code === 'MISSING_GROUND' && d.severity === 'error' && Array.isArray(d.nodeIds) && Array.isArray(d.elementIds)));

    // Voltage-source loop
    const vLoop = callValidate('V1 a 0 5\nV2 a 0 3\nR1 a 0 1k\n.end');
    assert.equal(vLoop.valid, false);
    const loopDiag = vLoop.diagnostics.find(d => d.code === 'VOLTAGE_SOURCE_LOOP');
    assert.ok(loopDiag);
    assert.equal(loopDiag.severity, 'error');
    assert.deepEqual(loopDiag.elementIds, ['V2']);
    assert.ok(loopDiag.nodeIds.includes('a') && loopDiag.nodeIds.includes('0'));

    // Inductor + voltage source DC loop
    const vlLoop = callValidate('V1 a 0 5\nL1 a 0 10m\n.end');
    assert.equal(vlLoop.valid, false);
    assert.ok(vlLoop.diagnostics.some(d => d.code === 'INDUCTOR_VOLTAGE_LOOP'));

    // Floating node warning (still valid)
    const floating = callValidate('V1 in 0 5\nR1 in dangle 1k\n.end');
    assert.equal(floating.valid, true);
    assert.ok(floating.diagnostics.some(d => d.code === 'FLOATING_NODE' && d.severity === 'warning' && d.nodeIds.includes('dangle')));

    // Direct helper check for syntax error & unclosed subckt
    const badSyntax = validateSpiceFallback('.subckt foo a b\nR1 a b 1k\n');
    assert.equal(badSyntax.valid, false);
    assert.ok(badSyntax.diagnostics.some(d => d.code === 'UNCLOSED_SUBCKT'));
});

test('spice_simulate returns SPICE_ENGINE_UPGRADE_REQUIRED cleanly when engine unavailable and runs when available', async () => {
    const deck = 'Divider\nV1 in 0 10\nR1 in out 1k\nR2 out 0 1k\n.op\n.end';

    // Without bw-board/spice-sim: must NOT fabricate a 0!
    const fallbackRes = await handleMcpRequest(
        {jsonrpc: '2.0', id: 20, method: 'tools/call', params: {name: 'spice_simulate', arguments: {netlist: deck}}},
        {spiceEngine: null}
    );
    const fallbackPayload = JSON.parse(fallbackRes.result.content[0].text);
    assert.equal(fallbackPayload.ok, false);
    assert.equal(fallbackPayload.reason, 'SPICE_ENGINE_UPGRADE_REQUIRED');
    assert.equal(fallbackPayload.op, undefined);
    assert.equal(fallbackPayload.validation.valid, true);

    // With local bw-board/spice-sim-compatible engine
    const mockEngine = {
        validateSpiceNetlist: () => ({valid: true, diagnostics: []}),
        simulateSpice: async (_netlist, opts) => ({
            op: {nodeVoltages: {in: 10, out: 5}, branchCurrents: {V1: -0.005}, converged: true},
            dc: null,
            tran: {
                times: [0, 1e-3, 2e-3, 3e-3, 4e-3, 5e-3],
                waveforms: {out: [0, 2, 3.5, 4.3, 4.8, 5.0]}
            },
            ac: null,
            measures: {},
            seenOpts: opts
        })
    };

    const simRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 21,
            method: 'tools/call',
            params: {
                name: 'spice_simulate',
                arguments: {netlist: deck, options: {integrationMethod: 'gear2', maxPoints: 3}}
            }
        },
        {spiceEngine: mockEngine}
    );
    const simPayload = JSON.parse(simRes.result.content[0].text);
    assert.equal(simPayload.ok, true);
    assert.equal(simPayload.engine, 'bw-board/spice-sim');
    assert.equal(simPayload.op.nodeVoltages.out, 5);
    assert.ok(simPayload.tran.times.length <= 3);
    assert.equal(simPayload.tran.times[simPayload.tran.times.length - 1], 5e-3);
});

test('spice_measure returns structured upgrade notice without engine and evaluates .measure queries with engine', async () => {
    const deck = 'RC\nV1 in 0 5\nR1 in out 1k\nC1 out 0 1u\n.tran 10u 5m\n.end';
    const extraMeasures = ['tran v_peak MAX v(out)', '.measure tran v_avg AVG v(out)'];

    // Without engine: no fabricated 0s
    const noEng = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 30,
            method: 'tools/call',
            params: {name: 'spice_measure', arguments: {netlist: deck, measures: extraMeasures}}
        },
        {spiceEngine: null}
    );
    const noEngPayload = JSON.parse(noEng.result.content[0].text);
    assert.equal(noEngPayload.ok, false);
    assert.equal(noEngPayload.reason, 'SPICE_ENGINE_UPGRADE_REQUIRED');
    assert.equal(noEngPayload.requestedMeasures.length, 2);

    // With engine: verifies extra .measure lines were merged before .end
    let seenNetlist = '';
    const mockEngine = {
        validateSpiceNetlist: () => ({valid: true, diagnostics: []}),
        simulateSpice: async netlist => {
            seenNetlist = netlist;
            return {
                measures: {
                    v_peak: {value: 4.966, ok: true, analysis: 'tran'},
                    v_avg: {value: 4.012, ok: true, analysis: 'tran'}
                }
            };
        }
    };
    const measRes = await handleMcpRequest(
        {
            jsonrpc: '2.0',
            id: 31,
            method: 'tools/call',
            params: {name: 'spice_measure', arguments: {netlist: deck, measures: extraMeasures}}
        },
        {spiceEngine: mockEngine}
    );
    const measPayload = JSON.parse(measRes.result.content[0].text);
    assert.equal(measPayload.ok, true);
    assert.equal(measPayload.measures.v_peak.value, 4.966);
    assert.equal(measPayload.measures.v_avg.value, 4.012);
    assert.ok(seenNetlist.indexOf('.measure tran v_peak') < seenNetlist.indexOf('.end'));
});

// ---------------------------------------------------------------------------
// 2. ESP32-WIFI-BT-UI bridge tests (`overlay/scratch-gui/src/lib/esp32sim-bridge.js`)
// ---------------------------------------------------------------------------

test('Esp32SimBridge enforces App-Store-safe non-JIT Wasm imports (allows env.host_log, rejects JIT)', async () => {
    const safeWasm = buildMinimalImportWasm('host_log');
    const bridge = new Esp32SimBridge();
    await bridge.loadWasm(safeWasm);
    assert.ok(bridge.wasm.memory instanceof WebAssembly.Memory);
    bridge.dispose();

    const jitWasm = buildMinimalImportWasm('host_jit_compile');
    const jitBridge = new Esp32SimBridge();
    await assert.rejects(() => jitBridge.loadWasm(jitWasm), /Forbidden JIT Wasm import/);
});

test('Esp32SimBridge bridges BLE Adv 0xFFF0 Mould King, BLE GATT NUS, Classic BT RFCOMM, and GPIO/ADC/UART/RMT/SPI', async () => {
    const {exports, state} = createMockEsp32SimWasm();
    const airBus = createMockAirBus();
    const receivedAdv = [];
    const receivedGatt = [];
    const receivedRfcomm = [];

    // Virtual Mould King receiver on ble:adv
    const mkPeer = airBus.joinAir('ble:adv:test', {
        addr: () => 'AA:BB:CC:00:00:01',
        deliver: pkt => receivedAdv.push(pkt)
    });

    // Virtual Brickwright NUS peripheral on ble:gatt
    const nusAddr = 'B0:01:02:03:04:05';
    const nusPeer = airBus.joinAir('ble:gatt:test', {
        addr: () => nusAddr,
        deliver: pkt => receivedGatt.push(pkt)
    });

    // Virtual EV3 Classic BT RFCOMM brick on btc:rfcomm
    const ev3Addr = '00:16:53:44:55:66';
    const ev3Peer = airBus.joinAir('btc:rfcomm:test', {
        addr: () => ev3Addr,
        deliver: pkt => receivedRfcomm.push(pkt)
    });

    const bridge = new Esp32SimBridge({
        addr: '02:53:49:00:00:01',
        band: 'test',
        airBus
    });

    await bridge.loadWasm(exports);
    assert.equal(state.boardEnabled, true);

    bridge.loadFirmware({
        app: Uint8Array.from([0xe9, 0x01, 0x02, 0x03]),
        elf: Uint8Array.from([0x7f, 0x45, 0x4c, 0x46])
    });
    assert.equal(state.booted, true);
    assert.equal(state.bleVirtualLoaded, true);
    assert.equal(state.btBridgeEnabled, true);
    assert.equal(state.loadedSegments.length, 1);

    // 1) BLE Adv 0xFFF0 Mould King 4.0 frame from ESP32 -> airBus
    const mkAdv = encodeMouldKingAdv({version: '4.0', channels: {A: 1.0, B: -1.0, C: 0, D: 0.5}});
    const txAdvFrame = new Uint8Array(3 + mkAdv.length);
    txAdvFrame[0] = BT_TX_TAG.BLE_ADV;
    txAdvFrame[1] = mkAdv.length;
    txAdvFrame.set(mkAdv, 2);
    txAdvFrame[2 + mkAdv.length] = 0;

    // 2) BLE GATT NUS connection + ATT Write on handle 0x0001
    const nusAddrBytes = parseBtAddr(nusAddr);
    const txBleConn = new Uint8Array(11);
    txBleConn[0] = BT_TX_TAG.BLE_CONNECTED;
    txBleConn[1] = LE_HANDLE_MIN & 0xff;
    txBleConn[2] = (LE_HANDLE_MIN >> 8) & 0xff;
    txBleConn[3] = 0;
    txBleConn.set(nusAddrBytes, 4);
    txBleConn[10] = 1; // guest_central

    const nusWritePdu = Uint8Array.from([0x52, 0x03, 0x00, 0x48, 0x49]); // ATT Write Cmd "HI"
    const txBleData = new Uint8Array(5 + nusWritePdu.length);
    txBleData[0] = BT_TX_TAG.BLE_DATA;
    txBleData[1] = LE_HANDLE_MIN & 0xff;
    txBleData[3] = L2CAP_CID_ATT & 0xff;
    txBleData.set(nusWritePdu, 5);

    // 3) Classic BT BR/EDR RFCOMM (EV3 on handle 0x0080)
    const ev3AddrBytes = parseBtAddr(ev3Addr);
    const txBredrConn = new Uint8Array(10);
    txBredrConn[0] = BT_TX_TAG.BREDR_CONNECTED;
    txBredrConn[1] = BREDR_HANDLE_MIN & 0xff;
    txBredrConn[2] = (BREDR_HANDLE_MIN >> 8) & 0xff;
    txBredrConn.set(ev3AddrBytes, 3);
    txBredrConn[9] = 1;

    const ev3DirectCmd = Uint8Array.from([0x07, 0x00, 0x01, 0x00, 0x00, 0x00, 0x00, 0x94, 0x01]);
    const txBredrAcl = new Uint8Array(5 + ev3DirectCmd.length);
    txBredrAcl[0] = BT_TX_TAG.BREDR_ACL;
    txBredrAcl[1] = BREDR_HANDLE_MIN & 0xff;
    txBredrAcl[3] = 0x40; // RFCOMM L2CAP dynamic CID
    txBredrAcl.set(ev3DirectCmd, 5);

    state.pendingBtTx.push(txAdvFrame, txBleConn, txBleData, txBredrConn, txBredrAcl);

    // 4) Breadboard outputs: GPIO pin 2 HIGH (12 bytes), UART0 'A' (16 bytes), RMT pin 18 (9 bytes)
    const gpioRec = new Uint8Array(12);
    gpioRec[0] = 100; // cycle = 100
    gpioRec[8] = 2;   // pin 2
    gpioRec[9] = 1;   // HIGH
    state.pendingGpioBytes = gpioRec;

    const uartRec = new Uint8Array(16);
    uartRec[8] = 0x00; uartRec[9] = 0xc2; uartRec[10] = 0x01; // 115200 baud
    uartRec[12] = 0;    // UART0
    uartRec[13] = 0x41; // 'A'
    state.pendingUartTxBytes = uartRec;

    const rmtRec = Uint8Array.from([18, 0, 24, 0, 3, 0, 0x00, 0xff, 0x00]); // WS2812 green
    state.pendingRmtBytes = rmtRec;

    // 5) Drive breadboard inputs: GPIO pin 4 HIGH, ADC pin 34 = 2048
    assert.equal(bridge.setPinInput(4, 1, 'digital'), true);
    assert.equal(bridge.setPinInput(34, 2048, 'adc'), true);
    assert.equal(state.gpioInputs.get(4), 1);
    assert.equal(state.adcInputs.get(34), 2048);

    // Step one simulation slice
    const slice = bridge.step(240000, 1700000000000);
    assert.equal(slice.btFrames.length, 5);
    assert.equal(slice.gpioEvents.length, 1);
    assert.equal(slice.gpioEvents[0].pin, 2);
    assert.equal(slice.gpioEvents[0].level, 1);
    assert.equal(slice.uartTx.length, 1);
    assert.equal(slice.uartTx[0].byte, 0x41);
    assert.equal(slice.rmtFrames.length, 1);
    assert.equal(slice.rmtFrames[0].pin, 18);

    // Verify pin state snapshot
    assert.equal(bridge.getPinState(2).digital, 1);
    assert.equal(bridge.getPinState(4).digital, 1);
    assert.equal(bridge.getPinState(34).adcRaw, 2048);
    assert.deepEqual(bridge.getPinState().uart[0], Uint8Array.from([0x41]));

    // Verify Mould King 0xFFF0 decoded on ble:adv
    assert.equal(receivedAdv.length, 1);
    const decodedMk = decodeMouldKingAdv(receivedAdv[0].adv);
    assert.equal(decodedMk.companyId, MOULD_KING_COMPANY_ID);
    assert.equal(decodedMk.version, '4.0');
    assert.equal(decodedMk.channels.A, 1);
    assert.equal(decodedMk.channels.B, -1);

    // Verify BLE GATT NUS peer received connect + ATT PDU
    assert.equal(BRICKWRIGHT_NUS.SERVICE_UUID, '6e400001-b5a3-f393-e0a9-e50e24dcca9e');
    assert.equal(receivedGatt.length, 2);
    assert.equal(receivedGatt[0].type, 'gatt-connect');
    assert.deepEqual(receivedGatt[1].pdu, nusWritePdu);

    // Verify EV3 Classic BT RFCOMM peer received connect + ACL PDU
    assert.equal(receivedRfcomm.length, 2);
    assert.equal(receivedRfcomm[0].type, 'bredr-connect');
    assert.equal(receivedRfcomm[1].handle, BREDR_HANDLE_MIN);
    assert.deepEqual(receivedRfcomm[1].pdu, ev3DirectCmd);

    // Verify inbound reply from EV3 peer -> airBus -> esp32sim_bt_inject
    const ev3Reply = Uint8Array.from([0x03, 0x00, 0x01, 0x00, 0x02]);
    airBus.airSend(ev3Peer, {
        type: 'bredr-l2cap',
        handle: BREDR_HANDLE_MIN,
        cid: 0x40,
        pdu: ev3Reply
    }, bridge.localAddr);
    assert.equal(state.injectedBtFrames.length, 1);
    assert.equal(state.injectedBtFrames[0][0], BT_RX_TAG.BREDR_ACL);
    assert.deepEqual(state.injectedBtFrames[0].slice(5), ev3Reply);

    // Verify direct injectBtFrame for NUS notification
    const okInject = bridge.injectBtFrame({
        tag: BT_RX_TAG.BLE_DATA,
        handle: LE_HANDLE_MIN,
        cid: L2CAP_CID_ATT,
        pdu: Uint8Array.from([0x1b, 0x05, 0x00, 0x4f, 0x4b])
    });
    assert.equal(okInject, true);
    assert.equal(state.injectedBtFrames.length, 2);
    assert.equal(state.injectedBtFrames[1][0], BT_RX_TAG.BLE_DATA);

    // Verify address round-trip helper
    assert.equal(formatBtAddr(parseBtAddr(ev3Addr)), ev3Addr);

    // Clean disposal
    airBus.leaveAir(mkPeer);
    airBus.leaveAir(nusPeer);
    airBus.leaveAir(ev3Peer);
    bridge.dispose();
    assert.equal(state.deleted, true);
    bridge.dispose(); // idempotent
});

test('bundled zero-JIT esp32sim.wasm has only env.host_log import and live esp32sim_bt_* / esp32sim_bw_* exports', async () => {
    assert.equal(DEFAULT_ESP32SIM_WASM_URL, 'static/esp32sim/esp32sim.wasm');

    const wasmPath = join(ROOT, 'overlay/scratch-gui', DEFAULT_ESP32SIM_WASM_URL);
    const provenancePath = join(ROOT, 'overlay/scratch-gui/static/esp32sim/provenance.json');
    const wasmBytes = readFileSync(wasmPath);
    const provenance = JSON.parse(readFileSync(provenancePath, 'utf8'));

    assert.equal(provenance.repo, 'CrispStrobe/esp32sim');
    assert.equal(provenance.license, 'MIT');
    assert.match(provenance.commit, /^[0-9a-f]{40}$/);
    assert.equal(provenance.bytes, wasmBytes.length);
    assert.equal(
        createHash('sha256').update(wasmBytes).digest('hex'),
        provenance.sha256
    );

    // Strictly verify zero JIT host imports (App Store compliant)
    const mod = new WebAssembly.Module(wasmBytes);
    const imports = WebAssembly.Module.imports(mod);
    assert.deepEqual(imports, [{module: 'env', name: 'host_log', kind: 'function'}]);

    // Instantiate the real Wasm module through loadDefaultEsp32SimWasm / Esp32SimBridge
    const bridge = await loadDefaultEsp32SimWasm({
        loadBytes: relUrl => {
            assert.equal(relUrl, DEFAULT_ESP32SIM_WASM_URL);
            return wasmBytes;
        }
    });

    assert.ok(bridge.emuPtr !== 0, 'expected non-zero esp32sim emulator handle');
    assert.equal(bridge.boardEnabled, true, 'expected esp32sim_bw_board_enable to succeed');
    assert.ok(bridge.wasm.memory instanceof WebAssembly.Memory);

    const expectedBtExports = [
        'esp32sim_bt_bridge_enable',
        'esp32sim_bt_inject',
        'esp32sim_bt_len',
        'esp32sim_bt_ptr',
        'esp32sim_bt_take'
    ];
    const expectedBwExports = [
        'esp32sim_bw_adc_set',
        'esp32sim_bw_board_enable',
        'esp32sim_bw_gpio_ptr',
        'esp32sim_bw_gpio_set',
        'esp32sim_bw_gpio_take',
        'esp32sim_bw_rmt_ptr',
        'esp32sim_bw_rmt_take',
        'esp32sim_bw_spi_ptr',
        'esp32sim_bw_spi_rx',
        'esp32sim_bw_spi_take',
        'esp32sim_bw_uart_rx',
        'esp32sim_bw_uart_tx_ptr',
        'esp32sim_bw_uart_tx_take'
    ];
    for (const sym of [...expectedBtExports, ...expectedBwExports]) {
        assert.equal(typeof bridge.wasm[sym], 'function', `missing live Wasm export: ${sym}`);
    }

    // Exercise live peripheral & BT bridge exports on the real Wasm instance
    assert.equal(bridge.setPinInput(4, 1, 'digital'), true);
    assert.equal(bridge.setPinInput(34, 2048, 'adc'), true);
    assert.deepEqual(bridge.drainBtFrames(), []);

    bridge.dispose();
    bridge.dispose(); // idempotent
});

// ---------------------------------------------------------------------------
// 3. Zero-network isolation audit
// ---------------------------------------------------------------------------

test('crispwright-mcp and esp32sim-bridge contain zero external network calls', () => {
    const files = [
        join(ROOT, 'scripts/crispwright-mcp.mjs'),
        join(ROOT, 'overlay/scratch-gui/src/lib/esp32sim-bridge.js')
    ];
    const forbidden = [
        /\bfetch\s*\(/,
        /node:https?/,
        /node:net\b/,
        /node:dgram\b/,
        /\bnew\s+WebSocket\b/,
        /https?:\/\//
    ];
    for (const file of files) {
        const src = readFileSync(file, 'utf8');
        for (const pat of forbidden) {
            assert.equal(pat.test(src), false, `Forbidden network pattern ${pat} found in ${file}`);
        }
    }
});
