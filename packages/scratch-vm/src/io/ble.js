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
        this._registerNotification(serviceId, characteristicId, onCharacteristicChanged);
        return this._sendPeripheralRequest('startNotifications', params);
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
        if (entry.stop) return entry.stop;

        const stopped = {...entry, callback: null};
        this._notificationCallbacks.set(key, stopped);
        stopped.stop = this._sendPeripheralRequest('stopNotifications', {serviceId, characteristicId}, error => {
            if (error?.code !== -32601) this.handleDisconnectError(error);
            // An older carrier can keep sending unqualified notifications.
            // Keep a muted entry so those values cannot reach another handler.
        }).then(result => {
            if (result !== undefined && this._notificationCallbacks.get(key) === stopped) {
                this._notificationCallbacks.delete(key);
            }
            return result;
        });
        return stopped.stop;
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
        if (optStartNotifications) {
            params.startNotifications = true;
            this._registerNotification(serviceId, characteristicId, onCharacteristicChanged ?? undefined);
        }
        return this._sendPeripheralRequest('read', params);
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

    _registerNotification (serviceId, characteristicId, callback) {
        const service = normalizeGattId(serviceId);
        const characteristic = normalizeGattId(characteristicId);
        if (this._transportClosed || service === null || characteristic === null) return;
        const key = JSON.stringify([service, characteristic]);
        const previous = this._notificationCallbacks.get(key);
        if (callback !== undefined || !previous || previous.stop) {
            this._notificationCallbacks.set(key, {service, characteristic, callback});
        }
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
