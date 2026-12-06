const JSONRPC = require('./jsonrpc');

// Give the carrier time to report its own pairing error first.
const CONNECT_TIMEOUT_MS = 30000;
const PERIPHERAL_REQUEST_TIMEOUT_MS = 30000;
const SCAN_TIMEOUT_MS = 15000;

/** Connection lifetime shared by the BLE and Classic Scratch Link clients. */
class ScratchLinkDevice extends JSONRPC {
    constructor (runtime, extensionId, type, connectCallback, resetCallback) {
        super();
        this._runtime = runtime;
        this._extensionId = extensionId;
        this._connectCallback = connectCallback;
        this._resetCallback = resetCallback;
        this._connected = false;
        this._transportClosed = false;
        this._scan = null;
        this._connectAttempt = null;
        this._scanId = 0;
        this._availablePeripherals = Object.create(null);
        this._socket = runtime.getScratchLinkSocket(type);
        this._socket.setOnOpen(this.requestPeripheral.bind(this));
        this._socket.setOnClose(this._handleSocketClose.bind(this));
        this._socket.setOnError(this._handleSocketClose.bind(this));
        this._socket.setHandleMessage(message => {
            if (!this._transportClosed) this._handleMessage(message);
        });
    }

    _sendMessage (message) {
        if (this._transportClosed) throw new Error('Scratch Link connection is closed');
        this._socket.sendMessage(message);
    }

    isConnected () {
        return this._connected;
    }

    disconnect () {
        if (this._transportClosed) return;
        this._closeTransport(new Error('Scratch Link disconnected'));
        this._emitPeripheralEvent(this._runtime.constructor.PERIPHERAL_DISCONNECTED);
    }

    _closeTransport (error) {
        this._transportClosed = true;
        this._connected = false;
        this._endDiscovery();
        this._endConnectionAttempt();
        this._rejectOpenRequests(error);
        this._socket.close();
    }

    _connectPeripheral (params) {
        if (this._transportClosed || this._connected || this._connectAttempt) return;
        this._endDiscovery();
        const attempt = {
            timeoutId: window.setTimeout(() => {
                if (this._connectAttempt !== attempt) return;
                this._handleSocketClose({reason: 'Bluetooth connection timed out'});
            }, CONNECT_TIMEOUT_MS)
        };
        this._connectAttempt = attempt;
        this.sendRemoteRequest('connect', params)
            .then(() => {
                if (this._connectAttempt !== attempt) return;
                this._endConnectionAttempt();
                this._connected = true;
                this._emitPeripheralEvent(this._runtime.constructor.PERIPHERAL_CONNECTED);
                if (this._connected) this._connectCallback();
            })
            .catch(error => {
                if (this._connectAttempt === attempt) this._endConnectionAttempt();
                this._handleRequestError(error);
            });
    }

    _sendPeripheralRequest (method, params, handleError = error => this.handleDisconnectError(error)) {
        return this.sendRemoteRequest(method, params, PERIPHERAL_REQUEST_TIMEOUT_MS)
            .catch(handleError);
    }

    _endConnectionAttempt () {
        if (!this._connectAttempt) return;
        window.clearTimeout(this._connectAttempt.timeoutId);
        this._connectAttempt = null;
    }

    _handleResponse (response) {
        const {id, error} = response;
        // Scratch Link can report radio or link loss before, or without, a socket close.
        if (id === null && error?.code === -32500) {
            const detail = typeof error.data === 'string' ? error.data : '';
            const message = typeof error.message === 'string' ? error.message : '';
            this._handleSocketClose({reason: detail || message});
            return;
        }
        super._handleResponse(response);
    }

    _handleSocketClose (event) {
        if (this._transportClosed) return;
        const error = new Error(event?.reason || event?.message || 'Scratch Link connection closed');
        if (this._connected) {
            this.handleDisconnectError(error);
        } else {
            this._closeTransport(error);
            this._emitRequestError(error);
        }
    }

    handleDisconnectError (error) {
        if (!this._connected) return;
        this._closeTransport(error || new Error('Scratch Link connection lost'));
        this._emitPeripheralEvent(this._runtime.constructor.PERIPHERAL_DISCONNECTED);
        if (this._resetCallback) this._resetCallback();
        this._runtime.emit(this._runtime.constructor.PERIPHERAL_CONNECTION_LOST_ERROR, {
            message: 'Scratch lost connection to',
            extensionId: this._extensionId,
            reason: typeof error === 'string' ? error : error?.data || error?.message
        });
    }

