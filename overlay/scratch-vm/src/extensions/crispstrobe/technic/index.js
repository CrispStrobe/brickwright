const ArgumentType = require('../../../extension-support/argument-type');
const BlockType = require('../../../extension-support/block-type');
const Cast = require('../../../util/cast');

const axes = ['A', 'B', 'C', 'D', 'E'];
const neutral = 'HHHHH';
const pinsByBoard = {
    'esp32-s3': Array.from({length: 10}, (_, i) => `gpio${i + 4}`),
    esp32: [4, 5, 13, 14, 16, 17, 18, 19, 21, 22].map(pin => `gpio${pin}`),
    arduino_uno: Array.from({length: 10}, (_, i) => `d${i + 4}`),
    pi_pico: Array.from({length: 10}, (_, i) => `gp${i + 4}`)
};

class Technic {
    constructor (runtime) {
        this.runtime = runtime;
        this.connection = null;
        this.motion = null;
        this.generation = 0;
        this.requests = Promise.resolve();
        runtime.on('PROJECT_STOP_ALL', () => { this.stop().catch(() => {}); });
        runtime.on('PROJECT_LOADED', () => {
            this.stop().catch(() => {});
            this.connection = null;
        });
    }

    getInfo () {
        return {
            id: 'technic',
            name: 'Technic Remote',
            color1: '#326687',
            blocks: [
                {opcode: 'connect', blockType: BlockType.COMMAND, text: 'connect Technic [PROFILE] via [ROUTE]',
                    arguments: {
                        PROFILE: {type: ArgumentType.STRING, menu: 'profiles', defaultValue: 'mk40'},
                        ROUTE: {type: ArgumentType.STRING, menu: 'routes', defaultValue: 'circuit'}
                    }},
                {opcode: 'drive', blockType: BlockType.COMMAND,
                    text: 'Technic outputs [A] [B] [C] [D] [E] for [SECONDS] seconds',
                    arguments: {
                        ...Object.fromEntries(axes.map(axis => [axis, {type: ArgumentType.NUMBER, defaultValue: 0}])),
                        SECONDS: {type: ArgumentType.NUMBER, defaultValue: 1}
                    }},
                {opcode: 'testir', blockType: BlockType.COMMAND, text: 'test Technic infrared circuit for [SECONDS] seconds',
                    arguments: {SECONDS: {type: ArgumentType.NUMBER, defaultValue: 0.25}}},
                {opcode: 'stop', blockType: BlockType.COMMAND, text: 'stop Technic motors'}
            ],
            menus: {
                profiles: {
                    acceptReporters: false,
                    items: [{text: 'Mould King 4.0', value: 'mk40'}, {text: 'CaDA handsets', value: 'cada'}]
                },
                routes: {
                    acceptReporters: false,
                    items: [
                        {text: 'Circuit simulation', value: 'circuit'},
                        {text: 'ESP32 Wi-Fi bridge', value: 'esp32'},
                        {text: 'iPad Bluetooth', value: 'ipad'}
                    ]
                }
            }
        };
    }

    async connect ({PROFILE, ROUTE}) {
        if (!['mk40', 'cada'].includes(PROFILE) || !['circuit', 'esp32', 'ipad'].includes(ROUTE)) {
            throw new Error('Choose a Technic profile and connection.');
        }
        if (ROUTE === 'ipad' && PROFILE !== 'mk40') {
            throw new Error('The iPad Bluetooth route supports Mould King 4.0.');
        }
        const stopping = this.stop();
        const generation = this.generation;
        await stopping;
        if (generation !== this.generation) return;
        this.connection = null;
        let send;
        if (ROUTE === 'esp32' || ROUTE === 'ipad') {
            const invoke = globalThis.window?.__TAURI__?.core?.invoke;
            if (typeof invoke !== 'function') {
                throw new Error(ROUTE === 'ipad' ? 'Use the installed Brickwright iPad app for direct Bluetooth.' :
                    'Use the installed Brickwright app for the ESP32 bridge.');
            }
            send = ROUTE === 'ipad' ? command => invoke('technic_ipad', {command}) :
                command => invoke('technic_bridge', {profile: PROFILE, command});
            const bind = this.requests.catch(() => {}).then(() => {
                if (generation !== this.generation) return;
                return ROUTE === 'ipad' ? this.bindIpad(invoke, generation) : send(null);
            });
            this.requests = bind;
            await bind;
        } else {
            const board = this.runtime.circuitBoard;
            if (!board || typeof board.setPin !== 'function') throw new Error('Open the Technic circuit bench.');
            const part = board.getParts?.().find(candidate => candidate.id === 'technic-mcu');
            const terminals = part && pinsByBoard[part.kind === 'mcu' ? part.params?.device : part.kind];
            if (!terminals) throw new Error('The circuit needs a supported Technic MCU.');
            const pins = terminals;
            let previous = '';
            send = command => {
                if (previous === command) return;
                const enabled = new Set();
                Array.from(command).forEach((value, i) => {
                    if (value !== 'H') enabled.add(2 * i + (value < 'H' ? 1 : 0));
                });
                pins.forEach((pin, i) => { if (!enabled.has(i)) board.setPin(pin, 'pushpull', false); });
                enabled.forEach(i => board.setPin(pins[i], 'pushpull', true));
                previous = command;
            };
        }
        const connection = {send, count: PROFILE === 'mk40' ? 4 : 5};
        if (generation !== this.generation) return;
        await this.queue(connection, neutral.slice(0, connection.count));
        if (generation === this.generation) this.connection = connection;
    }

