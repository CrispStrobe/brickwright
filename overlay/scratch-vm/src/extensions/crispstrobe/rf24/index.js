const ArgumentType = require('../../../extension-support/argument-type');
const BlockType = require('../../../extension-support/block-type');
const Cast = require('../../../util/cast');

const roles = {sender: 'rf24tx', receiver: 'rf24rx'};
const pinProfiles = {
    arduino_uno: {ce: 'd9', csn: 'd10', mosi: 'd11', miso: 'd12', sck: 'd13',
        enable: 'd4', forward: 'd5', reverse: 'd6'},
    pi_pico: {ce: 'gp20', csn: 'gp17', mosi: 'gp19', miso: 'gp16', sck: 'gp18',
        enable: 'gp4', forward: 'gp5', reverse: 'gp6'},
    esp32: {ce: 'gpio16', csn: 'gpio5', mosi: 'gpio23', miso: 'gpio19', sck: 'gpio18',
        enable: 'gpio25', forward: 'gpio26', reverse: 'gpio27'}
};

const ENABLE_RX = 0x02;
const STATUS = 0x07;
const RX_ADDRESS = 0x0a;
const TX_ADDRESS = 0x10;
const FIFO_STATUS = 0x17;
const RX_DR = 0x40;
const TX_FLAGS = 0x30;
const MAX_RT = 0x10;
const TX_EMPTY = 0x10;
const TX_FULL = 0x20;

function hexBytes (value, minimum, maximum, label) {
    const text = Cast.toString(value);
    if (!/^(?:[0-9a-f]{2})+$/i.test(text) || text.length < 2 * minimum || text.length > 2 * maximum) {
        throw new Error(`${label} must contain ${minimum} to ${maximum} hexadecimal bytes.`);
    }
    return text.match(/../g).map(pair => parseInt(pair, 16));
}

const packetText = packet => packet.map(byte => byte.toString(16).padStart(2, '0')).join('').toUpperCase();

class Radio {
    constructor (board, name, pins) {
        this.board = board;
        this.name = name;
        this.pins = pins;
        this.lastPipe = -1;
        this.network = false;
        this.pipes = new Map();
    }

    pin (lead) {
        return `${this.name}.${this.pins[lead]}`;
    }

    set (lead, value) {
        this.board.setPin(this.pin(lead), 'pushpull', value);
        this.board.advanceTo(this.board.getTime() + 2000n);
    }

    transfer (bytes) {
        const response = [];
        this.set('csn', false);
        try {
            for (const byte of bytes) {
                let input = 0;
                for (let bit = 7; bit >= 0; --bit) {
                    this.set('mosi', Boolean(byte & (1 << bit)));
                    input = (input << 1) | Number(this.board.readPin(this.pin('miso')));
                    this.set('sck', true);
                    this.set('sck', false);
                }
                response.push(input);
            }
        } finally {
            this.set('csn', true);
        }
        return response;
    }

    read (register) {
        return this.transfer([register, 0xff])[1];
    }

    write (register, value) {
        this.transfer([0x20 | register, value]);
    }

    configure (channel, address, receiver, network) {
        this.width = address.length;
        this.network = network;
        if (receiver) this.pipes.set(0, address);
        this.set('csn', true);
        this.set('ce', false);
        this.set('sck', false);
        this.board.setPin(this.pin('miso'), 'input', false);
        for (const frame of [
            [0x20, 0x0c], [0x21, network ? 0x3f : 0], [0x22, 1],
            [0x23, this.width - 2], [0x24, network ? 0x23 : 0], [0x25, channel],
            [0x26, 6], [0x2a, ...address], [0x30, ...address], [0x31, 1],
            [0x3c, network ? 0x3f : 0], [0x3d, network ? 7 : 0],
            [0xe1], [0xe2], [0x27, 0x70], [0x20, receiver ? 0x0f : 0x0e]
        ]) this.transfer(frame);
        if (network && this.read(0x1d) !== 7) throw new Error('The radio did not enable RF24 network features.');
        if (receiver) this.set('ce', true);
    }

