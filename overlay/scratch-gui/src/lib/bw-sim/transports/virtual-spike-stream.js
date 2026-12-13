// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// The virtual SPIKE Prime's firmware 2.x REPL as a plain byte stream: a peripheral record
// ({id, name, available(), open(link) => {receive, close}}) that a stream transport (the WebSocket
// bridge, virtual-bridge.js 'text' framing) can carry.
//
// The 2.x simulation already exists, behind Scratch Link's Bluetooth Classic JSON-RPC
// (lib/virtual-hub/spike-classic-scratch-link.js VirtualSpikeClassicSocket: the REPL lines, the
// JSON-RPC command replies, the streamed port report). This record does not reimplement any of it: it
// opens one of those sockets, connects it as Scratch Link would, and unwraps it — bytes in become its
// `send` (base64), its `didReceiveMessage` (base64) become bytes out. So a hub reached over the bridge
// is the same simulated hub, speaking the same text, as over Scratch Link BT.

import {CLASSIC_MESSAGE_MAX_BYTES, VirtualSpikeClassicSocket, encodeBase64, decodeBase64} from '../../virtual-hub/spike-classic-scratch-link.js';
import {copyStreamBytes} from './virtual-stream-bytes.js';

export const SPIKE_STREAM_PERIPHERAL_ID = 'brickwright-virtual-spike-stream';

/** Scratch Link's BT endpoint, as the socket expects to have been dialled. */
const CLASSIC_URL = 'ws://127.0.0.1:20111/scratch/bt';

/**
 * @param {object|(() => object|null)} hubState the VirtualSpikeHubState (or a getter), on the
 *   'legacy-v2' firmware target as a 2.x hub
 */
export const spikeStreamPeripheral = hubState => {
    const getHub = typeof hubState === 'function' ? hubState : () => hubState;
    return Object.freeze({
        id: SPIKE_STREAM_PERIPHERAL_ID,
        name: 'Virtual SPIKE Prime (2.x REPL stream)',
        available: () => Boolean(getHub()),
        identity: getHub,
        open: link => {
            const hub = getHub();
            const disconnected = () => new DOMException('The virtual SPIKE stream is closed.', 'NetworkError');
            if (!hub) throw disconnected();
            const socket = new VirtualSpikeClassicSocket(CLASSIC_URL, {hubState: hub});
            const connectId = 1;
            let id = connectId + 1;
            let isReady = false;
            let closed = false;
            let admit, reject;
            const ready = new Promise((resolve, refuse) => { admit = resolve; reject = refuse; });
            ready.catch(() => {});
            let queuedBytes = 0;
            const waiting = [];
            const call = (requestId, method, params) => socket.send(JSON.stringify({jsonrpc: '2.0', id: requestId, method, params}));
            const forward = bytes => call(id++, 'send', {message: encodeBase64(bytes), encoding: 'base64'});
            const close = (error, notify) => {
                if (closed) return;
                closed = true;
                reject(error || disconnected());
                waiting.length = 0;
                queuedBytes = 0;
                socket.onclose = null;
                try { socket.close(); }
                finally { if (notify) link.close(error); }
            };
            socket.onmessage = event => {
                if (closed) return;
                if (getHub() !== hub) {
                    close(disconnected(), true);
                    return;
                }
                const message = JSON.parse(event.data);
                if (message.error) {
                    close(new DOMException(message.error.message, 'NetworkError'), true);
                    return;
                }
                if (message.id === connectId) {
                    isReady = true;
                    for (const bytes of waiting.splice(0)) {
                        if (closed) break;
                        forward(bytes);
                    }
                    queuedBytes = 0;
                    if (!closed) admit();
                } else if (isReady && message.method === 'didReceiveMessage') {
                    link.send(decodeBase64(message.params.message));
                }
            };
            socket.onclose = () => close(disconnected(), true);
            socket.onopen = () => {
                if (getHub() === hub) call(connectId, 'connect', {peripheralId: 'brickwright-virtual-spike-classic'});
                else close(disconnected(), true);
            };
            return {
                ready,
                receive: value => {
                    if (closed || getHub() !== hub) throw disconnected();
                    const bytes = copyStreamBytes(value);
                    if (isReady) forward(bytes);
                    else if (bytes.length) {
                        if (queuedBytes + bytes.length > CLASSIC_MESSAGE_MAX_BYTES || waiting.length >= 1024) {
                            const error = new RangeError('The virtual SPIKE stream opening buffer is full.');
                            close(error, true);
                            throw error;
                        }
                        queuedBytes += bytes.length;
                        waiting.push(bytes);
                    }
                },
                close: () => close(null, false)
            };
        }
    });
};
