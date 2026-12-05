/** Preserve the runtime event arguments when forwarding peripheral events to the GUI. */
export function patchPeripheralEventForwarding (source) {
    for (const name of [
        'PERIPHERAL_LIST_UPDATE', 'USER_PICKED_PERIPHERAL', 'PERIPHERAL_CONNECTED',
        'PERIPHERAL_REQUEST_ERROR', 'PERIPHERAL_DISCONNECTED', 'PERIPHERAL_SCAN_TIMEOUT'
    ]) {
        const event = `Runtime.${name}`;
        const old = name === 'PERIPHERAL_LIST_UPDATE' || name === 'USER_PICKED_PERIPHERAL' ?
            `        this.runtime.on(${event}, info => {\n            this.emit(${event}, info);\n        });` :
            `        this.runtime.on(${event}, () =>\n            this.emit(${event})\n        );`;
        const replacement = `        this.runtime.on(${event}, (...args) => this.emit(${event}, ...args));`;
        if (source.includes(replacement)) continue;
        if (source.split(old).length !== 2) throw new Error(`virtual-machine.js event relay anchor differs: ${name}`);
        source = source.replace(old, replacement);
    }
    return source;
}