    openPipe (pipe, address) {
        if (pipe > 1) {
            const parent = this.pipes.get(1);
            if (!parent || address.slice(1).some((byte, i) => byte !== parent[i + 1])) {
                throw new Error('RF24 pipes 2 to 5 must share the final address bytes of pipe 1.');
            }
        }
        if (pipe === 1 && [...this.pipes].some(([id, existing]) =>
            id > 1 && address.slice(1).some((byte, i) => byte !== existing[i + 1]))) {
            throw new Error('Changing pipe 1 would change the addresses of its open RF24 pipes.');
        }
        this.set('ce', false);
        this.transfer([0x20 | (RX_ADDRESS + pipe), ...(pipe < 2 ? address : address.slice(0, 1))]);
        this.write(ENABLE_RX, this.read(ENABLE_RX) | (1 << pipe));
        this.pipes.set(pipe, address);
        this.set('ce', true);
    }

    destination (address) {
        if (!(this.read(FIFO_STATUS) & TX_EMPTY)) throw new Error('Drain or abort the RF24 queue before changing its destination.');
        this.set('ce', false);
        this.transfer([0x20 | TX_ADDRESS, ...address]);
        this.transfer([0x20 | RX_ADDRESS, ...address]);
    }

    queue (command, bytes) {
        if (this.read(FIFO_STATUS) & TX_FULL) throw new Error('The three RF24 transmit slots are full.');
        this.transfer([command, ...bytes]);
    }

    startQueue () {
        this.set('ce', false);
        this.write(STATUS, TX_FLAGS);
        if (!(this.read(FIFO_STATUS) & TX_EMPTY)) this.set('ce', true);
    }

    txStatus () {
        this.board.advanceTo(this.board.getTime() + 250_000n);
        const [status, fifo] = this.transfer([FIFO_STATUS, 0xff]);
        if (status & MAX_RT) {
            this.set('ce', false);
            return -4;
        }
        if (fifo & TX_EMPTY) {
            this.set('ce', false);
            return 1;
        }
        return 0;
    }

    abortQueue () {
        this.set('ce', false);
        this.transfer([0xe1]);
        this.write(STATUS, TX_FLAGS);
    }

    setMotor (direction) {
        const board = this.board;
        board.setPin(this.pin('enable'), 'pushpull', false);
        board.setPin(this.pin('forward'), 'pushpull', direction > 0);
        board.setPin(this.pin('reverse'), 'pushpull', direction < 0);
        if (direction) board.setPin(this.pin('enable'), 'pushpull', true);
        board.advanceTo(board.getTime() + 2000n);
    }

    readPacket () {
        this.lastPipe = -1;
        const [status, fifo] = this.transfer([FIFO_STATUS, 0xff]);
        if (fifo & 1) return [];
        const pipe = (status >> 1) & 7;
        if (pipe > 5) return [];
        const width = this.network ? this.read(0x60) : 1;
        if (width < 1 || width > 32) {
            this.transfer([0xe2]);
            this.write(STATUS, RX_DR);
            throw new Error('The RF24 receive FIFO reported an invalid packet width.');
        }
        const packet = this.transfer([0x61, ...Array(width).fill(0xff)]).slice(1);
        this.write(STATUS, RX_DR);
        this.lastPipe = pipe;
        return packet;
    }
}

class RF24 {
    constructor (runtime) {
        this.runtime = runtime;
        this.radios = {};
        runtime.on('PROJECT_STOP_ALL', () => this.shutdown());
        runtime.on('PROJECT_LOADED', () => this.shutdown());
    }