    _handleRequestError (error) {
        if (!this._transportClosed) this._emitRequestError(error);
    }

    _emitRequestError (error) {
        this._runtime.emit(this._runtime.constructor.PERIPHERAL_REQUEST_ERROR, {
            message: 'Scratch lost connection to',
            extensionId: this._extensionId,
            reason: typeof error === 'string' ? error : error?.data || error?.message
        });
    }

    _emitPeripheralEvent (name, ...args) {
        this._runtime.emit(name, ...args, {extensionId: this._extensionId});
    }

    requestPeripheral () {
        if (this._transportClosed) return;
        this._endDiscovery();
        this._availablePeripherals = Object.create(null);
        const scan = {id: ++this._scanId, timeout: null, request: null};
        this._scan = scan;
        scan.timeout = window.setTimeout(() => {
            if (this._scan === scan) this._finishDiscovery();
        }, SCAN_TIMEOUT_MS);
        scan.request = this._startRemoteRequest('discover', {...this._peripheralOptions, scanId: scan.id});
        scan.request.promise.catch(error => {
            if (this._scan === scan) this._failDiscovery(error);
        });
        // Some transports can deliver a terminal event while sending the request.
        if (this._scan !== scan) scan.request.cancel();
    }

    _endDiscovery () {
        const scan = this._scan;
        if (!scan) return;
        this._scan = null;
        window.clearTimeout(scan.timeout);
        scan.request?.cancel();
    }

    _finishDiscovery () {
        if (!this._scan) return;
        this._endDiscovery();
        const count = Object.keys(this._availablePeripherals).length;
        if (count) {
            this._runtime.emit(this._runtime.constructor.PERIPHERAL_SCAN_COMPLETE, {
                extensionId: this._extensionId, count
            });
        } else {
            this._emitPeripheralEvent(this._runtime.constructor.PERIPHERAL_SCAN_TIMEOUT);
        }
    }

    _failDiscovery (error) {
        if (!this._scan) return;
        this._endDiscovery();
        this._handleRequestError(error);
    }

    didReceiveCall (method, params) {
        switch (method) {
        case 'didDiscoverPeripheral':
        case 'didUpdatePeripheral':
        case 'didLosePeripheral':
        case 'userDidPickPeripheral':
        case 'userDidNotPickPeripheral':
        case 'discoverDidFinish':
        case 'discoverDidFail':
            if (this._scan && (params?.scanId === undefined || params.scanId === this._scan.id)) {
                this._handleDiscoveryEvent(method, params);
            }
            return null;
        default:
            return undefined;
        }
    }

    _handleDiscoveryEvent (method, params) {
        const {PERIPHERAL_LIST_UPDATE, USER_PICKED_PERIPHERAL} = this._runtime.constructor;
        switch (method) {
        case 'userDidNotPickPeripheral':
            this._availablePeripherals = Object.create(null);
            this._finishDiscovery();
            return;
        case 'discoverDidFinish':
            this._finishDiscovery();
            return;
        case 'discoverDidFail':
            this._failDiscovery(new Error(
                typeof params?.message === 'string' ? params.message : 'Bluetooth discovery failed'
            ));
            return;
        default:
            break;
        }

        const id = params?.peripheralId;
        if (!((typeof id === 'string' && id.length) || Number.isFinite(id))) return;
        if (method === 'didUpdatePeripheral' || method === 'didLosePeripheral') {
            if (!Object.prototype.hasOwnProperty.call(this._availablePeripherals, id)) return;
        }
        if (method === 'didLosePeripheral') {
            delete this._availablePeripherals[id];
        } else {
            this._availablePeripherals[id] = {...this._availablePeripherals[id], ...params};
        }
        if (method === 'userDidPickPeripheral') {
            this._endDiscovery();
            this._runtime.emit(USER_PICKED_PERIPHERAL, {...this._availablePeripherals}, {
                extensionId: this._extensionId,
                peripheralId: id
            });
        } else {
            this._emitPeripheralEvent(PERIPHERAL_LIST_UPDATE, {...this._availablePeripherals});
        }
    }
}

module.exports = ScratchLinkDevice;
