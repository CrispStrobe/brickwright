/** Keep the stock BOOST driver's motor actions and polling on their original BLE connection. */
export function patchBoostBleDriver (source) {
    if (source.includes('        this._firmwareRequestId = null;')) return source;
    const replace = (before, after) => {
        if (source.split(before).length !== 2) throw new Error('BOOST BLE driver patch anchor differs');
        source = source.replace(before, after);
    };
    replace('// Set default port mapping to support the newer firmware\nlet BoostPort = BoostPort10000224OrNewer;\n\n', '');
    replace(`        this._pingDeviceId = null;

        this.reset = this.reset.bind(this);`, `        this._pingDeviceId = null;
        this._firmwareRequestId = null;
        this._pendingPing = null;
        this._portMap = BoostPort10000224OrNewer;

        this.reset = this.reset.bind(this);`);
    replace('        this._pingDevice = this._pingDevice.bind(this);\n', '');
    replace(`        if (this._ble) {
            this._ble.disconnect();
        }
        this._ble = new BLE`, `        this.disconnect();
        this._ble = new BLE`);

    replace(`    reset () {
        this._ports = [];
        this._motors = [];`, `    reset () {
        window.clearTimeout(this._firmwareRequestId);
        this._firmwareRequestId = null;
        this._pendingPing = null;
        this._portMap = BoostPort10000224OrNewer;
        this._colorSamples = [];
        for (const motor of this._motors) {
            if (motor) motor.status = BoostMotorState.OFF;
        }
        this._ports = [];
        this._motors = [];`);

    replace(`            if (this._pendingDurationTimeoutId === timeoutID) {
                this._pendingDurationTimeoutId = null;
                this._pendingDurationTimeoutStartTime = null;
                this._pendingDurationTimeoutDelay = null;
            }
            callback();`, `            if (this._pendingDurationTimeoutId !== timeoutID) return;
            this._pendingDurationTimeoutId = null;
            this._pendingDurationTimeoutStartTime = null;
            this._pendingDurationTimeoutDelay = null;
            callback();`);

    replace(`        this._pingDeviceId = window.setInterval(this._pingDevice, BoostPingInterval);

        // Send a request for firmware version.
        setTimeout(() => {`, `        const ble = this._ble;
        this._pingDeviceId = window.setInterval(() => this._pingDevice(ble), BoostPingInterval);

        // Send a request for firmware version.
        const requestID = window.setTimeout(() => {
            if (this._firmwareRequestId !== requestID || this._ble !== ble || !ble.isConnected()) return;
            this._firmwareRequestId = null;`);
    replace(`        }, 500);

    }`, `        }, 500);
        this._firmwareRequestId = requestID;
    }`);

    replace(`    _pingDevice () {
        this._ble.read(
            BoostBLE.service,
            BoostBLE.characteristic,
            false
        );
    }`, `    _pingDevice (ble) {
        if (this._ble !== ble || !ble.isConnected() || this._pendingPing) return;
        const request = ble.read(BoostBLE.service, BoostBLE.characteristic, false);
        this._pendingPing = request;
        const finish = () => {
            if (this._pendingPing === request) this._pendingPing = null;
        };
        request.then(finish, finish);
    }`);

    replace(`        // Record which port is connected to what type of device
        this._ports[portID] = type;

        // Record motor port
        if (type === BoostIO.MOTORINT || type === BoostIO.MOTOREXT) {`, `        if (this._ports[portID] !== type) this._clearPort(portID);
        this._ports[portID] = type;

        // A repeat attach for the same motor should keep its pending action.
        if ((type === BoostIO.MOTORINT || type === BoostIO.MOTOREXT) && !this._motors[portID]) {`);
    replace(`            this._sensors.color = BoostColor.NONE;
        }
        this._ports[portID] = 'none';
        this._motors[portID] = null;`, `            this._sensors.color = BoostColor.NONE;
            this._sensors.previousColor = BoostColor.NONE;
            this._colorSamples = [];
        }
        const motor = this._motors[portID];
        if (motor) motor.status = BoostMotorState.OFF;
        this._ports[portID] = 'none';
        this._motors[portID] = null;`);

    replace('                    BoostPort = BoostPort10000223OrOlder;', '                    this._portMap = BoostPort10000223OrOlder;');
    replace('                    BoostPort = BoostPort10000224OrNewer;', '                    this._portMap = BoostPort10000224OrNewer;');
    replace(`    /**
     * Access a particular motor on this peripheral.`, `    get portMap () {
        return this._portMap;
    }

    /**
     * Access a particular motor on this peripheral.`);
    if (!source.includes('BoostPort.A')) throw new Error('BOOST port lookup anchor differs');
    return source.replaceAll('BoostPort.', 'this._peripheral.portMap.');
}