    getInfo () {
        return {
            id: 'rf24',
            name: 'nRF24L01+',
            color1: '#27745e',
            blocks: [
                {opcode: 'configure', blockType: BlockType.COMMAND,
                    text: 'configure RF24 [ROLE] channel [CHANNEL] address [ADDRESS]',
                    arguments: {
                        ROLE: {type: ArgumentType.STRING, menu: 'roles', defaultValue: 'sender'},
                        CHANNEL: {type: ArgumentType.NUMBER, defaultValue: 76},
                        ADDRESS: {type: ArgumentType.STRING, defaultValue: 'A1B2C3D4E5'}
                    }},
                {opcode: 'configureNetwork', blockType: BlockType.COMMAND,
                    text: 'configure RF24 network [ROLE] channel [CHANNEL] address [ADDRESS]',
                    arguments: {
                        ROLE: {type: ArgumentType.STRING, menu: 'roles', defaultValue: 'sender'},
                        CHANNEL: {type: ArgumentType.NUMBER, defaultValue: 76},
                        ADDRESS: {type: ArgumentType.STRING, defaultValue: 'A1B2C3D4E5'}
                    }},
                {opcode: 'openPipe', blockType: BlockType.COMMAND,
                    text: 'open RF24 receive pipe [PIPE] address [ADDRESS]',
                    arguments: {
                        PIPE: {type: ArgumentType.NUMBER, defaultValue: 1},
                        ADDRESS: {type: ArgumentType.STRING, defaultValue: 'A2B2C3D4E5'}
                    }},
                {opcode: 'destination', blockType: BlockType.COMMAND, text: 'set RF24 destination to [ADDRESS]',
                    arguments: {ADDRESS: {type: ArgumentType.STRING, defaultValue: 'A1B2C3D4E5'}}},
                {opcode: 'queue', blockType: BlockType.COMMAND, text: 'queue RF24 packet [PACKET] [ACK]',
                    arguments: {
                        PACKET: {type: ArgumentType.STRING, defaultValue: '0E'},
                        ACK: {type: ArgumentType.STRING, menu: 'acks', defaultValue: 'with ack'}
                    }},
                {opcode: 'startQueue', blockType: BlockType.COMMAND, text: 'start RF24 queue'},
                {opcode: 'txStatus', blockType: BlockType.REPORTER, text: 'RF24 queue status'},
                {opcode: 'abortQueue', blockType: BlockType.COMMAND, text: 'abort RF24 queue'},
                {opcode: 'queueReply', blockType: BlockType.COMMAND, text: 'queue RF24 reply [PACKET] on pipe [PIPE]',
                    arguments: {
                        PACKET: {type: ArgumentType.STRING, defaultValue: '2A2B2C'},
                        PIPE: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }},
                {opcode: 'receivePacket', blockType: BlockType.REPORTER, text: 'received RF24 packet'},
                {opcode: 'receivedPipe', blockType: BlockType.REPORTER, text: 'RF24 received pipe'},
                {opcode: 'ackPacket', blockType: BlockType.REPORTER, text: 'RF24 acknowledgement packet'},
                {opcode: 'send', blockType: BlockType.COMMAND, text: 'send RF24 byte [BYTE]',
                    arguments: {BYTE: {type: ArgumentType.NUMBER, defaultValue: 14}}},
                {opcode: 'receive', blockType: BlockType.REPORTER, text: 'received RF24 byte'},
                {opcode: 'motor', blockType: BlockType.COMMAND, text: 'set RF24 receiver motor direction to [VALUE]',
                    arguments: {VALUE: {type: ArgumentType.NUMBER, defaultValue: 0}}}
            ],
            menus: {
                roles: {acceptReporters: false, items: Object.keys(roles)},
                acks: {acceptReporters: false, items: ['with ack', 'without ack']}
            }
        };
    }

    configure (args) {
        this.configureRadio(args, false);
    }

    configureNetwork (args) {
        this.configureRadio(args, true);
    }

