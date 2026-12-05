const JSONRPC = require('./jsonrpc');

/** Connection lifetime shared by the BLE and Classic Scratch Link clients. */
class ScratchLinkDevice extends JSONRPC {
    constructor (runtime, extensionId, type, resetCallback) {
        super();
        this._runtime = runtime;
        this._extensionId = extensionId;
        this._resetCallback = resetCallback;
        this._connected = false;
        this._transportClosed = false;
        this._discoverTimeoutID = null;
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
        this._clearDiscoveryTimer();
        this._rejectOpenRequests(error);
        this._socket.close();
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
            reason: error?.data || error?.message
        });
    }

    _handleRequestError (error) {
        if (!this._transportClosed) this._emitRequestError(error);
    }

    _emitRequestError (error) {
        this._runtime.emit(this._runtime.constructor.PERIPHERAL_REQUEST_ERROR, {
            message: 'Scratch lost connection to',
            extensionId: this._extensionId,
            reason: error?.data || error?.message
        });
    }

    _emitPeripheralEvent (name, ...args) {
        this._runtime.emit(name, ...args, {extensionId: this._extensionId});
    }

    _clearDiscoveryTimer () {
        if (this._discoverTimeoutID !== null) {
            window.clearTimeout(this._discoverTimeoutID);
            this._discoverTimeoutID = null;
        }
    }

    _handleDiscoverTimeout () {
        this._clearDiscoveryTimer();
        if (!this._transportClosed) this._emitPeripheralEvent(this._runtime.constructor.PERIPHERAL_SCAN_TIMEOUT);
    }
}

module.exports = ScratchLinkDevice;
