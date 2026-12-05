/** Keep the stock Go Direct sensor session tied to the BLE connection that opened it. */
export function patchGoDirectBleDriver (source) {
    if (source.includes('    _armSensorWatchdog () {')) return source;
    const replace = (before, after) => {
        if (source.split(before).length !== 2) throw new Error('Go Direct BLE driver patch anchor differs');
        source = source.replace(before, after);
    };
    replace(`        if (this._ble) {
            this._ble.disconnect();
        }

        this._ble = new BLE`, `        this.disconnect();
        this._ble = new BLE`);

    replace(`        if (this._timeoutID) {
            window.clearInterval(this._timeoutID);
            this._timeoutID = null;
        }`, `        window.clearTimeout(this._timeoutID);
        this._timeoutID = null;
        this._detachSensorListeners?.();
        this._detachSensorListeners = null;
        if (this._device) {
            clearInterval(this._device.deviceWriteInterval);
            this._device = null;
        }`);

    const start = source.indexOf('\n    _onConnect () {\n');
    const end = source.indexOf('\n    }', start + 1);
    if (start < 0 || end < 0) throw new Error('Go Direct BLE connection method anchor differs');
    replace(source.slice(start + 1, end + 6), `    async _onConnect () {
        const ble = this._ble;
        const isCurrent = () => this._ble === ble && ble.isConnected();
        const adapter = new ScratchLinkDeviceAdapter(ble, BLEUUID);
        let device;
        try {
            // Keep the device even if SDK initialization fails after starting its write pump.
            device = await godirect.createDevice(adapter, {open: false});
            if (!isCurrent()) return;
            this._device = device;
            await device.open(false);
            if (!isCurrent()) return;
            device.keepValues = false;
            const onValue = sensor => {
                if (isCurrent() && this._device === device) this._onSensorValueChanged(sensor);
            };
            for (const sensor of device.sensors) {
                sensor.setEnabled(true);
                sensor.clear();
                sensor.on('value-changed', onValue);
            }
            this._detachSensorListeners = () => {
                for (const sensor of device.sensors) sensor.removeListener('value-changed', onValue);
            };
            device.measurementPeriod = GDXFOR_UPDATE_RATE;
            // SDK 1.8.3's start() discards the promise for this command.
            await device._startMeasurements();
            if (!isCurrent()) return;
            if (!device.collecting) throw new Error('Go Direct did not start measurements');
            this._armSensorWatchdog();
        } catch (error) {
            if (isCurrent()) ble.handleDisconnectError(error);
        } finally {
            // SDK close() sends commands that cannot complete once the transport is down.
            if (device && this._device !== device) clearInterval(device.deviceWriteInterval);
        }
    }

    _armSensorWatchdog () {
        const ble = this._ble;
        window.clearTimeout(this._timeoutID);
        const timeoutID = window.setTimeout(() => {
            if (this._ble === ble && this._timeoutID === timeoutID) {
                ble.handleDisconnectError(BLEDataStoppedError);
            }
        }, BLETimeout);
        this._timeoutID = timeoutID;
    }`);

    replace(`        // cancel disconnect timeout and start a new one
        window.clearInterval(this._timeoutID);
        this._timeoutID = window.setInterval(
            () => this._ble.handleDisconnectError(BLEDataStoppedError),
            BLETimeout
        );`, '        this._armSensorWatchdog();');
    return source;
}
