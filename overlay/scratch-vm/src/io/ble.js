const ScratchLinkDevice = require('../util/scratch-link-device');

const BASE_UUID_SUFFIX = '-0000-1000-8000-00805f9b34fb';

const normalizeGattId = value => {
    if (Number.isInteger(value) && value >= 0 && value <= 0xffffffff) {
        return value.toString(16).padStart(8, '0') + BASE_UUID_SUFFIX;
    }
    if (typeof value !== 'string' || value.length === 0) return null;
    const id = value.toLowerCase();
    return /^(0x)?[0-9a-f]{1,8}$/.test(id) ?
        id.replace(/^0x/, '').padStart(8, '0') + BASE_UUID_SUFFIX : id;
};

class BLE extends ScratchLinkDevice {

    /**
     * A BLE peripheral socket object.  It handles connecting, over web sockets, to
     * BLE peripherals, and reading and writing data to them.
     * @param {Runtime} runtime - the Runtime for sending/receiving GUI update events.
     * @param {string} extensionId - the id of the extension using this socket.
     * @param {object} peripheralOptions - the list of options for peripheral discovery.
     * @param {object} connectCallback - a callback for connection.
     * @param {object} resetCallback - a callback for resetting extension state.
     */
    constructor (runtime, extensionId, peripheralOptions, connectCallback, resetCallback = null) {
        super(runtime, extensionId, 'BLE', connectCallback, resetCallback);

        this._notificationCallbacks = new Map();
        this._peripheralOptions = peripheralOptions;

        this._socket.open();
    }

    /**
     * Try connecting to the input peripheral id, and then call the connect
     * callback if connection is successful.
     * @param {number} id - the id of the peripheral to connect to
     */
    connectPeripheral (id) {
        this._connectPeripheral({peripheralId: id});
    }

    /**
     * Start receiving notifications from the specified ble service.
     * @param {number} serviceId - the ble service to read.
     * @param {number} characteristicId - the ble characteristic to get notifications from.
     * @param {object} onCharacteristicChanged - callback for characteristic change notifications.
     * @return {Promise} - a promise from the remote startNotifications request.
     */
    startNotifications (serviceId, characteristicId, onCharacteristicChanged = null) {
        const params = {
            serviceId,
            characteristicId
        };
        return this._subscribe('startNotifications', params, onCharacteristicChanged);
    }

    /**
     * Stop delivering notifications for a characteristic and unsubscribe on the carrier.
     * @param {number|string} serviceId - service UUID.
     * @param {number|string} characteristicId - characteristic UUID.
     * @return {Promise} - a promise from the remote stopNotifications request.
     */
    stopNotifications (serviceId, characteristicId) {
        const key = JSON.stringify([normalizeGattId(serviceId), normalizeGattId(characteristicId)]);
        const entry = this._notificationCallbacks.get(key);
        if (!entry) return Promise.resolve(null);
        if (entry.stopped) return entry.pending ?? Promise.resolve(null);

        const stopped = {...entry, callback: null, stopped: true};
        this._notificationCallbacks.set(key, stopped);
        const stop = async () => {
            const result = await this._sendPeripheralRequest('stopNotifications', {serviceId, characteristicId}, error => {
                if (error?.code !== -32601) this.handleDisconnectError(error);
                // Keep a muted entry when an older carrier cannot stop sending.
            });
            if (result !== undefined && this._notificationCallbacks.get(key) === stopped) {
                this._notificationCallbacks.delete(key);
            }
            return result;
        };
        return this._queueNotificationChange(stopped, entry.pending, stop);
    }

    /**
     * Read from the specified ble service.
     * @param {number} serviceId - the ble service to read.
     * @param {number} characteristicId - the ble characteristic to read.
     * @param {boolean} optStartNotifications - whether to start receiving characteristic change notifications.
     * @param {object} onCharacteristicChanged - callback for characteristic change notifications.
     * @return {Promise} - a promise from the remote read request.
     */
    read (serviceId, characteristicId, optStartNotifications = false, onCharacteristicChanged = null) {
        const params = {
            serviceId,
            characteristicId
        };
        if (!optStartNotifications) return this._sendPeripheralRequest('read', params);
        params.startNotifications = true;
        return this._subscribe('read', params, onCharacteristicChanged ?? undefined);
    }