    configureRadio ({ROLE, CHANNEL, ADDRESS}, network) {
        const board = this.runtime.circuitBoard;
        const id = Object.prototype.hasOwnProperty.call(roles, ROLE) ? roles[ROLE] : null;
        const channel = Math.trunc(Cast.toNumber(CHANNEL));
        const address = hexBytes(ADDRESS, network ? 3 : 5, 5, 'The RF24 address');
        if (!id || channel < 0 || channel > 125) throw new Error('Choose an RF24 role and a channel from 0 to 125.');
        const parts = board?.getParts?.() || [];
        const mcu = parts.find(part => part.id === id);
        const kind = mcu?.kind === 'mcu' ? mcu.params?.device : mcu?.kind;
        if (!Object.hasOwn(pinProfiles, kind) ||
            !parts.some(part => part.id === `${id}-radio` && part.kind === 'nrf24l01')) {
            throw new Error('Open an RF24 Circuit example with an Uno, Pico or ESP32.');
        }
        const radio = new Radio(board, id, pinProfiles[kind]);
        if (ROLE === 'receiver') radio.setMotor(0);
        radio.configure(channel, address, ROLE === 'receiver', network);
        this.radios[ROLE] = radio;
    }

    radioFor (role) {
        const radio = this.radios[role];
        return radio && radio.board === this.runtime.circuitBoard ? radio : null;
    }

    networkRadio (role) {
        const radio = this.radioFor(role);
        if (!radio?.network) throw new Error(`Configure the RF24 network ${role} first.`);
        return radio;
    }

    pipeNumber (value) {
        const pipe = Cast.toNumber(value);
        if (!Number.isInteger(pipe) || pipe < 0 || pipe > 5) throw new Error('Choose an RF24 pipe from 0 to 5.');
        return pipe;
    }

    openPipe ({PIPE, ADDRESS}) {
        const radio = this.networkRadio('receiver');
        radio.openPipe(this.pipeNumber(PIPE), hexBytes(ADDRESS, radio.width, radio.width, 'The RF24 address'));
    }

    destination ({ADDRESS}) {
        const radio = this.networkRadio('sender');
        radio.destination(hexBytes(ADDRESS, radio.width, radio.width, 'The RF24 address'));
    }

    queue ({PACKET, ACK}) {
        const radio = this.networkRadio('sender');
        if (ACK !== 'with ack' && ACK !== 'without ack') throw new Error('Choose whether the RF24 packet requires ACK.');
        radio.queue(ACK === 'without ack' ? 0xb0 : 0xa0, hexBytes(PACKET, 1, 32, 'The RF24 packet'));
    }

    startQueue () {
        this.networkRadio('sender').startQueue();
    }

    txStatus () {
        return this.networkRadio('sender').txStatus();
    }

    abortQueue () {
        this.networkRadio('sender').abortQueue();
    }

    queueReply ({PIPE, PACKET}) {
        const radio = this.networkRadio('receiver');
        const pipe = this.pipeNumber(PIPE);
        if (!radio.pipes.has(pipe)) throw new Error('Open the receive pipe before queueing its RF24 reply.');
        radio.queue(0xa8 | pipe, hexBytes(PACKET, 1, 32, 'The RF24 reply'));
    }

    receivePacket () {
        const radio = this.radioFor('receiver');
        return radio ? packetText(radio.readPacket()) : '';
    }

    receivedPipe () {
        return this.radioFor('receiver')?.lastPipe ?? -1;
    }

    ackPacket () {
        return packetText(this.networkRadio('sender').readPacket());
    }

    send ({BYTE}) {
        const radio = this.radioFor('sender');
        const value = Math.trunc(Cast.toNumber(BYTE));
        if (!radio) throw new Error('Configure the RF24 sender first.');
        if (radio.network) throw new Error('Use an RF24 packet block with a configured network sender.');
        if (value < 0 || value > 255) throw new Error('An RF24 byte must be between 0 and 255.');
        radio.transfer([0xe1]);
        radio.transfer([0x27, 0x30]);
        radio.transfer([0xa0, value]);
        radio.set('ce', true);
        radio.set('ce', false);
    }

    receive () {
        const radio = this.radioFor('receiver');
        return radio?.readPacket()[0] ?? -1;
    }

    motor ({VALUE}) {
        this.radioFor('receiver')?.setMotor(Math.sign(Cast.toNumber(VALUE)));
    }

    shutdown () {
        this.radios.receiver?.setMotor(0);
        Object.values(this.radios).forEach(radio => radio.set('ce', false));
        this.radios = {};
    }
}

module.exports = RF24;
