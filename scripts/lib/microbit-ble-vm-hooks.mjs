/** Harden the stock micro:bit driver's sensor and write timers in the pinned Scratch VM. */
export function patchMicrobitBleDriver (source) {
    if (source.includes('    _armSensorWatchdog () {')) return source;
    const replace = (before, after) => {
        if (source.split(before).length !== 2) throw new Error('micro:bit BLE driver patch anchor differs');
        source = source.replace(before, after);
    };
    const replaceMethod = (signature, body) => {
        const start = source.indexOf(`\n    ${signature} {\n`);
        const end = source.indexOf('\n    }', start + 1);
        if (start < 0 || end < 0) throw new Error(`micro:bit BLE driver method anchor differs: ${signature}`);
        replace(source.slice(start + 1, end + 6), body);
    };

    replace(`        if (this._ble) {
            this._ble.disconnect();
        }
        this._ble = new BLE`, `        this.disconnect();
        this._ble = new BLE`);

    replaceMethod('reset ()', `    reset () {
        window.clearTimeout(this._timeoutID);
        window.clearTimeout(this._busyTimeoutID);
        this._timeoutID = null;
        this._finishWrite();
    }

    _finishWrite () {
        this._busyTimeoutID = null;
        this._busy = false;
    }`);

    replace(`        this._busyTimeoutID = window.setTimeout(() => {
            this._busy = false;
        }, 5000);`, `        const ble = this._ble;
        const timeoutID = window.setTimeout(() => {
            if (this._busyTimeoutID === timeoutID) this._finishWrite();
        }, 5000);
        this._busyTimeoutID = timeoutID;`);

    replace(`        this._ble.write(BLEUUID.service, BLEUUID.txChar, data, 'base64', true).then(
            () => {
                this._busy = false;
                window.clearTimeout(this._busyTimeoutID);
            }
        );`, `        ble.write(BLEUUID.service, BLEUUID.txChar, data, 'base64', true).then(() => {
            if (this._ble !== ble || this._busyTimeoutID !== timeoutID) return;
            window.clearTimeout(timeoutID);
            this._finishWrite();
        });`);

    replaceMethod('_onConnect ()', `    _onConnect () {
        this._armSensorWatchdog();
        this._ble.read(BLEUUID.service, BLEUUID.rxChar, true, this._onMessage);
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

    replaceMethod('_onMessage (base64)', `    _onMessage (base64) {
        if (typeof base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return;
        let data;
        try {
            data = Base64Util.base64ToUint8Array(base64);
        } catch {
            return;
        }
        if (data.length < 10) return;

        const sensorData = new DataView(data.buffer, data.byteOffset, data.byteLength);
        this._sensors.tiltX = sensorData.getInt16(0);
        this._sensors.tiltY = sensorData.getInt16(2);
        this._sensors.buttonA = data[4];
        this._sensors.buttonB = data[5];
        this._sensors.touchPins[0] = data[6];
        this._sensors.touchPins[1] = data[7];
        this._sensors.touchPins[2] = data[8];
        this._sensors.gestureState = data[9];
        this._armSensorWatchdog();
    }`);

    return source;
}