    async bindIpad (invoke, generation) {
        const started = invoke('technic_ipad', {operation: 'bind'});
        const cancel = () => started.then(() => invoke('technic_ipad', {operation: 'cancel'}), () => {});
        this.cancelIpadBind = cancel;
        try {
            await started;
            if (generation === this.generation) await invoke('technic_ipad', {operation: 'wait'});
        } catch (error) {
            if (generation === this.generation) throw error;
        } finally {
            if (this.cancelIpadBind === cancel) this.cancelIpadBind = null;
        }
    }

    queue (connection, command, motion) {
        const send = () => {
            if (!motion || this.motion === motion) return connection.send(command);
        };
        this.requests = this.requests.catch(() => {}).then(send);
        return this.requests;
    }

    async drive (args) {
        const connection = this.connection;
        if (!connection) throw new Error('Connect Technic before sending motor commands.');
        const duration = Math.max(0, Math.min(10, Cast.toNumber(args.SECONDS))) * 1000;
        const values = axes.slice(0, connection.count).map(axis =>
            String.fromCharCode(72 + Math.max(-7, Math.min(7, Math.round(Cast.toNumber(args[axis])))))).join('');
        const stopping = this.stop();
        const generation = this.generation;
        await stopping;
        if (!duration || this.connection !== connection || generation !== this.generation) return;
        const motion = {};
        this.motion = motion;

        const begin = performance.now();
        try {
            while (this.motion === motion && performance.now() - begin < duration) {
                await this.queue(connection, values, motion);
                if (this.motion !== motion) break;
                await new Promise(resolve => setTimeout(resolve, Math.max(0, Math.min(100, duration - (performance.now() - begin)))));
            }
        } finally {
            if (this.motion === motion) await this.stop();
        }
    }

    async testir (args) {
        const board = this.runtime.circuitBoard;
        const part = board?.getParts?.().find(candidate => candidate.id === 'technic-mcu');
        const emitter = board?.getParts?.().find(candidate => candidate.id === 'emitter');
        const pin = part && {arduino_uno: 'd3', pi_pico: 'gp15', mcu: 'gpio15'}[part.kind];
        if (!pin || !emitter || typeof board.setPin !== 'function') throw new Error('Open the Technic IR circuit.');
        const stopping = this.stop();
        const generation = this.generation;
        await stopping;
        if (generation !== this.generation) return;
        const duration = Math.max(0, Math.min(1, Cast.toNumber(args.SECONDS))) * 1000;
        if (!duration) return;
        const off = () => board.setPin(pin, 'pushpull', false);
        this.stopIr = off;
        try {
            board.setPin(pin, 'pushpull', true);
            await new Promise(resolve => setTimeout(resolve, duration));
        } finally {
            if (this.stopIr === off) {
                this.stopIr = null;
                off();
            }
        }
    }

    async stop () {
        this.generation++;
        this.motion = null;
        const stopIr = this.stopIr;
        this.stopIr = null;
        if (stopIr) stopIr();
        const cancelBind = this.cancelIpadBind;
        if (cancelBind) {
            this.cancelIpadBind = null;
            // Interrupt the active wait out of band and keep the next bind behind both requests.
            const canceled = cancelBind();
            this.requests = Promise.allSettled([this.requests, canceled]);
            await canceled;
        }
        const connection = this.connection;
        if (connection) await this.queue(connection, neutral.slice(0, connection.count));
    }
}

module.exports = Technic;
