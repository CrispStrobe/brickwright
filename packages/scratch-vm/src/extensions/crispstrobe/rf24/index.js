const ArgumentType = require('../../../extension-support/argument-type');
const BlockType = require('../../../extension-support/block-type');
const Cast = require('../../../util/cast');

const roles = {sender: 'rf24tx', receiver: 'rf24rx'};
const leads = {ce: 'd9', csn: 'd10', mosi: 'd11', miso: 'd12', sck: 'd13'};
const guardedMemberships = new WeakSet();

class Radio {
    constructor (board, name) {
        this.board = board;
        this.name = name;
    }

    pin (lead) {
        return `${this.name}.${leads[lead]}`;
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

    guardChannelMembership () {
        // The pinned board model keeps retired channel memberships after RF_CH writes.
        const state = this.board.getDeviceState(`${this.name}-radio`);
        const member = state?._member;
        if (!member || guardedMemberships.has(member)) return;
        const deliver = member.deliver;
        member.deliver = (...args) => {
            if (state._member === member) deliver.apply(member, args);
        };
        guardedMemberships.add(member);
    }

    configure (channel, address, receiver) {
        this.guardChannelMembership();
        this.set('csn', true);
        this.set('ce', false);
        this.set('sck', false);
        this.board.setPin(this.pin('miso'), 'input', false);
        for (const frame of [
            [0x20, 0x0c], [0x21, 0], [0x22, 1], [0x23, 3], [0x25, channel],
            [0x26, 6], [0x2a, ...address], [0x30, ...address], [0x31, 1],
            [0xe1], [0xe2], [0x27, 0x70], [0x20, receiver ? 0x0f : 0x0e]
        ]) this.transfer(frame);
        this.guardChannelMembership();
        if (receiver) this.set('ce', true);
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
                {opcode: 'send', blockType: BlockType.COMMAND, text: 'send RF24 byte [BYTE]',
                    arguments: {BYTE: {type: ArgumentType.NUMBER, defaultValue: 14}}},
                {opcode: 'receive', blockType: BlockType.REPORTER, text: 'received RF24 byte'},
                {opcode: 'motor', blockType: BlockType.COMMAND, text: 'set RF24 receiver motor direction to [VALUE]',
                    arguments: {VALUE: {type: ArgumentType.NUMBER, defaultValue: 0}}}
            ],
            menus: {roles: {acceptReporters: false, items: Object.keys(roles)}}
        };
    }

    configure ({ROLE, CHANNEL, ADDRESS}) {
        const board = this.runtime.circuitBoard;
        const id = Object.prototype.hasOwnProperty.call(roles, ROLE) ? roles[ROLE] : null;
        const channel = Math.trunc(Cast.toNumber(CHANNEL));
        const address = Cast.toString(ADDRESS);
        if (!id || channel < 0 || channel > 125 || !/^[0-9a-f]{10}$/i.test(address)) {
            throw new Error('Choose an RF24 role, a channel from 0 to 125, and a 10-digit hexadecimal address.');
        }
        const parts = board?.getParts?.() || [];
        if (!parts.some(part => part.id === id && part.kind === 'arduino_uno') ||
            !parts.some(part => part.id === `${id}-radio` && part.kind === 'nrf24l01')) {
            throw new Error('Open the two-Arduino RF24 Circuit example.');
        }
        if (ROLE === 'receiver') this.setMotor(board, 0);
        const radio = new Radio(board, id);
        radio.configure(channel, address.match(/../g).map(pair => parseInt(pair, 16)), ROLE === 'receiver');
        this.radios[ROLE] = radio;
    }

    send ({BYTE}) {
        const radio = this.radios.sender;
        const value = Math.trunc(Cast.toNumber(BYTE));
        if (!radio || radio.board !== this.runtime.circuitBoard) throw new Error('Configure the RF24 sender first.');
        if (value < 0 || value > 255) throw new Error('An RF24 byte must be between 0 and 255.');
        radio.transfer([0xe1]);
        radio.transfer([0x27, 0x30]);
        radio.transfer([0xa0, value]);
        radio.set('ce', true);
        radio.set('ce', false);
    }

    receive () {
        const radio = this.radios.receiver;
        if (!radio || radio.board !== this.runtime.circuitBoard) return -1;
        if (radio.transfer([0x17, 0xff])[1] & 1) return -1;
        const value = radio.transfer([0x61, 0xff])[1];
        radio.transfer([0x27, 0x40]);
        return value;
    }

    motor ({VALUE}) {
        const radio = this.radios.receiver;
        if (!radio || radio.board !== this.runtime.circuitBoard) return;
        this.setMotor(radio.board, Math.sign(Cast.toNumber(VALUE)));
    }

    setMotor (board, direction) {
        board.setPin('rf24rx.d4', 'pushpull', false);
        board.setPin('rf24rx.d5', 'pushpull', direction > 0);
        board.setPin('rf24rx.d6', 'pushpull', direction < 0);
        if (direction) board.setPin('rf24rx.d4', 'pushpull', true);
        board.advanceTo(board.getTime() + 2000n);
    }

    shutdown () {
        if (this.radios.receiver) this.setMotor(this.radios.receiver.board, 0);
        Object.values(this.radios).forEach(radio => radio.set('ce', false));
        this.radios = {};
    }
}

module.exports = RF24;