    /**
     * Write data to the specified ble service.
     * @param {number} serviceId - the ble service to write.
     * @param {number} characteristicId - the ble characteristic to write.
     * @param {string} message - the message to send.
     * @param {string} encoding - the message encoding type.
     * @param {boolean} withResponse - if true, resolve after peripheral's response.
     * @return {Promise} - a promise from the remote send request.
     */
    write (serviceId, characteristicId, message, encoding = null, withResponse = null) {
        const params = {serviceId, characteristicId, message};
        if (encoding) {
            params.encoding = encoding;
        }
        if (withResponse !== null) {
            params.withResponse = withResponse;
        }
        return this._sendPeripheralRequest('write', params);
    }

    _subscribe (method, params, callback) {
        const service = normalizeGattId(params.serviceId);
        const characteristic = normalizeGattId(params.characteristicId);
        if (this._transportClosed || service === null || characteristic === null) {
            return this._sendPeripheralRequest(method, params);
        }
        const key = JSON.stringify([service, characteristic]);
        const previous = this._notificationCallbacks.get(key);
        const entry = {service, characteristic, callback: previous?.callback ?? null};
        const requestedCallback = callback === undefined ? previous?.callback : callback;
        this._notificationCallbacks.set(key, entry);
        return this._queueNotificationChange(entry, previous?.pending, () => {
            if (this._notificationCallbacks.get(key) === entry) entry.callback = requestedCallback;
            return this._sendPeripheralRequest(method, params);
        });
    }

    _queueNotificationChange (entry, previous, send) {
        const issue = () => {
            if (!this._transportClosed) return send();
        };
        let issueNow;
        const request = previous ? previous.then(issue, issue) : new Promise((resolve, reject) => {
            issueNow = () => {
                try {
                    resolve(issue());
                } catch (error) {
                    reject(error);
                }
            };
        });
        const pending = request.finally(() => {
            entry.pending = null;
        });
        entry.pending = pending;
        issueNow?.();
        return pending;
    }

    _handleNotification (params) {
        if (typeof params?.message !== 'string') return;
        const service = normalizeGattId(params.serviceId);
        const characteristic = normalizeGattId(params.characteristicId);
        if ((params.serviceId != null && service === null) ||
            (params.characteristicId != null && characteristic === null)) return;

        if (service !== null && characteristic !== null) {
            const entry = this._notificationCallbacks.get(JSON.stringify([service, characteristic]));
            if (typeof entry?.callback === 'function') entry.callback.call(this, params.message);
            return;
        }

        // Older carriers may omit endpoint IDs. Deliver only if the matching
        // subscriptions agree on a single handler.
        const callbacks = new Set();
        for (const entry of this._notificationCallbacks.values()) {
            if ((service === null || service === entry.service) &&
                (characteristic === null || characteristic === entry.characteristic)) {
                callbacks.add(entry.callback ?? null);
            }
        }
        if (callbacks.size !== 1) return;
        const [callback] = callbacks;
        if (typeof callback === 'function') callback.call(this, params.message);
    }

    _closeTransport (error) {
        this._notificationCallbacks.clear();
        super._closeTransport(error);
    }

    /**
     * Handle a received call from the socket.
     * @param {string} method - a received method label.
     * @param {object} params - a received list of parameters.
     * @return {object} - optional return value.
     */
    didReceiveCall (method, params) {
        switch (method) {
        case 'characteristicDidChange':
            this._handleNotification(params);
            break;
        case 'ping':
            return 42;
        default:
            return super.didReceiveCall(method, params);
        }
    }
}

module.exports = BLE;
