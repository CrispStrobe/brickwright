// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {handleMcpRequest} from '../scripts/crispwright-mcp.mjs';
import {
    SLIP_END,
    SLIP_ESC,
    ESP_CMD,
    slipEncode,
    slipDecode,
    espChecksum,
    espBuildSync,
    espBuildFlashBegin,
    espBuildFlashData,
    espBuildFlashEnd,
    espParseResponse,
    STK,
    stkBuildGetSync,
    stkBuildLoadAddress,
    stkBuildProgPage,
    stkVerifyReply
} from '../overlay/scratch-gui/src/lib/webserial-flasher-protocols.js';

test('crispwright-mcp handles initialize, tools/list, and read-only queries', () => {
    const init = handleMcpRequest({jsonrpc: '2.0', id: 1, method: 'initialize'});
    assert.equal(init.result.serverInfo.name, 'crispwright-mcp');

    const list = handleMcpRequest({jsonrpc: '2.0', id: 2, method: 'tools/list'});
    const names = list.result.tools.map(t => t.name);
    assert.ok(names.includes('list_runtime_packages'));
    assert.ok(names.includes('check_distribution_policy'));

    const pkgs = handleMcpRequest({
        jsonrpc: '2.0', id: 3, method: 'tools/call', params: {name: 'list_runtime_packages', arguments: {}}
    });
    const parsedPkgs = JSON.parse(pkgs.result.content[0].text);
    assert.ok(parsedPkgs.some(p => p.id === 'crispllvm-wasm'));

    const masPolicy = handleMcpRequest({
        jsonrpc: '2.0', id: 4, method: 'tools/call',
        params: {name: 'check_distribution_policy', arguments: {channel: 'apple-app-store'}}
    });
    const policy = JSON.parse(masPolicy.result.content[0].text);
    assert.equal(policy.remoteExtensions, 'deny');
    assert.equal(policy.classicBtRfcomm, 'deny');

    const bad = handleMcpRequest({
        jsonrpc: '2.0', id: 5, method: 'tools/call', params: {name: 'no_such_tool', arguments: {}}
    });
    assert.equal(bad.error.code, -32602);
});

test('ESP32 SLIP codec escapes 0xC0/0xDB and builds valid SYNC/FLASH frames', () => {
    const sample = Uint8Array.from([0x01, SLIP_END, 0x42, SLIP_ESC, 0xff]);
    const encoded = slipEncode(sample);
    assert.equal(encoded[0], SLIP_END);
    assert.equal(encoded[encoded.length - 1], SLIP_END);
    assert.deepEqual(slipDecode(encoded), sample);

    const sync = slipDecode(espBuildSync());
    assert.equal(sync[0], 0x00);
    assert.equal(sync[1], ESP_CMD.SYNC);
    assert.equal(sync.length, 44);

    const begin = slipDecode(espBuildFlashBegin(0x1000, 1, 0x400, 0x10000));
    assert.equal(begin[1], ESP_CMD.FLASH_BEGIN);
    assert.equal(new DataView(begin.buffer).getUint32(20, true), 0x10000);

    const block = Uint8Array.from([0xde, 0xad, 0xbe, 0xef]);
    const dataFrame = slipDecode(espBuildFlashData(block, 3));
    assert.equal(dataFrame[1], ESP_CMD.FLASH_DATA);
    assert.equal(new DataView(dataFrame.buffer).getUint32(4, true), espChecksum(block));
    assert.equal(new DataView(dataFrame.buffer).getUint32(12, true), 3);

    const endFrame = slipDecode(espBuildFlashEnd(true));
    assert.equal(endFrame[1], ESP_CMD.FLASH_END);

    // Parse a mock ROM bootloader OK response
    const mockResp = slipEncode(Uint8Array.from([0x01, ESP_CMD.SYNC, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00]));
    const parsed = espParseResponse(mockResp);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.opcode, ESP_CMD.SYNC);
});

test('AVR STK500v1 builds sync, load-address, prog-page, and verifies replies', () => {
    assert.deepEqual(stkBuildGetSync(), Uint8Array.from([STK.GET_SYNC, STK.CRC_EOP]));
    assert.deepEqual(stkBuildLoadAddress(0x0120), Uint8Array.from([STK.LOAD_ADDRESS, 0x20, 0x01, STK.CRC_EOP]));

    const page = stkBuildProgPage(Uint8Array.from([0x0c, 0x94, 0x34, 0x00]));
    assert.equal(page[0], STK.PROG_PAGE);
    assert.equal(page[2], 4);
    assert.equal(page[3], 0x46);
    assert.equal(page[page.length - 1], STK.CRC_EOP);

    const ok = stkVerifyReply(Uint8Array.from([STK.INSYNC, 0x1e, 0x95, 0x0f, STK.OK]), 3);
    assert.equal(ok.ok, true);
    assert.deepEqual(ok.payload, Uint8Array.from([0x1e, 0x95, 0x0f]));

    const bad = stkVerifyReply(Uint8Array.from([STK.INSYNC, STK.FAILED]), 0);
    assert.equal(bad.ok, false);
});
