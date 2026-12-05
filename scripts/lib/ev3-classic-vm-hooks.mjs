/** Reassemble Bluetooth Classic reads before passing EV3 replies to the stock driver. */
export function patchEv3ClassicDriver (source) {
    if (source.includes('    _onReply (data) {')) return source;
    const replace = (before, after) => {
        if (source.split(before).length !== 2) throw new Error('EV3 Classic driver patch anchor differs');
        source = source.replace(before, after);
    };
    replace("const Ev3PairingPin = '1234';", `const Ev3PairingPin = '1234';
const Ev3ReplyHeaderBytes = 5;
const Ev3DeviceListBytes = 33;
const Ev3ValueBytes = 32;`);
    replace('        this._pollingCounter = 0;', `        this._pollingCounter = 0;
        this._replyBytes = new Uint8Array(0);`);
    replace(`        if (this._bt) {
            this._bt.disconnect();
        }
        this._bt = new BT`, `        this.disconnect();
        this._bt = new BT`);
    replace(`    reset () {
        this._sensorPorts = [];`, `    reset () {
        this._pollingCounter = 0;
        this._replyBytes = new Uint8Array(0);
        this._sensorPorts = [];`);
    replace(`            allocation = 33;

            this._updateDevices = true;`, '            allocation = Ev3DeviceListBytes;');
    replace('            allocation = sensorCount * 4;', '            allocation = Ev3ValueBytes;');

    replace(`    _onMessage (params) {
        const message = params.message;
        const data = Base64Util.base64ToUint8Array(message);

        if (data[4] !== Ev3Command.DIRECT_REPLY) {
            return;
        }

        if (this._updateDevices) {`, `    _onMessage (params) {
        const message = params?.message;
        if (typeof message !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(message)) return;
        let chunk;
        try {
            chunk = Base64Util.base64ToUint8Array(message);
        } catch {
            return;
        }

        const bytes = new Uint8Array(this._replyBytes.length + chunk.length);
        bytes.set(this._replyBytes);
        bytes.set(chunk, this._replyBytes.length);
        let offset = 0;
        while (bytes.length - offset >= 2) {
            const size = (bytes[offset] | (bytes[offset + 1] << 8)) + 2;
            if (size < Ev3ReplyHeaderBytes) {
                // Consume an invalid length field without throwing away later replies.
                offset += 2;
                continue;
            }
            if (bytes.length - offset < size) break;
            this._onReply(bytes.subarray(offset, offset + size));
            offset += size;
        }
        this._replyBytes = bytes.slice(offset);
    }

    _onReply (data) {
        if (data[4] !== Ev3Command.DIRECT_REPLY) return;

        // Replies contain the global bytes requested by the corresponding poll.
        // Device lists and sensor polls reserve different amounts.
        const payloadLength = data.length - Ev3ReplyHeaderBytes;
        if (payloadLength === Ev3DeviceListBytes) {`);
    replace(`            this._updateDevices = false;

        // eslint-disable-next-line no-undefined
        } else if (!this._sensorPorts.includes(undefined) && !this._motorPorts.includes(undefined)) {`,
    `        } else if (payloadLength === Ev3ValueBytes && this._sensorPorts.length === 4) {`);
    return source;
}
