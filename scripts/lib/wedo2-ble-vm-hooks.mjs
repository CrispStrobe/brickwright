/** Keep stock WeDo 2.0 actions and sensor subscriptions on the connection that started them. */
export function patchWedo2BleDriver (source) {
    if (source.includes('        this._pendingBatteryRead = null;')) return source;
    const replace = (before, after) => {
        if (source.split(before).length !== 2) throw new Error('WeDo 2.0 BLE driver patch anchor differs');
        source = source.replace(before, after);
    };
    replace(`    turnOff (useLimiter = true) {
        if (this._power === 0) return;`, `    turnOff (useLimiter = true) {
        this.cancelAction();
        if (this._power === 0) return;`);
    replace(`        this._parent.send(BLECharacteristic.OUTPUT_COMMAND, cmd, useLimiter);

        this._isOn = false;
    }`, `        this._parent.send(BLECharacteristic.OUTPUT_COMMAND, cmd, useLimiter);
    }

    cancelAction () {
        this._isOn = false;
        this._clearTimeout();
    }`);
    replace(`            if (this._pendingTimeoutId === timeoutID) {
                this._pendingTimeoutId = null;
                this._pendingTimeoutStartTime = null;
                this._pendingTimeoutDelay = null;
            }
            callback();`, `            if (this._pendingTimeoutId !== timeoutID) return;
            this._pendingTimeoutId = null;
            this._pendingTimeoutStartTime = null;
            this._pendingTimeoutDelay = null;
            callback();`);

    replace(`        this._batteryLevelIntervalId = null;

        this.reset = this.reset.bind(this);`, `        this._batteryLevelIntervalId = null;
        this._pendingBatteryRead = null;
        this._inputValuesSubscribed = false;

        this.reset = this.reset.bind(this);`);
    replace('        this._checkBatteryLevel = this._checkBatteryLevel.bind(this);\n', '');
    replace(`        if (this._ble) {
            this._ble.disconnect();
        }
        this._ble = new BLE`, `        this.disconnect();
        this._ble = new BLE`);
    replace(`    reset () {
        this._ports = ['none', 'none'];`, `    reset () {
        this._pendingBatteryRead = null;
        this._inputValuesSubscribed = false;
        for (const motor of this._motors) {
            if (motor) motor.cancelAction();
        }
        this._ports = ['none', 'none'];`);

    replace('        this._batteryLevelIntervalId = window.setInterval(this._checkBatteryLevel, BLEBatteryCheckInterval);',
        `        const ble = this._ble;
        this._batteryLevelIntervalId = window.setInterval(() => this._checkBatteryLevel(ble), BLEBatteryCheckInterval);`);
    replace(`    _checkBatteryLevel () {
        this._ble.read(
            BLEService.DEVICE_SERVICE,
            BLECharacteristic.LOW_VOLTAGE_ALERT,
            false
        );
    }`, `    _checkBatteryLevel (ble) {
        if (this._ble !== ble || !ble.isConnected() || this._pendingBatteryRead) return;
        const request = ble.read(BLEService.DEVICE_SERVICE, BLECharacteristic.LOW_VOLTAGE_ALERT, false);
        this._pendingBatteryRead = request;
        const finish = () => {
            if (this._pendingBatteryRead === request) this._pendingBatteryRead = null;
        };
        request.then(finish, finish);
    }`);

    replace(`        const data = Base64Util.base64ToUint8Array(base64);
        // log.info(data);`, `        if (typeof base64 !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) return;
        let data;
        try {
            data = Base64Util.base64ToUint8Array(base64);
        } catch {
            return;
        }
        if (data.length < 2) return;`);
    replace('            } else {\n                // register sensor or motor',
        '            } else if (data.length >= 4) {\n                // register sensor or motor');
    replace('            if (type === WeDo2Device.DISTANCE) {\n                this._sensors.distance = data[2];',
        '            if (type === WeDo2Device.DISTANCE && data.length >= 3) {\n                this._sensors.distance = data[2];');
    replace('            if (type === WeDo2Device.TILT) {\n                this._sensors.tiltX = data[2];',
        '            if (type === WeDo2Device.TILT && data.length >= 4) {\n                this._sensors.tiltX = data[2];');

    replace(`        // Record which port is connected to what type of device
        this._ports[connectID - 1] = type;`, `        const index = connectID - 1;
        if (this._ports[index] === type) return;
        this._clearPort(connectID);
        if (![WeDo2Device.MOTOR, WeDo2Device.DISTANCE, WeDo2Device.TILT].includes(type)) return;
        this._ports[index] = type;`);
    replace(`            this.send(BLECharacteristic.INPUT_COMMAND, cmd);
            this._ble.startNotifications(
                BLEService.IO_SERVICE,
                BLECharacteristic.INPUT_VALUES,
                this._onMessage
            );`, `            this.send(BLECharacteristic.INPUT_COMMAND, cmd);
            if (!this._inputValuesSubscribed) {
                this._inputValuesSubscribed = true;
                this._ble.startNotifications(BLEService.IO_SERVICE, BLECharacteristic.INPUT_VALUES, this._onMessage);
            }`);
    replace(`        this._ports[connectID - 1] = 'none';
        this._motors[connectID - 1] = null;`, `        this._motors[connectID - 1]?.cancelAction();
        this._ports[connectID - 1] = 'none';
        this._motors[connectID - 1] = null;`);
    return source;
}
