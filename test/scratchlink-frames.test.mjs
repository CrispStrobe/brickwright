import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import test from 'node:test';

const require = createRequire(import.meta.url);
const JSONRPC = require('../overlay/scratch-vm/src/util/jsonrpc.js');
const ScratchLinkWebSocket = require('../overlay/scratch-vm/src/util/scratch-link-websocket.js');

for (const [label, invalidFrames] of [
    ['unreadable text and binary messages', ['{', new Uint8Array([0x7b])]],
    ['non-object or unsupported protocol messages', ['null', '[]', '{"jsonrpc":"1.0","id":0,"result":1}']],
    ['incomplete responses', ['{"jsonrpc":"2.0","id":0}']],
    ['responses containing both result and error', ['{"jsonrpc":"2.0","id":0,"result":1,"error":{"message":"bad"}}']],
    ['responses with a malformed error', ['{"jsonrpc":"2.0","id":0,"error":null}', '{"jsonrpc":"2.0","id":0,"error":[]}']],
    ['malformed calls and notifications', [
        '{"jsonrpc":"2.0","id":9,"method":false}',
        '{"jsonrpc":"2.0","method":"didDiscoverPeripheral","result":null}',
        '{"jsonrpc":"2.0","method":"didDiscoverPeripheral","params":false}',
        '{"jsonrpc":"2.0","id":{},"method":"didDiscoverPeripheral"}'
    ]]
]) {
    test(`Scratch Link ignores ${label} and processes the next valid frames`, async t => {
        const rpc = new JSONRPC();
        const socket = new ScratchLinkWebSocket('BLE');
        const sent = [];
        const received = [];
        rpc._sendMessage = message => sent.push(message);
        rpc.didReceiveCall = (method, params) => {
            received.push({method, params});
            return 42;
        };
        socket.setHandleMessage(message => rpc._handleMessage(message));
        const receive = data => socket._onMessage({data});
        const request = rpc.sendRemoteRequest('getVersion', {});
        t.after(() => rpc._rejectOpenRequests(new Error('test finished')));
        request.catch(() => {});

        for (const data of invalidFrames) assert.doesNotThrow(() => receive(data));
        assert.equal(rpc._openRequests.size, 1);
        assert.deepEqual(received, []);

        receive('{"jsonrpc":"2.0","id":9,"method":"ping","params":[]}');
        receive('{"jsonrpc":"2.0","method":"didDiscoverPeripheral","params":{"peripheralId":"hub"}}');
        receive('{"jsonrpc":"2.0","id":0,"result":42}');
        assert.equal(await request, 42);
        assert.deepEqual(received, [
            {method: 'ping', params: []},
            {method: 'didDiscoverPeripheral', params: {peripheralId: 'hub'}}
        ]);
        assert.deepEqual(sent[1], {jsonrpc: '2.0', id: 9, result: 42});
        assert.equal(sent.length, 2);
    });
}
