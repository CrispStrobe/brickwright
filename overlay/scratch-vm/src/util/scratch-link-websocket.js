const SOCKET_OPEN = 1;

/**
 * This class provides a ScratchLinkSocket implementation using WebSockets,
 * attempting to connect with the locally installed Scratch-Link.
 *
 * To connect with ScratchLink without WebSockets, you must implement all of the
 * public methods in this class.
 * - open()
 * - close()
 * - setOn[Open|Close|Error]
 * - setHandleMessage
 * - sendMessage(msgObj)
 * - isOpen()
 */
class ScratchLinkWebSocket {
    constructor (type) {
        this._type = type;
        this._onOpen = null;
        this._onClose = null;
        this._onError = null;
        this._handleMessage = null;

        this._ws = null;
        this._opening = null;
    }

    open () {
        if (!(this._onOpen && this._onClose && this._onError && this._handleMessage)) {
            throw new Error('Must set open, close, message and error handlers before calling open on the socket');
        }

        if (this._opening || this.isOpen()) return;
        this.close();

        const path = this._type === 'BLE' ? 'scratch/ble' : this._type === 'BT' ? 'scratch/bt' : null;
        if (!path) throw new Error(`Unknown ScratchLink socket Type: ${this._type}`);

        // Race the current endpoint and the legacy endpoint. Own both until
        // one wins or the attempt ends so Cancel can close them immediately.
        const attempt = {sockets: new Set(), timer: null, error: null};
        this._opening = attempt;

        const failAttempt = event => {
            if (this._opening !== attempt) return;
            this.close();
            this._onError(event);
        };
        const failSocket = (socket, event) => {
            if (this._opening !== attempt || !attempt.sockets.delete(socket)) return;
            this._closeSocket(socket);
            if (!attempt.error || (!attempt.error.reason && !attempt.error.message)) attempt.error = event;
            if (attempt.sockets.size === 0) failAttempt(attempt.error);
        };
        const useSocket = (socket, event) => {
            if (this._opening !== attempt || !attempt.sockets.delete(socket)) return;
            this._cancelOpening();
            this._ws = socket;
            socket.onopen = null;
            socket.onmessage = message => {
                if (this._ws === socket) this._onMessage(message);
            };
            socket.onclose = closeEvent => {
                if (this._ws !== socket) return;
                this.close();
                this._onClose(closeEvent);
            };
            socket.onerror = error => {
                // A close emitted with the error can carry a more useful reason.
                Promise.resolve().then(() => {
                    if (this._ws !== socket) return;
                    this.close();
                    this._onError(error);
                });
            };
            this._onOpen(event);
        };

        for (const url of [`ws://127.0.0.1:20111/${path}`, `wss://device-manager.scratch.mit.edu:20110/${path}`]) {
            try {
                const socket = new WebSocket(url);
                attempt.sockets.add(socket);
                socket.onopen = event => useSocket(socket, event);
                socket.onerror = event => Promise.resolve().then(() => failSocket(socket, event));
                socket.onclose = event => failSocket(socket, event);
            } catch (error) {
                attempt.error = error;
            }
        }
        if (attempt.sockets.size === 0) {
            failAttempt(attempt.error);
        } else {
            attempt.timer = setTimeout(() => failAttempt({
                type: 'timeout', reason: 'Scratch Link did not connect in 15 seconds'
            }), 15000);
        }
    }

    _closeSocket (socket) {
        socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
        socket.close();
    }

    _cancelOpening () {
        const opening = this._opening;
        this._opening = null;
        if (!opening) return;
        clearTimeout(opening.timer);
        for (const socket of opening.sockets) this._closeSocket(socket);
    }

    close () {
        this._cancelOpening();
        const socket = this._ws;
        this._ws = null;
        if (socket) this._closeSocket(socket);
    }

    sendMessage (message) {
        if (!this.isOpen()) throw new Error('Scratch Link connection is closed');
        this._ws.send(JSON.stringify(message));
    }

    setOnOpen (fn) {
        this._onOpen = fn;
    }

    setOnClose (fn) {
        this._onClose = fn;
    }

    setOnError (fn) {
        this._onError = fn;
    }

    setHandleMessage (fn) {
        this._handleMessage = fn;
    }

    isOpen () {
        return this._ws?.readyState === SOCKET_OPEN;
    }

    _onMessage (e) {
        if (typeof e.data !== 'string') return;
        let json;
        try {
            json = JSON.parse(e.data);
        } catch (error) {
            return;
        }
        this._handleMessage(json);
    }
}

module.exports = ScratchLinkWebSocket;
